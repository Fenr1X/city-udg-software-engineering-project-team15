# 2026-11-09 本地集成与验证记录

本记录保留首次集成时的结果与限制。同日后续已增加看板卡片增删改界面，最新说明与 31 项端到端验证见 [看板卡片验证记录](kanban-card-crud-2026-11-09.md)。

## 集成范围

远程仓库：`https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15.git`。

已拉取远程引用并同步 `main`，在本地分支 `codex/integrate-team-20261109` 合并现有成员提交。以下远程分支的提交均已包含在集成分支中：

| 远程分支 | 拉取时的提交 | 本次纳入内容 |
|---|---|---|
| `main` | `018a5f7` | 现有主干及前端基础 |
| `sprint1前端骨架` | `cbc4f81` | 吴凌云的前端工作与编辑器基础 |
| `feat/meberA_sprint3` | `9e24835` | 登录、列表、多标签外壳与异常处理 |
| `feat/member-b` | `70b84d5` | 认证、资源与成员管理后端，已随 D 分支纳入 |
| `feat/member-d` | `6daf57f` | AI 网关、SSE 与 Prompt 模板 |
| `feat/member-f-sprint1-kanban-testing-plan` | `1eae8ed` | 看板界面、拖拽与测试 |
| `feat/US-110-board-crdt-data-model` | `c649b0e` | Yjs 看板数据模型 |

合并前已有的 30 份文档改动保存在提交 `e273373`，另有本机备份 `C:/Users/Administrator/Downloads/software-project-docs-合并前-20261109.zip`。D、A、F、E 分支的合并提交依次为 `284d34a`、`f6d3956`、`095e4de`、`9f2aa68`。本次验证记录与历史周记录分开保存；未提交工作的成员没有补造实现。本次集成结果保存在本地，未推送远程。

## 集成修复

- HTTP 接口统一解包后端 `code/message/data`，注册与登录发送 `username`，用户资料读取 `/api/users/me`，资源 `myRole` 映射到前端 `role`。
- 工作区先获取最新资源详情与权限，再挂载编辑器或看板；旧看板路由重定向到统一工作区。
- 看板使用真实登录令牌，接入现有 Yjs 数据层和成员权限；富文本接入 Tiptap Collaboration、Yjs 与 Hocuspocus，支持成员间同步和 SQLite 持久化。
- 初次同步前、连接断开及 viewer 身份下禁用编辑控件。Mock 的适用范围明确为登录与列表演示，不能认证真实协同服务。
- 修复本地开发代理的地址兼容问题，补齐 Maven 插件版本和可执行 JAR 打包配置。
- 新增 `standalone` 后端配置与 H2 建表迁移，便于本机无需 MySQL 即可联调，原有 dev/prod 配置保留。
- 新增 Windows 启停脚本，自动准备缺失的 npm 依赖、打包后端、启动三个服务并检查就绪状态；停止时核对 PID、进程路径与启动时间，保留数据库。
- 修复 CI 占位文件中的无效 Markdown 行以及测试计划中的合并乱码标题，更新各模块使用说明。

## 实际验证结果

环境：Windows PowerShell 5.1、Node.js 24.21.0、npm 11.19.0、JDK 17.0.21、Maven 3.9.9；浏览器测试使用本机 Edge。

| 检查 | 结果与证据 |
|---|---|
| 前端类型检查 | `npm run typecheck` 通过 |
| 前端单元测试 | `npm test` 通过，6 个 Node 测试条目通过，数据模型脚本内部 7 项检查通过 |
| 前端生产构建 | `npm run build` 通过；工作区 JS 约 602 KB，有大于 500 KB 的体积提示 |
| 后端打包与启动 | `mvn package` 通过，生成可执行 JAR，H2/Flyway 初始化成功；当前没有 JUnit 测试，构建输出为 `No tests to run` |
| 端到端联调 | `npm run test:e2e` 的 24 项检查全部 PASS，浏览器 JavaScript 错误列表为空 |
| 界面检查 | 已查看桌面看板、375px 移动端和富文本截图；移动端无横向溢出 |
| 启停脚本 | 完整停止、重新构建和启动成功；修复并验证 PowerShell 5.1 的进程数组解析兼容性 |
| 重启持久化 | 重启后原账号可登录，资源标题与 owner 成员关系保留，三个服务均可访问 |
| AI 缺配置处理 | `/api/agent/run` 和 `/api/agent/stream` 在未配置 `LLM_API_KEY` 时均返回业务错误码 `1201`，未进行真实模型调用 |
| Git 检查 | 所列远程分支提交均为集成分支祖先；无合并冲突标记，`git diff --check` 通过 |

24 项端到端检查覆盖：匿名 REST 拒绝访问；editor 更新、viewer 拒绝修改及 owner 删除权限；浏览器注册与自动登录、创建文档和看板、列表打开；登录后回到目标工作区；双成员富文本同步和刷新；viewer 文档只读与非成员拒绝；双成员看板初始化；列内向上/向下拖拽、跨列、空列与列主体落点；移动菜单；房间隔离；刷新持久化；viewer 看板只读；375px 布局；断线禁用及重连同步；关闭旧客户端并重启协同服务后的看板与文档恢复；登出撤销令牌；浏览器无 JavaScript 错误。

本机证据保存在 `code/frontend/test-results/kanban.json`，截图为同目录的 `desktop.png`、`mobile.png`、`editor.png`。这些生成文件及测试数据库被 Git 忽略，后续运行测试会更新报告。服务日志和业务数据库保存在 `.local-run/`，便携工具保存在 `.local-tools/`，均不提交仓库。

## 复现方法

在仓库根目录执行：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start-local.ps1
```

打开 `http://127.0.0.1:5173`，注册账号并创建文档或看板。后端端口为 8080，协同端口为 1234。脚本支持本机 `.local-tools/` 的便携 Java/Maven，也支持已配置的 `JAVA_HOME` 与 `PATH`；便携运行时未随仓库发布。

保持后端运行，在 `code/frontend` 执行：

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run test:e2e
```

端到端脚本自动启动测试用前端（5175）和协同服务（1235），请保持这两个端口空闲。测试会在业务后端留下 `e2e_` 账号和对应资源，应使用本地测试数据库。非 Windows 环境需要安装 Playwright Chromium，详见前端 README。

验证重启持久化时，可先创建账号、文档及内容，然后在仓库根目录执行以下命令，再登录原账号打开资源：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/stop-local.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start-local.ps1 -SkipBuild
```

## 当前限制

- 本次验证使用 H2 和 SQLite，未验证 MySQL、Docker、生产部署、并发负载或突然断电恢复。
- 后端 API 已通过真实联调检查，但没有后端 JUnit 测试；远程 CI 仍是模块检测占位，未执行构建验证。
- AI 网关缺少 `LLM_API_KEY`，实际 AI 生成未验证；前端 AI 菜单、流式结果展示、远端光标仍未实现。
- 新看板仍初始化三张示例任务，界面已标注示例性质；没有卡片增删改界面。成员管理目前通过后端 API 操作，没有前端管理界面。
- 协同权限在建立连接时检查；已连接成员的权限变更实时通知与立即撤销仍待实现。
- 前端生产构建存在包体积提示，后续可按需要拆分依赖。
