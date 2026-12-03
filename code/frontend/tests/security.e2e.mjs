import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { createHmac, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { account, api, backend, delay, harness, ok, report, until, version } from './collab-harness.mjs'

const result = { date: new Date().toISOString(), baseCommit: version(), workingTree: true, checks: [], errors: [] }
let collab, outage = false
// Only the authorization path traverses this disposable test proxy.
const proxy = createServer(async (req, res) => {
  if (outage) { res.writeHead(503); res.end('{}'); return }
  try {
    const upstream = await fetch(`${backend}${req.url}`, { headers: req.headers, signal: AbortSignal.timeout(3000) })
    res.writeHead(upstream.status, { 'Content-Type': 'application/json' }); res.end(await upstream.text())
  } catch { res.writeHead(503); res.end('{}') }
})
async function check(name, fn) {
  try { const details = await fn(); result.checks.push({ name, status: 'PASS', details }); console.log(`PASS ${name}`) }
  catch (error) { result.checks.push({ name, status: 'FAIL', error: error.message }); console.error(`FAIL ${name}: ${error.message}`) }
}
const map = client => client.doc.getMap('security-test')
async function attemptDenied(client, owner, key) {
  map(client).set(key, 'unauthorized')
  await delay(450)
  assert.equal(map(owner).has(key), false)
  return { propagated: false, observationMs: 450 }
}
try {
  proxy.listen(18081, '127.0.0.1'); await once(proxy, 'listening')
  collab = await harness(1236, 'http://127.0.0.1:18081')
  const owner = await account('owner'), editor = await account('editor'), viewer = await account('viewer'), outsider = await account('outsider')
  const room = (await ok('/docs', owner.token, { title: 'Security regression', docType: 'board' })).docId
  const member = (user, role) => ok(`/docs/${room}/members`, owner.token, { userId: user.id, role })
  await member(editor, 'editor'); await member(viewer, 'viewer')
  const ownerClient = await collab.connect(owner.token, room)
  let editorClient = await collab.connect(editor.token, room)
  const viewerClient = await collab.connect(viewer.token, room)
  await check('editor update propagates (positive control)', async () => {
    map(editorClient).set('valid', 'ok'); await until(() => map(ownerClient).get('valid') === 'ok', 'valid update')
  })
  await check('viewer can read REST', async () => assert.equal((await api(`/docs/${room}`, viewer.token)).status, 200))
  await check('viewer cannot update REST', async () => assert.equal((await api(`/docs/${room}`, viewer.token, { title: 'invalid' }, 'PATCH')).status, 403))
  await check('viewer cannot manage members', async () => assert.equal((await api(`/docs/${room}/members`, viewer.token, { userId: outsider.id, role: 'editor' })).status, 403))
  await check('viewer raw update is rejected', () => attemptDenied(viewerClient, ownerClient, 'viewer'))
  await check('non-member REST read is denied without data', async () => {
    const response = await api(`/docs/${room}`, outsider.token); assert.equal(response.status, 403); assert.ok(!response.data)
  })
  for (const [label, token] of [['empty', ''], ['random', 'invalid-token'], ['non-member', outsider.token]]) {
    await check(`${label} WS is denied`, async () => { await collab.connect(token, room, true) })
  }
  await check('empty REST token denied', async () => assert.equal((await api('/users/me')).status, 401))
  await check('random REST token denied', async () => assert.equal((await api('/users/me', 'invalid-token')).status, 401))
  await check('owner cannot be demoted or removed', async () => {
    assert.equal((await api(`/docs/${room}/members`, owner.token, { userId: owner.id, role: 'viewer' })).status, 403)
    assert.equal((await api(`/docs/${room}/members/${owner.id}`, owner.token, undefined, 'DELETE')).status, 403)
  })
  await check('active editor downgrade blocks next raw write', async () => {
    await member(editor, 'viewer'); return attemptDenied(editorClient, ownerClient, 'downgraded')
  })
  await member(editor, 'editor'); editorClient = await collab.connect(editor.token, room)
  await check('logout of active editor blocks next raw write', async () => {
    map(editorClient).set('logout-control', true); await until(() => map(ownerClient).has('logout-control'), 'logout positive control')
    await ok('/auth/logout', editor.token, {}); assert.equal((await api('/users/me', editor.token)).status, 401)
    return attemptDenied(editorClient, ownerClient, 'logout')
  })
  await check('revoked token cannot reconnect', async () => { await collab.connect(editor.token, room, true) })
  const removable = await account('removable'); await member(removable, 'editor')
  const removedClient = await collab.connect(removable.token, room)
  await check('removing active member blocks writes and reads', async () => {
    const start = performance.now(); await ok(`/docs/${room}/members/${removable.id}`, owner.token, undefined, 'DELETE')
    const evidence = await attemptDenied(removedClient, ownerClient, 'removed')
    await until(() => removedClient.revoked, 'removed connection revoked', 4000)
    assert.equal((await api(`/docs/${room}`, removable.token)).status, 403)
    return { ...evidence, notificationMs: performance.now() - start }
  })
  await check('idle viewer logout closes receiving connection', async () => {
    const start = performance.now(); await ok('/auth/logout', viewer.token, {})
    await until(() => viewerClient.revoked, 'idle viewer revoked', 4000)
    return { notificationMs: performance.now() - start }
  })
  // Optional signed expiry cases require the explicit disposable backend secret.
  const secret = process.env.SECURITY_TEST_JWT_SECRET
  if (secret) {
    const mint = expiry => {
      const header = Buffer.from(JSON.stringify({ alg: 'HS512', typ: 'JWT' })).toString('base64url')
      const payload = Buffer.from(JSON.stringify({ sub: String(owner.id), username: owner.username, jti: randomUUID(), exp: expiry })).toString('base64url')
      return `${header}.${payload}.${createHmac('sha512', secret).update(`${header}.${payload}`).digest('base64url')}`
    }
    const expired = mint(Math.floor(Date.now() / 1000) - 60)
    await check('expired REST and WS token denied', async () => {
      assert.equal((await api('/users/me', expired)).status, 401); await collab.connect(expired, room, true)
    })
    await check('active session expiry stops idle receiving', async () => {
      const exp = Math.floor(Date.now() / 1000) + 3
      const expiring = await collab.connect(mint(exp), room)
      await until(() => expiring.revoked, 'session expiry', 6500)
      return { expiredAt: new Date(exp * 1000).toISOString(), notifiedAt: new Date().toISOString() }
    })
  } else { result.checks.push({ name: 'signed expiry cases', status: 'NOT RUN', reason: 'SECURITY_TEST_JWT_SECRET not set; use isolated backend only' }) }
  await check('authorization outage fails closed and preserves document', async () => {
    const start = performance.now(); outage = true
    map(ownerClient).set('outage', 'unauthorized')
    await until(() => ownerClient.revoked, 'outage revocation', 4000)
    outage = false
    const fresh = await collab.connect(owner.token, room)
    assert.equal(map(fresh).has('outage'), false)
    return { notificationMs: performance.now() - start, restoredSessionHasUnauthorizedUpdate: false }
  })
} catch (error) { result.errors.push(error.message); console.error(error.message) }
finally {
  await collab?.close()
  await new Promise(resolve => proxy.close(resolve)); proxy.closeAllConnections()
  await report('security.json', result)
  if (result.errors.length || result.checks.some(item => item.status !== 'PASS')) process.exitCode = 1
}
