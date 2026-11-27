// Hocuspocus 协同服务 —— 负责 CRDT 文档的实时同步与持久化
// 负责人:E | 骨架任务 TECH-103;功能任务 US-202(实时同步)、US-208(鉴权)
//
// 鉴权方案(ADR-0002 集中式):onAuthenticate 携带用户 token 回调业务后端
// GET /api/collab/authorize?docId=xxx,后端校验成员资格并返回 role;
// viewer 在协议层拒写(connection.readOnly = true)。
const { Server } = require('@hocuspocus/server')
const { SQLite } = require('@hocuspocus/extension-sqlite')
const http = require('http')
const { runVirtualPeer } = require('./virtual-peer.cjs')
const { readJson } = require('./http-utils.cjs')
const { timingSafeEqual } = require('crypto')

const port = Number(process.env.PORT || 1234)
const virtualPeerPort = Number(process.env.VIRTUAL_PEER_PORT || 1235)
const BACKEND_URL = process.env.BACKEND_URL || 'http://127.0.0.1:8080'
const INTERNAL_KEY = process.env.COLLAB_INTERNAL_KEY || 'dev-internal-key-change-me'
const AUTH_TIMEOUT_MS = 2000
const AUTH_RECHECK_MS = 1000

function deny(context, connection) {
  if (context.closed) return
  context.closed = true
  connection.readOnly = true
  connection.sendStateless(JSON.stringify({ type: 'access-changed' }))
  connection.close({ code: 4403, reason: 'Access changed; reload to reconnect' })
}

// No cached decision on incoming messages: an established socket is not a grant.
async function reauthorize(context, connection, documentName) {
  if (context.closed) throw new Error('access closed')
  try {
    const auth = await authorizeWithBackend(context.token, documentName)
    if (context.closed || !auth.allowed || auth.role !== context.user.role) {
      throw new Error('access changed')
    }
    connection.readOnly = Boolean(auth.readOnly)
  } catch {
    deny(context, connection)
    throw new Error('access denied')
  }
}

/**
 * 回调业务后端校验用户对文档的访问权限。
 * 返回 { userId, username, role, allowed, readOnly }
 */
async function authorizeWithBackend(token, documentName) {
  const url = `${BACKEND_URL}/api/collab/authorize?docId=${encodeURIComponent(documentName)}`
  const res = await fetch(url, {
    signal: AbortSignal.timeout(AUTH_TIMEOUT_MS),
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Collab-Internal-Key': INTERNAL_KEY,
    },
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.message || `backend authorize failed: ${res.status}`)
  }
  return res.json()
}

