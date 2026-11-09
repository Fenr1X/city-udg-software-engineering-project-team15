# DevCollab 项目文档索引

> 远程核查与整理：2026-10-13；已提交工作覆盖至 2026-09-30。main 基线仍为 `018a5f7`，另汇总吴凌云前端框架与温尔轩看板/测试分支。三份个人周记录保持 9 月 8–28 日，不表示整个课程项目已完成。

## 阅读顺序

| 材料 | 内容 |
| --- | --- |
| [问题定义](01-charter/problem-statement.md) | 使用对象、痛点、边界与成功目标 |
| [路线图](roadmap.md) | 三个 Sprint 的依赖和交付门槛 |
| [产品待办](02-requirements/product-backlog.md) | 故事、验收标准、责任人和当前状态 |
| [非功能需求](02-requirements/nfr-architecture.md) | 性能、权限、恢复和可维护性 |
| [架构](03-design/architecture.md) / [数据模型](03-design/data-model.md) | 当前实现与目标设计 |
| [前端范围决策](03-design/adr/ADR-0000-template.md) | 本次只交付基础编辑器的依据 |
| [CRDT](03-design/adr/ADR-0001-crdt-vs-ot.md) / [授权](03-design/adr/ADR-0002-authorization-model.md) / [AI](03-design/adr/ADR-0003-ai-streaming.md) | 后续设计及待验证假设 |
| [Sprint 1](04-process/sprint-plans/sprint1.md) | 27 点计划与阶段状态 |
| [风险](04-process/risk-register.md) / [贡献](04-process/contributions.md) / [燃尽记录](04-process/burndown/README.md) | 进度依据和过程缺口 |
| [团队工作台账](04-process/team-work-log.md) | 3 位已提交成员、5 次提交、3 个分支及集成边界 |
| [阶段复盘](04-process/meeting-minutes/minutes-template.md) | 三周回顾及后续讨论事项 |
| [第 1 周](04-process/weekly-records/2026-09-08_09-14.md) / [第 2 周](04-process/weekly-records/2026-09-15_09-21.md) / [第 3 周](04-process/weekly-records/2026-09-22_09-28.md) | 肖人元的三份工作记录 |
| [测试计划](05-evaluation/test-plan.md) / [评估约定](05-evaluation/evaluation-contract.md) / [结果](05-evaluation/results.md) | 已有验证、待测场景和结果口径 |
| [看板测试原文](05-evaluation/test-run-2026-09-29.md) | 温尔轩的 9 月 29 日记录；9 月 30 日提交，本轮归档 |
| [答辩](06-deliverables/presentation.md) / [演示脚本](06-deliverables/demo-video-script.md) / [报告](06-deliverables/final-report.md) | 可使用的阶段交付稿 |
| [本次文档评审说明](06-deliverables/document-review.md) | 变更范围、校验方法与人工核对项 |

## 状态与证据口径

- **已实现 / 分支已提交**：可定位到对应代码，须同时注明分支与合并状态；不自动等同于已测试或已验收。
- **历史验证通过**：编辑器有构建/浏览器摘要，原始脚本和截图未入库；看板有已提交的执行记录及构建输出，截图未入库。本轮均未重跑。
- **部分完成**：只覆盖故事的一部分验收标准，整条故事不计为 Done。
- **计划 / 待验证**：设计或测试方案已经明确，尚不能据此宣称实际结果。
- **未记录 / 待确认**：缺少原始记录，如工时、会议出席、评审意见和实际燃尽数据。未提交成员本轮暂不纳入。

## 基线与团队成果

| 成员 | 已提交工作 | 位置与验证 |
| --- | --- | --- |
| 肖人元 | 初始工程/文档骨架；Tiptap 编辑器、路由、依赖、说明 | main：`74bbb17`、`018a5f7`；编辑器有历史冒烟摘要 |
| 吴凌云（wly） | 登录注册、API/认证状态、路由守卫、文档与看板资源列表、新建、开发 Mock | `sprint1前端骨架`：`cbc4f81`；未合并 main，运行/联调待验证 |
| 温尔轩 | 三列示例看板、列/卡片组件、测试方法与记录 | F 分支：`00cb80d`、`2be8f18`；未合并 main，历史看板 5 项检查通过 |

本地 main 仍是独立编辑器；登录/列表和看板 UI 是不同成员分支的成果，尚未形成统一验收版本。所有分支均未完成正文保存、真实会话/成员鉴权、多人同步或 AI。Mock 和示例卡片不能作为真实业务或团队进度数据。

`wly` 实名吴凌云由用户确认，工作对应原 A 的前端框架职责；C 为肖人元，F 为温尔轩。未提交成员按本轮要求暂不纳入贡献汇总，原需求中的角色分工仍作为目标设计保留。

三份个人周记录的具体开发日程为回顾估计；Git 时间是可核查节点。吴凌云和温尔轩的 9 月 29–30 日提交单列于团队台账，不倒填至 9 月 8–28 日。课程周与自然周仍不强行映射。
