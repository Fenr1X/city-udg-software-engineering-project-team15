import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { account, backend, harness, ok, report, until, version } from './collab-harness.mjs'

const origin = 'http://127.0.0.1:5178'
const clients = 6, rounds = 3, warmup = 10, operations = 200, timeout = 5000
const args = process.argv.slice(2)
assert.ok(args.length === 0 || (args.length === 1 && args[0] === '--concurrency-only'),
  'Usage: node tests/member-f-browser.e2e.mjs [--concurrency-only]')
const concurrencyOnly = args.length === 1
const sessionCount = concurrencyOnly ? 2 : clients
const card = 'F 协同测试卡'
const result = {
  date: new Date().toISOString(), baseCommit: version(), workingTree: true,
  backend, node: process.version, platform: process.platform,
  protocol: concurrencyOnly ? { clients: sessionCount } : { clients, rounds, warmup, operations, timeout,
    clock: 'Controller performance.now() from browser input dispatch to all other visible replicas',
    percentile: 'nearest rank', transport: 'single host, isolated browser contexts, loopback' },
  concurrency: {}, samples: [], rounds: [], errors: [], convergence: {},
}
let collab, vite, browser, viteLog = ''
const pages = []
const ready = page => page.getByRole('status').filter({ hasText: '已同步' }).waitFor()
const editor = page => page.locator('.tiptap')
const text = page => editor(page).evaluate(el => {
  const copy = el.cloneNode(true)
  copy.querySelectorAll('.collaboration-carets__caret').forEach(caret => caret.remove())
  return copy.textContent
})
const handle = page => page.locator('li[data-card-id]').filter({
  has: page.getByRole('heading', { name: card, exact: true }),
}).locator('.drag-handle')
const cardColumns = page => page.evaluate(() =>
  Array.from(document.querySelectorAll('.cards > li[data-card-id]'), item => item.parentElement.dataset.columnId))
const all = async (views, check) => (await Promise.all(views.map(check))).every(Boolean)
const percentile = (sorted, fraction) => sorted[Math.ceil(sorted.length * fraction) - 1]

async function open(view, id) {
  await view.goto(origin + '/workspace/' + id)
  await ready(view)
}

async function prepareInput(view) {
  await editor(view).focus()
  await view.keyboard.press('ControlOrMeta+End')
}

async function prepareDrag(view, column) {
  await view.bringToFront()
  const target = view.locator('.cards[data-column-id="' + column + '"]')
  await target.scrollIntoViewIfNeeded()
  const from = await handle(view).boundingBox()
  const to = await target.boundingBox()
  assert.ok(from && to, 'handle and target have bounding boxes')
  const start = { x: from.x + from.width / 2, y: from.y + from.height / 2 }
  const end = { x: to.x + to.width / 2, y: to.y + to.height / 2 }
  const { width, height } = view.viewportSize()
  for (const point of [start, end]) assert.ok(point.x >= 0 && point.x < width && point.y >= 0 && point.y < height)
  return async () => {
    await view.mouse.move(start.x, start.y)
    await view.mouse.down()
    try {
      await view.mouse.move(start.x + 12, start.y + 12, { steps: 5 })
      await view.mouse.move(end.x, end.y, { steps: 18 })
      await target.locator('li[data-card-id]').first().waitFor({ timeout })
    } finally { await view.mouse.up() }
  }
}

async function sameRound(actions) {
  const dispatch = []
  await Promise.all(actions.map(action => {
    dispatch.push(performance.now())
    return action()
  }))
  return dispatch[1] - dispatch[0]
}

async function measure(kind, prepare) {
  for (let round = 1; round <= rounds; round++) {
    const latencies = []
    try {
      for (let i = -warmup; i < operations; i++) {
        const writer = (i + warmup) % clients
        const { act, seen } = await prepare(pages[writer], round, i)
        const peers = pages.filter((_, index) => index !== writer)
        const start = performance.now()
        let status = 'PASS'
        try {
          await act()
          await until(() => all(peers, seen), kind + ' visible in all receiving sessions', Math.max(1, timeout - (performance.now() - start)))
          assert.ok(performance.now() - start <= timeout, 'operation exceeded time budget')
        } catch (error) {
          status = /timeout|timed out|time budget/i.test(error.message) ? 'TIMEOUT' : 'FAIL'
          throw error
        } finally {
          const ms = performance.now() - start
          result.samples.push({ kind, round, i, writer, warmup: i < 0, ms, status })
          if (i >= 0 && status === 'PASS') latencies.push(ms)
        }
      }
    } finally {
      latencies.sort((a, b) => a - b)
      const stats = { kind, round, n: latencies.length, p50: percentile(latencies, .5),
        p95: percentile(latencies, .95), max: latencies.at(-1) }
      result.rounds.push(stats)
      console.log(JSON.stringify(stats))
    }
  }
}

