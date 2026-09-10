# Bounded Problem Statement(有界问题定义)

> 课程要求(Slide 23):Name the user, workflow, trigger, and current failure. State one measurable outcome plus explicit non-goals. Resolve ambiguities before implementation begins.

## 1. User(谁在用)

软件开发团队(5–8 人的学生团队或初创小组),在 Agile/Scrum 流程中工作,角色含 PO、开发、测试。

## 2. Workflow(什么工作流)

Scrum 团队每周要:写需求/设计文档与会议纪要 → 把文档中的待办转成任务 → 在看板上跟踪 Sprint → 全员对任务状态达成一致。

## 3. Trigger(什么触发使用)

Sprint Planning 前后:PO 整理需求文档并拆任务;站会时成员更新任务状态;评审前整理纪要。

## 4. Current Failure(现状的痛点)

- 文档(Docs/飞书)与任务看板(Jira/Trello/GitHub Projects)割裂:纪要写完,任务要人工二次录入,易漏易漂移;
- 普通文档工具无面向开发流程的结构化能力(任务字段、Sprint 状态、权限分级);
- 团队没有专职 PM,AI 辅助(Task 提取、纪要润色)缺位,重复劳动多。

## 5. Measurable Outcome(可度量目标,评估契约冻结前不得改动)

- 团队用本工具完成一次完整 Sprint 规划:文档 → 任务卡片零人工转录,AI 提取的待办准确率经 3 名真实用户评判 ≥ 80%;
- 2+ 人并发编辑同一文档/看板时,端到端同步延迟 P95 < 500ms(基线测量方法见评估契约);
- Baseline → Change → Measure:先记录团队现状工作流(工具组合、任务转录耗时),引入本工具后同场景复测,对比记录于 `05-evaluation/results.md`。

## 6. Non-goals(明确不做)

- 不做即时通讯/音视频会议;
- 不做通用云文档(格式兼容、模板市场等大众功能);
- 不做 CI/CD 或代码托管功能;
- 不做移动端。

## 7. Resolved Ambiguities(开工前必须逐条敲定,Week 2 Planning 会上确认)

- [ ] AI 提取"待办"的判定标准(什么算一条任务:动作、负责人、期限?);
- [ ] 看板与文档的关联模型(每个文档绑定一个 board,还是自由关联?);
- [ ] 角色权限的最小集(owner/editor/viewer 是否够用)。
