import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { version } from './collab-harness.mjs'
import { chromium } from 'playwright'
import { authenticateContext } from './browser-session.mjs'
import * as Y from 'yjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const serverRoot = fileURLToPath(new URL('../../collab-server/', import.meta.url))
const output = new URL('../test-results/', import.meta.url)
const startedAt = new Date().toISOString()
await mkdir(output, { recursive: true })
const database = fileURLToPath(new URL(`board-${Date.now()}.sqlite`, output))
const { Database, OPEN_READONLY } = createRequire(`${serverRoot}/package.json`)('sqlite3')
const backend = process.env.BACKEND_URL || 'http://127.0.0.1:8080'
const origin = 'http://127.0.0.1:5175'
const username = `e2e_${Date.now()}`
const password = 'Integration123!'
let room, url, ownerToken, editorToken, viewerToken, otherRoom, docRoom
const results = []
const errors = []
let logs = ''
let server, frontend, browser

function start(cwd, args, env = {}) {
  const child = spawn(process.execPath, args, { cwd, env: { ...process.env, ...env }, windowsHide: true })
  child.stdout.on('data', data => { logs = (logs + data).slice(-6000) })
  child.stderr.on('data', data => { logs = (logs + data).slice(-6000) })
  return child
}
async function stop(child) {
  if (!child || child.exitCode !== null) return
  const exited = once(child, 'exit')
  child.kill()
  await exited
}
async function until(check, label, timeout = 15000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    try { if (await check()) return } catch {}
    await new Promise(resolve => setTimeout(resolve, 80))
  }
  throw new Error(`Timed out: ${label}`)
}
const shape = page => page.locator('.cards').evaluateAll(lists => lists.map(list =>
  [...list.querySelectorAll('h3')].map(title => title.textContent)))