async function measurePerformance(doc, board, winner) {
  await Promise.all(pages.slice(2).map(page => open(page, doc)))
  const markers = []
  await measure('typing', async (page, round, index) => {
    await prepareInput(page)
    const tag = '[T' + round + ':' + index + ']'
    markers.push(tag)
    return { act: () => page.keyboard.insertText(tag), seen: async peer => (await text(peer)).includes(tag) }
  })
  const finalText = await text(pages[0])
  assert.ok(markers.every(tag => finalText.split(tag).length === 2))
  assert.ok(await all(pages, async page => (await text(page)) === finalText), 'document content converged')
  result.convergence.doc = true

  await Promise.all(pages.map(page => open(page, board)))
  let column = winner
  await measure('drag', async page => {
    const target = column === 'todo' ? 'in-progress' : 'todo'
    const act = await prepareDrag(page, target)
    column = target
    return { act, seen: async peer => (await cardColumns(peer)).join() === target }
  })
  assert.ok(await all(pages, async page => (await cardColumns(page)).join() === column), 'board position converged')
  result.convergence.board = true
  assert.equal(result.samples.filter(sample => !sample.warmup).length, 1200)
  assert.ok(result.rounds.every(round => round.n === operations && round.p95 < 500))
}

try {
  assert.equal((await fetch(backend + '/api/users/me')).status, 401, 'start the local backend first')
  collab = await harness(1238)
  const frontend = fileURLToPath(new URL('../', import.meta.url))
  vite = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5178', '--strictPort'],
    { cwd: frontend, windowsHide: true, env: { ...process.env, BACKEND_URL: backend, VITE_COLLAB_URL: 'ws://127.0.0.1:1238' } })
  vite.on('error', error => { viteLog += error.message })
  for (const pipe of [vite.stdout, vite.stderr]) pipe.on('data', data => { viteLog = (viteLog + data).slice(-4000) })
  await until(async () => (await fetch(origin).catch(() => null))?.ok, 'frontend ready')
  const users = await Promise.all(Array.from({ length: sessionCount }, (_, index) => account('f' + index)))
  const [owner] = users
  const board = (await ok('/docs', owner.token, { title: 'F Board evaluation', docType: 'board' })).docId
  const doc = (await ok('/docs', owner.token, { title: 'F Document evaluation', docType: 'doc' })).docId
  for (const id of [board, doc]) {
    for (const user of users.slice(1)) await ok('/docs/' + id + '/members', owner.token, { userId: user.id, role: 'editor' })
  }
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chromium'), headless: true })
  result.browser = browser.version()
  for (const user of users) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, storageState: {
      cookies: [], origins: [{ origin, localStorage: [
        { name: 'AUTH_TOKEN', value: user.token }, { name: 'AUTH_USER_ID', value: user.username },
      ] }],
    } })
    const page = await context.newPage()
    page.on('pageerror', error => result.errors.push(error.message))
    pages.push(page)
  }
  const pair = pages.slice(0, 2)
  await Promise.all(pair.map(page => open(page, board)))
  await pair[0].getByRole('button', { name: '在In Progress新增卡片', exact: true }).click()
  await pair[0].locator('input[name="title"]').fill(card)
  await pair[0].getByRole('button', { name: '创建卡片', exact: true }).click()
  await until(() => all(pair, async page => (await cardColumns(page)).join() === 'in-progress'), 'same initial card')
  await Promise.all(pair.map(page => page.getByLabel('移动' + card, { exact: true }).click()))
  const targets = ['todo', 'done']
  const boardGap = await sameRound(pair.map((page, index) => () =>
    page.getByLabel('将' + card + '移动到列', { exact: true }).selectOption(targets[index])))
  let winner
  await until(async () => {
    const [a, b] = await Promise.all(pair.map(cardColumns))
    winner = a.join()
    return targets.includes(winner) && b.join() === winner
  }, 'one visible card in the same destination')
  await Promise.all(pair.map(page => page.reload()))
  await Promise.all(pair.map(ready))
  for (const page of pair) assert.deepEqual(await cardColumns(page), [winner])
  result.concurrency.board = { parallelDispatchGapMs: boardGap, winner, unique: true, equalAfterRefresh: true }

  await Promise.all(pair.map(page => open(page, doc)))
  await Promise.all(pair.map(prepareInput))
  const tags = ['[F02-Owner]', '[F02-Editor]']
  const docGap = await sameRound(pair.map((page, index) => () => page.keyboard.insertText(tags[index])))
  const containsBoth = value => tags.every(tag => (value.split(tag).length - 1) === 1)
  await until(() => all(pair, async page => containsBoth(await text(page))), 'both input markers visible')
  const merged = await text(pair[0])
  assert.equal(await text(pair[1]), merged)
  await Promise.all(pair.map(page => page.reload()))
  await Promise.all(pair.map(ready))
  for (const page of pair) assert.equal(await text(page), merged)
  result.concurrency.doc = { parallelDispatchGapMs: docGap, merged, equalAfterRefresh: true }

  if (!concurrencyOnly) await measurePerformance(doc, board, winner)
  assert.deepEqual(result.errors, [])
  console.log('PASS: same-card and same-document changes converge across both sessions after refresh')
} catch (error) {
  result.errors.push(error.message)
  console.error(error.message, viteLog)
} finally {
  await browser?.close()
  if (vite && vite.exitCode === null && vite.pid) {
    const stopped = once(vite, 'exit')
    vite.kill()
    await stopped
  }
  await collab?.close()
  await report(concurrencyOnly ? 'member-f-browser-concurrency.json' : 'member-f-browser-replay.json', result)
  if (result.errors.length) process.exitCode = 1
}
