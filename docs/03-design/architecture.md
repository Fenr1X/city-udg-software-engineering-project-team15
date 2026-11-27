# 当前系统架构

更新：2026-11-27；团队审阅分支 `codex/team-integration-20261127`，被测代码 `7d291a8`。已合入 B/D、E、F 更新，AI 使用本地模型桩；[整合与剩余分工](../06-deliverables/team-integration-2026-11-27.md)。

```mermaid
flowchart LR
  UI[Vue3 / Tiptap / Yjs 浏览器] -->|REST / Bearer| API[Spring Boot :8080]
  UI -->|WebSocket / Yjs 房间| WS[Hocuspocus 2.15.3 :1234]
  WS -->|内部服务凭据和用户 JWT / 授权回调| API
  API --> META[(H2 standalone / MySQL dev-prod)]
  WS --> SNAP[(SQLite CRDT 快照)]
  UI -->|Bearer fetch SSE / 仅预览| API
  UI -->|/collab/virtual-peer / owner Bearer| PEER[peer HTTP :1235]
  PEER -->|独立 Provider / 复用 owner token| WS
  PEER -->|内部 key 和 owner token / 生成| API
  API -.->|测试时为本地模型桩| LLM[OpenAI 兼容模型接口]
```

资源目录、成员资格、密码和权限在 Spring；文档正文与看板列/卡片在共享 Y.Doc。`doc_document.id` 是关系主键，`doc_id` 是业务 UUID/房间名，不能混用。Yjs 看板状态不镜像到 REST；D 新增的 doc_task 是独立 REST 待办存储，二者未自动互通，需要团队确认验收范围。关系库和 SQLite 没有分布式事务，跨库删除/备份协调仍是技术债。

浏览器先取真实用户和资源元数据，拿到 `myRole` 后打开 Provider。注册返回 token，`/api/users/me` 返回数字账户 ID 和用户名；UI 同时展示可用于邀请的账户 ID。owner 管理成员，editor 编辑内容，viewer 只读。邀请支持 username 或数字 ID（二选一），当前 UI 使用数字 ID；尚无用户搜索。

WS 新连接调用 `GET /api/collab/authorize?docId=...`，带用户 Bearer 与内部服务头。后端决定 allowed/role/readOnly。每条入站协议消息在实际处理前等待一次授权，viewer 由服务端 readOnly 拒写；文档加载后再次检查，空闲连接约每秒检查，回调限时 2s。任何角色变化、会话失效、非成员或回调故障会锁定只读、通知并关闭连接；刷新重新取得合法权限。前端权限失效状态是锁存状态，同步事件不会重新启用编辑。

这种方式避免仅在握手检查导致旧连接越权，但每条协议消息都有 REST 成本，后端故障也会影响协作可用性。空闲连接在下一次轮询完成前可能仍接收，回调后发生撤销仍有在途竞态。后端内部通知已接到 WS HTTP 端口 `/internal/permission-changed`；通知可能早于事务提交，空闲重验兜底。未实现事务式权限版本屏障或可靠跨进程失效总线，不能描述为“立即、无窗口”。

卡片编辑只提交用户改动的字段，保留他人对未修改字段/位置的变更；远端已删除则阻止旧草稿复活。共享数组可能留有并发移动的旧引用，展示层按有效归属去重并确定顺序。删除非空列需确认，按当前 `card.columnId` 删除，避免误删已移至其他列的卡片。相关验证不等于所有并发组合都已证明正确。

peer 成功等待 server SyncStatus ACK，复用 owner token；独立受限身份、生成中撤权/409、异常恢复待验证，写入后取消不保证回滚。协同状态由 SQLite 扩展持久化。页面“已同步”仅表达 Provider 同步状态，无法单独证明磁盘提交；测试关闭旧客户端再重启读取，验证正常重启恢复。断电/备份/写盘失败另列待测。

启动使用 `scripts/start-local.ps1`：Windows Node24/JDK17/Maven3.9，`.local-run` 分离 H2/SQLite 与日志。数据库、依赖、工具链及凭据不入 Git。Docker/MySQL 保留成员配置，未验证其全链路。模块归属见[贡献表](../04-process/contributions.md)，实际证据见[结果](../05-evaluation/results.md)。
