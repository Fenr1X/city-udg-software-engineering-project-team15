# LLM 普通重启与空文档指令修复（2026-11-30）

用户报告页面显示“未配置 LLM_API_KEY”。现有API配置仍可读取，但原启动脚本只有显式使用 `-UseCodexApi` 才加载；普通重启启动了未配置模型的后端。此前单次成功接入不能保证后续普通启动可用。

本次修复：首次显式启用且启动成功后，在忽略的 `.local-run/startup-settings.json` 仅记住 `{ "useCodexApi": true }`。普通启动每次重新读取当前Codex配置；密钥不落入偏好文件、源码或浏览器。`-NoCodexApi` 可单次跳过偏好；新克隆没有本机偏好时沿用手动环境配置。Python回调PowerShell时消费桥接环境，避免自动启用导致递归。

同时修复截图里的空文档场景：前端、后端和虚拟协作者允许非空指令在空正文上生成。其他五类正文动作仍拒绝空文本；原有成员权限、长度限制、预览确认及撤权机制保留。

## 实际验证

本次是在 `28ebe4b67fe70750f1dc40a9286bc094399b81e4` 之后的未提交工作树进行，包含此前删除资源与标签页登录隔离改动；不是远程CI或人工评审。

1. 停止原三服务，保留H2/SQLite数据；使用 `scripts/start-local.ps1 -UseCodexApi` 重新构建并启动。后端67项测试全部通过。
2. 再次停止服务，用普通的 `scripts/start-local.ps1 -SkipBuild` 启动，未显式传入API开关。配置已自动加载，三服务就绪；偏好仅含启用布尔值。
3. 对这个普通重启后的服务运行 `node scripts/verify-llm-startup.mjs --real-api`。原测试账号仍可登录；另建专用合成内容文档，不覆盖既有演示正文。
4. 两次真实模型请求全部成功：空文档预览约5.84秒，首个可见文本约5.29秒；取消没有写正文。直接写入约4.68秒，协作者收到且刷新后保留。5项专项检查通过，无未捕获页面异常。耗时只代表这两次本机请求。
5. 隔离端口运行编辑器/API/模拟AI回归，35项全部通过；前端Node测试19项、类型检查和构建通过；peer状态3项及文本辅助检查通过；启动器7项通过。构建仍有既有bundle大于500kB提示。

原始结果与截图位于 [本次执行目录](2026-11-30T15-20-54-824Z/checks.json)，模拟联调的原始JSON副本、后端测试统计和执行摘要也在该目录。历史证据未覆盖。

- [真实预览截图](2026-11-30T15-20-54-824Z/empty-document-preview.png)
- [真实直接写入截图](2026-11-30T15-20-54-824Z/empty-document-direct-write.png)
- [模拟联调原始结果](2026-11-30T15-20-54-824Z/editor-ai.json)
- [执行摘要与源码哈希](2026-11-30T15-20-54-824Z/verification.json)

## 复现与评审范围

普通入口为项目根目录的 `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start-local.ps1`。现有服务运行时先使用 `scripts/stop-local.ps1`；后端源码有变更时不能用 `-SkipBuild`。首次启用可加 `-UseCodexApi`，之后本机记忆；更新前打开的页面需刷新并重新打开AI面板。

审阅文件：`scripts/start-local.ps1`、`scripts/start-with-codex-api.py`、启动器测试、`EditorAiPanel.vue`、`AgentRequest.java`、`AgentService.java`及其新测试、`virtual-peer.cjs`、编辑器联调及真实专项脚本。Owner建议肖人元；本人通读与真实接受结论待完成。本轮未提交、推送、合并或更新桌面候选包。

本次只证明该配置在两次真实调用中的链路可用，不等于模型质量或节时评估。直接写入现有30秒总时限、owner身份复用与落盘边界未扩展；本轮两次请求均在时限内成功。
