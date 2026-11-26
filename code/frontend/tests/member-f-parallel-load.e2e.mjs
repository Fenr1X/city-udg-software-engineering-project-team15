import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { account, backend, harness, ok, report, until, version } from './collab-harness.mjs'

const args = process.argv.slice(2)
assert.ok(args.length === 0 || (args.length === 1 && args[0] === '--smoke'),
  'Usage: node tests/member-f-parallel-load.e2e.mjs [--smoke]')
const smoke = args.length === 1
const writers = 5
const sessions = writers + 1
const rounds = smoke ? 1 : 3
const warmupWaves = smoke ? 0 : 2
const measuredWaves = smoke ? 2 : 40
const timeoutMs = 5000
const targetP95Ms = 500
const origin = 'http://127.0.0.1:5179'
const collabPort = 1239
const viewport = { width: 1440, height: 1650 }
const cards = Array.from({ length: writers }, (_, i) => `F 并发卡片 ${i + 1}`)
const result = {
  date: new Date().toISOString(), baseCommit: version(), workingTree: true,
  node: process.version, platform: process.platform, smoke,
  protocol: { sessions, writers, rounds, warmupWaves, measuredWaves, timeoutMs, targetP95Ms, viewport,
    start: { typing: 'controller dispatches insertText', drag: 'controller dispatches mouseup after all five pointers reach their destinations' },
    end: 'controller first observes the operation in all five receiving browser sessions',
    percentile: 'nearest rank', transport: 'one host, isolated browser contexts, loopback' },
  samples: [], waves: [], rounds: [], summary: {}, convergence: {}, errors: [],
}
const pages = []
const editor = page => page.locator('.tiptap')
const ready = page => page.getByRole('status').filter({ hasText: '已同步' }).waitFor({ timeout: 12000 })
let browser, collab, vite, viteLog = ''

function stats(samples) {
  const sorted = samples.filter(sample => sample.status === 'PASS').map(sample => sample.ms).sort((a, b) => a - b)
  const percentile = fraction => sorted[Math.ceil(sorted.length * fraction) - 1] ?? null
  return { valid: sorted.length, timeout: samples.filter(sample => sample.status === 'TIMEOUT').length,
    fail: samples.filter(sample => sample.status === 'FAIL').length,
    p50: percentile(.5), p95: percentile(.95), max: sorted.at(-1) ?? null }
}

async function openAll(id) {
  await Promise.all(pages.map(async page => {
    await page.goto(`${origin}/workspace/${id}`)
    await ready(page)
  }))
}

async function reloadAll() {
  await Promise.all(pages.map(async page => {
    await page.reload()
    await ready(page)
  }))
}

const readText = page => editor(page).evaluate(el => {
  const copy = el.cloneNode(true)
  copy.querySelectorAll('.collaboration-carets__caret').forEach(caret => caret.remove())
  return copy.textContent
})
const readBoard = page => page.evaluate(() =>
  Array.from(document.querySelectorAll('.cards[data-column-id]'), column => [column.dataset.columnId,
    Array.from(column.querySelectorAll('li[data-card-id] h3'), heading => heading.textContent.trim())]))
const at = (state, column, title) => state.some(([id, titles]) => id === column && titles.includes(title))
const unique = (state, title) => state.flatMap(([, titles]) => titles).filter(value => value === title).length === 1
const matchAll = (states, expected) => states.every(state => JSON.stringify(state) === JSON.stringify(expected))

async function releaseDrag(page, title, destination) {
  const card = page.locator('li[data-card-id]').filter({ has: page.getByRole('heading', { name: title, exact: true }) })
  const target = page.locator(`.cards[data-column-id="${destination}"]`)
  const handle = card.locator('.drag-handle')
  await handle.scrollIntoViewIfNeeded()
  const from = await handle.boundingBox()
  const to = await target.boundingBox()
  assert.ok(from && to, `drag endpoints for ${title}`)
  const x = from.x + from.width / 2, y = from.y + from.height / 2
  const { width, height } = page.viewportSize()
  const top = Math.max(to.y, 0), bottom = Math.min(to.y + to.height, height)
  assert.ok(top < bottom, `drop region visible for ${title}`)
  const tx = to.x + to.width / 2, ty = (top + bottom) / 2
  assert.ok(x >= 0 && x < width && tx >= 0 && tx < width && y >= 0 && y < height && ty >= 0 && ty < height,
    `drag endpoints outside viewport for ${title}: (${x}, ${y}) to (${tx}, ${ty}), viewport ${width}×${height}`)
  await page.mouse.move(x, y)
  await page.mouse.down()
  try {
    await page.mouse.move(x + 12, y + 12, { steps: 5 })
    await page.mouse.move(tx, ty, { steps: 18 })
    await target.getByRole('heading', { name: title, exact: true }).first().waitFor({ timeout: 2500 })
  } catch (error) {
    await page.mouse.up()
    throw error
  }
  return () => page.mouse.up()
}

