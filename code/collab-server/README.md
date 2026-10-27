# collab-server —— Node.js Hocuspocus 协同服务

> 负责人:zhumendi（Developer） | 骨架任务:TECH-103

基于 Hocuspocus(WebSocket + Yjs CRDT)的实时协同服务。富文本与看板共用这条管道,文档内容以 CRDT 快照存 SQLite,元数据不在这里(在 backend + MySQL)。

## 运行

```bash
npm i
npm run dev        # 监听 ws://127.0.0.1:1234
```

环境变量:`PORT`(默认 1234)、`SQLITE_DB`(快照文件路径)、`BACKEND_URL`(鉴权回调用,Sprint 2 启用)。

## TODO(按 Sprint 认领实现)

- [ ] TECH-103:验证断电重启后文档恢复(验收项)
- [ ] US-202:与前端 Tiptap + Yjs 联调,双人实时同步与光标(Awareness)
- [ ] US-110:看板 CRDT 数据结构(Y.Map/Y.Array)技术验证,产出设计文档
- [ ] US-208:onAuthenticate 回调 backend 鉴权(ADR-0002),viewer 拒写
- [ ] US-403:AI 虚拟协作者(内部接口 + 服务端写入 Y.Doc,ADR-0003)
