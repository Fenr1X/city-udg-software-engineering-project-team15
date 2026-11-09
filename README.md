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

## Quick Start（已合并的本地联调版本）

Windows 在仓库根目录执行：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start-local.ps1
```

访问 **http://127.0.0.1:5173**，注册账号后即可创建文档或看板。脚本启动后端（8080）、协同服务（1234）和前端（5173），日志与数据库保存在 `.local-run/`。关闭终端不会停止这三个服务。

需要 Node.js（本次验证为 24.x）、JDK 17 和 Maven 3.9。脚本优先使用本机 `.local-tools/` 内已有的便携 Java/Maven，也支持 `JAVA_HOME` 和 `PATH`；便携工具没有提交到仓库，其他机器需要自行安装。首次启动自动安装缺失的 npm 依赖并打包后端；已有构建可加 `-SkipBuild`，重装 npm 依赖可加 `-Install`。端口被占用时会报告错误。

```powershell
# 停止本脚本启动的服务，保留数据
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/stop-local.ps1

# 后端代码未变时快速启动
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start-local.ps1 -SkipBuild
```

本地脚本采用新增的 `standalone` 配置：H2 文件库存账号、资源元数据和成员关系，SQLite 存协同内容，无需安装 MySQL。原有 MySQL 的 dev/prod 配置保留；本次没有验证 Docker/MySQL 部署。

当前已接通登录注册、资源列表与创建、多标签、富文本实时协作、看板卡片增删改、拖拽同步与成员只读权限。看板卡片可填写标题、描述、负责人、截止日期和所属列，删除前需确认；新看板初始化三个空列，已有看板内容保留。AI 网关需要单独配置 `LLM_API_KEY`，前端 AI 菜单尚未实现。

各模块手动启动与测试见 [frontend](code/frontend/README.md)、[backend](code/backend/README.md)、[collab-server](code/collab-server/README.md)。合并范围与初次验证见 [本地集成记录](docs/05-evaluation/integration-2026-11-09.md)，后续增删改功能见 [看板卡片验证记录](docs/05-evaluation/kanban-card-crud-2026-11-09.md)。CI 仍是占位配置，本地测试通过不代表远程 CI 已通过。

## Weekly Evidence Convention(周证据约定)

1. 所有工作以 Issue 可见:用户故事、缺陷、技术债各用对应模板;
2. 每周至少一次 standing meeting,纪要当周提交到 `docs/04-process/meeting-minutes/`;
3. 每个 Sprint 末更新:燃尽图归档、风险登记册、贡献度表(故事点/小时);
4. PR 必须关联 Issue(`Closes #N`),通过 CI 状态检查后方可合并。