async function expectShape(page, expected) {
  try {
    await until(async () => JSON.stringify(await shape(page)) === JSON.stringify(expected), 'card order')
  } catch {
    await page.screenshot({ path: fileURLToPath(new URL('failure.png', output)), fullPage: true })
    throw new Error(`Card order: expected ${JSON.stringify(expected)}, got ${JSON.stringify(await shape(page))}`)
  }
}
const ready = page => page.getByRole('status').filter({ hasText: '已同步' }).waitFor()
function pass(name) {
  results.push({ name, status: 'PASS' })
  console.log(`PASS ${name}`)
}
async function api(path, token, body, method = body ? 'POST' : 'GET') {
  const response = await fetch(`${backend}/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await response.json()
  return { status: response.status, ...data }
}
async function okApi(...args) {
  const result = await api(...args)
  assert.equal(result.code, 0, JSON.stringify(result))
  return result.data
}
async function contextFor(token, name = username) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
  await authenticateContext(context, origin, token, name)
  return context
}
const cardOn = (page, title) => page.locator('li[data-card-id]').filter({ has: page.getByRole('heading', { name: title, exact: true }) })
async function fillCard(page, fields) {
  const dialog = page.getByRole('dialog')
  for (const [name, value] of Object.entries(fields)) {
    const field = dialog.locator(`[name="${name}"]`)
    if (name === 'columnId') await field.selectOption(value)
    else await field.fill(value)
  }
}
async function createCard(page, column, title, fields = {}) {
  await page.getByRole('button', { name: `在${column}新增卡片`, exact: true }).click()
  await fillCard(page, { title, ...fields })
  await page.getByRole('button', { name: '创建卡片', exact: true }).click()
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
}
async function drag(page, title, columnIndex, beforeIndex = null, dropInColumnBody = false) {
  await page.bringToFront()
  await until(() => page.locator('.cards > li').evaluateAll(items => items.every(item => !item.animated && item.getAnimations().length === 0)), 'drag animation finished')
  const source = page.locator('li[data-card-id]').filter({ has: page.getByRole('heading', { name: title, exact: true }) })
  const target = page.locator('.cards').nth(columnIndex)
  const items = target.locator(':scope > li')
  const count = await items.count()
  const cardId = await source.getAttribute('data-card-id')
  const beforeId = beforeIndex === null ? null : await items.nth(beforeIndex).getAttribute('data-card-id')
  let dropTarget = target
  if (dropInColumnBody) {
    dropTarget = page.locator('.kanban-column').nth(columnIndex)
  } else if (count) {
    dropTarget = items.nth(beforeIndex ?? count - 1)
  }
  // Pointer coordinates are relative to the viewport, including when a card is below the fold.
  await dropTarget.scrollIntoViewIfNeeded()
  const handle = await source.locator('.drag-handle').boundingBox()
  const box = await dropTarget.boundingBox()
  assert.ok(handle && box, 'drag handle and destination have bounding boxes')
  const x = box.x + box.width / 2
  const y = dropInColumnBody ? box.y + box.height * 0.75 : !count ? box.y + box.height / 2 : box.y + box.height * (beforeIndex === null ? 0.9 : 0.1)
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2)
  await page.mouse.down()
  await page.mouse.move(handle.x + handle.width / 2 + 12, handle.y + handle.height / 2 + 12, { steps: 5 })
  await page.mouse.move(x, y, { steps: 18 })
  await until(() => target.evaluate((list, { cardId, beforeId }) => {
    const ids = [...list.children].map(item => item.dataset.cardId).filter(Boolean)
    const index = ids.indexOf(cardId)
    return index >= 0 && (beforeId === null ? index === ids.length - 1 : ids[index + 1] === beforeId)
  }, { cardId, beforeId }), 'drag preview reaches target')
  await page.mouse.up()
}
async function storedShape() {
  const bytes = await new Promise((resolve, reject) => {
    const db = new Database(database, OPEN_READONLY)
    db.get('SELECT data FROM documents WHERE name = ?', room, (error, row) => {
      db.close()
      error ? reject(error) : resolve(row?.data)
    })
  })
  if (!bytes) return null
  const doc = new Y.Doc()
  Y.applyUpdate(doc, new Uint8Array(bytes))
  const board = doc.getMap('board').toJSON()
  const value = board.columns.map(column => column.cardIds.map(id => board.cards[id].title))
  doc.destroy()
  return value
}

try {
  assert.equal((await api('/docs')).status, 401)
  pass('protected REST endpoint rejects anonymous access')
  const owner = await okApi('/auth/register', null, { username, password })
  ownerToken = owner.token
  const editorUser = await okApi('/auth/register', null, { username: `${username}_e`, password })
  editorToken = editorUser.token
  const viewerUser = await okApi('/auth/register', null, { username: `${username}_v`, password })
  viewerToken = viewerUser.token
  const editorId = (await okApi('/users/me', editorToken)).id
  const ownerId = String((await okApi('/users/me', ownerToken)).id)
  const viewerId = (await okApi('/users/me', viewerToken)).id
  room = (await okApi('/docs', ownerToken, { title: 'Integration board', docType: 'board' })).docId
  otherRoom = (await okApi('/docs', ownerToken, { title: 'Isolated board', docType: 'board' })).docId
  docRoom = (await okApi('/docs', ownerToken, { title: 'Integration document', docType: 'doc' })).docId
  assert.notEqual((await api(`/docs/${room}`, viewerToken)).code, 0)
  for (const id of [room, docRoom]) {
    await okApi(`/docs/${id}/members`, ownerToken, { userId: editorId, role: 'editor' })
    await okApi(`/docs/${id}/members`, ownerToken, { userId: viewerId, role: 'viewer' })
  }
  assert.equal((await okApi(`/docs/${room}`, viewerToken)).myRole, 'viewer')
  assert.notEqual((await api(`/docs/${room}`, viewerToken, { title: 'forbidden' }, 'PATCH')).code, 0)
  assert.notEqual((await api(`/docs/${room}`, editorToken, undefined, 'DELETE')).code, 0)
  await okApi(`/docs/${docRoom}`, editorToken, { title: 'Edited document title' }, 'PATCH')
  pass('resource membership, editor update, viewer denial and owner-only deletion')
  url = `${origin}/board/${room}`
  // Keep the running local stack's peer HTTP port (1235) available.
  server = start(serverRoot, ['index.cjs'], { PORT: '1236', VIRTUAL_PEER_PORT: '11236', SQLITE_DB: database })
  frontend = start(root, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5175', '--strictPort'], { VITE_COLLAB_URL: 'ws://127.0.0.1:1236' })
  await until(async () => (await fetch('http://127.0.0.1:1236')).ok, 'WebSocket service')
  await until(async () => (await fetch(url)).ok, 'frontend')
  browser = await chromium.launch({ ...(process.env.BROWSER_EXECUTABLE_PATH
    ? { executablePath: process.env.BROWSER_EXECUTABLE_PATH }
    : { channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chromium') }), headless: true })
  const a = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
  const b = await contextFor(editorToken, `${username}_e`)
  const p = await a.newPage()
  const q = await b.newPage()
  for (const page of [p, q]) page.on('pageerror', error => errors.push(error.message))
  for (const page of [p, q]) page.on('response', async response => {
    if (response.url().includes('/api/') && response.status() >= 400) {
      console.error('API failure:', response.status(), response.url(), await response.text().catch(() => 'unavailable'))
    }
  })
  const registration = await browser.newContext()
  const signup = await registration.newPage()
  signup.on('pageerror', error => errors.push(error.message))
  await signup.goto(`${origin}/login`)
  await signup.locator('input[name="userId"]').fill(`${username}_ui`)
  await signup.locator('input[name="password"]').fill(password)
  await signup.getByRole('button', { name: '注册新账号' }).click()
  await signup.getByRole('heading', { name: '文档和看板', exact: true }).waitFor()
  for (const type of ['文档', '看板']) {
    await signup.getByRole('button', { name: '新建', exact: true }).click()
    const dialog = signup.getByRole('dialog')
    await dialog.getByLabel('标题').fill(`Browser-created ${type}`)
    await dialog.getByRole('button', { name: type, exact: true }).click()
    await dialog.getByRole('button', { name: '创建', exact: true }).click()
    await signup.getByRole('heading', { name: `Browser-created ${type}` }).click()
    await ready(signup)
    await signup.goto(origin)
  }
  await registration.close()
  pass('browser registration, automatic login, resource creation and list opening')

  await p.goto(url)
  await p.locator('input[name="userId"]').fill(username)
  await p.locator('input[name="password"]').fill(password)
  await p.getByRole('button', { name: '登录', exact: true }).click()
  // Match the full URL: /login?redirect=/workspace/:id also matches a suffix glob.
  await p.waitForURL(`${origin}/workspace/${room}`)
  await ready(p)
  pass('browser login unwraps API response and returns to requested resource')

  await p.goto(`${origin}/workspace/${docRoom}`)
  await q.goto(`${origin}/workspace/${docRoom}`)
  await Promise.all([ready(p), ready(q)])
  const content = `Collaborative document ${Date.now()}`
  await p.locator('.tiptap').fill(content)
  // Collaboration caret labels are DOM decorations, not document content.
  await until(async () => (await q.locator('.tiptap').evaluate(el => el.editor.getText())) === content, 'document sync')
  await p.reload()
  await ready(p)
  assert.equal(await p.locator('.tiptap').evaluate(el => el.editor.getText()), content)
  await p.screenshot({ path: fileURLToPath(new URL('editor.png', output)), fullPage: true })
  pass('rich text synchronizes across members and survives refresh')

  const viewerContext = await contextFor(viewerToken, `${username}_v`)
  const viewer = await viewerContext.newPage()
  viewer.on('pageerror', error => errors.push(error.message))
  await viewer.goto(`${origin}/workspace/${docRoom}`)
  await ready(viewer)
  assert.equal(await viewer.locator('.tiptap').getAttribute('contenteditable'), 'false')
  assert.equal(await viewer.locator('.tiptap').evaluate(el => el.editor.getText()), content)
  await viewer.goto(`${origin}/workspace/${otherRoom}`)
  await viewer.getByRole('heading', { name: '无法打开该资源' }).waitFor()
  pass('viewer document is read-only and non-member resource remains inaccessible')

  await Promise.all([p.goto(url), q.goto(url)])
  await Promise.all([ready(p), ready(q)])
  await expectShape(p, [[], [], []])
  await expectShape(q, [[], [], []])
  await p.getByRole('button', { name: '在To Do新增卡片', exact: true }).click()
  assert.equal(await p.getByRole('button', { name: '创建卡片', exact: true }).isDisabled(), true)
  await fillCard(p, { title: '   ' })
  assert.equal(await p.getByRole('button', { name: '创建卡片', exact: true }).isDisabled(), true)
  await p.keyboard.press('Escape')
  assert.equal(await p.getByRole('dialog').count(), 0)
  pass('new boards start empty; blank titles are blocked and Escape cancels creation')

  await p.getByRole('button', { name: '新增列', exact: true }).click()
  assert.equal(await p.getByRole('button', { name: '创建列', exact: true }).isDisabled(), true)
  await p.getByLabel('列名称').fill('   ')
  assert.equal(await p.getByRole('button', { name: '创建列', exact: true }).isDisabled(), true)
  await p.keyboard.press('Escape')
  await p.getByRole('button', { name: '新增列', exact: true }).click()
  await p.getByLabel('列名称').fill('Temporary')
  await p.getByRole('button', { name: '创建列', exact: true }).click()
  await q.getByRole('button', { name: '重命名列Temporary', exact: true }).click()
  await q.getByLabel('列名称').fill('Review')
  await q.getByRole('button', { name: '保存列名', exact: true }).click()
  await p.getByRole('button', { name: '在Review新增卡片', exact: true }).waitFor()
  await q.reload()
  await ready(q)
  await createCard(p, 'Review', 'Temporary card')
  await cardOn(q, 'Temporary card').waitFor()
  await q.getByRole('button', { name: '重命名列Review', exact: true }).click()
  await p.getByRole('button', { name: '删除列Review', exact: true }).click()
  assert.equal(await p.getByRole('button', { name: '确认删除列', exact: true }).isDisabled(), true)
  await p.getByRole('checkbox').check()
  await p.getByRole('button', { name: '确认删除列', exact: true }).click()
  await q.getByRole('alert').filter({ hasText: '此列已被其他成员删除' }).waitFor()
  assert.equal(await q.getByRole('button', { name: '保存列名', exact: true }).isDisabled(), true)
  await q.keyboard.press('Escape')
  await expectShape(q, [[], [], []])
  pass('column create, rename, persistence, confirmed cascading delete and stale-dialog protection')

  const guestName = `${username}_guest`
  const guestUser = await okApi('/auth/register', null, { username: guestName, password })
  const guestId = String((await okApi('/users/me', guestUser.token)).id)
  await p.getByRole('button', { name: '成员', exact: true }).click()
  const members = p.getByRole('dialog')
  await members.locator('[data-account-id]').waitFor()
  await members.locator(`li[data-member-id="${ownerId}"]`).waitFor()
  assert.equal(await members.locator(`li[data-member-id="${ownerId}"] select`).count(), 0)
  await members.getByLabel('对方账号 ID').fill(guestId)
  await members.locator('[name="memberRole"]').selectOption('editor')
  await members.getByRole('button', { name: '保存成员', exact: true }).click()
  const guestRow = members.locator(`li[data-member-id="${guestId}"]`)
  await guestRow.waitFor()
  assert.equal(await guestRow.getByRole('combobox').inputValue(), 'editor')
  const guestContext = await contextFor(guestUser.token, guestName)
  const guest = await guestContext.newPage()
  guest.on('pageerror', error => errors.push(error.message))
  await guest.goto(url)
  await ready(guest)
  assert.equal(await guest.getByRole('button', { name: '新增列', exact: true }).isEnabled(), true)
  await guestRow.getByRole('combobox').selectOption('viewer')
  await guest.getByRole('status').filter({ hasText: '权限' }).waitFor()
  assert.equal(await guest.getByRole('button', { name: '新增列', exact: true }).isDisabled(), true)
  await guest.reload()
  await ready(guest)
  assert.equal(await guest.getByRole('button', { name: '新增列', exact: true }).isDisabled(), true)
  await guest.getByRole('button', { name: '成员', exact: true }).click()
  await guest.getByRole('dialog').getByText('只有资源所有者可以添加、移除成员或修改角色。').waitFor()
  assert.equal(await guest.getByRole('dialog').getByRole('combobox').count(), 0)
  await guest.keyboard.press('Escape')
  await members.getByRole('button', { name: `移除${guestName}`, exact: true }).click()
  await guestRow.getByRole('button', { name: '确认移除', exact: true }).click()
  await guestRow.waitFor({ state: 'hidden' })
  await guest.reload()
  await guest.getByRole('heading', { name: '无法打开该资源' }).waitFor()
  await p.setViewportSize({ width: 375, height: 812 })
  assert.equal(await members.evaluate(el => el.scrollWidth <= el.clientWidth), true)
  await p.screenshot({ path: fileURLToPath(new URL('members-mobile.png', output)), fullPage: true })
  await members.getByRole('button', { name: '关闭', exact: true }).click()
  await p.setViewportSize({ width: 1440, height: 1000 })
  await guestContext.close()
  pass('member invitation, live demotion, read-only member list, removal and mobile dialog')

  await createCard(p, 'To Do', '确认看板验收标准')
  await createCard(p, 'To Do', '整理测试场景')
  await createCard(q, 'In Progress', '检查卡片样式')
  const initial = [['确认看板验收标准', '整理测试场景'], ['检查卡片样式'], []]
  await expectShape(p, initial)
  await expectShape(q, initial)
  pass('members create cards in selected columns and see the same board')

  await p.getByRole('button', { name: '在Done新增卡片', exact: true }).click()
  await fillCard(p, { title: '新增验收任务', description: '第一行说明\n第二行验收标准', assignee: '吴凌云', dueDate: '2026-12-01' })
  await p.screenshot({ path: fileURLToPath(new URL('card-create.png', output)), fullPage: true })
  await p.getByRole('button', { name: '创建卡片', exact: true }).click()
  await until(async () => (await cardOn(q, '新增验收任务').innerText()).includes('2026-12-01'), 'new card fields synchronize')
  assert.match(await cardOn(q, '新增验收任务').innerText(), /吴凌云/)
  assert.match(await cardOn(q, '新增验收任务').innerText(), /第二行验收标准/)
  pass('card creation synchronizes title, description, assignee and due date')

  await q.getByRole('button', { name: '编辑新增验收任务', exact: true }).click()
  await fillCard(q, { title: '不应保存的修改' })
  await q.getByRole('button', { name: '取消', exact: true }).click()
  assert.equal(await cardOn(q, '新增验收任务').count(), 1)
  await q.getByRole('button', { name: '编辑新增验收任务', exact: true }).click()
  await fillCard(q, { title: '已编辑验收任务', description: '编辑后的说明', assignee: '', dueDate: '', columnId: 'in-progress' })
  await q.getByRole('button', { name: '保存修改', exact: true }).click()
  await until(async () => (await cardOn(p, '已编辑验收任务').innerText()).includes('编辑后的说明'), 'edited card sync')
  assert.equal(await cardOn(p, '已编辑验收任务').locator('.card-meta').count(), 0)
  assert.equal(await cardOn(p, '已编辑验收任务').evaluate(el => el.parentElement.dataset.columnId), 'in-progress')
  await p.reload()
  await ready(p)
  assert.match(await cardOn(p, '已编辑验收任务').innerText(), /编辑后的说明/)
  pass('edit cancellation, optional-field clearing, column changes and refresh persistence')

  await p.getByRole('button', { name: '编辑已编辑验收任务', exact: true }).click()
  await fillCard(p, { title: '并发编辑验收任务' })
  await q.getByRole('button', { name: '编辑已编辑验收任务', exact: true }).click()
  await fillCard(q, { description: '其他成员刚更新的说明', columnId: 'done' })
  await q.getByRole('button', { name: '保存修改', exact: true }).click()
  await until(async () => (await cardOn(p, '已编辑验收任务').innerText()).includes('其他成员刚更新的说明'), 'remote edit while dialog is open')
  await p.getByRole('button', { name: '保存修改', exact: true }).click()
  await until(async () => (await cardOn(q, '并发编辑验收任务').innerText()).includes('其他成员刚更新的说明'), 'untouched remote field retained')
  assert.equal(await cardOn(q, '并发编辑验收任务').evaluate(el => el.parentElement.dataset.columnId), 'done')
  pass('saving a draft preserves another member’s changes to untouched fields and position')

  await q.getByRole('button', { name: '编辑并发编辑验收任务', exact: true }).click()
  await p.getByRole('button', { name: '删除并发编辑验收任务', exact: true }).click()
  await p.getByRole('button', { name: '取消', exact: true }).click()
  assert.equal(await cardOn(p, '并发编辑验收任务').count(), 1)
  await p.getByRole('button', { name: '删除并发编辑验收任务', exact: true }).click()
  await p.getByRole('button', { name: '确认删除', exact: true }).click()
  await q.getByRole('alert').filter({ hasText: '这张卡片已被其他成员删除' }).waitFor()
  assert.equal(await q.getByRole('button', { name: '保存修改', exact: true }).isDisabled(), true)
  await q.getByRole('button', { name: '取消', exact: true }).click()
  await expectShape(p, initial)
  await expectShape(q, initial)
  await q.reload()
  await ready(q)
  await expectShape(q, initial)
  pass('confirmed deletion synchronizes and blocks stale edits without recreating the card')

  await drag(p, '确认看板验收标准', 0)
  let expected = [['整理测试场景', '确认看板验收标准'], ['检查卡片样式'], []]
  await expectShape(p, expected)
  await expectShape(q, expected)
  pass('drag down within a column and synchronize over WebSocket')
  await drag(p, '确认看板验收标准', 0, 0)
  await expectShape(p, initial)
  await expectShape(q, initial)
  pass('drag up within a column')
  await drag(p, '确认看板验收标准', 1)
  expected = [['整理测试场景'], ['检查卡片样式', '确认看板验收标准'], []]
  await expectShape(p, expected)
  await expectShape(q, expected)
  pass('drag between populated columns')
  await drag(q, '检查卡片样式', 2)
  expected = [['整理测试场景'], ['确认看板验收标准'], ['检查卡片样式']]
  await expectShape(p, expected)
  await expectShape(q, expected)
  pass('drag into an empty column from the second session')

  await drag(q, '检查卡片样式', 1, null, true)
  expected = [['整理测试场景'], ['确认看板验收标准', '检查卡片样式'], []]
  await expectShape(p, expected)
  await expectShape(q, expected)
  pass('drag Done to populated In Progress through column body')
  await drag(q, '检查卡片样式', 2)
  await drag(p, '检查卡片样式', 0, null, true)
  expected = [['整理测试场景', '检查卡片样式'], ['确认看板验收标准'], []]
  await expectShape(p, expected)
  await expectShape(q, expected)
  pass('drag Done directly to populated To Do through column body')
  await drag(p, '检查卡片样式', 2)
  await drag(q, '确认看板验收标准', 0, null, true)
  expected = [['整理测试场景', '确认看板验收标准'], [], ['检查卡片样式']]
  await expectShape(p, expected)
  await expectShape(q, expected)
  pass('drag In Progress to populated To Do through column body')
  await drag(q, '确认看板验收标准', 1)

  await p.getByLabel('移动整理测试场景', { exact: true }).click()
  await p.getByLabel('将整理测试场景移动到列', { exact: true }).selectOption('done')
  expected = [[], ['确认看板验收标准'], ['检查卡片样式', '整理测试场景']]
  await expectShape(p, expected)
  await expectShape(q, expected)
  pass('move menu offers a non-drag alternative')
  const isolated = await a.newPage()
  isolated.on('pageerror', error => errors.push(error.message))
  await isolated.goto(`${origin}/board/${otherRoom}`)
  // A new tab has its own session; explicitly sign in before opening the board.
  await isolated.locator('input[name="userId"]').fill(username)
  await isolated.locator('input[name="password"]').fill(password)
  await isolated.getByRole('button', { name: '登录', exact: true }).click()
  await isolated.waitForURL(`${origin}/workspace/${otherRoom}`)
  await ready(isolated)
  await expectShape(isolated, [[], [], []])
  await createCard(isolated, 'Done', '临时任务')
  await isolated.getByRole('button', { name: '删除临时任务', exact: true }).click()
  await isolated.getByRole('button', { name: '确认删除', exact: true }).click()
  await isolated.reload()
  await ready(isolated)
  await expectShape(isolated, [[], [], []])
  pass('deleting the last card keeps the board empty after refresh')
  for (const title of ['To Do', 'In Progress', 'Done']) {
    await isolated.getByRole('button', { name: `删除列${title}`, exact: true }).click()
    await isolated.getByRole('button', { name: '确认删除列', exact: true }).click()
  }
  await isolated.reload()
  await ready(isolated)
  await expectShape(isolated, [])
  await isolated.getByRole('button', { name: '新增列', exact: true }).click()
  await isolated.getByLabel('列名称').fill('Restart')
  await isolated.getByRole('button', { name: '创建列', exact: true }).click()
  await expectShape(isolated, [[]])
  pass('deleting every column persists an empty board and permits adding a new column')
  await isolated.close()
  pass('different rooms retain independent task state')
  await p.reload()
  await ready(p)
  await expectShape(p, expected)
  pass('refresh retains shared card positions')
  await q.getByRole('button', { name: '编辑整理测试场景', exact: true }).click()
  await fillCard(q, { description: '覆盖新增、编辑、删除与多人同步', assignee: '吴凌云', dueDate: '2026-12-01' })
  await q.getByRole('button', { name: '保存修改', exact: true }).click()
  await until(async () => (await cardOn(p, '整理测试场景').innerText()).includes('吴凌云'), 'persistent card fields sync')
  await viewer.goto(url)
  await ready(viewer)
  await expectShape(viewer, expected)
  assert.equal(await viewer.locator('.drag-handle:disabled').count(), 3)
  assert.equal(await viewer.locator('.add-card:disabled').count(), 3)
  assert.equal(await viewer.locator('.edit-card:disabled').count(), 3)
  assert.equal(await viewer.locator('.delete-card:disabled').count(), 3)
  assert.equal(await viewer.getByRole('button', { name: '新增列', exact: true }).isDisabled(), true)
  assert.equal(await viewer.getByRole('button', { name: '重命名列To Do', exact: true }).isDisabled(), true)
  pass('viewer receives synchronized board with editing controls disabled')

  await viewer.bringToFront()
  const viewerHandle = await cardOn(viewer, '确认看板验收标准').locator('.drag-handle').boundingBox()
  const viewerTarget = await viewer.locator('.cards').first().boundingBox()
  assert.ok(viewerHandle && viewerTarget, 'viewer card handle and destination are visible')
  await viewer.mouse.move(viewerHandle.x + viewerHandle.width / 2, viewerHandle.y + viewerHandle.height / 2)
  await viewer.mouse.down()
  await viewer.mouse.move(viewerTarget.x + viewerTarget.width / 2, viewerTarget.y + viewerTarget.height / 2, { steps: 18 })
  await viewer.mouse.up()
  assert.deepEqual(await shape(viewer), expected)
  await viewer.reload()
  await ready(viewer)
  await expectShape(viewer, expected)
  assert.deepEqual(await shape(p), expected)
  assert.deepEqual(await shape(q), expected)
  await viewer.screenshot({ path: fileURLToPath(new URL('viewer-board.png', output)), fullPage: true })

  await drag(q, '确认看板验收标准', 0)
  const movedByEditor = [['确认看板验收标准'], [], expected[2]]
  await expectShape(p, movedByEditor)
  await expectShape(viewer, movedByEditor)
  await drag(q, '确认看板验收标准', 1)
  await expectShape(p, expected)
  await expectShape(q, expected)
  await expectShape(viewer, expected)
  pass('viewer drag leaves the shared board unchanged and editor drag still synchronizes')
  await viewerContext.close()
  await p.screenshot({ path: fileURLToPath(new URL('desktop.png', output)), fullPage: true })
  await p.setViewportSize({ width: 375, height: 812 })
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  await p.screenshot({ path: fileURLToPath(new URL('mobile.png', output)), fullPage: true })
  await p.getByRole('button', { name: '编辑整理测试场景', exact: true }).click()
  await fillCard(p, { title: '未提交的移动端草稿' })
  assert.equal(await p.getByRole('dialog').evaluate(el => el.scrollWidth <= el.clientWidth), true)
  await p.screenshot({ path: fileURLToPath(new URL('card-edit-mobile.png', output)), fullPage: true })
  pass('375px layout has no horizontal overflow')

  await until(async () => JSON.stringify(await storedShape()) === JSON.stringify(expected), 'SQLite persistence')
  await stop(server)
  await until(async () => await p.locator('.drag-handle:disabled').count() === 3, 'disabled editing after disconnect')
  assert.equal(await p.locator('.add-card:disabled').count(), 3)
  assert.equal(await p.getByRole('button', { name: '保存修改', exact: true }).isDisabled(), true)
  server = start(serverRoot, ['index.cjs'], { PORT: '1236', VIRTUAL_PEER_PORT: '11236', SQLITE_DB: database })
  await Promise.all([ready(p), ready(q)])
  await expectShape(p, expected)
  await expectShape(q, expected)
  assert.equal(await p.getByRole('dialog').locator('[name="title"]').inputValue(), '未提交的移动端草稿')
  assert.equal(await p.getByRole('button', { name: '保存修改', exact: true }).isEnabled(), true)
  await p.getByRole('button', { name: '取消', exact: true }).click()
  pass('server disconnect disables editing and reconnect restores synchronized state')
  await a.close()
  await b.close()
  // Restart once more without any old client that could upload its memory state.
  await stop(server)
  server = start(serverRoot, ['index.cjs'], { PORT: '1236', VIRTUAL_PEER_PORT: '11236', SQLITE_DB: database })
  await until(async () => (await fetch('http://127.0.0.1:1236')).ok, 'SQLite recovery service')
  const fresh = await contextFor(ownerToken)
  const restored = await fresh.newPage()
  restored.on('pageerror', error => errors.push(error.message))
  await restored.goto(url)
  await ready(restored)
  await expectShape(restored, expected)
  assert.match(await cardOn(restored, '整理测试场景').innerText(), /覆盖新增、编辑、删除与多人同步/)
  assert.match(await cardOn(restored, '整理测试场景').innerText(), /吴凌云/)
  assert.match(await cardOn(restored, '整理测试场景').innerText(), /2026-12-01/)
  pass('created and edited card details persist after restart; deleted cards stay deleted')
  pass('new session after server restart restores SQLite data')
  await restored.goto(`${origin}/workspace/${docRoom}`)
  await ready(restored)
  assert.equal(await restored.locator('.tiptap').evaluate(el => el.editor.getText()), content)
  pass('document content also survives server restart without old clients')
  const revoked = await okApi('/auth/login', null, { username, password })
  await okApi('/auth/logout', revoked.token, {})
  assert.equal((await api('/users/me', revoked.token)).status, 401)
  pass('logout revokes the token on the backend')
  assert.deepEqual(errors, [])
  pass('no browser JavaScript errors')
} catch (error) {
  results.push({ name: error.message, status: 'FAIL' })
  console.error(error, '\nService output:\n', logs)
  let index = 0
  for (const context of browser?.contexts() ?? []) {
    for (const page of context.pages()) {
      console.error('Failure page:', page.url(), await page.locator('body').innerText().catch(() => 'unavailable'))
      await page.screenshot({ path: fileURLToPath(new URL(`failure-${index++}.png`, output)), fullPage: true }).catch(() => {})
    }
  }
  process.exitCode = 1
} finally {
  await browser?.close()
  await stop(frontend)
  await stop(server)
  await writeFile(new URL('kanban.json', output), JSON.stringify({
    date: startedAt, baseCommit: version(), workingTree: true,
    environment: { node: process.version, platform: process.platform, browser: browser?.version(), backend },
    results, errors,
  }, null, 2))
}
