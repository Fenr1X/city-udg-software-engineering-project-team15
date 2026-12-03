// Two real provider calls using synthetic content in a dedicated verification document.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from '../code/frontend/node_modules/playwright/index.mjs'
import { authenticateContext } from '../code/frontend/tests/browser-session.mjs'

if (!process.argv.includes('--real-api')) {
  console.error('Use --real-api to run two real model requests on the local stack.')
  process.exit(1)
}
const local = new URL('../.local-run/', import.meta.url)
const stamp = new Date().toISOString().replace(/[:.]/g, '-')
const output = new URL(`../docs/05-evaluation/evidence/2026-11-30-llm-startup/${stamp}/`, import.meta.url)
await mkdir(output, { recursive: true })
const origin = 'http://127.0.0.1:5173'
const results = [], pageErrors = []
const report = { startedAt: new Date().toISOString(), origin, results, pageErrors,
  scope: 'Local remembered-startup and empty-document instruction smoke check; synthetic data only, not model quality evaluation.' }
let browser, calls = 0
const pass = name => { results.push({ name, status: 'PASS' }); console.log(`PASS ${name}`) }
async function api(path, token, body) {
  const response = await fetch(`http://127.0.0.1:8080/api${path}`, {
    method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(10000),
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  const result = await response.json()
  assert.equal(result.code, 0, `API ${path} failed (${response.status}): ${result.message}`)
  return result.data
}
async function until(check, label, timeout = 15000) {
  const end = Date.now() + timeout
  while (Date.now() < end) {
    if (await check()) return
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  throw new Error(`Timed out: ${label}`)
}
const text = page => page.locator('.tiptap').evaluate(el => el.editor.getText())
const normalize = value => value.replace(/\s+/g, ' ').trim()
const ready = page => page.getByRole('status').filter({ hasText: '已同步' }).waitFor()
const panel = page => page.getByRole('region', { name: 'AI 预览', exact: true })
try {
  const settings = JSON.parse(await readFile(new URL('startup-settings.json', local), 'utf8'))
  assert.deepEqual(settings, { useCodexApi: true })
  pass('local startup preference remembers only the API opt-in')
  const accounts = JSON.parse(await readFile(new URL('presentation-demo.json', local), 'utf8'))
  const ownerToken = (await api('/auth/login', null, accounts.owner)).token
  const editorToken = (await api('/auth/login', null, accounts.editor)).token
  const editorId = (await api('/users/me', editorToken)).id
  pass('existing accounts still authenticate after service restart')
  const docId = (await api('/docs', ownerToken, { title: 'LLM 重启验证 · 合成内容', docType: 'doc' })).docId
  await api(`/docs/${docId}/members`, ownerToken, { userId: editorId, role: 'editor' })
  await writeFile(new URL('llm-startup-demo.json', local), JSON.stringify({ docId }, null, 2) + '\n')
  browser = await chromium.launch({ channel: 'msedge', headless: true })
  report.browser = browser.version()
  const pages = []
  for (const [account, token] of [[accounts.owner, ownerToken], [accounts.editor, editorToken]]) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
    await authenticateContext(context, origin, token, account.username)
    const page = await context.newPage()
    page.on('pageerror', error => pageErrors.push(error.message))
    pages.push(page)
  }
  const [p, q] = pages
  await Promise.all(pages.map(page => page.goto(`${origin}/workspace/${docId}`)))
  await Promise.all(pages.map(ready))
  assert.equal(await text(p), '')
  const instruction = '帮我生成一个模拟的 sprint 会议日志。只输出三行简短中文，明确标注“模拟示例”，不要使用真实姓名。'
  await p.getByRole('button', { name: 'AI 指令', exact: true }).click()
  assert.equal(await panel(p).getByRole('alert').count(), 0)
  await panel(p).getByLabel('指令', { exact: true }).fill(instruction)
  const started = Date.now()
  let firstDeltaAt
  calls++
  await panel(p).getByRole('button', { name: '开始生成', exact: true }).click()
  await until(async () => {
    if (await panel(p).getByRole('alert').count()) throw new Error(`AI preview: ${await panel(p).getByRole('alert').innerText()}`)
    if (!firstDeltaAt && await panel(p).getByLabel('生成结果', { exact: true }).count()) firstDeltaAt = Date.now()
    return panel(p).getByRole('button', { name: '追加到文末', exact: true }).isEnabled()
  }, 'real streaming instruction on empty document', 125000)
  const preview = await panel(p).getByLabel('生成结果', { exact: true }).innerText()
  assert.ok(preview.trim())
  report.preview = { text: preview, elapsedMs: Date.now() - started, firstVisibleDeltaMs: firstDeltaAt - started }
  assert.equal(await text(p), '')
  assert.equal(await text(q), '')
  await p.screenshot({ path: fileURLToPath(new URL('empty-document-preview.png', output)), fullPage: true })
  await panel(p).getByRole('button', { name: '取消', exact: true }).click()
  assert.equal(await text(p), '')
  pass('real streaming generation works on an empty document; preview and cancellation do not write content')

  await p.getByRole('button', { name: 'AI 指令', exact: true }).click()
  await panel(p).getByLabel('指令', { exact: true }).fill(instruction)
  const peerResponse = p.waitForResponse(response => response.url().includes('/virtual-peer') && response.request().method() === 'POST', { timeout: 125000 })
  calls++
  const directStarted = Date.now()
  await panel(p).getByRole('button', { name: 'AI 直接写入', exact: true }).click()
  const response = await peerResponse
  const body = await response.json()
  assert.equal(response.status(), 200, `AI direct write: ${body.message || response.status()}`)
  assert.ok(body.generated?.trim())
  report.directWrite = { text: body.generated, elapsedMs: Date.now() - directStarted }
  await until(async () => normalize(await text(q)).includes(normalize(body.generated)), 'direct write synchronizes')
  await p.reload(); await ready(p)
  assert.ok(normalize(await text(p)).includes(normalize(body.generated)))
  await p.screenshot({ path: fileURLToPath(new URL('empty-document-direct-write.png', output)), fullPage: true })
  pass('real AI direct write fills an empty document, reaches the collaborator and survives reload')
  assert.deepEqual(pageErrors, [])
  pass('no uncaught browser errors')
  report.status = 'PASS'
} catch (error) {
  report.status = 'FAIL'
  report.failure = error.message
  console.error(error.message)
  process.exitCode = 1
} finally {
  report.realModelRequestsAttempted = calls
  report.finishedAt = new Date().toISOString()
  await browser?.close()
  await writeFile(new URL('checks.json', output), JSON.stringify(report, null, 2) + '\n')
  console.log(`Evidence: ${fileURLToPath(output)}`)
}
