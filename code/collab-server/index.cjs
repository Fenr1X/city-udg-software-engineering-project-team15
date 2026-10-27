// Hocuspocus 协同服务骨架 —— 负责 CRDT 文档的实时同步与持久化
// 负责人:zhumendi（Developer） | 骨架任务 TECH-103;功能任务 US-202(实时同步)、US-208(鉴权)、US-110(看板数据结构)
//
// TODO(US-208, Sprint 2):
//   onAuthenticate 中携带 token 回调业务后端 GET /api/collab/authorize?docId=xxx
//   校验成员资格并返回 role;viewer 在协议层拒写(connection.readOnly)。
//   设计依据见 docs/03-design/adr/ADR-0002-authorization-model.md。
const { Server } = require('@hocuspocus/server')
const { SQLite } = require('@hocuspocus/extension-sqlite')

const port = Number(process.env.PORT || 1234)

const server = Server.configure({
  port,

  async onAuthenticate({ token, documentName, connection }) {
    // Sprint 1 采用简化准入(技术债 TD-01,见 docs/04-process/sprint-plans/sprint1.md):
    // 有 token 即放行;Sprint 2 在此补成员资格回调校验。
    if (!token) throw new Error('missing token')
    connection.readOnly = false
    return { user: { id: 'anonymous' } }
  },

  async onConnect() {
    console.log('client connected')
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
