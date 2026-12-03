// Run against the local stack. Uses dedicated test accounts/resources and no AI calls.
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { harness, version } from './collab-harness.mjs'

const isolated = process.argv.includes('--isolated')
const origin = isolated ? 'http://127.0.0.1:5174' : process.env.FRONTEND_URL || 'http://127.0.0.1:5173'
const backend = process.env.BACKEND_URL || 'http://127.0.0.1:8080'
const stamp = Date.now()
const password = randomBytes(16).toString('hex')
const users = Object.fromEntries(['owner', 'editor', 'viewer'].map(role => [role, `resource_${stamp}_${role}`]))
const results = [], errors = [], resources = new Set()
const output = new URL('../test-results/', import.meta.url)
let browser, ownerToken, failure
let collab, frontend
const startedAt = new Date().toISOString()

function pass(name) { results.push({ name, status: 'PASS' }); console.log(`PASS ${name}`) }
async function until(check, label, timeout = 15000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    if (await check()) return
    await new Promise(resolve => setTimeout(resolve, 80))
  }
  throw new Error(`Timed out: ${label}`)
}
// Import the real client so HTTP identity, 401 cleanup and router redirects are exercised.
async function request(page, method, path, data) {
  return page.evaluate(async ({ method, path, data }) => {
    const { api } = await import('/src/api/client.ts')
    try {
      const result = await api.request({ method, url: `/api${path}`, data })
      return { status: result.status, data: result.data }
    } catch (error) {
      return { status: error.response?.status, code: error.response?.data?.code }
    }
  }, { method, path, data })
}
async function ok(page, method, path, data) {
  const result = await request(page, method, path, data)
  assert.equal(result.status, 200, `${method} ${path} should succeed`)
  return result.data
}
async function signIn(page, user, register = false) {
  await page.goto(`${origin}/login`)
  await page.getByLabel('账号', { exact: true }).fill(user)
  await page.getByLabel('密码', { exact: true }).fill(password)
  await page.getByRole('button', { name: register ? '注册新账号' : '登录', exact: true }).click()
  await page.getByRole('heading', { name: '文档和看板', exact: true }).waitFor()
  assert.equal(await page.locator('.app-header .user b').textContent(), user)
}
const ready = page => page.getByRole('status').filter({ hasText: '已同步' }).waitFor()
async function open(page, docId) {
  await page.goto(`${origin}/workspace/${docId}`)
  await ready(page)
}
async function create(page, type, title) {
  await page.goto(origin)
  await page.getByRole('button', { name: '新建', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('标题', { exact: true }).fill(title)
  await dialog.getByRole('button', { name: type === 'doc' ? '文档' : '看板', exact: true }).click()
  await dialog.getByRole('button', { name: '创建', exact: true }).click()
  await dialog.waitFor({ state: 'hidden' })
  await page.getByRole('heading', { name: title, exact: true }).waitFor()
  const doc = (await ok(page, 'GET', '/docs')).records.find(item => item.title === title)
  assert.ok(doc)
  resources.add(doc.docId)
  await page.getByRole('button', { name: `打开${type === 'doc' ? '文档' : '看板'} ${title}`, exact: true }).click()
  await ready(page)
  return doc.docId
}
async function workspaceIds(page) {
  return page.evaluate(() => JSON.parse(sessionStorage.getItem('WORKSPACE_TABS') || '[]').map(tab => tab.docId))
}
async function logout(page) {
  await page.getByRole('button', { name: '退出登录', exact: true }).click()
  await page.waitForURL(`${origin}/login`)
}

try {
  assert.equal((await fetch(`${backend}/api/users/me`)).status, 401)
  if (isolated) {
    collab = await harness(1239, backend)
    frontend = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5174', '--strictPort'], {
      cwd: fileURLToPath(new URL('../', import.meta.url)), windowsHide: true, stdio: 'ignore',
      env: { ...process.env, BACKEND_URL: backend, VITE_COLLAB_URL: 'ws://127.0.0.1:1239' },
    })
    await until(async () => {
      if (frontend.exitCode !== null) throw new Error('Isolated frontend exited')
      try { return (await fetch(origin)).ok } catch { return false }
    }, 'isolated frontend ready')
  }
  const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
  const executablePath = process.env.BROWSER_EXECUTABLE_PATH || (existsSync(edge) ? edge : undefined)
  browser = await chromium.launch({ ...(executablePath ? { executablePath } : { channel: process.env.BROWSER_CHANNEL || 'chromium' }), headless: true })
  // All pages share one regular browser context, including localStorage and cookies.
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
  const [a, b, v] = await Promise.all([context.newPage(), context.newPage(), context.newPage()])
  for (const page of [a, b, v]) {
    page.setDefaultTimeout(15000)
    page.on('pageerror', error => errors.push(error.message))
  }
  await a.goto(`${origin}/login`)
  await a.evaluate(() => {
    localStorage.setItem('AUTH_TOKEN', 'legacy-test-token')
    localStorage.setItem('AUTH_USER_ID', 'legacy-test-user')
  })
  await signIn(a, users.owner, true)
  ownerToken = await a.evaluate(() => sessionStorage.getItem('AUTH_TOKEN'))
  await signIn(b, users.editor, true)
  await signIn(v, users.viewer, true)
  for (const [page, user] of [[a, users.owner], [b, users.editor], [v, users.viewer]]) {
    assert.equal((await ok(page, 'GET', '/users/me')).username, user)
    await page.reload()
    await page.getByRole('heading', { name: '文档和看板', exact: true }).waitFor()
    assert.equal((await ok(page, 'GET', '/users/me')).username, user)
  }
  pass('three accounts in ordinary tabs keep separate HTTP identity across login and refresh; legacy shared auth is ignored')

  const docTitle = `Deletion document ${stamp}`, boardTitle = `Deletion board ${stamp}`
  const docId = await create(a, 'doc', docTitle)
  const boardId = await create(a, 'board', boardTitle)
  const editor = await ok(b, 'GET', '/users/me'), viewer = await ok(v, 'GET', '/users/me')
  for (const id of [docId, boardId]) {
    for (const [user, role] of [[editor, 'editor'], [viewer, 'viewer']]) {
      await ok(a, 'POST', `/docs/${id}/members`, { userId: user.id, role })
    }
  }
  await Promise.all([open(a, docId), open(b, docId), open(v, docId)])
  await a.locator('.tiptap').fill('Owner text in independent tabs. ')
  await until(async () => (await b.locator('.tiptap').textContent()).includes('Owner text'), 'document sync')
  await b.locator('.tiptap').click()
  await b.keyboard.press('ControlOrMeta+End')
  await b.keyboard.insertText('Editor text.')
  await until(async () => (await a.locator('.tiptap').textContent()).includes('Editor text.'), 'editor sync')
  await until(async () => (await a.locator('.presence').textContent()).includes(users.editor), 'separate presence identities')
  assert.equal(await v.locator('.tiptap').getAttribute('contenteditable'), 'false')
  pass('ordinary tabs edit collaboratively with distinct presence identities and viewer remains read-only')

  for (const page of [b, v]) {
    for (const id of [docId, boardId]) {
      await open(page, id)
      assert.equal(await page.locator('.workspace-toolbar').getByRole('button', { name: /^删除(文档|看板)$/ }).count(), 0)
      const denied = await request(page, 'DELETE', `/docs/${id}`)
      assert.equal(denied.status, 403)
    }
    await page.goto(origin)
    await page.getByRole('heading', { name: docTitle, exact: true }).waitFor()
    assert.equal(await page.getByRole('button', { name: /^删除(文档|看板)/ }).count(), 0)
  }
  pass('editor and viewer have no delete controls in list/workspace; backend rejects direct deletion of both resource types')

  const ownerTabs = await workspaceIds(a)
  await logout(b)
  assert.deepEqual(await workspaceIds(b), [])
  assert.deepEqual(await workspaceIds(a), ownerTabs)
  assert.equal((await ok(a, 'GET', '/users/me')).username, users.owner)
  await signIn(b, users.owner)
  assert.ok((await b.evaluate(() => sessionStorage.getItem('AUTH_TOKEN'))) !== ownerToken)
  await logout(b)
  assert.equal((await ok(a, 'GET', '/users/me')).username, users.owner)
  pass('logout clears only its tab and revokes only its token, including two tabs logged in as the same user')

  await signIn(b, users.editor)
  const intercepted = `${origin}/api/docs*`
  await b.route(intercepted, route => route.fulfill({ status: 401, json: { code: 401, message: 'Expired test session' } }))
  await b.reload()
  await b.getByRole('button', { name: '登录', exact: true }).waitFor()
  assert.equal(await b.evaluate(() => sessionStorage.getItem('AUTH_TOKEN')), null)
  assert.equal((await ok(a, 'GET', '/users/me')).username, users.owner)
  await b.unroute(intercepted)
  await signIn(b, users.editor)
  await open(b, docId)
  pass('401 cleanup and re-login in one tab leave the other account and workspace intact')

  await a.goto(origin)
  await a.getByRole('heading', { name: docTitle, exact: true }).waitFor()
  let deleteRequests = 0
  a.on('request', req => { if (req.method() === 'DELETE') deleteRequests++ })
  const deleteDoc = a.getByRole('button', { name: `删除文档 ${docTitle}`, exact: true })
  await deleteDoc.click()
  await a.getByRole('dialog', { name: '删除文档', exact: true }).waitFor()
  assert.equal(new URL(a.url()).pathname, '/')
  await a.getByRole('button', { name: '取消', exact: true }).press('Escape')
  await a.getByRole('dialog').waitFor({ state: 'hidden' })
  assert.equal(await a.getByRole('dialog').count(), 0)
  assert.equal(deleteRequests, 0)
  assert.ok(await ok(a, 'GET', `/docs/${docId}`))
  pass('list delete opens a focused confirmation; Escape cancels without opening the resource or issuing DELETE')

  const deleteUrl = `${origin}/api/docs/${docId}`
  await a.route(deleteUrl, route => route.request().method() === 'DELETE'
    ? route.fulfill({ status: 503, json: { code: 503, message: 'Deletion temporarily unavailable (test)' } })
    : route.continue())
  await deleteDoc.click()
  await a.getByRole('button', { name: '确认删除', exact: true }).click()
  await a.getByRole('dialog').getByRole('alert').filter({ hasText: 'Deletion temporarily unavailable' }).waitFor()
  assert.ok(await ok(a, 'GET', `/docs/${docId}`))
  await a.unroute(deleteUrl)
  await a.getByRole('button', { name: '确认删除', exact: true }).click()
  await a.getByRole('dialog').waitFor({ state: 'hidden' })
  assert.equal(await a.getByRole('heading', { name: docTitle, exact: true }).count(), 0)
  assert.ok(!(await workspaceIds(a)).includes(docId))
  await until(async () => (await b.locator('.tiptap').getAttribute('contenteditable')) === 'false', 'deleted doc disables editing')
  await b.reload()
  await b.getByRole('heading', { name: '无法打开该资源', exact: true }).waitFor()
  await a.reload()
  await a.getByRole('heading', { name: '文档和看板', exact: true }).waitFor()
  assert.equal(await a.getByRole('heading', { name: docTitle, exact: true }).count(), 0)
  assert.notEqual((await request(a, 'GET', `/docs/${docId}`)).status, 200)
  resources.delete(docId)
  pass('failed deletion retains the resource and allows retry; success removes list/tab and revokes collaborator editing/access')

  await open(a, boardId)
  await open(b, boardId)
  await a.getByRole('button', { name: '删除看板', exact: true }).click()
  await a.getByRole('dialog', { name: '删除看板', exact: true }).waitFor()
  await a.getByRole('button', { name: '取消', exact: true }).click()
  await ready(a)
  assert.ok(await ok(a, 'GET', `/docs/${boardId}`))
  await a.getByRole('button', { name: '删除看板', exact: true }).click()
  await a.getByRole('button', { name: '确认删除', exact: true }).click()
  await a.getByRole('heading', { name: '文档和看板', exact: true }).waitFor()
  assert.deepEqual(await workspaceIds(a), [])
  await until(() => b.getByRole('button', { name: '新增列', exact: true }).isDisabled(), 'deleted board disables editing')
  await b.reload()
  await b.getByRole('heading', { name: '无法打开该资源', exact: true }).waitFor()
  await a.reload()
  await a.getByRole('heading', { name: '文档和看板', exact: true }).waitFor()
  assert.equal(await a.getByRole('heading', { name: boardTitle, exact: true }).count(), 0)
  assert.notEqual((await request(a, 'GET', `/docs/${boardId}`)).status, 200)
  resources.delete(boardId)
  pass('workspace whole-board delete supports cancel, returns to list, clears its tab and revokes collaborator editing/access')

  assert.deepEqual(errors, [])
  pass('no uncaught browser errors')
} catch (error) {
  failure = error.message
  console.error(error.stack)
  process.exitCode = 1
} finally {
  await browser?.close()
  // Only delete resources made in this test; existing demo data is never touched.
  for (const id of resources) {
    if (!ownerToken) continue
    await fetch(`${backend}/api/docs/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${ownerToken}` } }).catch(() => {})
  }
  await mkdir(output, { recursive: true })
  await writeFile(new URL('resources-session.json', output), JSON.stringify({ startedAt, finishedAt: new Date().toISOString(), version: version(), isolated, origin, results, errors, failure }, null, 2))
  if (frontend && frontend.exitCode === null) {
    const stopped = once(frontend, 'exit'); frontend.kill(); await stopped
  }
  await collab?.close()
}
