// Prepare and verify only the dedicated presentation resources recorded in .local-run.
// Credentials stay in the ignored local directory; no model endpoint is invoked.
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { sourceVersion } from './source-version.mjs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from '../code/frontend/node_modules/playwright/index.mjs'

const local = new URL('../.local-run/', import.meta.url)
const evidence = new URL('../docs/05-evaluation/evidence/2026-11-27-presentation/', import.meta.url)
const origin = 'http://127.0.0.1:5173'
const backend = 'http://127.0.0.1:8080/api'
await mkdir(local, { recursive: true })
await mkdir(evidence, { recursive: true })
let state
try { state = JSON.parse(await readFile(new URL('presentation-demo.json', local), 'utf8')) }
catch (error) { if (error.code !== 'ENOENT') throw error }
const results = [], errors = []
function pass(name) { results.push({ name, status: 'PASS' }); console.log(`PASS ${name}`) }
async function request(path, token, body, method = body ? 'POST' : 'GET') {
  const response = await fetch(backend + path, { method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined })
  return { status: response.status, ...await response.json() }
}
async function api(...args) {
  const result = await request(...args)
  assert.equal(result.code, 0, `API ${args[0]} returned ${result.status}: ${result.message}`)
  return result.data
}
async function until(check, label, timeout = 15000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    if (await check()) return
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  throw new Error(`Timed out: ${label}`)
}
const ready = page => page.getByRole('status').filter({ hasText: '已同步' }).waitFor()
const text = page => page.locator('.tiptap').evaluate(el => el.editor.getText())
const card = (page, title) => page.locator('li[data-card-id]').filter({ has: page.getByRole('heading', { name: title, exact: true }) })
async function fillCard(page, values) {
  for (const [key, value] of Object.entries(values)) {
    const field = page.getByRole('dialog').locator(`[name="${key}"]`)
    if (key === 'columnId') await field.selectOption(value)
    else await field.fill(value)
  }
}
async function addCard(page, column, values) {
  await page.getByRole('button', { name: `在${column}新增卡片`, exact: true }).click()
  await fillCard(page, values)
  await page.getByRole('button', { name: '创建卡片', exact: true }).click()
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
}
async function login(page, account) {
  await page.goto(origin + '/login')
  await page.locator('[name="userId"]').fill(account.username)
  await page.locator('[name="password"]').fill(account.password)
  await page.getByRole('button', { name: '登录', exact: true }).click()
  await page.getByRole('heading', { name: '文档和看板', exact: true }).waitFor()
}
let browser, ownerToken, editorToken
const report = { checkedAt: new Date().toISOString(),
  head: sourceVersion(),
  origin, results, pageErrors: errors, realModelCalls: 0,
  scope: 'Two isolated headless Edge sessions on the actual default local stack. Does not establish physical IME, human rehearsal, crash durability, external network or real AI quality.' }