async function measureWave(kind, round, wave, operations, read) {
  const pending = operations.map((operation, writer) => ({
    kind, round, wave, writer, key: operation.key, warmup: wave < 0, status: 'TIMEOUT', ms: null,
  }))
  const waveStart = performance.now()
  const sends = operations.map((operation, writer) => {
    const sample = pending[writer]
    sample.dispatchOffsetMs = performance.now() - waveStart
    return operation.send().catch(error => {
      sample.status = 'FAIL'
      result.errors.push(`${kind} wave ${wave}, writer ${writer}: ${error.message}`)
    })
  })
  const dispatchGapMs = pending.at(-1).dispatchOffsetMs - pending[0].dispatchOffsetMs
  try {
    await until(async () => {
      const states = await Promise.all(pages.map(read))
      const observedAt = performance.now() - waveStart
      pending.forEach((sample, writer) => {
        const elapsed = observedAt - sample.dispatchOffsetMs
        if (sample.status === 'TIMEOUT' && elapsed <= timeoutMs &&
            states.every((state, peer) => peer === writer || operations[writer].seen(state))) {
          sample.status = 'PASS'
          sample.ms = elapsed
        }
      })
      return pending.every(sample => sample.status !== 'TIMEOUT')
    }, `${kind} round ${round} wave ${wave}: five operations visible to their peers`, timeoutMs)
  } finally {
    await Promise.all(sends)
    result.samples.push(...pending)
    result.waves.push({ kind, round, wave, warmup: wave < 0, writers: operations.length, dispatchGapMs })
  }
  assert.ok(pending.every(sample => sample.status === 'PASS'), `${kind} round ${round} wave ${wave} failed`)
}

async function measure(kind, prepare, read) {
  for (let round = 1; round <= rounds; round++) {
    const start = result.samples.length
    try {
      for (let wave = -warmupWaves; wave < measuredWaves; wave++) {
        const operations = await prepare(round, wave)
        assert.equal(operations.length, writers)
        await measureWave(kind, round, wave, operations, read)
      }
    } finally {
      const row = { kind, round, ...stats(result.samples.slice(start).filter(sample => !sample.warmup)) }
      result.rounds.push(row)
      console.log(JSON.stringify(row))
    }
  }
}

async function typeInParallel(doc) {
  await openAll(doc)
  const markers = []
  await measure('typing', (round, wave) => Promise.all(pages.slice(0, writers).map(async (page, i) => {
    await editor(page).focus()
    await page.keyboard.press('ControlOrMeta+End')
    const key = `[F${round}:${wave}:${i}]`
    markers.push(key)
    return { key, send: () => page.keyboard.insertText(key), seen: value => value.includes(key) }
  })), readText)
  const states = await Promise.all(pages.map(readText))
  assert.ok(markers.every(key => states[0].split(key).length === 2), 'each document marker is present exactly once')
  assert.ok(matchAll(states, states[0]), 'all six document views agree')
  await reloadAll()
  assert.ok(matchAll(await Promise.all(pages.map(readText)), states[0]), 'document views agree after refresh')
  result.convergence.doc = { sessions, uniqueMarkers: markers.length, equalAfterRefresh: true }
}

