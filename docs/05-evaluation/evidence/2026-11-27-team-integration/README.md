# 2026-11-27 团队整合验证证据

被测代码：`7d291a85a5866cfeb7fb72697a55cda0d32247d1`，审阅分支 `codex/team-integration-20261127`。后续提交仅整理文档和证据，代码基线按此 SHA 核对。Windows / Node 24.21.0 / JDK 17 / Maven 3.9.9 / Edge 158.0.4370.33。JSON 使用 UTC，主回归为北京时间 11 月 27 日 17:01–17:02。

| 文件 | 实际结果与范围 |
| --- | --- |
| [build-checks.json](build-checks.json) | Maven 43 项、前端 Node runner 19 项、peer 状态 3 项通过；类型检查、构建通过。辅助函数使用普通 assert，单列不累加。Maven 在 c57057b 运行；7d291a8 未改 Java |
| [editor-ai.json](editor-ai.json) | 32 PASS：编辑器/AI、B/D 分页与成员契约、权限 SSE、D REST 待办、peer HTTP/写入/错误路径 |
| [kanban.json](kanban.json) | 35 PASS：真实账号、看板/列/成员、viewer 拖拽拒绝、同步、刷新和正常重启 |
| [security.json](security.json) | 20 PASS：REST/原始 WS 权限与已列故障场景；有限观察窗口 |
| [member-f-browser-concurrency.json](member-f-browser-concurrency.json) | 两会话同卡唯一收敛、同文档双写及刷新收敛通过；samples/rounds 为空，0 性能样本 |
| [team-ai-direct-write.png](team-ai-direct-write.png) | 模型桩生成纯文本后，独立 Provider 写入的浏览器截图；不是人工验收 |
| [editor-ai-before-port-fix.json](editor-ai-before-port-fix.json) / [kanban-before-port-fix.json](kanban-before-port-fix.json) | 保留 c57057b 阶段结果：编辑器通过，嵌套看板因 WS 1235 与 peer 默认 1235 冲突启动失败；不能当最终成功证据 |
| [manifest.json](manifest.json) | 证据及关键源文件 SHA-256；manifest 不自哈希 |

原始 JSON 的 `workingTree: true` 由脚本固定输出，不能据此认定本轮源码未提交；以 `baseCommit` 和 manifest 核对。日志、数据库、密码/令牌、测试 JWT 与模型凭据不归档；截图中的名称为自动生成的测试用户标识。

## 修复与复现

跨文档待办不存在时原返回 HTTP 400，已将业务码 1301 映射为 404。看板的三个协同启动/重启点均设置 peer 11235，WS 保持 1235。修复后从头运行完整回归，不能只以受影响的单项通过代替最终结果。

安装依赖并 `mvn package` 后，在 `code/frontend` 中运行：

```powershell
$env:EDITOR_FULL_REGRESSION='1'
& 'C:/Program Files/nodejs/node.exe' tests/editor-ai.e2e.mjs
```

脚本自管隔离后端 18082、WS 1237、peer 11237、Vite 5177、模型桩 18765，并在结束清理子进程。嵌套看板使用 WS 1235 / peer 11235 / Vite 5175。`code/collab-server` 的 `npm test` 含文本 helper 和 3 项状态测试；基础验证脚本/CI 已接入。正式环境启动端口仍见根 README。

## 实际边界

使用真实 Spring/H2/Hocuspocus/SQLite/Edge 和本地模型桩，没有调用真实模型。独立 Provider 当前复用触发 owner token，未形成独立受限 AI 身份；成功响应等待 server SyncStatus ACK，该 ACK 不代表 SQLite flush。写入后取消不保证回滚。未验证生成中撤权、真实并发 409、异常终止恢复、第二位真人、实体 IME、其他浏览器或远程 CI。

D 的关系库 `doc_task` REST 待办与现有 Yjs 看板分开存储，没有自动互通；C 的候选确认导入 Yjs 看板是另一条已测链路。[统筹与剩余分工](../../../06-deliverables/team-integration-2026-11-27.md)。
