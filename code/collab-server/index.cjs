// Hocuspocus 协同服务 —— 负责 CRDT 文档的实时同步与持久化
// 负责人:E | 骨架任务 TECH-103;功能任务 US-202(实时同步)、US-208(鉴权)
//
// 鉴权方案(ADR-0002 集中式):onAuthenticate 携带用户 token 回调业务后端
// GET /api/collab/authorize?docId=xxx,后端校验成员资格并返回 role;
// viewer 在协议层拒写(connection.readOnly = true)。
const { Server } = require('@hocuspocus/server')
const { SQLite } = require('@hocuspocus/extension-sqlite')

const port = Number(process.env.PORT || 1234)
const BACKEND_URL = process.env.BACKEND_URL || 'http://127.0.0.1:8080'
const INTERNAL_KEY = process.env.COLLAB_INTERNAL_KEY || 'dev-internal-key-change-me'

/**
 * 回调业务后端校验用户对文档的访问权限。
 * 返回 { userId, username, role, allowed, readOnly }
 */
async function authorizeWithBackend(token, documentName) {
  const url = `${BACKEND_URL}/api/collab/authorize?docId=${encodeURIComponent(documentName)}`
  const res = await fetch(url, {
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

  async onAuthenticate({ token, documentName, connection }) {
    if (!token) throw new Error('missing token')

    try {
      const auth = await authorizeWithBackend(token, documentName)
      if (!auth.allowed) {
        throw new Error('not a document member')
      }
      // viewer 协议层只读
      connection.readOnly = Boolean(auth.readOnly)
      return { user: { id: auth.userId, name: auth.username, role: auth.role } }
    } catch (err) {
      console.error('[collab] authorize failed:', err.message)
      throw err
    }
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
