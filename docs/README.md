# DevCollab 文档索引

更新：2026-11-23。当前 C 增量在 `codex/member-c-editor-ai-20261122`，基于 `codex/submission-ready-20261121`；整合此前成员模块及 B 的 11 月 17 日更新，包含 11 月 22 日修复。今天 fetch 得到 B 的 `72dc74b` 及 `member_E` 的 `42eed22`，尚未合入当前分支。远程 main 仍是 Sprint 1，不应作为完整演示入口。

| 阅读入口 | 用途 |
| --- | --- |
| [C 当前可做工作与记录缺口（11 月 23 日）](06-deliverables/member-c-next-work-2026-11-23.md) | 最新远程提交、S3 下一步和记录覆盖情况；今天未合并/重测新代码 |
| [C 完成清单与剩余项](06-deliverables/member-c-status-2026-11-22.md) | 本轮范围、验收状态及外部依赖 |
| [11 月 22 日报告补充](06-deliverables/member-c-addendum-2026-11-22.md) / [HTML](06-deliverables/member-c-addendum-2026-11-22.html) / [PDF](06-deliverables/member-c-addendum-2026-11-22.pdf) | 当前功能与测试；与 11 月 21 日报告一起阅读 |
| [C 个人材料草稿](06-deliverables/member-c-personal-draft.md) / [评审请求](06-deliverables/member-c-review-request-2026-11-22.md) | 事实简介、反思提纲、待本人确认；未批准 PR |
| [11 月 22 日证据](05-evaluation/evidence/2026-11-22/README.md) | 25 编辑器/AI、34 浏览器、20 权限及源文件哈希 |
| [11 月 21 日交付快照](06-deliverables/submission-status-2026-11-21.md) | 历史成果与当时缺口；AI UI/光标状态由本次清单更新 |
| [路线图](roadmap.md) / [产品待办](02-requirements/product-backlog.md) | 三阶段范围、已验证与部分实现 |
| [NFR](02-requirements/nfr-architecture.md) / [架构](03-design/architecture.md) / [数据模型](03-design/data-model.md) | 真实部署、取舍、授权和存储边界 |
| [团队台账](04-process/team-work-log.md) / [贡献](04-process/contributions.md) | Git 归属、完整已知名单、待确认身份 |
| [S1](04-process/sprint-plans/sprint1.md) / [S2](04-process/sprint-plans/sprint2.md) / [S3](04-process/sprint-plans/sprint3.md) | 历史计划及基于证据的回顾；不伪造会议 |
| [燃尽记录与计划图](04-process/burndown/README.md) / [风险](04-process/risk-register.md) | 更新至 11 月 23 日；S1 图仅理想参考，实际曲线仍缺原始点数；含最新接口/协作者集成风险 |
| [个人记录与覆盖索引](04-process/weekly-records/README.md) | 共 9 份，整理至 11 月 23 日；七天记录、跨周汇总与单日补充分别标明 |
| [评估协议](05-evaluation/evaluation-contract.md) / [测试计划](05-evaluation/test-plan.md) / [结果](05-evaluation/results.md) | 方法、运行命令、原始数据与适用范围 |
| [修复后证据](05-evaluation/evidence/2026-11-21/after-fix/README.md) | 34 项浏览器、20 项权限、1,200 次同步操作及截图 |
| [报告源稿](06-deliverables/final-report.md) / [PDF](06-deliverables/final-report.pdf) / [HTML](06-deliverables/final-report.html) | 正文 10,058 词、摘要 150 词、16 页 PDF；个人声明和正式排版需审阅 |
| [七分钟演示](06-deliverables/presentation.html) / [PDF](06-deliverables/presentation.pdf) / [讲稿](06-deliverables/presentation.md) | 可离线打开的七页 HTML 展示与七页 PDF |
| [词数核算](06-deliverables/word-count.json) / [交付复核](06-deliverables/validation/README.md) | 导出、导航、本地链接与证据哈希等实际检查 |
| [演示录制脚本](06-deliverables/demo-video-script.md) | 真实功能的录屏步骤；脚本不等于视频 |
| [文档复核](06-deliverables/document-review.md) / [AI 辅助记录](04-process/agent-assistance.md) | 本轮修改与人工评审待办 |

**日期口径：**原 final-report、presentation、word-count 和 validation 目录仍是 11 月 21 日快照，未覆盖本次新增功能。当前交付必须包含 11 月 22 日补充报告、证据与演示步骤，旧词数不包含补充稿。

已实现、测试通过、人工验收是不同状态。构建成功不代表后端单元测试通过；本地结果不代表远程 CI 或生产环境通过。早期测试和个人回顾保留原日期，不能替代每周真实会议、工时和实际燃尽。9 月阶段报告归档至 `06-deliverables/archive/`。

成员：吴凌云 72610720（A）、韩文健 学号待定（B）、肖人元 72610884（C）、孙瑞延 72610534（D）、朱门第 学号待定（E）、温尔轩 72610048（F）。`Capybaza` 与朱门第的身份映射尚未确认。
