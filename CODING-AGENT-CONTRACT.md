# 编码代理使用契约(Coding Agent Use Contract)

> 课程要求(Slide 27):Delegate bounded tasks with repository context and explicit constraints. Require tests, rationale, and a reviewable pull request. Team members own, challenge, and may reject every output.

## 允许的委托方式

1. 委托的任务必须有界:一个 Issue、明确的验收标准与约束(输入/输出/不许改动的范围);
2. 委托时提供仓库上下文:相关文件路径、接口契约、风格约定;
3. 代理产出必须以 PR 形式交付:附测试(或手动验证步骤)与设计 rationale,可评审。

## 团队所有权(不可让渡)

- 每个 AI 产出 PR 必须有一名成员作为 **owner**,owner 通读全部 diff,能逐行解释;
- owner 有义务**挑战与拒绝**不合理的产出;拒绝理由写入 PR 评论(这是过程证据);
- 禁止未经评审直接合并 AI 产出;CI 与人工评审双闸门。

## 记录(每次委托追加一行)

| 日期 | 委托人 | Issue | 委托内容(有界任务) | 代理产出 PR | Owner 评审结论(接受/修改后接受/拒绝+理由) |
|------|--------|-------|----------------------|-------------|---------------------------------------------|
| 2026-11-22 | 肖人元 / 72610884（C） | US-202/206/401/402、403 UI、404；远程 Issue 号待核实 | 基于现有模块补协作反馈、AI 预览确认与任务导入；使用本地模型桩，不配置真实密钥；附测试/理由/文档 | `codex/member-c-editor-ai-20261122`；[评审正文](docs/06-deliverables/member-c-review-request-2026-11-22.md)，实际 PR 待创建 | 待本人通读和真实评审；未代填接受，未合并 main |
| 2026-11-27 | 肖人元/72610884（C） | 检查并统筹成员新增提交；真实远程Issue号未提供 | 在独立审阅分支合并D（含B）、E、F；修接口/peer生命周期与测试隔离，模拟模型回归，更新证据/分工/过程；不合main、不调用真实模型 | `codex/team-integration-20261127`；[评审正文](docs/06-deliverables/team-integration-review-request-2026-11-27.md)，实际PR状态见该文 | 待本人通读及真实组员批准、远程检查；未代填接受 |