const server = Server.configure({
  port,

  async onRequest({ request, response, instance }) {
    if (request.url !== '/internal/permission-changed') return
    let status = 200, result
    try {
      const supplied = Buffer.from(String(request.headers['x-collab-internal-key'] || ''))
      const expected = Buffer.from(INTERNAL_KEY)
      if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
        throw Object.assign(new Error('invalid internal key'), { status: 403 })
      }
      if (request.method !== 'POST') throw Object.assign(new Error('method not allowed'), { status: 405 })
      const event = await readJson(request)
      if (!event || typeof event.docId !== 'string') throw Object.assign(new Error('missing docId'), { status: 400 })
      const connections = instance.documents.get(event.docId)?.getConnections() || []
      // Recheck the backend rather than trusting an event's claimed role. The
      // periodic check also covers notifications sent before transaction commit.
      await Promise.allSettled(connections.filter(connection => event.userId == null ||
        String(connection.context.user.id) === String(event.userId)).map(connection =>
        reauthorize(connection.context, connection, event.docId)))
      result = { accepted: true }
    } catch (error) { status = error.status || 400; result = { message: error.message } }
    response.writeHead(status, { 'Content-Type': 'application/json' })
    response.end(JSON.stringify(result))
    // Hocuspocus uses an empty rejection to suppress its default HTTP response.
    throw null
  },

  async onAuthenticate({ token, documentName, connection }) {
    if (!token) throw new Error('missing token')

    try {
      const auth = await authorizeWithBackend(token, documentName)
      if (!auth.allowed) {
        throw new Error('not a document member')
      }
      // viewer 协议层只读
      connection.readOnly = Boolean(auth.readOnly)
      // Context stays on the server; never send or log the bearer token.
      return { token, closed: false, user: { id: auth.userId, name: auth.username, role: auth.role } }
    } catch (err) {
      console.error('[collab] authorize failed:', err.message)
      throw err
    }
  },

  async beforeHandleMessage({ context, connection, documentName }) {
    await reauthorize(context, connection, documentName)
  },

  async connected({ context, connectionInstance, documentName }) {
    // Idle sessions must also lose read access after logout/removal/expiry.
    let checking = false
    const timer = setInterval(async () => {
      if (checking || context.closed) return
      checking = true
      try { await reauthorize(context, connectionInstance, documentName) } catch {}
      finally { checking = false }
    }, AUTH_RECHECK_MS)
    timer.unref()
    connectionInstance.onClose(() => {
      context.closed = true
      clearInterval(timer)
    })
    // Cover changes that happened while the document was loading.
    try { await reauthorize(context, connectionInstance, documentName) } catch {}
  },

  async onConnect(data) {
    console.log('client connected:', data.documentName)
  },

  extensions: [
    new SQLite({
      // CRDT 快照持久化:重启后文档内容恢复(US-202 / TECH-103 验收项)
      database: process.env.SQLITE_DB || 'hocuspocus.sqlite',
    }),
  ],
})

server.listen()
console.log(`Hocuspocus server running on ws://127.0.0.1:${port}`)
console.log(`Backend authorize endpoint: ${BACKEND_URL}/api/collab/authorize`)

const activePeers = new Set()
const virtualPeerServer = http.createServer(async (req, res) => {
  if (process.env.VIRTUAL_PEER_ORIGIN) res.setHeader('Access-Control-Allow-Origin', process.env.VIRTUAL_PEER_ORIGIN)
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  if (req.method === 'OPTIONS') {
    res.writeHead(204)
    res.end()
    return
  }
  if (req.method !== 'POST' || req.url !== '/virtual-peer') {
    res.writeHead(404, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ message: 'not found' }))
    return
  }

  const controller = new AbortController()
  res.on('close', () => { if (!res.writableEnded) controller.abort(new Error('client disconnected')) })
  let activeKey
  try {
    const body = await readJson(req)
    const token = req.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1]
    if (!token) throw Object.assign(new Error('missing bearer token'), { status: 401 })
    if (!body || typeof body.docId !== 'string' || !body.docId.trim() || body.docId.length > 128 ||
        typeof body.instruction !== 'string' || !body.instruction.trim() || body.instruction.length > 2000) {
      throw Object.assign(new Error('docId and instruction (1–2000 characters) are required'), { status: 400 })
    }
    if (activePeers.has(body.docId) || activePeers.size >= 4) {
      throw Object.assign(new Error('AI request already running; try again later'), { status: 409 })
    }
    activeKey = body.docId; activePeers.add(activeKey)
    const result = await runVirtualPeer({
      wsUrl: `ws://127.0.0.1:${port}`,
      backendUrl: BACKEND_URL,
      internalKey: INTERNAL_KEY,
      token,
      docId: body.docId,
      instruction: body.instruction,
      signal: controller.signal,
    })
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(result))
  } catch (error) {
    console.error('[virtual-peer] failed:', error.message)
    if (res.destroyed) return
    res.writeHead(error.status || (error.name === 'TimeoutError' ? 504 : 502), { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ message: error.message || 'virtual peer failed' }))
  } finally { if (activeKey) activePeers.delete(activeKey) }
})
virtualPeerServer.requestTimeout = 35000

virtualPeerServer.listen(virtualPeerPort, '127.0.0.1', () => {
  console.log(`AI virtual peer HTTP endpoint listening on http://127.0.0.1:${virtualPeerPort}`)
})
