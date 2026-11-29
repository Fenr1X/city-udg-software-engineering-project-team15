# DevCollab — 软件开发团队协作空间

面向小型软件项目组的协同文档与 Sprint 看板。当前集成版本接通真实账号、成员权限、富文本/看板同步和本地文件存储；已补远端光标、选区 AI 流式预览，以及“纪要→候选→人工确认→带来源卡片”闭环。AI 流程使用本地模拟模型验证；11 月 27 日已整合 B/D/E/F 新提交，补虚拟协作者直接写入与 REST 待办接口。真实模型密钥与效果评估仍待接入。

## 团队与版本

Team15：吴凌云 72610720（A）、韩文健 学号待定（B）、肖人元 72610884（C）、孙瑞延 72610534（D）、朱门第 学号待定（E）、温尔轩 72610048（F）。Git 作者 Capybaza 的实名待确认，不能直接计为朱门第或额外成员。归属见[贡献记录](docs/04-process/contributions.md)。

仓库：[Gitee Team15](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15)。当前团队整合审阅分支为 `codex/team-integration-20261127`，被测代码 `7d291a8`，基于 C 的 `70bee79` 并纳入 D（含 B）、E、F；main 保留 Sprint 1 历史快照。课程要求中的 GitHub 托管是否可由 Gitee 替代，需团队确认。

## 本地启动

Windows 在仓库根目录执行：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start-local.ps1
```

打开 **http://127.0.0.1:5173**，注册新账号后创建文档或看板。后端 8080、协同 WS 1234、AI peer HTTP 1235、前端 5173；数据/日志在忽略的 `.local-run/`。关闭启动终端后服务仍运行。

需要 Node.js（本次 24.21.0）、JDK 17、Maven 3.9。脚本优先使用 `.local-tools/` 中本机便携工具，也支持 `JAVA_HOME`/`PATH`；便携工具不提交，其他机器需自行准备。首次自动安装缺失的 npm 依赖并打包；`-Install` 强制重装依赖，后端代码未变可用 `-SkipBuild`。脚本设置保守 JVM 内存默认值；可用 `MAVEN_OPTS` / `DEVCOLLAB_JAVA_OPTS` 覆盖。

```powershell
# 仅停止该脚本记录且身份匹配的进程，保留数据
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/stop-local.ps1
# 基础类型、Node 测试及构建检查
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify-local.ps1
```

本地 `standalone` 采用 H2 文件库（账号/资源/成员）和 SQLite（Yjs 内容），不需要 MySQL。失效进程记录会归档，端口冲突会报错。MySQL/Compose 配置保留，本轮未运行验证。

## 当前功能与验证

已接通注册/登录/登出、资源列表/创建、多标签、富文本实时协作、卡片详情增改删、拖拽/菜单移动、列增改删及非空删除确认。成员弹窗支持查看自己的数字账号 ID；owner 在 UI 按 ID 邀请、改角色和移除（后端同时兼容 username 邀请），owner 不可被降权或移除。viewer 只读；已有连接在权限/会话变化后被重新校验并关闭。授权采用逐消息检查、约 1 秒空闲轮询和 2 秒请求限时，存在检测延迟及并发时序边界。

2026-11-27 合并版本本地结果：编辑器/API/AI **32 PASS**、看板浏览器 **35 PASS**、权限专项 **20 PASS**、前端 Node **19 PASS**、AI peer 状态 **3 PASS**；Maven **43 项**通过且打包成功，前端类型检查/构建通过，双端并发与刷新收敛通过（未采集性能样本）。历史 11 月 21 日的 2/6 客户端各三轮共 1,200 次回环网络标记传播测量无超时，P95 为 3.744–6.559 ms；该结果不代表跨设备/DOM/生产性能。工作区 bundle 仍有 >500 kB 提醒。

详细方法、范围和原始证据见[结果](docs/05-evaluation/results.md)、[本轮证据](docs/05-evaluation/evidence/2026-11-27-team-integration/README.md)与[11 月 21 日历史证据](docs/05-evaluation/evidence/2026-11-21/after-fix/README.md)。远端光标、表格/链接图片、选区浮动菜单、所有者指令面板和候选任务导入已通过本地测试；AI 独立 Provider 直接写入已模拟联调；受限独立身份、生成中撤权/并发/落盘边界与 EVAL-01 仍待完成。当前 peer 复用 owner token，server SyncStatus ACK 不等于 SQLite flush。D 的 REST 待办与 Yjs 看板分别存储，未自动互通。

## 交付入口

- [最新团队统筹](docs/06-deliverables/team-integration-2026-11-27.md)、[C 下一步](docs/06-deliverables/member-c-next-work-2026-11-27.md)、[文档总索引](docs/README.md)、[C 完成清单](docs/06-deliverables/member-c-status-2026-11-22.md)、[11 月 22 日报告补充](docs/06-deliverables/member-c-addendum-2026-11-22.md)
- [英文报告源稿](docs/06-deliverables/final-report.md) · [各版本验收状态](docs/05-evaluation/acceptance-status-2026-11-25.md) · [第 1–12 周过程记录](docs/04-process/weekly-records/team-weeks-01-12.md)
- **11 月 21 日历史快照**：[英文报告 HTML](docs/06-deliverables/final-report.html) · [报告 PDF](docs/06-deliverables/final-report.pdf) · [七分钟 HTML 幻灯片](docs/06-deliverables/presentation.html) · [演示 PDF](docs/06-deliverables/presentation.pdf) · [讲稿](docs/06-deliverables/presentation.md) · [录屏脚本](docs/06-deliverables/demo-video-script.md) · [词数核算](docs/06-deliverables/word-count.json) · [交付复核](docs/06-deliverables/validation/README.md)。正式排版和新版导出待更新，后续代码变更需对应验证。
- [前端](code/frontend/README.md)、[后端](code/backend/README.md)、[协同服务](code/collab-server/README.md)

`.github/workflows/ci.yml` 已配置构建与隔离联调/权限检查；Gitee 不会自动运行 GitHub Actions。本轮没有远程 CI 通过或实际 PR/owner 接受记录，见[本次评审请求草稿](docs/06-deliverables/team-integration-review-request-2026-11-27.md)。每周会议、燃尽实际值和个人反思仍需真实资料，不能由提交数推算。
