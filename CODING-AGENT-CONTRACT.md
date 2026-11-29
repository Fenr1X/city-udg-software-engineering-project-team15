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
| 2026-11-29 | 肖人元/72610884（C） | 优化12/1展示及双语提词，无独立远程Issue号 | 优化五分钟主屏、隐藏五页备用；十页补中英分段口播/时间/操作/转场；生成离线大字提词并检查PDF/备注/浏览器交互和候选包；不调用真实模型、不代填彩排 | 延续[草稿PR #1](https://github.com/Fenr1X/city-udg-software-engineering-project-team15/pull/1)；[本轮评审范围](docs/06-deliverables/submission-review-request-2026-11-29.md)，提交版本以该PR实际diff为准 | 待owner通读、按实际用语和语速核对；未代填接受或合main |
| 2026-11-29 | 肖人元/72610884（C） | GitHub公开迁移，无独立远程Issue号 | 按明确授权公开现有文档，保留13分支/作者/真实日期；核对匿名源码历史访问及远程CI，更新报告链接和候选包 | [草稿PR #1](https://github.com/Fenr1X/city-udg-software-engineering-project-team15/pull/1)；[发布与检查记录](docs/06-deliverables/github-publication-2026-11-29.md)，首批9851e7b三项CI通过 | 待owner通读及真实组员评审；未代填批准、合main或上传Canvas。下方“未提交/PR未创建”保留各批次当时状态 |
| 2026-11-22 | 肖人元 / 72610884（C） | US-202/206/401/402、403 UI、404；远程 Issue 号待核实 | 基于现有模块补协作反馈、AI 预览确认与任务导入；使用本地模型桩，不配置真实密钥；附测试/理由/文档 | `codex/member-c-editor-ai-20261122`；[评审正文](docs/06-deliverables/member-c-review-request-2026-11-22.md)，实际 PR 待创建 | 待本人通读和真实评审；未代填接受，未合并 main |
| 2026-11-27 | 肖人元/72610884（C） | 检查并统筹成员新增提交；真实远程Issue号未提供 | 在独立审阅分支合并D（含B）、E、F；修接口/peer生命周期与测试隔离，模拟模型回归，更新证据/分工/过程；不合main、不调用真实模型 | `codex/team-integration-20261127`；[评审正文](docs/06-deliverables/team-integration-review-request-2026-11-27.md)，实际PR状态见该文 | 待本人通读及真实组员批准、远程检查；未代填接受 |
| 2026-11-27 | 肖人元/72610884（C） | 12月1日展示准备，无独立远程Issue号 | 制作5分钟PPT/PDF、双语备注与现场流程；准备专用资源并验证默认本地栈；不修改产品代码、不调用真实模型 | 同一审阅分支工作区；[新增评审范围](docs/06-deliverables/team-integration-review-request-2026-11-27.md)，本批未提交/推送，实际PR未创建 | 待本人复核、真人彩排及实际批准；未代填接受 |
| 2026-11-29 | 肖人元/72610884（C） | 接入当前Codex API，无独立远程Issue号 | 适配Responses与LLM代理；凭据仅注入本机后端；附60/5/32项测试及4次真实项目调用证据、理由与复现说明 | 同一审阅分支工作区；[评审正文](docs/06-deliverables/codex-api-review-request-2026-11-29.md)，本批未提交/推送，实际PR未创建 | 待本人通读、组员批准及远程检查；未代填接受或合并 |
| 2026-11-29 | 肖人元/72610884（C） | 本地提交候选，无独立远程Issue号 | 流式限时/后台取消、回归、IEEE报告/PPT、真实记录和干净包；保留原作者和待人工事项 | 同一审阅分支工作区；[本轮评审正文](docs/06-deliverables/submission-review-request-2026-11-29.md)，实际PR未创建 | 待owner通读、组员批准和远程检查；未代填接受/合main/向外提交 |
| 2026-11-29 | 肖人元/72610884（C） | 近期个人工作记录，无独立远程Issue号 | 接续11/9后按原模板整理三份近期记录，依据Git与既有测试/交付证据，保留缺失活动和未知工时，附字段/日期/链接检查 | 同一审阅分支工作区；[本轮评审正文](docs/06-deliverables/submission-review-request-2026-11-29.md)和[记录索引](docs/04-process/weekly-records/README.md)，实际PR未创建 | 待本人通读与修改确认；不代填反思、评审接受或提交记录 |
| 2026-11-29 | 肖人元/72610884（C） | 教师最终通知核对，无独立远程Issue号 | 核对正式截止/Canvas及Week 1报告要求，更新首页与文档/导出/候选包，记录待补队名和GitHub及真实过程材料；只做材料检查 | 同一审阅分支工作区；[通知清单](docs/06-deliverables/submission-notice-2026-11-29.md)及[本轮评审正文](docs/06-deliverables/submission-review-request-2026-11-29.md)，实际PR未创建 | 待本人通读；未代填批准、仓库访问成功或正式上传 |
