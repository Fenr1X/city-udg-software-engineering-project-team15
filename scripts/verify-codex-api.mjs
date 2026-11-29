// Explicitly opt in: this verification invokes the configured real model four times.
// Only synthetic text in dedicated resources is sent; provider credentials stay server-side.
import assert from 'node:assert/strict'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from '../code/frontend/node_modules/playwright/index.mjs'

if (!process.argv.includes('--real-api')) {
  console.error('Use --real-api to authorize four real model requests on the running local stack.')
  process.exit(1)
}
const local = new URL('../.local-run/', import.meta.url)
const output = new URL('../docs/05-evaluation/evidence/2026-11-29-codex-api/', import.meta.url)
const origin = 'http://127.0.0.1:5173'
await mkdir(output, { recursive: true })
try {
  const previous = JSON.parse(await readFile(new URL('checks.json', output), 'utf8'))
  const stamp = previous.checkedAt.replace(/[^0-9TZ]/g, '-')
  await rename(new URL('checks.json', output), new URL(`checks-attempt-${stamp}.json`, output))
} catch (error) { if (error.code !== 'ENOENT') throw error }
const accounts = JSON.parse(await readFile(new URL('presentation-demo.json', local), 'utf8'))
const results = [], pageErrors = []
let browser, state, calls = 0
const report = { checkedAt: new Date().toISOString(), origin, provider: 'Codex active provider',
  results, pageErrors, scope: 'Synthetic-text real-provider smoke check; not EVAL-01 or an AI quality/benefit evaluation.' }
