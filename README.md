# DevCollab — 软件开发团队协作空间

> **2026-12-02文档更新：** [最新报告、Group_15带声PPT与提交入口](docs/06-deliverables/SUBMISSION-README.md) · [本轮修改与核查](docs/06-deliverables/delivery-2026-12-02.md)。六人工作简介、每Sprint两页过程介绍、协调记录及原66点分配已补齐。开发提交主要记录在[Gitee](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15)，[GitHub](https://github.com/Fenr1X/city-udg-software-engineering-project-team15)镜像历史并发布最新交付。正式采用原21条/66点及原负责人，见[说明与计划参考](docs/04-process/burndown/README.md)。

面向小型软件项目组的协同文档与 Sprint 看板。当前集成版本接通真实账号、成员权限、富文本/看板同步和本地文件存储；已补远端光标、选区 AI 流式预览，以及“纪要→候选→人工确认→带来源卡片”闭环。11 月 27 日已整合 B/D/E/F 新提交，补虚拟协作者直接写入与 REST 待办接口。11 月 29 日已接入本机 Codex 当前供应商（灵算 / gpt-6.1-sol / Responses），真实生成、预览取消、确认写入与任务导入通过；真实模型质量和节时评估仍待完成。

## 团队与版本

Team15：吴凌云 72610720（A）、韩文健 72611010（B）、肖人元 72610884（C）、孙瑞延 72610534（D）、朱门第 72610208（E）、温尔轩 72610048（F）。Git 作者 Capybaza 依据仓库自我署名归属朱门第，不计为额外成员。六人的具体工作及提交依据见[贡献记录](docs/04-process/contributions.md)。

公开仓库：[GitHub Team15](https://github.com/Fenr1X/city-udg-software-engineering-project-team15)；原 [Gitee Team15](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15) 保留。默认分支为最新集成候选 `codex/team-integration-20261127`，main 保留 Sprint 1 历史快照。11/29本地被测工作树基于 `693f2b4`，随后以 `9851e7b` 发布，基于 C 的 `70bee79` 并纳入 D（含 B）、E、F。13个分支及真实历史已迁移，匿名源码/历史访问通过，见[发布记录](docs/06-deliverables/github-publication-2026-11-29.md)；不保证现有历史覆盖每周。

## 本地启动

先准备 Node.js、JDK 17 和 Maven 3.9，并确保相应命令可用。本机验证使用 Node.js 24.21.0。脚本也可使用本机 `.local-tools/` 中的便携 JDK/Maven；这些工具不包含在仓库中，新电脑需自行安装或准备。

在仓库根目录打开 PowerShell，执行：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass `
  -File .\scripts\start-local.ps1
```

等终端出现 `DevCollab is ready` 后，在浏览器打开 [DevCollab 本地页面](http://127.0.0.1:5173/)。地址为 `http://127.0.0.1:5173/`，注册并登录后即可创建文档或看板。

- 默认端口：前端 `5173`、后端 `8080`、协同 WebSocket `1234`、AI peer HTTP `1235`。
- 数据与日志：保存在本机 `.local-run/`，该目录不提交到 Git。关闭启动终端后服务仍在后台运行；停止方式见下方命令。
- 首次启动：自动安装缺失的 npm 依赖并打包后端，请等待启动完成。
- 可选参数：`-Install` 强制重装 npm 依赖；后端代码未变时可加 `-SkipBuild` 跳过已有后端包的构建。

JDK 支持通过 `JAVA_HOME` 或 `PATH` 查找，Maven 支持通过 `PATH` 查找。脚本设置了 JVM 内存默认值，可用 `MAVEN_OPTS` 和 `DEVCOLLAB_JAVA_OPTS` 覆盖。

使用本机 Codex 的 API（另需 Python 3.11+），先停止已运行服务，再执行：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass `
  -File .\scripts\start-local.ps1 -UseCodexApi
# 仅检查脱敏配置，不调用模型
python scripts/start-with-codex-api.py --check
```

首次成功用 `-UseCodexApi` 启动后，本机 `.local-run/startup-settings.json` 只保存启用选择；以后普通启动会重新读取当前 Codex API，无需重复加开关。该本机文件受 Git 忽略，不含密钥；新克隆的项目不会自动读取个人配置。后端代码未变时可加 `-SkipBuild`。临时跳过这个选择可加 `-NoCodexApi`，按手动 LLM 环境配置运行；移除本机偏好文件则取消记忆。

脚本读取本机 `.codex/config.toml` 的活动供应商、模型、协议、推理强度和附加请求头，凭据只经临时环境传给后端，不复制到仓库或浏览器。按目标地址读取环境/Windows 系统 HTTP 代理并尊重绕过列表；可用 `LLM_PROXY_URL` 显式覆盖。真实调用会向所配置供应商发送选定正文，按该供应商账户计费。

11月30日已验证记忆启用选择后的普通重启：空文档的“AI 指令”可以生成预览及直接写入，真实请求2次，双端同步及刷新保留通过。空正文仍不能用于润色、翻译、总结、续写或任务提取；这些动作需要已有文本。[修复与验证证据](docs/05-evaluation/evidence/2026-11-30-llm-startup/README.md)。

```powershell
# 仅停止该脚本记录且身份匹配的进程，保留数据
powershell -NoProfile -ExecutionPolicy Bypass `
  -File .\scripts\stop-local.ps1
# 基础类型、Node 测试及构建检查
powershell -NoProfile -ExecutionPolicy Bypass `
  -File .\scripts\verify-local.ps1
```

本地 `standalone` 采用 H2 文件库（账号/资源/成员）和 SQLite（Yjs 内容），不需要 MySQL。失效进程记录会归档，端口冲突会报错。MySQL/Compose 配置保留，本轮未运行验证。

## 当前功能与验证

2026-11-30 Markdown 排版修复：AI 预览、确认写入和直接写入自动解析标题、列表、加粗、引用、表格与代码块。旧纯文本记录刷新后可使用编辑器工具栏“转换 Markdown”，支持撤销、协同同步和刷新保留。前端单元测试21、模拟编辑器联调40及peer状态3项通过，类型检查/构建通过；本轮无新增真实模型调用。[修复及验证证据](docs/05-evaluation/evidence/2026-11-30-ai-markdown/README.md)。

已接通注册/登录/登出、资源列表/创建、多标签、富文本实时协作、卡片详情增改删、拖拽/菜单移动、列增改删及非空删除确认。成员弹窗支持查看自己的数字账号 ID；owner 在 UI 按 ID 邀请、改角色和移除（后端同时兼容 username 邀请），owner 不可被降权或移除。viewer 只读；已有连接在权限/会话变化后被重新校验并关闭。授权采用逐消息检查、约 1 秒空闲轮询和 2 秒请求限时，存在检测延迟及并发时序边界。

资源所有者可在列表卡片或编辑页顶部点击“删除文档 / 删除看板”，确认后删除整个资源；失败会保留资源并支持重试，成功后关闭对应工作区标签，协作者失去访问及编辑权限。登录和工作区状态按浏览器标签页保存，支持在同一浏览器的多个普通标签页分别登录不同账号；刷新保留登录，关闭标签页后再次打开可能需要重新登录，已注册账号和项目数据仍保存在后端。更新前已打开的页面请刷新并重新登录。

2026-11-30 删除与会话隔离验证：同一浏览器普通标签页专项 **9 PASS**、看板浏览器回归 **35 PASS**、编辑器/API/模拟 AI 回归 **32 PASS**；前端单元测试 **19 PASS**，类型检查和构建通过。专项覆盖所有者删除、无权限拒绝、取消与失败重试、删除后协作者失去访问，以及不同标签页的登录/退出/401 隔离；未调用真实模型。原始结果保存在本机 `code/frontend/test-results/`（Git 忽略）。

2026-11-27 合并版本本地结果：编辑器/API/AI **32 PASS**、看板浏览器 **35 PASS**、权限专项 **20 PASS**、前端 Node **19 PASS**、AI peer 状态 **3 PASS**；Maven **43 项**通过且打包成功，前端类型检查/构建通过，双端并发与刷新收敛通过（未采集性能样本）。历史 11 月 21 日的 2/6 客户端各三轮共 1,200 次回环网络标记传播测量无超时，P95 为 3.744–6.559 ms；该结果不代表跨设备/DOM/生产性能。工作区 bundle 仍有 >500 kB 提醒。

详细方法、范围和原始证据见[结果](docs/05-evaluation/results.md)、[本轮证据](docs/05-evaluation/evidence/2026-11-27-team-integration/README.md)与[11 月 21 日历史证据](docs/05-evaluation/evidence/2026-11-21/after-fix/README.md)。远端光标、表格/链接图片、选区浮动菜单、所有者指令面板和候选任务导入已通过本地测试；AI 独立 Provider 直接写入已模拟联调；受限独立身份、生成中撤权/并发/落盘边界与 EVAL-01 仍待完成。当前 peer 复用 owner token，server SyncStatus ACK 不等于 SQLite flush。D 的 REST 待办与 Yjs 看板分别存储，未自动互通。

2026-11-29 API 接入增量：Maven **60 项**、Python 启动器 **5 项**、模拟模型编辑器回归 **32 项**通过；真实供应商 **4 次项目调用、5 项检查**通过，任务导入生成 3 张带来源卡片，页面无未捕获异常。新增协议/代理适配保留 Chat Completions 兼容；结果及修复前失败记录见[API 接入证据](docs/05-evaluation/evidence/2026-11-29-codex-api/README.md)。这不是 EVAL-01 效果评估。

2026-11-29最终收尾：修流式总时限与后台取消；后端 **63 PASS**（网关20）、前端 **19**、peer **3**、启动器 **5**、看板 **35**、模拟联调 **32**、权限 **20**及并发通过，类型/构建通过。该回归0真实模型调用；此前真实API结果独立归档。[当前证据](docs/05-evaluation/evidence/2026-11-29-submission/README.md)。

## 交付入口

- **当前提交入口**：[材料说明](docs/06-deliverables/SUBMISSION-README.md) · [最新核查](docs/06-deliverables/submission-final-audit-2026-12-02.md) · [Group_15报告PDF](docs/06-deliverables/Group_15.pdf) · [HTML](docs/06-deliverables/final-report.html) · [词数](docs/06-deliverables/word-count.json)。正式队名team15、六人姓名学号及工作简介、两仓库链接已齐。课程通知的12/1 23:59（北京时间UTC+8）截止时间已过；仓库发布不能证明Canvas提交，尚无提交回执。

- **12月1日五分钟展示**：[可编辑PPTX](docs/06-deliverables/presentation-2026-12-01.pptx) · [PDF](docs/06-deliverables/presentation-2026-12-01.pdf) · [现场流程](docs/06-deliverables/demo-runbook-2026-12-01.md) · [中英文讲稿](docs/06-deliverables/presentation-2026-12-01.md) · [英文演示脚本（含操作）](docs/06-deliverables/demo-script-en-2026-12-01.md)。本机默认栈13项演示检查通过，账号和直达链接仅保存在忽略的 `.local-run/presentation-demo-access.md`；真实AI不作为主流程演示，真人彩排仍待完成。
- [最新团队统筹](docs/06-deliverables/team-integration-2026-11-27.md)、[C 下一步](docs/06-deliverables/member-c-next-work-2026-11-27.md)、[文档总索引](docs/README.md)、[C 完成清单](docs/06-deliverables/member-c-status-2026-11-22.md)、[11 月 22 日报告补充](docs/06-deliverables/member-c-addendum-2026-11-22.md)
- [英文报告源稿](docs/06-deliverables/final-report.md) · [各版本验收状态](docs/05-evaluation/acceptance-status-2026-11-25.md) · [第 1–12 周过程记录](docs/04-process/weekly-records/team-weeks-01-12.md)
- **11 月 21 日历史演示**：[七分钟 HTML 幻灯片](docs/06-deliverables/presentation.html) · [演示 PDF](docs/06-deliverables/presentation.pdf) · [讲稿](docs/06-deliverables/presentation.md) · [录屏脚本](docs/06-deliverables/demo-video-script.md) · [交付复核](docs/06-deliverables/validation/README.md)。当前报告已按IEEEtran重新导出；此处七分钟演示保留历史内容。
- [前端](code/frontend/README.md)、[后端](code/backend/README.md)、[协同服务](code/collab-server/README.md)

`.github/workflows/ci.yml` 的启动器、前端和集成三项远程检查已在发布提交 `9851e7b` 通过，见[工作流](https://github.com/Fenr1X/city-udg-software-engineering-project-team15/actions/runs/46250658322)。[草稿 PR #1](https://github.com/Fenr1X/city-udg-software-engineering-project-team15/pull/1) 已创建，owner/成员批准仍待实际记录；后续提交须查看其对应检查。每周会议、燃尽实际值和个人反思仍需真实资料，不能由提交数推算。