async function dragInParallel(board) {
  await openAll(board)
  const owner = pages[0]
  let column = 'todo'
  for (const title of cards) {
    await owner.getByRole('button', { name: '在To Do新增卡片', exact: true }).click()
    await owner.locator('input[name="title"]').fill(title)
    await owner.getByRole('button', { name: '创建卡片', exact: true }).click()
  }
  await until(async () => (await Promise.all(pages.map(readBoard))).every(state =>
    cards.every(title => unique(state, title) && at(state, column, title))), 'initial board visible in all six sessions')
  await measure('drag', async () => {
    const destination = column === 'todo' ? 'in-progress' : 'todo'
    const operations = await Promise.all(pages.slice(0, writers).map(async (page, i) => {
      const key = cards[i]
      const send = await releaseDrag(page, key, destination)
      return { key, send, seen: state => unique(state, key) && at(state, destination, key) }
    }))
    column = destination
    return operations
  }, readBoard)
  const states = await Promise.all(pages.map(readBoard))
  assert.ok(cards.every(title => unique(states[0], title) && at(states[0], column, title)))
  assert.ok(matchAll(states, states[0]), 'all six board views agree on complete order')
  await reloadAll()
  assert.ok(matchAll(await Promise.all(pages.map(readBoard)), states[0]), 'board views agree after refresh')
  result.convergence.board = { sessions, uniqueCards: cards.length, finalColumn: column, equalAfterRefresh: true }
}

try {
  const backendHost = new URL(backend)
  assert.equal(backendHost.hostname, '127.0.0.1', 'use a dedicated loopback backend')
  assert.equal((await fetch(backend + '/api/users/me')).status, 401, 'start the isolated backend first')
  collab = await harness(collabPort)
  vite = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5179', '--strictPort'], {
    cwd: fileURLToPath(new URL('../', import.meta.url)), windowsHide: true,
    env: { ...process.env, BACKEND_URL: backend, VITE_COLLAB_URL: `ws://127.0.0.1:${collabPort}` },
  })
  vite.on('error', error => { viteLog += error.message })
  for (const pipe of [vite.stdout, vite.stderr]) pipe.on('data', data => { viteLog = (viteLog + data).slice(-4000) })
  await until(async () => (await fetch(origin).catch(() => null))?.ok, 'frontend ready')
  const users = await Promise.all(Array.from({ length: sessions }, (_, i) => account(`parallel${i}`)))
  const [owner] = users
  const board = (await ok('/docs', owner.token, { title: 'F Parallel board', docType: 'board' })).docId
  const doc = (await ok('/docs', owner.token, { title: 'F Parallel document', docType: 'doc' })).docId
  for (const id of [board, doc]) {
    for (const [i, user] of users.slice(1).entries()) {
      await ok(`/docs/${id}/members`, owner.token, { userId: user.id, role: i === writers - 1 ? 'viewer' : 'editor' })
    }
  }
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chromium'), headless: true })
  result.browser = browser.version()
  for (const user of users) {
    const context = await browser.newContext({ viewport, storageState: {
      cookies: [], origins: [{ origin, localStorage: [
        { name: 'AUTH_TOKEN', value: user.token }, { name: 'AUTH_USER_ID', value: user.username },
      ] }],
    } })
    const page = await context.newPage()
    page.on('pageerror', error => result.errors.push(error.message))
    pages.push(page)
  }
  await typeInParallel(doc)
  await dragInParallel(board)
  assert.deepEqual(result.errors, [])
  for (const kind of ['typing', 'drag']) {
    const summary = stats(result.samples.filter(sample => sample.kind === kind && !sample.warmup))
    assert.equal(summary.valid, rounds * measuredWaves * writers)
    result.summary[kind] = { ...summary, underTarget: summary.p95 < targetP95Ms }
  }
  assert.ok(result.rounds.every(row => row.valid === measuredWaves * writers && row.p95 < targetP95Ms),
    'each round must meet the fixed P95 target')
  console.log('Five-writer parallel browser load passed:', JSON.stringify(result.summary))
} catch (error) {
  result.errors.push(error.message)
  console.error(error.message, viteLog)
} finally {
  await browser?.close()
  if (vite?.pid && vite.exitCode === null) {
    const exit = once(vite, 'exit'); vite.kill(); await exit
  }
  await collab?.close()
  await report(smoke ? 'member-f-parallel-load-smoke.json' : 'member-f-parallel-load.json', result)
  if (result.errors.length) process.exitCode = 1
}
