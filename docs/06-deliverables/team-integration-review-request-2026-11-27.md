# 评审请求：整合 B/D/E/F 更新并验证前后端协作

源分支：`codex/team-integration-20261127`；建议目标：`codex/member-c-editor-ai-20261122`（本轮基线，分阶段评审）；main 仍为 S1，不直接合并。

## 可复制 PR 正文

成员新接口与现有前端存在重复路由、分页/角色契约差异，虚拟协作者写入及测试服务端口也需统一。本次合入 D（已含 B）、E 和 F，保留原作者，修复资源/成员兼容、H2 REST 待办、peer ACK/超时/取消与权限通知，以及隔离测试端口。前端现可在模型桩下经独立 Provider 直接追加纯文本，并保留原有预览确认和候选导入链路。

代码回归基线 `7d291a8`：Maven 43 项、前端 Node runner 19 项、peer 状态 3 项、编辑器/API/AI 32 项、看板 35 项、权限 20 项，以及双端同卡/同文档检查通过；类型检查/构建通过。Maven 在 c57057b 运行，后续仅测试端口/CI 接线变化；证据含源文件 SHA-256 与失败修复经过。[统筹](team-integration-2026-11-27.md) / [证据](../05-evaluation/evidence/2026-11-27-team-integration/README.md)。

需关注：peer 复用触发 owner token，SyncStatus ACK 不代表 SQLite flush，写入后取消不保证回滚；D REST 待办与 Yjs 看板未自动互通。生成中撤权/409、异常恢复、真人/实体 IME、真实模型与远程 CI 未在本轮验证。F 历史性能结果不作为本版新测量。Workspace >500 kB 提醒仍在。

建议 owner 肖人元（C）通读全部 diff，至少一名真实组员批准，并取得可核实远程检查后再决定目标分支/main。请审阅接口兼容、owner 保护、授权时序、peer 资源回收/ACK、测试隔离和文档证据边界。个人反思/贡献签认由本人完成。

## 实际交付状态

- 分支推送：已推送 `codex/team-integration-20261127`；代码基线为 `7d291a8`，统筹/证据提交为 `b7a6a6121043c03d08962a5f8011604040bdd9e9`，已用 `git ls-remote` 核对远程一致。此后的交付状态更新仅修改文档。
- 实际 PR：尚未创建；Browser Use 连接返回 `UNAUTHORIZED`，要求重新认证，无法通过该连接创建 PR。此文件保留完整可审阅正文。
- owner 通读/接受、其他组员批准：待实际记录。
- 远程 CI：尚无已核实运行；Gitee 不自动执行 GitHub Actions。
