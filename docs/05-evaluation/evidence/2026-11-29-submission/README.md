# 2026-11-29 提交候选本地回归

被测版本为分支 `codex/team-integration-20261127` 上 HEAD `693f2b40ebd2f69ff633ae55d75a746fda4a3c9c` 加工作树；包含真实 API 适配后的流式总截止/后台取消修复。不能只用 HEAD 声称它是已提交版本。逐文件基线见 [manifest](manifest.json)。

## 结果

| 检查 | 结果 / 文件 |
| --- | --- |
| Maven package/JUnit | [63 项](backend-tests.json)，0 失败/错误/跳过；网关 20 项 |
| Python 启动器 | [5 项](launcher-checks.json)，0 失败/0 网络请求；[原输出](launcher-unittest.txt) |
| 前端 Node、peer 状态、类型/构建 | [19 / 3 项和构建输出](frontend-checks.txt)；Vite >500 kB 提醒仍在，构建成功；PowerShell 对 stderr 警告的 NativeCommandError 包装不表示退出码失败 |
| 看板/账号/文档集成 | [35 项 PASS](kanban.json) |
| 权限探针 | [20 项 PASS](security.json) |
| 编辑器/API/模拟 AI | [32 项 PASS](editor-ai.json) |
| 两会话并发/刷新 | [文档合并、看板唯一归属和刷新一致通过](member-f-browser-concurrency.json)；samples/rounds为空，无性能采样 |

不同类别可能交叉，不将数量之和写成独立实验样本数。自动浏览器会话不等于两位真人验收。较早真实 API 的 4 次成功请求另见[原批次](../2026-11-29-codex-api/README.md)，没有对最终流式修复再调用真实模型。

## 环境、时间和复现

Windows、Node v24.21.0、Edge 158.0.4370.45、JDK 17；后端隔离端口 18080、一次性 H2 数据、随机测试 JWT、独立协作库。运行器移除真实 LLM 环境，编辑器测试使用本地模拟服务。

[run.json](run.json)记录 UTC **05:56:06–05:57:29**（北京时间13:56:06–13:57:29）的四个集成入口，退出码均为0；本批 **0 真实模型调用**。启动器五项结果来自同日 UTC05:48:39 的已有测试，代码随后未变，明确复用而不冒充同次重跑。

```powershell
# 项目根目录；先按 README 安装依赖并打包后端
python -m unittest discover -s scripts -p test_codex_api_launcher.py -v
python scripts/verify-submission.py
```

完整构建和测试命令见[根 README](../../../../README.md)及[运行器](../../../../scripts/verify-submission.py)。运行器要求新 JAR 和现有前端依赖；它不代替 Maven package、前端 Node/类型/构建或远程 CI。原始私有进程日志/数据库不共享，脱敏的结果 JSON 和构建摘要保存在本目录。

manifest 保留原始字节 SHA-256；文本另外提供 CRLF→LF 的 UTF-8 哈希用于跨系统比较。源码/测试/脚本基线与公开证据分列，不包含 manifest 自身，避免循环。后续修改应重建基线，不能悄悄把已有测试归到新代码。

打包收尾时仅调整测试和演示脚本的版本元数据读取：有Git时读取HEAD，解压包读取`package-manifest.json`，均无时标记`unversioned-source-archive`。三条路径单独检查，产品源码与上述功能结果未改写。材料校验/重新打包脚本需要维护者Git工作区和本地编译检查产物；接收者复验产品使用根README与`verify-submission.py`。

默认演示栈随后以本机Codex API配置恢复：[健康检查](local-service-health.json)记录前端/协同服务200、未登录API401；该项没有调用模型，不等于真人彩排。打包的ZIP逐文件校验及包内链接检查另保存在桌面候选文件夹的`package-check.json`，它在ZIP生成后建立，不循环打进同一个包。

## 适用限制

只证明列出的本地路径与模拟协议；不证明 EVAL-01 准确率/节时、生产容量、跨设备、MySQL/Compose、独立受限 AI 身份或 SQLite 崩溃恢复。最新材料检查、评审和真实人工待办见[提交入口](../../../06-deliverables/SUBMISSION-README.md)。
