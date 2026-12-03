# AI Markdown 排版修复（2026-11-30）

用户截图中的模拟会议记录保留了 `#`、`**`、列表和表格分隔符。根因是编辑器使用 Tiptap 富文本结构，原 AI 预览以纯文本显示，确认写入和虚拟协作者也直接创建普通文本节点；底部 Markdown 提示仅描述键盘输入快捷语法，不能解析整段 AI 返回值。

本次让预览、确认替换/追加、虚拟协作者直接写入都解析 Markdown，支持标题、列表、加粗、引用、表格和代码块。前后端解析配置保持一致，四至六级标题映射为编辑器支持的三级标题；模型提供的 HTML 保留为文字，图片语法不自动加载，危险链接不生成链接。任务候选 JSON 导入流程保持原逻辑。

旧记录不会自动改写。刷新页面，打开只有普通文本的原文档，点击工具栏“转换 Markdown”，即可全文转换；转换可撤销，协作者可同步收到，刷新后保留。已有富文本结构的文档禁用此按钮，避免覆盖原排版。截图中的“AI request already running”是并发请求提示，与本次排版问题分开，本轮未调整该提示或并发机制。

## 本轮实际验证

本轮基于 `28ebe4b67fe70750f1dc40a9286bc094399b81e4` 之后的未提交工作树，包含此前本地增量。浏览器使用真实 Spring、Hocuspocus、Yjs 和 Vue，只有外部模型由本地桩替代；没有新增真实模型调用，也不是远程 CI 或人工批准。

- 前端 `npm test`：21 PASS；`npm run typecheck`、`npm run build` 通过。构建仍有既有的大于 500 kB 提示。
- 协同服务 `npm test`：原文本辅助断言、新 Markdown 结构/marks/表格/更新恢复/HTML安全断言通过，peer 状态测试 3 PASS。
- 编辑器 `npm run test:editor`：40 PASS，0 页面未捕获异常。新增五项覆盖 Markdown 预览、确认替换、追加、直接写入、旧记录转换；确认写入及转换均验证协作同步、撤销/重做和刷新保留。其余权限、取消、错误、任务导入、表格图片等回归通过。
- 本轮未修改后端 Java，未重跑 Maven；上一轮后端 67 项通过独立保存在 [LLM 启动修复证据](../2026-11-30-llm-startup/README.md)。
- Dockerfile 补全协同服务辅助模块复制，并按锁文件安装依赖；本轮没有构建或运行 Docker 容器。

原始证据按字节复制至独立目录，未覆盖历史证据：

- [40 项联调原始结果](2026-11-30T15-34-54-299Z/editor-ai.json)
- [Markdown 预览截图](2026-11-30T15-34-54-299Z/editor-markdown-preview.png)
- [直接写入排版截图](2026-11-30T15-34-54-299Z/editor-markdown-direct-write.png)
- [执行摘要与源码 SHA256](2026-11-30T15-34-54-299Z/verification.json)

## 复现与审阅

本机已安装新增依赖，停止原服务后用 `scripts/start-local.ps1 -SkipBuild` 重新启动；新克隆按 README 安装依赖。打开空文档，在“AI 指令”要求生成包含标题、列表和表格的模拟会议记录，分别检查预览、确认写入及直接写入。旧纯文本记录使用“转换 Markdown”，然后检查第二成员同步、撤销/重做及刷新。

审阅范围：`code/frontend/src/ai/markdown.ts` 及单元测试、`EditorAiPanel.vue`、`TiptapEditor.vue`、编辑器端到端测试；协同侧 `ai-markdown.cjs`、`virtual-peer.cjs` 及辅助测试、两侧依赖锁文件和协同 Dockerfile。Owner 建议肖人元，本人通读与真实接受待完成；后续延续 [草稿 PR #1](https://github.com/Fenr1X/city-udg-software-engineering-project-team15/pull/1)。本轮未提交、推送、合并或重新生成报告/PPT/桌面候选包。
