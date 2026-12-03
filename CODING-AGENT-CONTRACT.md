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
| 2026-12-02 | 肖人元/72610884（C） | 精简交付入口，无独立远程Issue号 | README仅列最终报告、带声PPT及C个人反思PDF，移除重复更新横幅及历史交付导航并同步GitHub | 延续[草稿PR #1](https://github.com/Fenr1X/city-udg-software-engineering-project-team15/pull/1)，范围为[README](README.md)及本行记录 | 待owner实际评审；确认仅3个最终材料链接、目标文件存在且非空，Markdown表格渲染及diff格式检查通过 |
| 2026-12-02 | 肖人元/72610884（C） | README启动说明显示异常，无独立远程Issue号 | 将本地入口改为显式Markdown链接，整理环境/启动/端口/数据说明，拆分长PowerShell命令并同步GitHub | 延续[草稿PR #1](https://github.com/Fenr1X/city-udg-software-engineering-project-team15/pull/1)，范围为[README](README.md)及本行记录 | 待owner实际评审；3个PowerShell示例语法检查通过，820px浏览器渲染确认链接目标正确、无字面加粗符号及横向溢出，diff格式检查通过 |
| 2026-12-02 | 肖人元/72610884（C） | 个人反思补充件，无独立远程Issue号 | 按现有贡献及问题记录起草663词英文反思、导出2页独立PDF/HTML并补入口；用户明确选择上传GitHub；不重导已提交报告、不代填个人批准 | 延续[草稿PR #1](https://github.com/Fenr1X/city-udg-software-engineering-project-team15/pull/1)；[源稿](docs/06-deliverables/member-c-reflection-2026-12-02.md)、[PDF](docs/06-deliverables/member-c-reflection-2026-12-02.pdf)、[本地核查](docs/06-deliverables/validation/member-c-reflection-2026-12-02.json) | 待本人通读及实际评审；检查段落完整、身份/辅助披露、页内边界、哈希及两页渲染；未代填签字、工时、贡献比例或接受结论 |
| 2026-12-01 | 肖人元/72610884（C） | 第5页改为各Sprint工作介绍，无独立远程Issue号 | 依据Sprint计划及团队记录，更新原版和含视频版第5页三阶段简介与双语备注，同步提词和PDF；保留原版打开中的编辑及第3页有声视频 | 本地文件，后续延续[草稿PR #1](https://github.com/Fenr1X/city-udg-software-engineering-project-team15/pull/1)；[文件及排版核查](docs/06-deliverables/validation/presentation-sprints-2026-12-01/check.json)，本轮未提交/推送 | 待本人复核；两版10页与隐藏状态、其余页内容及备注保留，含视频版仅第5页相关三项ZIP内容变化，视频字节未变，两版第5页渲染一致；未代填人工接受 |
| 2026-12-01 | 肖人元/72610884（C） | 将有声演示视频放入PPT第3页，无独立远程Issue号 | 基于当前打开且含未保存编辑的PPT副本，第三页改为大幅嵌入原始89.514秒视频，点击播放、不静音；另存with-video版本以保留原稿 | 本地文件，后续延续[草稿PR #1](https://github.com/Fenr1X/city-udg-software-engineering-project-team15/pull/1)；[媒体核查](docs/06-deliverables/validation/presentation-video-2026-12-01/embedding-check.json)，本轮未提交/推送 | 待本人复核；PowerPoint重新打开与播放进度检查通过，音轨及原视频字节保留、音量100%，其他页形状/文字/图片、全部备注及隐藏标志核对一致；未代填教室电脑或人工听音验收 |
| 2026-11-30 | 肖人元/72610884（C） | 第3页现场演示口播，无独立远程Issue号 | 按用户顺序整理英文稿，替换第3页双语备注，同步JSON/Markdown/HTML；增加仅更新指定页备注的生成选项，保留现有主屏与其他备注 | 本地工作树，后续延续[草稿PR #1](https://github.com/Fenr1X/city-udg-software-engineering-project-team15/pull/1)；[文件核查](docs/06-deliverables/validation/presentation-nfr-2026-11-30/presentation-demo-notes-2026-11-30.json)，本轮未提交/推送 | 待本人通读及真实评审；PPT仅notesSlide3.xml改变，10页及隐藏状态保留，三种提词格式一致；未代填真人彩排 |
| 2026-11-30 | 肖人元/72610884（C） | AI记录Markdown未排版，无独立远程Issue号 | 修复预览/确认/直接写入Markdown解析，补旧纯文本显式转换，验证安全HTML、协同、撤销/重做及刷新保留 | 本地工作树，后续延续[草稿PR #1](https://github.com/Fenr1X/city-udg-software-engineering-project-team15/pull/1)；[证据及审阅范围](docs/05-evaluation/evidence/2026-11-30-ai-markdown/README.md)，本轮未提交/推送 | 待owner通读及真实评审；前端21、模拟编辑器40、peer状态3及辅助断言通过，类型/构建通过；未代填接受 |
| 2026-11-30 | 肖人元/72610884（C） | LLM未配置报错，无独立远程Issue号 | 修复普通重启未加载已授权Codex API；记忆本机启用选择且不落盘凭据；打通空文档指令预览/直接写入，验证重启、权限与回归 | 本地工作树，后续延续[草稿PR #1](https://github.com/Fenr1X/city-udg-software-engineering-project-team15/pull/1)；[修复、证据及评审范围](docs/05-evaluation/evidence/2026-11-30-llm-startup/README.md)，本批未提交/推送 | 待owner通读及真实评审；后端67、启动器7、模拟联调35通过，另有2次真实调用/5项专项通过；未代填接受 |
| 2026-11-30 | 肖人元/72610884（C） | 用户确认正式队名，无独立远程Issue号 | 将正式队名设为team15，同步报告首页、当前提交清单与缺口；重导出PDF，核查队名一致性、链接及历史证据未变 | 同一分支工作树，延续[草稿PR #1](https://github.com/Fenr1X/city-udg-software-engineering-project-team15/pull/1)；[当前材料核查](docs/06-deliverables/validation/process-evidence-2026-11-30.json)；未提交/推送 | 用户仅确认队名；owner通读及组员材料确认仍待完成，未代填接受 |
| 2026-11-30 | 肖人元/72610884（C） | 整理过程与燃尽证据，无独立远程Issue号 | 按真实Git/既有测试整理24项里程碑、三阶段说明、两图及报告；原字节归档今日9/32/35结果；未知点数保持空，校验历史哈希/链接/导出，不运行产品测试或真实模型 | 同一分支工作树；[具体整理与审阅范围](docs/04-process/burndown/recovery-2026-11-30.md)，后续延续[草稿PR #1](https://github.com/Fenr1X/city-udg-software-engineering-project-team15/pull/1)；本轮未提交/推送，未进入远端diff | 待owner通读及真实评审；未代填接受/会议/工时/个人反思，实际燃尽仍缺 |
| 2026-11-29 | 肖人元/72610884（C） | 优化12/1展示及双语提词，无独立远程Issue号 | 优化五分钟主屏、隐藏五页备用；十页补中英分段口播/时间/操作/转场；生成离线大字提词并检查PDF/备注/浏览器交互和候选包；不调用真实模型、不代填彩排 | 延续[草稿PR #1](https://github.com/Fenr1X/city-udg-software-engineering-project-team15/pull/1)；[本轮评审范围](docs/06-deliverables/submission-review-request-2026-11-29.md)，提交版本以该PR实际diff为准 | 待owner通读、按实际用语和语速核对；未代填接受或合main |
| 2026-11-29 | 肖人元/72610884（C） | GitHub公开迁移，无独立远程Issue号 | 按明确授权公开现有文档，保留13分支/作者/真实日期；核对匿名源码历史访问及远程CI，更新报告链接和候选包 | [草稿PR #1](https://github.com/Fenr1X/city-udg-software-engineering-project-team15/pull/1)；[发布与检查记录](docs/06-deliverables/github-publication-2026-11-29.md)，首批9851e7b三项CI通过 | 待owner通读及真实组员评审；未代填批准、合main或上传Canvas。下方“未提交/PR未创建”保留各批次当时状态 |
| 2026-11-22 | 肖人元 / 72610884（C） | US-202/206/401/402、403 UI、404；远程 Issue 号待核实 | 基于现有模块补协作反馈、AI 预览确认与任务导入；使用本地模型桩，不配置真实密钥；附测试/理由/文档 | `codex/member-c-editor-ai-20261122`；[评审正文](docs/06-deliverables/member-c-review-request-2026-11-22.md)，实际 PR 待创建 | 待本人通读和真实评审；未代填接受，未合并 main |
| 2026-11-27 | 肖人元/72610884（C） | 检查并统筹成员新增提交；真实远程Issue号未提供 | 在独立审阅分支合并D（含B）、E、F；修接口/peer生命周期与测试隔离，模拟模型回归，更新证据/分工/过程；不合main、不调用真实模型 | `codex/team-integration-20261127`；[评审正文](docs/06-deliverables/team-integration-review-request-2026-11-27.md)，实际PR状态见该文 | 待本人通读及真实组员批准、远程检查；未代填接受 |
| 2026-11-27 | 肖人元/72610884（C） | 12月1日展示准备，无独立远程Issue号 | 制作5分钟PPT/PDF、双语备注与现场流程；准备专用资源并验证默认本地栈；不修改产品代码、不调用真实模型 | 同一审阅分支工作区；[新增评审范围](docs/06-deliverables/team-integration-review-request-2026-11-27.md)，本批未提交/推送，实际PR未创建 | 待本人复核、真人彩排及实际批准；未代填接受 |
| 2026-11-29 | 肖人元/72610884（C） | 接入当前Codex API，无独立远程Issue号 | 适配Responses与LLM代理；凭据仅注入本机后端；附60/5/32项测试及4次真实项目调用证据、理由与复现说明 | 同一审阅分支工作区；[评审正文](docs/06-deliverables/codex-api-review-request-2026-11-29.md)，本批未提交/推送，实际PR未创建 | 待本人通读、组员批准及远程检查；未代填接受或合并 |
| 2026-11-29 | 肖人元/72610884（C） | 本地提交候选，无独立远程Issue号 | 流式限时/后台取消、回归、IEEE报告/PPT、真实记录和干净包；保留原作者和待人工事项 | 同一审阅分支工作区；[本轮评审正文](docs/06-deliverables/submission-review-request-2026-11-29.md)，实际PR未创建 | 待owner通读、组员批准和远程检查；未代填接受/合main/向外提交 |
| 2026-11-29 | 肖人元/72610884（C） | 近期个人工作记录，无独立远程Issue号 | 接续11/9后按原模板整理三份近期记录，依据Git与既有测试/交付证据，保留缺失活动和未知工时，附字段/日期/链接检查 | 同一审阅分支工作区；[本轮评审正文](docs/06-deliverables/submission-review-request-2026-11-29.md)和[记录索引](docs/04-process/weekly-records/README.md)，实际PR未创建 | 待本人通读与修改确认；不代填反思、评审接受或提交记录 |
| 2026-11-29 | 肖人元/72610884（C） | 教师最终通知核对，无独立远程Issue号 | 核对正式截止/Canvas及Week 1报告要求，更新首页与文档/导出/候选包，记录待补队名和GitHub及真实过程材料；只做材料检查 | 同一审阅分支工作区；[通知清单](docs/06-deliverables/submission-notice-2026-11-29.md)及[本轮评审正文](docs/06-deliverables/submission-review-request-2026-11-29.md)，实际PR未创建 | 待本人通读；未代填批准、仓库访问成功或正式上传 |


## 2026-12-01 当前委托

肖人元（C/72610884）授权按真实提交整理六人贡献、更新双仓PDF并上传GitHub；随后确认沿用原66点与分工。代理完成原件归档、计划参考、事后摘要、全回归与材料导出，发布跟踪在[12/1记录](docs/06-deliverables/delivery-2026-12-01.md)。原始会议、真实日燃尽、本人反思/出席/批准均未代填。沿用[草稿PR #1](https://github.com/Fenr1X/city-udg-software-engineering-project-team15/pull/1)，owner审阅和合main保留为真实人工决定。
