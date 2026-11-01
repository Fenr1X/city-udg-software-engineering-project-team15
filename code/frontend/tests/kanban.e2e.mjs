import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import * as Y from 'yjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const serverRoot = fileURLToPath(new URL('../../collab-server/', import.meta.url))
const output = new URL('../test-results/', import.meta.url)
await mkdir(output, { recursive: true })
const database = fileURLToPath(new URL(`board-${Date.now()}.sqlite`, output))
const { Database, OPEN_READONLY } = createRequire(`${serverRoot}/package.json`)('sqlite3')
const room = `f-check-${Date.now()}`
const url = `http://127.0.0.1:5175/board/${room}`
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
async function drag(page, title, columnIndex, beforeIndex = null, dropInColumnBody = false) {
  await page.bringToFront()
  await until(() => page.locator('.cards > li').evaluateAll(items => items.every(item => !item.animated && item.getAnimations().length === 0)), 'drag animation finished')
  const source = page.locator('li[data-card-id]').filter({ has: page.getByRole('heading', { name: title, exact: true }) })
  const handle = await source.locator('.drag-handle').boundingBox()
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
  const box = await dropTarget.boundingBox()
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
  server = start(serverRoot, ['index.cjs'], { PORT: '1235', SQLITE_DB: database })
  frontend = start(root, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5175', '--strictPort'], { VITE_COLLAB_URL: 'ws://127.0.0.1:1235' })
  await until(async () => (await fetch('http://127.0.0.1:1235')).ok, 'WebSocket service')
  await until(async () => (await fetch(url)).ok, 'frontend')
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chromium'), headless: true })
  const a = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
  const b = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
  const p = await a.newPage()
  const q = await b.newPage()
  for (const page of [p, q]) page.on('pageerror', error => errors.push(error.message))
  await Promise.all([p.goto(url), q.goto(url)])
  await Promise.all([ready(p), ready(q)])
  const initial = [['确认看板验收标准', '整理测试场景'], ['检查卡片样式'], []]
  await expectShape(p, initial)
  await expectShape(q, initial)
  pass('simultaneous first visits create three columns and three cards')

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
  await isolated.goto(`${url}-other`)
  await ready(isolated)
  await expectShape(isolated, initial)
  await isolated.close()
  pass('different rooms retain independent task state')
  await p.reload()
  await ready(p)
  await expectShape(p, expected)
  pass('refresh retains shared card positions')
  await p.screenshot({ path: fileURLToPath(new URL('desktop.png', output)), fullPage: true })
  await p.setViewportSize({ width: 375, height: 812 })
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  await p.screenshot({ path: fileURLToPath(new URL('mobile.png', output)), fullPage: true })
  pass('375px layout has no horizontal overflow')

  await until(async () => JSON.stringify(await storedShape()) === JSON.stringify(expected), 'SQLite persistence')
  await stop(server)
  await until(async () => await p.locator('.drag-handle:disabled').count() === 3, 'disabled editing after disconnect')
  server = start(serverRoot, ['index.cjs'], { PORT: '1235', SQLITE_DB: database })
  await Promise.all([ready(p), ready(q)])
  await expectShape(p, expected)
  await expectShape(q, expected)
  pass('server disconnect disables editing and reconnect restores synchronized state')
  await a.close()
  await b.close()
  // Restart once more without any old client that could upload its memory state.
  await stop(server)
  server = start(serverRoot, ['index.cjs'], { PORT: '1235', SQLITE_DB: database })
  await until(async () => (await fetch('http://127.0.0.1:1235')).ok, 'SQLite recovery service')
  const fresh = await browser.newContext()
  const restored = await fresh.newPage()
  restored.on('pageerror', error => errors.push(error.message))
  await restored.goto(url)
  await ready(restored)
  await expectShape(restored, expected)
  pass('new session after server restart restores SQLite data')
  assert.deepEqual(errors, [])
  pass('no browser JavaScript errors')
} catch (error) {
  results.push({ name: error.message, status: 'FAIL' })
  console.error(error, '\nService output:\n', logs)
  process.exitCode = 1
} finally {
  await browser?.close()
  await stop(frontend)
  await stop(server)
  await writeFile(new URL('kanban.json', output), JSON.stringify({ results, errors }, null, 2))
}