const seed = '会议纪要：肖人元负责在12月1日前整理验收清单；温尔轩负责复核看板同步。发布前检查成员只读权限。'
function pass(name, started) {
  results.push({ name, status: 'PASS', ...(started ? { elapsedMs: Date.now() - started } : {}) })
  console.log(`PASS ${name}`)
}
async function api(path, token, body) {
  const response = await fetch(`http://127.0.0.1:8080/api${path}`, {
    method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(115000),
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  const result = await response.json()
  assert.equal(result.code, 0, `API ${path} failed (${response.status}, business code ${result.code}): ${result.message}`)
  return result.data
}
async function until(check, name, timeout = 15000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    if (await check()) return
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  throw new Error(`Timed out: ${name}`)
}
const ready = page => page.getByRole('status').filter({ hasText: '已同步' }).waitFor()
const text = page => page.locator('.tiptap').evaluate(el => el.editor.getText())
const panel = page => page.getByRole('region', { name: 'AI 预览', exact: true })
async function generated(page, button = '追加到文末') {
  await until(async () => {
    if (await panel(page).getByRole('alert').count()) throw new Error(`AI preview failed: ${await panel(page).getByRole('alert').innerText()}`)
    return panel(page).getByRole('button', { name: button, exact: true }).isEnabled()
  }, 'real AI completion', 115000)
}
try {
  const ownerToken = (await api('/auth/login', null, accounts.owner)).token
  const editorToken = (await api('/auth/login', null, accounts.editor)).token
  const editorId = (await api('/users/me', editorToken)).id
  try { state = JSON.parse(await readFile(new URL('codex-api-demo.json', local), 'utf8')) }
  catch (e) { if (e.code !== 'ENOENT') throw e }
  state ||= {}
  for (const [key, title, docType] of [['document', 'AI 接入验证 · 合成纪要', 'doc'], ['board', 'AI 接入验证 · 候选任务', 'board']]) {
    if (!state[key]) state[key] = (await api('/docs', ownerToken, { title, docType })).docId
    await api(`/docs/${state[key]}/members`, ownerToken, { userId: editorId, role: 'editor' })
  }
  await writeFile(new URL('codex-api-demo.json', local), JSON.stringify(state, null, 2) + '\n')
  const started = Date.now()
  calls++
  const summary = await api('/agent/run', ownerToken, { docId: state.document, action: 'summarize', text: seed })
  assert.ok(summary.result?.trim())
  report.nonStreamingResult = summary.result
  pass('real provider through authenticated /api/agent/run returns text', started)

  browser = await chromium.launch({ channel: 'msedge', headless: true })
  report.browser = browser.version()
  const pages = []
  for (const [account, token] of [[accounts.owner, ownerToken], [accounts.editor, editorToken]]) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 },
      storageState: { cookies: [], origins: [{ origin, localStorage: [
        { name: 'AUTH_TOKEN', value: token }, { name: 'AUTH_USER_ID', value: account.username },
      ] }] } })
    const page = await context.newPage()
    page.on('pageerror', e => pageErrors.push(e.message))
    pages.push(page)
  }
  const [p, q] = pages
  const docUrl = `${origin}/workspace/${state.document}`, boardUrl = `${origin}/workspace/${state.board}`
  await Promise.all(pages.map(page => page.goto(docUrl)))
  await Promise.all(pages.map(ready))
  await p.locator('.tiptap').click()
  await p.keyboard.press('ControlOrMeta+a')
  await p.keyboard.insertText(seed)
  await until(async () => await text(q) === await text(p), 'seed synchronizes')
  const before = await text(p)

  let start = Date.now()
  await p.getByRole('button', { name: 'AI 指令', exact: true }).click()
  await panel(p).getByLabel('指令', { exact: true }).fill('请将纪要改写为两句简洁中文。只输出改写后的正文。')
  calls++
  await panel(p).getByRole('button', { name: '开始生成', exact: true }).click()
  await generated(p)
  const preview = await panel(p).getByLabel('生成结果', { exact: true }).innerText()
  assert.ok(preview.trim())
  assert.equal(await text(p), before)
  await p.screenshot({ path: fileURLToPath(new URL('real-preview.png', output)), fullPage: true })
  await panel(p).getByRole('button', { name: '取消', exact: true }).click()
  assert.equal(await text(p), before)
  assert.equal(await text(q), before)
  pass('real streamed preview completes; preview and cancellation leave both documents unchanged', start)

  start = Date.now()
  await p.getByRole('button', { name: 'AI 指令', exact: true }).click()
  await panel(p).getByLabel('指令', { exact: true }).fill('将上文改写成一句简洁的中文待办提醒。只输出一句正文。')
  calls++
  await panel(p).getByRole('button', { name: '开始生成', exact: true }).click()
  await generated(p)
  const inserted = await panel(p).getByLabel('生成结果', { exact: true }).innerText()
  assert.ok(inserted.trim())
  await panel(p).getByRole('button', { name: '追加到文末', exact: true }).click()
  await until(async () => (await text(q)).includes(inserted.trim()) && await text(p) === await text(q), 'confirmed AI text synchronizes')
  await p.reload(); await ready(p)
  assert.ok((await text(p)).includes(inserted.trim()))
  pass('confirmed real AI text reaches peer and survives reload', start)

  await q.goto(boardUrl); await ready(q)
  const existing = await q.locator('li[data-card-id]').count()
  start = Date.now()
  calls++
  await p.getByRole('button', { name: '生成任务', exact: true }).click()
  await generated(p, '前往看板确认导入')
  const candidateCount = await panel(p).locator('.candidate').count()
  assert.ok(candidateCount > 0 && candidateCount <= 20)
  assert.equal(await q.locator('li[data-card-id]').count(), existing)
  await panel(p).getByLabel('目标看板').selectOption(state.board)
  await p.screenshot({ path: fileURLToPath(new URL('real-task-candidates.png', output)), fullPage: true })
  await panel(p).getByRole('button', { name: '前往看板确认导入', exact: true }).click()
  await ready(p)
  assert.equal(await p.locator('li[data-card-id]').count(), existing)
  await p.getByRole('button', { name: '确认添加到看板', exact: true }).click()
  await until(async () => await q.locator('li[data-card-id]').count() === existing + candidateCount, 'AI cards synchronize')
  const sourceLink = p.locator(`li[data-card-id] a[href="/workspace/${state.document}"]`)
  assert.ok(await sourceLink.count() >= candidateCount)
  await p.reload(); await ready(p)
  assert.equal(await p.locator('li[data-card-id]').count(), existing + candidateCount)
  await p.screenshot({ path: fileURLToPath(new URL('real-task-import.png', output)), fullPage: true })
  report.taskCandidateCount = candidateCount
  pass('real task JSON parses; cards require confirmation, sync with source links and survive reload', start)
  assert.deepEqual(pageErrors, [])
  pass('no uncaught browser errors')
  report.status = 'PASS'
} catch (error) {
  report.status = 'FAIL'
  report.failure = error.message
  console.error(error.message)
  process.exitCode = 1
} finally {
  report.projectRealModelRequestsAttempted = calls
  report.finishedAt = new Date().toISOString()
  await browser?.close()
  await writeFile(new URL('checks.json', output), JSON.stringify(report, null, 2) + '\n')
}