try {
  assert.equal((await fetch(origin)).status, 200)
  assert.equal((await fetch('http://127.0.0.1:1234')).status, 200)
  assert.equal((await request('/users/me')).status, 401)
  pass('default frontend and collaboration service ready; anonymous API rejected')
  if (!state) {
    const suffix = Date.now().toString().slice(-6)
    const account = prefix => ({ username: `${prefix}_${suffix}`, password: randomBytes(15).toString('base64url') })
    state = { owner: account('DemoOwner'), editor: account('DemoPeer') }
    for (const account of [state.owner, state.editor]) await api('/auth/register', null, account)
    await writeFile(new URL('presentation-demo.json', local), JSON.stringify(state, null, 2) + '\n')
  }
  ownerToken = (await api('/auth/login', null, state.owner)).token
  editorToken = (await api('/auth/login', null, state.editor)).token
  const editorId = (await api('/users/me', editorToken)).id
  for (const [key, title, docType] of [['document', '发布评审 · 协作会议纪要', 'doc'], ['board', '发布评审 · 团队任务看板', 'board']]) {
    if (!state[key]) state[key] = (await api('/docs', ownerToken, { title, docType })).docId
    await api(`/docs/${state[key]}/members`, ownerToken, { userId: editorId, role: 'editor' })
  }
  await writeFile(new URL('presentation-demo.json', local), JSON.stringify(state, null, 2) + '\n')
  browser = await chromium.launch({ channel: 'msedge', headless: true })
  report.browser = browser.version()
  const contexts = await Promise.all([browser.newContext({ viewport: { width: 1440, height: 900 } }), browser.newContext({ viewport: { width: 1440, height: 900 } })])
  const [p, q] = await Promise.all(contexts.map(context => context.newPage()))
  for (const page of [p, q]) page.on('pageerror', error => errors.push(error.message))
  await Promise.all([login(p, state.owner), login(q, state.editor)])
  pass('both dedicated accounts log in through the actual UI')
  const docUrl = `${origin}/workspace/${state.document}`
  const boardUrl = `${origin}/workspace/${state.board}`
  await Promise.all([p.goto(docUrl), q.goto(docUrl)])
  await Promise.all([ready(p), ready(q)])
  const seed = 'DevCollab 发布评审\n目标：让讨论、协作编辑和任务跟踪在同一工作区完成。\n今日议题\n1. 两位成员同步编辑会议纪要。\n2. 创建、编辑并移动一张任务卡片。\n3. 将协作者切换为只读，验证写入被阻止。\n验收方式：观察第二会话同步，并刷新检查内容保留。'
  await p.locator('.tiptap').click()
  await p.keyboard.press('ControlOrMeta+a')
  await p.keyboard.insertText(seed)
  const ownerContent = await text(p)
  await until(async () => await text(q) === ownerContent, 'owner text reaches peer')
  await q.locator('.tiptap').click()
  await q.keyboard.press('ControlOrMeta+End')
  await q.keyboard.insertText('\n协作者补充：任务完成后进行一次评审。')
  await until(async () => (await text(p)).includes('协作者补充'), 'peer text reaches owner')
  pass('document changes synchronize in both directions')
  await until(async () => await p.locator('.collaboration-carets__label').count() > 0, 'remote caret decoration')
  pass('remote collaborator caret is visible')
  await p.evaluate(() => window.scrollTo(0, 0))
  await p.screenshot({ path: fileURLToPath(new URL('document.png', evidence)), fullPage: true })
  await p.reload(); await ready(p)
  assert.match(await text(p), /协作者补充/)
  pass('document retains synchronized content after reload')
  await Promise.all([p.goto(boardUrl), q.goto(boardUrl)])
  await Promise.all([ready(p), ready(q)])
  // Reset cards only inside the dedicated board named in the ignored local state.
  while (await p.locator('li[data-card-id]').count()) {
    await p.locator('li[data-card-id]').first().locator('button').filter({ hasText: '删除' }).click()
    await p.getByRole('button', { name: '确认删除', exact: true }).click()
  }
  await addCard(p, 'To Do', { title: '整理验收清单', description: '确认文档协作、卡片流程和只读权限。', assignee: '肖人元', dueDate: '2026-12-01' })
  await addCard(p, 'In Progress', { title: '准备现场展示', description: '五分钟介绍与演示；预留离线截图。', assignee: 'Team15', dueDate: '2026-12-01' })
  await addCard(p, 'Done', { title: '完成本地集成回归', description: '自动化结果与适用范围见评估证据。', assignee: 'Team15' })
  await card(q, '完成本地集成回归').waitFor()
  await addCard(p, 'To Do', { title: '现场演示任务', description: '这是一张可删除的演示卡片。', assignee: '肖人元', dueDate: '2026-12-01' })
  await card(q, '现场演示任务').waitFor()
  assert.match(await card(q, '现场演示任务').innerText(), /肖人元/)
  pass('card creation and metadata synchronize to the peer')
  await q.getByRole('button', { name: '编辑现场演示任务', exact: true }).click()
  await fillCard(q, { title: '现场演示任务（已编辑）', description: '由第二会话更新说明。' })
  await q.getByRole('button', { name: '保存修改', exact: true }).click()
  await until(async () => (await card(p, '现场演示任务（已编辑）').innerText()).includes('第二会话'), 'card edit sync')
  pass('peer edits synchronize title and description')
  const source = card(p, '现场演示任务（已编辑）')
  const target = p.locator('.cards').nth(2)
  await source.scrollIntoViewIfNeeded()
  const handle = await source.locator('.drag-handle').boundingBox()
  const box = await target.boundingBox()
  await p.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2)
  await p.mouse.down()
  await p.mouse.move(handle.x + 20, handle.y + 20, { steps: 5 })
  await p.mouse.move(box.x + box.width / 2, box.y + box.height - 12, { steps: 22 })
  await until(async () => await target.getByRole('heading', { name: '现场演示任务（已编辑）', exact: true }).count() === 1, 'drag preview')
  await p.mouse.up()
  await until(async () => await card(q, '现场演示任务（已编辑）').evaluate(el => el.parentElement?.dataset.columnId) === 'done', 'drag sync')
  pass('pointer drag moves the card to Done in both sessions')
  await p.reload(); await ready(p)
  assert.equal(await card(p, '现场演示任务（已编辑）').evaluate(el => el.parentElement.dataset.columnId), 'done')
  pass('board content and position survive reload')
  await p.getByRole('button', { name: '删除现场演示任务（已编辑）', exact: true }).click()
  await p.getByRole('button', { name: '确认删除', exact: true }).click()
  await card(q, '现场演示任务（已编辑）').waitFor({ state: 'hidden' })
  pass('confirmed deletion removes the card in both sessions')
  await p.evaluate(() => window.scrollTo(0, 0))
  await p.screenshot({ path: fileURLToPath(new URL('board.png', evidence)), fullPage: true })
  await p.getByRole('button', { name: '成员', exact: true }).click()
  const members = p.getByRole('dialog')
  await members.getByRole('combobox', { name: `${state.editor.username}的角色`, exact: true }).selectOption('viewer')
  await q.getByRole('status').filter({ hasText: '权限' }).waitFor()
  assert.equal(await q.getByRole('button', { name: '新增列', exact: true }).isDisabled(), true)
  await p.screenshot({ path: fileURLToPath(new URL('members.png', evidence)) })
  await q.reload(); await ready(q)
  assert.equal(await q.getByRole('button', { name: '在To Do新增卡片', exact: true }).isDisabled(), true)
  await q.screenshot({ path: fileURLToPath(new URL('readonly.png', evidence)) })
  assert.notEqual((await request(`/docs/${state.board}`, editorToken, { title: 'must not change' }, 'PATCH')).code, 0)
  pass('live role demotion locks writes; reload stays read-only and REST also denies changes')
  await members.getByRole('combobox', { name: `${state.editor.username}的角色`, exact: true }).selectOption('editor')
  await until(async () => (await api(`/docs/${state.board}`, editorToken)).myRole === 'editor', 'role restored')
  await members.getByRole('button', { name: '关闭', exact: true }).click()
  await q.reload(); await ready(q)
  assert.equal(await q.getByRole('button', { name: '新增列', exact: true }).isEnabled(), true)
  pass('peer editor permission restored for the next rehearsal')
  assert.equal(errors.length, 0, JSON.stringify(errors))
  pass('no uncaught page errors during this demo flow')
  const access = `# 本机演示账号（仅本地，禁止提交）\n\n入口：${origin}\n\n所有者：${state.owner.username}\n密码：${state.owner.password}\n\n协作者：${state.editor.username}\n密码：${state.editor.password}\n\n文档：${docUrl}\n看板：${boardUrl}\n\n用两个独立浏览器配置文件/普通窗口与 InPrivate 窗口分别登录。两个普通标签页共享登录，不能代替双账号会话。\n重新准备：在项目根目录运行 node scripts/prepare-presentation-demo.mjs（仅重置上述专用演示资源）。\n`
  await writeFile(new URL('presentation-demo-access.md', local), access)
  report.status = 'PASS'
  report.demoState = 'Dedicated document and three seeded cards retained; peer is editor; temporary CRUD card deleted.'
  console.log(`Demo ready: ${origin}; credentials saved only to .local-run/presentation-demo-access.md`)
} catch (error) {
  report.status = 'FAIL'; report.failure = error.message
  throw error
} finally {
  if (state?.board && ownerToken && editorToken) {
    const editorId = (await api('/users/me', editorToken)).id
    await api(`/docs/${state.board}/members`, ownerToken, { userId: editorId, role: 'editor' }).catch(() => {})
  }
  if (browser) await browser.close()
  await writeFile(new URL('demo-check.json', evidence), JSON.stringify(report, null, 2) + '\n')
}
