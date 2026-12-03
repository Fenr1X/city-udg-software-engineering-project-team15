// Real Spring/Hocuspocus/Vue integration; the only simulated service is the LLM.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { randomBytes } from 'node:crypto'
import { createServer } from 'node:http'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { authenticateContext } from './browser-session.mjs'
import { version } from './collab-harness.mjs'
import { checkTeamApis, checkPeerHttp } from './team-integration-checks.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const repo = fileURLToPath(new URL('../../../', import.meta.url))
const output = new URL('../test-results/', import.meta.url)
await mkdir(output, { recursive: true })
const stamp = Date.now(), backend = 'http://127.0.0.1:18082', origin = 'http://127.0.0.1:5177'
const jwt = randomBytes(48).toString('hex')
const results = [], errors = [], children = [], requests = []
const startedAt = new Date().toISOString()
let browser, p, logs = '', plan = { text: '本地模拟结果' }
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
async function until(check, label, timeout = 20000) {
  const end = Date.now() + timeout
  while (Date.now() < end) {
    try { if (await check()) return } catch {}
    await delay(80)
  }
  throw new Error(`Timed out: ${label}`)
}
function pass(name) { results.push({ name, status: 'PASS' }); console.log(`PASS ${name}`) }
function start(exe, args, cwd, env = {}) {
  const child = spawn(exe, args, { cwd, env: { ...process.env, ...env }, windowsHide: true })
  children.push(child)
  child.on('error', error => { logs += error.message })
  for (const pipe of [child.stdout, child.stderr]) pipe.on('data', data => { logs = (logs + data).slice(-10000) })
  return child
}
async function api(path, token, body, method = body ? 'POST' : 'GET') {
  const response = await fetch(`${backend}/api${path}`, { method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined })
  return { status: response.status, ...await response.json() }
}
async function ok(...args) { const r = await api(...args); assert.equal(r.code, 0, JSON.stringify(r)); return r.data }
async function account(suffix) {
  const name = `editor_${stamp}_${suffix}`
  const { token } = await ok('/auth/register', null, { username: name, password: 'Integration123!' })
  return { name, token, id: (await ok('/users/me', token)).id }
}
const ready = page => page.getByRole('status').filter({ hasText: '已同步' }).waitFor()
// Presence labels are decorations, not document text.
const content = page => page.locator('.tiptap').evaluate(el => {
  const copy = el.cloneNode(true)
  copy.querySelectorAll('.collaboration-carets__caret').forEach(node => node.remove())
  return copy.textContent
})
async function selectAll(page) {
  await page.bringToFront()
  await page.locator('.tiptap').click()
  // Tiptap focus commands finish on the next animation frame.
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  await page.keyboard.press('ControlOrMeta+a')
  await page.waitForFunction(() => !document.querySelector('.tiptap').editor.state.selection.empty)
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
}
async function append(page, value) { await page.bringToFront(); await page.locator('.tiptap').click(); await page.keyboard.press('ControlOrMeta+End'); await page.keyboard.insertText(value) }
async function launch(page, action, nextPlan) {
  plan = nextPlan
  await selectAll(page)
  await page.getByRole('button', { name: action, exact: true }).click()
}
const panel = page => page.getByRole('region', { name: 'AI 预览', exact: true })
const complete = page => until(() => panel(page).getByRole('button', { name: '追加到文末', exact: true }).isEnabled(), 'AI completed')
async function newPage(user) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
  await authenticateContext(context, origin, user.token, user.name)
  const page = await context.newPage()
  page.on('pageerror', error => errors.push(error.message))
  return page
}
const mock = createServer(async (req, res) => {
  try {
    if (req.url === '/image.png') {
      res.writeHead(200, { 'Content-Type': 'image/png' })
      res.end(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64')); return
    }
    if (req.url !== '/v1/chat/completions') { res.writeHead(404); res.end(); return }
    assert.equal(req.headers.authorization, 'Bearer local-test-only')
    let body = ''; for await (const part of req) body += part
    const request = JSON.parse(body), current = { ...plan }; requests.push(request)
    if (current.status) { res.writeHead(current.status); res.end('local simulated failure'); return }
    if (!request.stream) {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ choices: [{ message: { content: current.text } }] })); return
    }
    res.writeHead(200, { 'Content-Type': 'text/event-stream' }); res.flushHeaders()
    const pieces = current.chunks || [current.text || '本地模拟结果']
    for (const text of pieces) {
      if (res.destroyed) return
      res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}\n\n`)
      if (current.delay) await delay(current.delay)
    }
    if (current.malformed) res.write('data: {broken-json}\n\n')
    else if (!current.truncated) res.write('data: [DONE]\n\n')
    res.end()
  } catch (error) { errors.push(`mock: ${error.message}`); res.destroy() }
})

try {
  mock.listen(18765, '127.0.0.1'); await once(mock, 'listening')
  const portable = `${repo}/.local-tools/jdk-17.0.21.0.2+1/bin/java.exe`
  const java = process.env.JAVA_HOME ? `${process.env.JAVA_HOME}/bin/java` : existsSync(portable) ? portable : 'java'
  start(java, ['-Xms32m', '-Xmx192m', '-Xss256k', '-XX:+UseSerialGC', '-XX:ActiveProcessorCount=2',
    '-jar', `${repo}/code/backend/target/collab-doc-backend-0.1.0-SNAPSHOT.jar`,
    '--spring.profiles.active=standalone', '--server.port=18082', `--collab.jwt.secret=${jwt}`,
    `--spring.datasource.url=jdbc:h2:file:./test-results/editor-${stamp};MODE=MySQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH`,
    '--llm.api-key=local-test-only', '--llm.base-url=http://127.0.0.1:18765/v1', '--llm.model=local-mock'], root)
  await until(async () => (await fetch(`${backend}/api/users/me`)).status === 401, 'isolated backend', 60000)
  const owner = await account('owner'), editor = await account('editor'), viewer = await account('viewer'), outsider = await account('outside')
  const doc = (await ok('/docs', owner.token, { title: '组员 C · 编辑器与 AI 验收', docType: 'doc' })).docId
  const board = (await ok('/docs', owner.token, { title: '任务导入验收', docType: 'board' })).docId
  for (const target of [doc, board]) for (const [user, role] of [[editor, 'editor'], [viewer, 'viewer']]) {
    await ok(`/docs/${target}/members`, owner.token, { userId: user.id, role })
  }
  const payload = { docId: doc, action: 'polish', text: '需要处理的正文' }
  for (const endpoint of ['/agent/run', '/agent/stream']) {
    for (const [user, status] of [[null, 401], [viewer, 403], [outsider, 403]]) {
      assert.equal((await api(endpoint, user?.token, payload)).status, status)
    }
    for (const action of ['instruction', 'tasks']) {
      assert.equal((await api(endpoint, editor.token, { ...payload, action, instruction: '提取要点' })).status, 403)
    }
    assert.equal((await api(endpoint, owner.token, { action: 'polish', text: '无文档 ID' })).status, 400)
    assert.equal((await api(endpoint, owner.token, { ...payload, docId: board })).status, 400)
  }
  assert.equal(requests.length, 0)
  pass('both AI endpoints reject anonymous/viewer/outsider, owner-only actions, missing docId and board sources before LLM calls')
  for (const endpoint of ['/agent/run', '/agent/stream']) {
    for (const action of ['polish', 'translate', 'summarize', 'continue', 'tasks']) {
      assert.equal((await api(endpoint, owner.token, { ...payload, action, text: '' })).status, 400)
    }
    assert.equal((await api(endpoint, owner.token, { ...payload, action: 'instruction', text: '', instruction: ' ' })).status, 400)
  }
  assert.equal(requests.length, 0)
  pass('empty source remains invalid for text transforms/tasks and blank instructions never reach the model')
  await checkTeamApis({ backend, api, ok, owner, editor, viewer, outsider, doc, board, setPlan: value => { plan = value }, pass })
  for (const action of ['polish', 'translate', 'summarize', 'continue']) await ok('/agent/run', editor.token, { ...payload, action })
  for (const action of ['instruction', 'tasks']) await ok('/agent/run', owner.token, { ...payload, action, instruction: '提取要点' })
  pass('editor four actions and owner command/task actions reach local mock through real backend')
  start(process.execPath, ['index.cjs'], `${repo}/code/collab-server`, { PORT: '1237', VIRTUAL_PEER_PORT: '11237', BACKEND_URL: backend,
    SQLITE_DB: fileURLToPath(new URL(`editor-${stamp}.sqlite`, output)) })
  start(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5177', '--strictPort'], root,
    { BACKEND_URL: backend, VITE_COLLAB_URL: 'ws://127.0.0.1:1237', VIRTUAL_PEER_URL: 'http://127.0.0.1:11237' })
  await until(async () => (await fetch('http://127.0.0.1:1237')).ok, 'collaboration server')
  await until(async () => (await fetch(origin)).ok, 'frontend')
  await checkPeerHttp({ pass })
  browser = await chromium.launch({ ...(process.env.BROWSER_EXECUTABLE_PATH
    ? { executablePath: process.env.BROWSER_EXECUTABLE_PATH }
    : { channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chromium') }), headless: true })
  p = await newPage(owner); const q = await newPage(editor), v = await newPage(viewer)
  const docUrl = `${origin}/workspace/${doc}`, boardUrl = `${origin}/workspace/${board}`
  await Promise.all([p.goto(docUrl), q.goto(docUrl), v.goto(docUrl)])
  await Promise.all([ready(p), ready(q), ready(v)])
  assert.match(await p.locator('.workspace-toolbar').innerText(), new RegExp(doc))
  assert.equal(await content(p), '')
  plan = { text: '空文档的模拟会议日志。' }
  await p.getByRole('button', { name: 'AI 指令', exact: true }).click()
  assert.equal(await panel(p).getByRole('alert').count(), 0)
  await panel(p).getByLabel('指令', { exact: true }).fill('生成一份模拟会议日志')
  await panel(p).getByRole('button', { name: '开始生成', exact: true }).click(); await complete(p)
  assert.equal(await panel(p).getByLabel('生成结果', { exact: true }).innerText(), plan.text)
  assert.equal(await content(q), '')
  await panel(p).getByRole('button', { name: '取消', exact: true }).click()
  assert.equal(await content(p), '')
  pass('empty-document instruction streams a preview; cancellation leaves both documents empty')
  await p.getByRole('button', { name: 'AI 指令', exact: true }).click()
  await panel(p).getByLabel('指令', { exact: true }).fill('生成一份模拟会议日志')
  const emptyPeerResponse = p.waitForResponse(response => response.url().includes('/virtual-peer') && response.request().method() === 'POST')
  await panel(p).getByRole('button', { name: 'AI 直接写入', exact: true }).click()
  assert.equal((await emptyPeerResponse).status(), 200)
  await until(async () => (await content(q)).includes(plan.text), 'empty-document virtual peer write')
  await p.reload(); await ready(p)
  assert.match(await content(p), /空文档的模拟会议日志/)
  pass('virtual peer can generate directly into an empty document, synchronize and survive reload')
  const markdownSource = '# Sprint 会议日志（模拟）\n\n## 本轮计划\n\n- **负责人**：成员甲\n- *测试*与~~旧计划~~\n\n1. 完成登录\n2. 验证同步\n\n> 本记录是模拟示例。\n\n| 任务 | 状态 |\n| --- | --- |\n| 登录 | 完成 |\n\n```js\nconst sprint = 1\n```\n\n<script>window.aiExecuted=true</script>\n\n[不安全链接](javascript:alert(1))'
  async function checkMarkdown(page, scope = page.locator('.tiptap')) {
    await scope.locator('h1').filter({ hasText: 'Sprint 会议日志（模拟）' }).first().waitFor()
    assert.ok(await scope.locator('ul li strong').filter({ hasText: '负责人' }).count())
    assert.ok(await scope.locator('ol li').filter({ hasText: '验证同步' }).count())
    assert.ok(await scope.locator('blockquote').filter({ hasText: '模拟示例' }).count())
    assert.ok(await scope.locator('table th').filter({ hasText: '任务' }).count())
    assert.ok(await scope.locator('table td').filter({ hasText: '完成' }).count())
    assert.ok(await scope.locator('pre code').filter({ hasText: 'const sprint = 1' }).count())
    assert.equal(await scope.locator('script, a[href^="javascript:"]').count(), 0)
    assert.equal(await page.evaluate(() => window.aiExecuted), undefined)
  }
  const markdownDoc = (await ok('/docs', owner.token, { title: 'Markdown 排版回归（模拟）', docType: 'doc' })).docId
  await ok(`/docs/${markdownDoc}/members`, owner.token, { userId: editor.id, role: 'editor' })
  await Promise.all([p.goto(`${origin}/workspace/${markdownDoc}`), q.goto(`${origin}/workspace/${markdownDoc}`)])
  await Promise.all([ready(p), ready(q)])
  plan = { text: markdownSource }
  await p.getByRole('button', { name: 'AI 指令', exact: true }).click()
  await panel(p).getByLabel('指令', { exact: true }).fill('生成模拟 Markdown 会议记录')
  await panel(p).getByRole('button', { name: '开始生成', exact: true }).click(); await complete(p)
  await checkMarkdown(p, panel(p).locator('.preview'))
  assert.equal(await content(p), '')
  assert.equal(await content(q), '')
  await p.screenshot({ path: fileURLToPath(new URL('editor-markdown-preview.png', output)), fullPage: true })
  pass('AI Markdown preview renders headings, lists, bold, quotes, code and tables without writing or executing HTML')
  await panel(p).getByRole('button', { name: '替换原文', exact: true }).click()
  await checkMarkdown(q)
  assert.doesNotMatch(await content(q), /# Sprint|\*\*负责人\*\*|\| ---/)
  await p.getByRole('button', { name: '撤销', exact: true }).click()
  await until(async () => await content(q) === '', 'undo formatted AI replacement')
  await p.getByRole('button', { name: '重做', exact: true }).click(); await checkMarkdown(q)
  await p.reload(); await ready(p); await checkMarkdown(p)
  pass('confirmed Markdown replacement synchronizes, supports undo/redo and preserves formatting after reload')
  await launch(p, 'AI 指令', { text: '## 追加小节\n\n- **新增**事项' })
  await panel(p).getByLabel('指令', { exact: true }).fill('追加一个模拟小节')
  await panel(p).getByRole('button', { name: '开始生成', exact: true }).click(); await complete(p)
  await panel(p).getByRole('button', { name: '追加到文末', exact: true }).click()
  await q.locator('.tiptap h2').filter({ hasText: '追加小节' }).waitFor()
  await checkMarkdown(q)
  pass('Markdown append preserves the existing formatted document')
  await launch(p, 'AI 指令', { text: markdownSource })
  await panel(p).getByLabel('指令', { exact: true }).fill('再生成一份模拟 Markdown 会议记录')
  const markdownPeerResponse = p.waitForResponse(response => response.url().includes('/virtual-peer') && response.request().method() === 'POST')
  await panel(p).getByRole('button', { name: 'AI 直接写入', exact: true }).click()
  assert.equal((await markdownPeerResponse).status(), 200)
  await until(async () => await q.locator('.tiptap h1').count() === 2, 'formatted virtual peer write')
  await until(async () => await panel(p).count() === 0, 'formatted direct-write panel closes')
  await checkMarkdown(q)
  assert.equal(await q.locator('.tiptap table').count(), 2)
  await p.reload(); await ready(p); await checkMarkdown(p)
  assert.equal(await p.locator('.tiptap h1').count(), 2)
  await p.screenshot({ path: fileURLToPath(new URL('editor-markdown-direct-write.png', output)), fullPage: true })
  pass('virtual peer writes Markdown nodes/marks/tables that synchronize and persist without executable HTML')
  const legacyDoc = (await ok('/docs', owner.token, { title: '旧纯文本 Markdown 转换（模拟）', docType: 'doc' })).docId
  await ok(`/docs/${legacyDoc}/members`, owner.token, { userId: editor.id, role: 'editor' })
  await Promise.all([p.goto(`${origin}/workspace/${legacyDoc}`), q.goto(`${origin}/workspace/${legacyDoc}`)])
  await Promise.all([ready(p), ready(q)])
  await p.locator('.tiptap').fill(markdownSource)
  await until(async () => (await content(q)).includes('# Sprint'), 'legacy raw Markdown sync')
  await delay(600)
  await p.getByRole('button', { name: '转换 Markdown', exact: true }).click(); await checkMarkdown(q)
  assert.equal(await p.getByRole('button', { name: '转换 Markdown', exact: true }).isDisabled(), true)
  await p.getByRole('button', { name: '撤销', exact: true }).click()
  await until(async () => (await content(q)).includes('# Sprint'), 'legacy conversion undo')
  await p.getByRole('button', { name: '重做', exact: true }).click(); await checkMarkdown(q)
  await p.reload(); await ready(p); await checkMarkdown(p)
  pass('existing plain Markdown converts explicitly, synchronizes, supports undo/redo and survives reload')
  await Promise.all([p.goto(docUrl), q.goto(docUrl)])
  await Promise.all([ready(p), ready(q)])
  await p.locator('.tiptap').fill('共同编辑的需求正文。')
  await until(async () => await content(q) === '共同编辑的需求正文。', 'document synchronization')
  await selectAll(q)
  await p.locator('.collaboration-carets__label').filter({ hasText: editor.name }).waitFor()
  await p.locator('.ProseMirror-yjs-selection').waitFor()
  assert.match(await p.locator('.collaboration-carets__label').filter({ hasText: editor.name }).getAttribute('style'), /background-color/)
  assert.equal(await p.locator('.presence-user').count(), 3)
  await p.screenshot({ path: fileURLToPath(new URL('editor-collaboration.png', output)), fullPage: true })
  pass('docId, three-member presence, remote username/color/caret and selection highlight')
  assert.equal(await v.locator('.tiptap').getAttribute('contenteditable'), 'false')
  for (const name of ['润色', 'AI 指令', '生成任务']) assert.equal(await v.getByRole('button', { name, exact: true }).isDisabled(), true)
  assert.equal(await q.getByRole('button', { name: 'AI 指令', exact: true }).isDisabled(), true)
  pass('viewer editor/tools are read-only and editor cannot use owner command panel')

  await delay(600) // Separate Yjs undo capture groups.
  await append(p, '甲方新增。'); await until(async () => (await content(q)).includes('甲方新增。'), 'owner edit')
  await append(q, '乙方新增。'); await until(async () => (await content(p)).includes('乙方新增。'), 'remote edit')
  await p.locator('.tiptap').click(); await p.keyboard.press('ControlOrMeta+z')
  await until(async () => !(await content(p)).includes('甲方新增。'), 'own undo')
  assert.match(await content(p), /乙方新增。/)
  await p.keyboard.press('ControlOrMeta+Shift+z')
  await until(async () => (await content(q)).includes('甲方新增。'), 'own redo')
  pass('collaborative undo/redo removes only own operation and preserves remote edits')
  await selectAll(p); await p.keyboard.press('ControlOrMeta+b')
  await q.locator('.tiptap strong').waitFor()
  pass('formatting keyboard shortcut propagates')

  const before = await content(p)
  plan = { chunks: ['润色后的', '中文正文。'], delay: 100 }
  await selectAll(p)
  await p.getByRole('toolbar', { name: '选中文本 AI 操作' }).waitFor()
  await p.screenshot({ path: fileURLToPath(new URL('editor-selection-menu.png', output)), fullPage: true })
  await p.getByRole('button', { name: '润色选中文本', exact: true }).click()
  pass('selected text opens floating AI menu and launches polish')
  await complete(p); assert.equal(await content(p), before)
  assert.equal(await panel(p).locator('.preview').innerText(), '润色后的中文正文。')
  await panel(p).getByRole('button', { name: '取消', exact: true }).click()
  assert.equal(await content(p), before)
  pass('UTF-8 streaming preview and cancellation do not modify the document')
  await launch(p, '润色', { text: '润色确认后的正文。' }); await complete(p)
  await panel(p).getByRole('button', { name: '替换原文', exact: true }).click()
  await until(async () => await content(q) === '润色确认后的正文。', 'confirmed replacement')
  pass('explicit AI replacement syncs to collaborator')
  await launch(p, '翻译', { text: 'Texte traduit.' })
  await panel(p).getByLabel('目标语言').fill('法语')
  await panel(p).getByRole('button', { name: '开始生成', exact: true }).click(); await complete(p)
  assert.match(requests.at(-1).messages[1].content, /法语/)
  await panel(p).getByRole('button', { name: '追加到文末', exact: true }).click()
  await until(async () => (await content(q)).includes('Texte traduit.'), 'translation appended')
  pass('translation language reaches backend and explicit append preserves original')
  await launch(p, '总结', { text: '文档要点。' }); await complete(p)
  await append(q, '协作者的新修改。')
  await until(() => panel(p).getByRole('button', { name: '替换原文', exact: true }).isDisabled(), 'stale preview guard')
  assert.equal(await panel(p).getByRole('button', { name: '追加到文末', exact: true }).isEnabled(), true)
  await panel(p).getByRole('button', { name: '取消', exact: true }).click()
  pass('remote edits disable stale replacement without discarding collaborator content')
  await launch(p, '续写', { text: '<img src=x onerror=alert(1)>续写内容' }); await complete(p)
  await panel(p).getByRole('button', { name: '追加到文末', exact: true }).click()
  // ProseMirror may render a source-less image as a cursor separator.
  const contentImages = await p.locator('.tiptap img').evaluateAll(images => images
    .filter(img => !img.matches('.ProseMirror-separator[alt=""]') || img.attributes.length !== 2)
    .map(img => img.outerHTML))
  assert.deepEqual(contentImages, [])
  assert.match(await content(p), /<img src=x onerror=alert\(1\)>/)
  pass('AI output is inserted as plain text instead of executable HTML')
  await launch(p, 'AI 指令', { text: '根据指令生成的验收标准。' })
  await panel(p).getByLabel('指令', { exact: true }).fill('请整理验收标准')
  await panel(p).getByRole('button', { name: '开始生成', exact: true }).click(); await complete(p)
  assert.match(requests.at(-1).messages[1].content, /请整理验收标准/)
  await p.screenshot({ path: fileURLToPath(new URL('editor-ai-preview.png', output)), fullPage: true })
  await panel(p).getByRole('button', { name: '取消', exact: true }).click()
  pass('owner instruction panel sends instruction and previews result')

  await launch(p, 'AI 指令', { text: '虚拟协作者追加。<script>window.aiExecuted=true</script>' })
  await panel(p).getByLabel('指令', { exact: true }).fill('直接追加协同验收结果')
  const peerResponse = p.waitForResponse(response => response.url().includes('/virtual-peer') && response.request().method() === 'POST')
  await panel(p).getByRole('button', { name: 'AI 直接写入', exact: true }).click()
  assert.equal((await peerResponse).status(), 200)
  await until(async () => (await content(q)).includes('虚拟协作者追加。'), 'virtual peer sync to collaborator')
  await until(() => panel(p).count().then(count => count === 0), 'direct-write panel closes')
  assert.equal(await p.locator('.tiptap script').count(), 0)
  assert.equal(await p.evaluate(() => window.aiExecuted), undefined)
  await p.reload(); await ready(p)
  assert.match(await content(p), /<script>window.aiExecuted=true<\/script>/)
  await p.screenshot({ path: fileURLToPath(new URL('team-ai-direct-write.png', output)), fullPage: true })
  pass('owner virtual peer receives server ACK, writes plain text, syncs to collaborator and survives page refresh')
  const beforePeerFailure = await content(p)
  await launch(p, 'AI 指令', { status: 503 })
  await panel(p).getByLabel('指令', { exact: true }).fill('模拟失败')
  await panel(p).getByRole('button', { name: 'AI 直接写入', exact: true }).click()
  await panel(p).getByRole('alert').waitFor()
  assert.equal(await content(p), beforePeerFailure)
  await panel(p).getByRole('button', { name: '取消', exact: true }).click()
  pass('upstream failure in direct-write path shows error and preserves document')

  for (const [name, nextPlan, message] of [
    ['truncated upstream', { text: '不完整结果', truncated: true }, '中断'],
    ['malformed upstream', { text: '损坏结果', malformed: true }, '格式错误'],
    ['upstream failure', { status: 503 }, '503'],
  ]) {
    const saved = await content(p)
    await launch(p, '润色', nextPlan)
    await panel(p).getByRole('alert').filter({ hasText: message }).waitFor()
    assert.equal(await panel(p).getByRole('button', { name: '替换原文', exact: true }).isDisabled(), true)
    assert.equal(await content(p), saved)
    await panel(p).getByRole('button', { name: '取消', exact: true }).click(); pass(`${name} cannot be committed`)
  }
  const saved = await content(p)
  await launch(p, '润色', { chunks: ['生成中', '未完成'], delay: 1500 })
  await panel(p).locator('.preview').waitFor()
  await panel(p).getByRole('button', { name: '停止生成', exact: true }).click()
  assert.equal(await panel(p).getByRole('button', { name: '追加到文末', exact: true }).isDisabled(), true)
  assert.equal(await content(p), saved)
  plan = { text: '重试成功。' }
  await panel(p).getByRole('button', { name: '重新生成', exact: true }).click(); await complete(p)
  assert.equal(await panel(p).locator('.preview').innerText(), '重试成功。')
  await panel(p).getByRole('button', { name: '取消', exact: true }).click()
  pass('stop during stream leaves document unchanged and retry succeeds')

  await q.goto(boardUrl); await ready(q)
  await q.getByRole('button', { name: '在To Do新增卡片', exact: true }).click()
  await q.getByRole('dialog').locator('[name=title]').fill('既有人工任务')
  await q.getByRole('button', { name: '创建卡片', exact: true }).click()
  await launch(p, '生成任务', { text: JSON.stringify([{ title: '候选一', description: '检查协作内容' }, { title: '候选二', description: '本次不导入' }]) })
  await panel(p).locator('.candidate').nth(1).waitFor()
  await panel(p).getByLabel('任务标题', { exact: true }).first().fill('人工修改后的验收任务')
  await panel(p).getByRole('checkbox').nth(1).uncheck()
  await panel(p).getByLabel('目标看板').selectOption(board)
  await panel(p).getByRole('button', { name: '前往看板确认导入', exact: true }).click()
  await ready(p)
  const batchQuery = new URL(p.url()).searchParams.get('aiImport')
  const batch = await p.evaluate(id => sessionStorage.getItem(`AI_TASK_BATCH:${id}`), batchQuery)
  assert.equal(await p.locator('li[data-card-id]').count(), 1)
  await p.getByRole('button', { name: '确认添加到看板', exact: true }).click()
  await q.getByRole('heading', { name: '人工修改后的验收任务', exact: true }).waitFor()
  assert.equal(await p.locator('li[data-card-id]').count(), 2)
  assert.equal(await p.getByRole('heading', { name: '候选二', exact: true }).count(), 0)
  assert.equal(await p.locator('li[data-card-id] a').getAttribute('href'), `/workspace/${doc}`)
  await p.screenshot({ path: fileURLToPath(new URL('editor-task-import.png', output)), fullPage: true })
  await p.reload(); await ready(p)
  assert.equal(await p.locator('li[data-card-id]').count(), 2)
  await p.evaluate(({ id, batch }) => sessionStorage.setItem(`AI_TASK_BATCH:${id}`, batch), { id: batchQuery, batch })
  await p.goto(`${boardUrl}?aiImport=${batchQuery}`); await ready(p)
  await p.getByRole('button', { name: '确认添加到看板', exact: true }).click()
  assert.equal(await p.locator('li[data-card-id]').count(), 2)
  pass('edited/selected tasks require confirmation, preserve existing cards, link source, persist and resist duplicate import')
  await p.goto(docUrl); await ready(p)
  await launch(p, '生成任务', { text: '不是任务 JSON' })
  await panel(p).getByRole('alert').filter({ hasText: '不是有效 JSON' }).waitFor()
  assert.equal(await panel(p).getByRole('button', { name: '前往看板确认导入', exact: true }).count(), 0)
  await panel(p).getByRole('button', { name: '取消', exact: true }).click()
  pass('invalid task JSON cannot create cards')
  await launch(p, '生成任务', { text: JSON.stringify([{ title: '新看板任务', description: '验证新建路径' }]) })
  await panel(p).locator('.candidate').waitFor()
  await panel(p).getByLabel('目标看板').selectOption('')
  await panel(p).getByLabel('新看板名称').fill('从文档新建的看板')
  await panel(p).getByRole('button', { name: '前往看板确认导入', exact: true }).click(); await ready(p)
  assert.equal(await p.locator('li[data-card-id]').count(), 0)
  await p.getByRole('button', { name: '确认添加到看板', exact: true }).click()
  await p.getByRole('heading', { name: '新看板任务', exact: true }).waitFor()
  pass('owner can create a board then explicitly confirm document task import')

  await p.goto(docUrl); await q.goto(docUrl); await Promise.all([ready(p), ready(q)])
  await append(p, '\n表格与图片验收')
  await p.getByRole('button', { name: '插入表格', exact: true }).click()
  await q.locator('.tiptap table').waitFor()
  await p.locator('.tiptap th').first().click(); await p.keyboard.insertText('验收项目')
  await until(async () => (await q.locator('.tiptap table').innerText()).includes('验收项目'), 'table cell sync')
  await p.getByRole('button', { name: '增加行', exact: true }).click()
  await until(async () => await q.locator('.tiptap tr').count() === 4, 'table row command')
  await p.getByRole('button', { name: '插入图片', exact: true }).click()
  await p.getByLabel('图片地址').fill('http://127.0.0.1:18765/image.png')
  await p.getByLabel('图片说明').fill('本地测试图片')
  await p.getByRole('button', { name: '确认插入图片', exact: true }).click()
  await q.locator('.tiptap img[alt="本地测试图片"]').waitFor()
  await p.reload(); await ready(p)
  assert.equal(await p.locator('.tiptap tr').count(), 4)
  assert.equal(await p.locator('.tiptap img').count(), 1)
  pass('table row edits and HTTP image insertion synchronize and survive refresh')
  await append(p, '\n')
  await p.locator('.tiptap').dispatchEvent('compositionstart', { data: '' })
  await p.keyboard.insertText('中文输入冒烟测试')
  await p.locator('.tiptap').dispatchEvent('compositionend', { data: '中文输入冒烟测试' })
  await until(async () => (await content(q)).includes('中文输入冒烟测试'), 'synthetic composition sync')
  pass('synthetic Chinese composition smoke (physical IME still requires human validation)')
  await p.setViewportSize({ width: 375, height: 812 })
  await launch(p, '翻译', { text: 'Mobile preview' })
  await panel(p).getByRole('button', { name: '开始生成', exact: true }).click(); await complete(p)
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  await p.screenshot({ path: fileURLToPath(new URL('editor-ai-mobile.png', output)), fullPage: true })
  pass('375px editor/AI preview fits viewport')
  await panel(p).getByRole('button', { name: '取消', exact: true }).click()
  await launch(q, '润色', { chunks: ['尚未完成', '后续内容'], delay: 1500 })
  await panel(q).locator('.preview').waitFor()
  await ok(`/docs/${doc}/members`, owner.token, { userId: editor.id, role: 'viewer' })
  await until(() => panel(q).getByRole('button', { name: '追加到文末', exact: true }).isDisabled(), 'revocation disables insertion')
  await q.getByRole('status').filter({ hasText: '权限' }).waitFor()
  assert.equal(await q.locator('.tiptap').getAttribute('contenteditable'), 'false')
  pass('live permission downgrade stops AI insertion and disables editor')
  assert.deepEqual(errors, [])
  pass('no browser page errors')
  if (process.env.EDITOR_FULL_REGRESSION === '1') {
    for (const [script, ...args] of [['kanban.e2e.mjs'], ['security.e2e.mjs'], ['member-f-browser.e2e.mjs', '--concurrency-only']]) {
      const child = start(process.execPath, [`tests/${script}`, ...args], root, { BACKEND_URL: backend, SECURITY_TEST_JWT_SECRET: jwt })
      child.stdout.on('data', data => process.stdout.write(data))
      child.stderr.on('data', data => process.stderr.write(data))
      const [code] = await once(child, 'exit'); assert.equal(code, 0, `${script} failed`)
    }
  }
} catch (error) {
  results.push({ name: 'integration failure', status: 'FAIL', error: error.stack })
  console.error(error)
  if (p) console.error('Editor diagnostics:', await p.locator('.tiptap').evaluate(el => ({
    selection: el.editor.state.selection.toJSON(), text: el.editor.getText(),
    focused: el === document.activeElement, domSelection: String(window.getSelection()),
    footer: document.querySelector('.editor-footer')?.textContent,
  })).catch(() => null))
  if (p) await p.screenshot({ path: fileURLToPath(new URL('editor-ai-failure.png', output)), fullPage: true }).catch(() => {})
  // Child logs may contain test account metadata; keep them local, never credentials.
  await writeFile(new URL('editor-ai-local.log', output), logs.replaceAll(jwt, '[redacted]'))
  process.exitCode = 1
} finally {
  const browserVersion = browser?.version()
  await browser?.close()
  for (const child of children.reverse()) {
    if (child.exitCode === null && !child.killed) { const exit = once(child, 'exit'); child.kill(); await exit }
  }
  mock.closeAllConnections(); await new Promise(resolve => mock.close(resolve))
  await writeFile(new URL('editor-ai.json', output), JSON.stringify({ startedAt, finishedAt: new Date().toISOString(),
    baseCommit: version(), workingTree: true, browser: browserVersion, llm: 'local simulated OpenAI-compatible service; no real key or model call',
    checks: results, errors, limitations: ['Not a second human reviewer', 'Physical IME and other browsers not certified', 'Real-model quality not tested'] }, null, 2))
}
