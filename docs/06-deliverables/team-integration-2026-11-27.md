# 团队整合记录（2026-11-27）

已执行 `git fetch origin --prune`，把 B/D/E/F 的新提交整合到 `codex/team-integration-20261127`。被测代码 SHA 为 `7d291a85a5866cfeb7fb72697a55cda0d32247d1`。归档提交为 `693f2b4`，`main` 保存 Sprint 1 的历史快照。

## 远程提交与归属

| 成员 / 作者 | 远程分支 | 核查 HEAD | 本轮处理 |
| --- | --- | --- | --- |
| A 吴凌云 | `feat/meberA_sprint3` | `9e24835`（11/9） | 未见更新；此前成果在集成历史中 |
| B 韩文健 | `feat/member-b` | `72dc74b`（11/23） | 含 `ae8e2f2` 安全材料；已经 D 分支进入，避免重复合并 |
| C 肖人元 | `codex/member-c-editor-ai-20261122` | `70bee79` | 作为本轮基线；11/23 文档由 `369b72b` 保存 |
| D 孙瑞延 | `feat/member-d` | `759c02b`（11/24） | `d04c5a4` 合并：资源/成员、REST 待办、权限事件、JUnit/Swagger |
| `member_E` 作者 Capybaza（实名待确认） | `member_E` | `42eed22`（11/23） | `4e60666` 合并：AI 虚拟协作者 Provider 与 UI，并修正生命周期/写入确认 |
| F 温尔轩 | `codex/member-f-ci-20261125` | `a52e4ca`（11/26） | `7a48509` 合并：浏览器测试、并发检查/CI 和历史评估材料 |

原实现归原作者；C 的集成、兼容修复和验证另记。表中分支作者沿用 Git 署名。D 提交说明中的“Sprint 4”按原名保留，课程仍按 S1/S2/S3 组织。

## 合并后修复

- 统一 DocumentController / DocMemberController / DocumentService，消除重复路由；保留 editor 的 PATCH、role/myRole，前端完整读取分页。username 邀请与 userId 兼容更新共存，owner 保护保留。
- standalone 增加与 MySQL 对齐的 doc_task 迁移；文档删除清理成员和 REST 待办。跨文档待办查找返回 HTTP 404。
- peer 加 ws polyfill、30 秒总限时、请求体 64 KiB 限制、Bearer 认证、字段校验、同文档互斥与总并发 4、断连取消和资源清理；生成结果以纯文本追加。成功返回等待 server SyncStatus ACK，修正 ACK 早于 synced 的事件时序。
- 权限变更通知接入协同 WS 的 HTTP 端口；保留逐消息及 1 秒空闲重验。通知早于后端事务提交仍有竞态，不能宣称瞬时撤权。
- Vite `/collab` 转发 peer；前端直接写入与预览操作互斥，关闭/卸载/失权触发 abort。隔离各回归端口，peer 状态测试加入 CI 和本地验证。

## 合并版本验证

| 检查 | 结果 |
| --- | --- |
| Maven package / JUnit | 43 PASS，0 失败/错误/跳过，BUILD SUCCESS |
| 前端 Node runner | 19 PASS；内部旧断言不重复累计 |
| AI peer 状态测试 | 3 PASS；文本 helper assert 另列通过 |
| 前端类型检查 / 构建 | 通过；256 modules；Workspace 731.82 kB / gzip 236.95 kB，仍有 >500 kB 提醒 |
| 编辑器 / API / AI 联调 | 32 PASS |
| 看板浏览器 / REST | 35 PASS |
| 权限专项 | 20 PASS |
| F 双端并发入口 | 同卡唯一收敛、同文档双写及刷新收敛通过；0 性能样本 |

[本轮原始证据与复现](../05-evaluation/evidence/2026-11-27-team-integration/README.md)。Maven 运行于 `c57057b`，随后 `7d291a8` 仅调整回归端口/验证接线；Java 未变。使用本地模型桩，未配置真实密钥；F 的历史性能和人工验收自述各自保留适用版本，不作为本轮实测。

## 验证范围

本轮使用本地模型桩和隔离的 H2/SQLite。虚拟协作者使用触发者的 owner token。服务端 SyncStatus 表示文档已应用更新。REST 待办和 Yjs 看板各自存储。有关权限时序、持久化和可复现性的详细边界见[评估结果](../05-evaluation/results.md)。
