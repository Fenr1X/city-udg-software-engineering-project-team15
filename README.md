# DevCollab —— AI 驱动的敏捷开发团队协作空间

> **Software Engineering Tool for developer teams**: real-time collaborative documentation + sprint kanban + AI virtual teammate, for software development teams to run their Agile workflow.
>
> 面向软件开发团队的工程协作工具:协同撰写需求/设计文档与会议纪要、看板管理 Sprint 任务、AI 虚拟队友从文档中提取任务并协助写作。定位是 **scrum / project management / requirement tracking tool**(见课程 Slide 8 示例),服务开发者工作流,而非普通大众应用。

## Team *(Week 1 填写)*

| 项目 | 内容 |
|------|------|
| Team name | *(待定,如 Panda)* |
| Project name | DevCollab |
| Members | *(姓名 + 学号,按 CHAN Tai Man 54321987 格式)* |
| Repository | *(GitHub 链接)* |
| Task board | *(GitHub Projects 链接)* |

## Repository Map(周证据索引 Weekly Evidence Index)

| 目录 | 内容 | 对应课程要求 |
|------|------|--------------|
| `code/` | 工程源码:`backend/`(Spring Boot 3)、`collab-server/`(Hocuspocus)、`frontend/`(Vue3) | 项目源代码 |
| `docs/01-charter/` | 有界问题定义(bounded problem statement) | Slide 23 |
| `docs/02-requirements/` | Product Backlog、用户故事、非功能需求 + 架构选型论证 | Slide 4 |
| `docs/03-design/` | 架构设计、数据模型、ADR 决策记录 | NFR → 架构选项 + rationale |
| `docs/04-process/` | Sprint 计划、会议纪要、燃尽图、风险登记册、贡献度表 | Slides 5, 14, 26, 28 |
| `docs/05-evaluation/` | 评估契约、测试计划与结果 | Slides 24, 29 |
| `docs/06-deliverables/` | 最终报告(IEEE ToSE 格式)、答辩 slides、演示视频脚本 | Slides 16-20 |
| Issues & PRs | 需求→结果的可追溯链(issue 记录问题与验收标准,PR 关联代码/测试/评审) | Slide 25 |
| `.github/` | Issue/PR 模板、CI 状态检查 | Slides 25, 29 |

## Quick Start(骨架已可启动;一键 docker compose 由 TECH-105 合入)

```bash
# 1) 业务后端(需本地 3306 MySQL)
cd code/backend && mvn spring-boot:run          # http://localhost:8080

# 2) 协同服务
cd code/collab-server && npm i && npm run dev   # ws://127.0.0.1:1234

# 3) 前端
cd code/frontend && npm i && npm run dev        # http://localhost:5173
```

> 代码骨架仅含框架与入口,功能按 Sprint Backlog 认领实现(各模块 README 有 TODO 清单)。首次提交 lockfile 后,取消 `ci.yml` 中的注释即可启用 CI。

## Weekly Evidence Convention(周证据约定)

1. 所有工作以 Issue 可见:用户故事、缺陷、技术债各用对应模板;
2. 每周至少一次 standing meeting,纪要当周提交到 `docs/04-process/meeting-minutes/`;
3. 每个 Sprint 末更新:燃尽图归档、风险登记册、贡献度表(故事点/小时);
4. PR 必须关联 Issue(`Closes #N`),通过 CI 状态检查后方可合并。
