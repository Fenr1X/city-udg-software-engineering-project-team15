# DevCollab — 软件开发团队协作空间

DevCollab 面向小型软件开发团队，将协同文档、Sprint 看板和成员权限放在一个工作区。队友可以共同编辑会议纪要，审阅和确认 AI 提议，再把任务导入看板。导入卡片保留来源文档链接。11 月 27 日的整合版本也包含虚拟协作者写入及 REST 待办接口。

## 团队与版本

Team 15：吴凌云、韩文健、肖人元、孙瑞延、朱门第、温尔轩。实现、集成与测试归属见[贡献记录](docs/04-process/contributions.md)。

仓库见 [Gitee Team15](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15)。11 月 27 日整合分支为 `codex/team-integration-20261127`，被测代码为 `7d291a8`，归档提交为 `693f2b4`。`main` 保存 Sprint 1 的历史快照。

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

详细方法及原始数据见[验证结果](docs/05-evaluation/results.md)和[11 月 27 日证据](docs/05-evaluation/evidence/2026-11-27-team-integration/README.md)。AI 联调由本地模型桩提供响应。虚拟协作者使用触发者的 owner token，服务端确认表示更新已应用到文档。REST 待办与 Yjs 看板各有独立存储。

## 交付入口

本分支的英文答辩 PPTX 和七分钟讲稿是组员 F 准备的备选材料。课堂展示采用团队最终确定的版本。

- [英文报告](docs/06-deliverables/final-report.md) · [英文答辩 PPTX](docs/06-deliverables/DevCollab_English_Defense_2026-11-27.pptx) · [11 月 27 日整合记录](docs/06-deliverables/team-integration-2026-11-27.md) · [文档索引](docs/README.md)
- [W1–W12 工作记录](docs/04-process/weekly-records/team-weeks-01-12.md) · [评估结果](docs/05-evaluation/results.md) · [各版本验证范围](docs/05-evaluation/acceptance-status-2026-11-25.md)
- [前端](code/frontend/README.md) · [后端](code/backend/README.md) · [协同服务](code/collab-server/README.md)
