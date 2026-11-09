# collab-server —— Hocuspocus 协同服务

富文本和看板均以业务 `docId` 为房间名，通过 WebSocket/Yjs 同步；CRDT 快照存于 SQLite。账号、文档元数据和成员关系由业务后端管理（MySQL，或本地 standalone 的 H2）。

## 启动

先启动业务后端，再在本目录执行：

```bash
npm ci
npm run dev
```

默认监听 1234 端口。Windows 也可从仓库根目录用 `scripts/start-local.ps1` 一次启动三个服务。

| 环境变量 | 默认值 | 用途 |
|---|---|---|
| `PORT` | `1234` | HTTP/WebSocket 监听端口 |
| `SQLITE_DB` | 工作目录下 `hocuspocus.sqlite` | 协同快照文件 |
| `BACKEND_URL` | `http://127.0.0.1:8080` | 业务后端 |
| `COLLAB_INTERNAL_KEY` | 开发默认值 | 需与后端 `collab.internal-key` 一致 |

连接时提交真实登录 JWT。`onAuthenticate` 调用 `/api/collab/authorize?docId=...`，校验成员资格；viewer 连接设置 `readOnly`。`demo-token` 和前端 Mock 令牌无法使用。当前服务在建立连接时授权，已连接成员的权限变更实时推送仍待实现。

## 验证与范围

安装前端依赖并启动业务后端后，在 `code/frontend` 执行 `npm run test:e2e`。测试使用独立 1235 端口与独立 SQLite 文件，覆盖双会话富文本/看板同步、只读界面、不同房间隔离、断线重连，以及关闭所有旧客户端后的 SQLite 重启恢复。

已完成 Tiptap Collaboration 和看板 Yjs 数据接入。远端光标显示、AI 虚拟协作者服务端写入、成员权限变更实时通知仍未实现。本次本地验证不包含生产部署、负载测试或突然断电时最后一笔未落盘数据的恢复。

SQLite 使用 Node 原生依赖，安装失败时应检查 Node 版本和实际 npm 错误。本次使用 Node 24.x，已验证 SQLite 模块加载及读写；保留 lockfile，不提交 `node_modules`、数据库或环境密钥。
