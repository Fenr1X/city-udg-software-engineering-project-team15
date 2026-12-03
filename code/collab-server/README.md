# collab-server — Hocuspocus 协同服务

富文本和看板以业务 `docId` 为房间名，通过 WebSocket/Yjs 同步，SQLite 保存协同快照。业务后端管理账号、资源、成员和授权事实。当前锁定服务端版本为 Hocuspocus 2.15.3。

## 启动

先启动业务后端，再在本目录执行 `npm ci`、`npm run dev`。Windows 推荐根目录 `scripts/start-local.ps1` 一次启动三个服务。

| 环境变量 | 默认值 | 用途 |
| --- | --- | --- |
| `PORT` | 1234 | 协同监听端口 |
| `VIRTUAL_PEER_PORT` | 1235 | peer HTTP，仅绑定 127.0.0.1，与 WS 端口分开 |
| `VIRTUAL_PEER_ORIGIN` | 未设置 | 仅显式设置时返回相应 CORS Origin |
| `SQLITE_DB` | 工作目录下 hocuspocus.sqlite | 快照文件 |
| `BACKEND_URL` | http://127.0.0.1:8080 | 授权后端 |
| `COLLAB_INTERNAL_KEY` | 本地开发默认值 | 与后端 `collab.internal-key` 一致；不发给浏览器 |

## 当前授权执行

真实登录 JWT 随连接认证提交；`GET /api/collab/authorize?docId=...` 携 Bearer 和内部服务头向业务后端验证。viewer 的 `connection.readOnly=true` 在协议层拒写。Mock token 不适用。

握手后，每条入站消息在 `beforeHandleMessage` 中等待重新授权，加载完成再检查，空闲连接每约 1 秒检查一次；每次后端回调最多等待 2 秒。角色改变、会话失效、成员移除、回调错误均锁定连接、设置只读、发送 `access-changed` 并以 4403 关闭。角色提升也要求重新连接。关闭时清理轮询定时器，token 仅留服务端连接上下文。

本实现用锁定版本源码核对异步 hook 会被等待。轮询及授权/写入间交错仍存在时序窗口，不能声称瞬时撤权、线性化授权或全局延迟上界。每消息回调会增加后端负担；后续优化需保留失效语义。

## 虚拟协作者与权限通知（11/27 整合）

`POST http://127.0.0.1:1235/virtual-peer`，请求头为 `Authorization: Bearer <owner token>`，JSON 为 `{"docId":"...","instruction":"..."}`。服务通过独立 Provider 读取默认富文本 fragment，调用后端 `/api/collab/virtual-peer/generate`，将结果作为段落纯文本追加；当前复用触发 owner token，尚无独立受限 AI 身份。

请求体上限 64 KiB、docId 最长 128、指令 1–2000 字符，正文 1–20000 字符；同文档仅允许一个任务，总并发最多 4，超额 409，总任务限时 30 秒，客户端断开触发取消。任务完成/失败清理 Provider 和 Y.Doc。成功等待 server SyncStatus ACK，ACK 不证明 SQLite flush；写入后取消不保证回滚。生成中撤权和真实并发 409 尚未端到端验证。

后端权限通知 `POST /internal/permission-changed` 位于 **WS 的 HTTP 端口（默认 1234）**，校验内部 key，触发该房间连接重验，角色变化后锁定并关闭，要求重新连接。通知可能早于业务事务提交；逐消息及 1 秒空闲重验仍保留作兜底。

## 验证与限制

前端 `npm run test:e2e` 使用隔离 WS 1235/peer 11235/Vite 5175，权限专项使用隔离 1236/18081。脚本创建测试资源，应指定测试后端；详见[结果与复现](../../docs/05-evaluation/results.md)。11/27 整合版编辑器/API/AI 32 PASS、看板 35 PASS、权限 20 PASS，双端同卡/同文档通过；本轮无性能采样。`npm test` 的文本 helper assert 和 3 项状态测试通过。旧 2/6 Node 顺序标记测量为历史版本结果；[本轮证据](../../docs/05-evaluation/evidence/2026-11-27-team-integration/README.md)单列版本。

关闭全部旧客户端再重启服务的 SQLite 恢复已验证。尚未验证突然断电/磁盘故障、备份恢复、多节点、生产 MySQL/Compose。UI 的“已同步”不等于落盘确认。远端光标/选区和模拟模型下的虚拟协作者已接入；真实模型、独立 AI 身份及异常恢复仍待验证。原生 SQLite 依赖需与 Node 环境匹配，保留 lockfile；数据库、日志、node_modules 和环境凭据不提交。
