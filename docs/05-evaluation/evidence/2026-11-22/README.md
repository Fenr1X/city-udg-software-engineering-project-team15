# 组员 C 编辑器 / AI 证据（2026-11-22）

基线 `586293cda03c6c2fd2d371a903c8df3e0e6cd013` 加 `codex/member-c-editor-ai-20261122` 修改工作树。`manifest.json` 记录测试相关源码与本目录证据哈希，不能将通过结果归到未包含改动的基线。源码按 UTF-8 / LF 规范化计算 SHA-256；JSON、PNG 等证据按原始字节计算。使用该规则可跨 Git 的 Windows 换行转换复核。

| 文件 | 实际内容 |
| --- | --- |
| [editor-ai.json](editor-ai.json) | 25 PASS；真实后端、本地模拟模型；菜单/协作/预览/任务/权限 |
| [kanban.json](kanban.json) | 34 PASS；原有浏览器和 REST 回归 |
| [security.json](security.json) | 20 PASS；REST / 原始 WebSocket 权限专项 |
| [build-checks.json](build-checks.json) | 本轮实际 CLI 检查汇总：typecheck / 19 Node tests / build / Maven；无完整控制台日志 |
| [export-check.json](export-check.json) | 新补充报告 HTML/PDF 的浏览器布局、图片、页数检查 |
| [local-startup-check.json](local-startup-check.json) | 正常三服务启动和未配置密钥时的 UI 错误检查 |
| [manifest.json](manifest.json) | 本轮源码与证据 SHA-256 |

截图：[浮动菜单](editor-selection-menu.png)、[AI 预览](editor-ai-preview.png)、[协作光标](editor-collaboration.png)、[任务导入结果](editor-task-import.png)、[375px 布局](editor-ai-mobile.png)。均为实际测试界面，临时账号与文本为合成数据。未归档测试数据库、JWT、密钥、运行日志或失败调试截图。

本轮编辑器套件开始于 `2026-11-22T12:57:12.085Z`，即北京时间 20:57。Edge 158.0.4370.33、Node v24.21.0、JDK 17、Maven 3.9.9。隔离后端 18082/H2、协同 1237/SQLite、Vite 5177、模拟模型 18765；不使用日常业务库。全部浏览器场景无页面 JS 错误。

复现：先按根 README 安装依赖、打包后端；在 `code/frontend` 设置 `$env:EDITOR_FULL_REGRESSION='1'`，运行 `npm run test:editor`，最后清除环境变量。脚本自管服务并清理子进程；默认不设置该变量时只执行 25 项新套件。

边界：本地通过不等于真实模型质量、远程 CI、真人协作或实体 IME 验收。旧 11 月 21 日的性能数据本次没有重测；没有 EVAL-01 准确率/节时数据。更多说明见[结果](../../results.md)、[C 完成清单](../../../06-deliverables/member-c-status-2026-11-22.md)和[英文补充报告](../../../06-deliverables/member-c-addendum-2026-11-22.md)。
