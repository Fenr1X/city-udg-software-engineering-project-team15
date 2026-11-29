# 2026-11-29 当前 Codex API 接入验证

项目工作区：`C:/Users/Administrator/Desktop/software project`；分支 `codex/team-integration-20261127`，基线 `693f2b40ebd2f69ff633ae55d75a746fda4a3c9c`，本批为未提交的工作区增量。模型使用本机 Codex 活动供应商 **灵算 / gpt-6.1-sol / Responses / high**。凭据和附加请求头仅在本机读取，经临时环境注入后端，不进入浏览器或本目录。

## 结果与原始证据

| 验证 | 结果 | 证据与范围 |
| --- | --- | --- |
| 后端测试与打包 | 60 PASS，0 失败/错误/跳过 | [构建摘要](build-checks.json)、[脱敏构建行](maven-build-summary.txt)；包含新增网关协议/解析/失败/代理契约测试 17 项 |
| Python 启动器 | 5 PASS | [结果](launcher-checks.json)、[输出](launcher-unittest.txt)；使用假凭据、不联网 |
| 模拟模型编辑器回归 | 32 PASS | [原始结果副本](editor-ai-mock.json)；11/29 13:38，代理修复前执行，随后最终构建新增代理契约测试；不是最终构建后再次跑完整浏览器回归 |
| 真实供应商项目链路 | 4 次调用、5 项检查 PASS | [原始结果](checks.json)；11/29 13:43:18–13:43:39（UTC+8），Edge 158.0.4370.45 |

真实检查包括：已认证摘要接口返回正文；流式预览完成、预览及取消均不改动双端正文；确认追加后另一会话同步且刷新保留；生成 3 条候选、确认前无新增卡片、确认后生成 3 张带来源链接的卡片，另一会话同步且刷新保留；无未捕获页面异常。真实检查使用专用合成数据资源，未重置原展示文档/看板。

合成输入：`会议纪要：肖人元负责在12月1日前整理验收清单；温尔轩负责复核看板同步。发布前检查成员只读权限。`

- [真实流式预览截图](real-preview.png)
- [真实任务候选截图](real-task-candidates.png)
- [确认导入看板截图](real-task-import.png)

## 失败与修复经过

本轮曾通过 Python 对供应商做 1 次成功生成探测，收到 `API_OK`。随后项目 Java 客户端直连失败：第一次脚本调用在 13:39:02–13:39:13 返回 HTTP 400 / 业务码 1202，保留在[首次失败](checks-attempt-2026-11-29T05-39-02-966Z.json)；13:41:14 又做 1 次人工诊断调用，同样失败，见[事后记录](diagnostic-attempt.json)。后者没有单独原始请求追踪文件，不能当作完整原始日志。

Python 自动使用本机系统 HTTP 代理，Java HttpClient 原先没有使用这一代理。通过显式 HTTP 代理访问供应商 `/responses` 的无认证 GET 返回 401，确认连接路径可达；该探测未请求模型生成。修复为启动器按目标识别系统/环境代理并尊重绕过列表，仅给 LLM 客户端设置代理；随后上述 4 次项目生成全部通过。

因此本轮共 **6 次项目生成尝试（2 失败、4 成功）**，另有 1 次 Python 上游生成成功。失败请求是否到达供应商及是否计费无法由本地结果判断，不计为成功模型调用。费用以供应商账单为准。

## 复现

在项目根目录准备 Node.js、JDK 17、Maven 3.9、Python 3.11+ 和本机 Codex 配置。停止已有项目服务后启动：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/stop-local.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start-local.ps1 -UseCodexApi
python scripts/start-with-codex-api.py --check
python -m unittest discover -s scripts -p test_codex_api_launcher.py -v
```

`--check` 只检查脱敏元数据，不调用模型。后端未变时可加 `-SkipBuild`。每次真实 API 启动都需 `-UseCodexApi`，当前选择不持久写入项目配置。代理支持不含凭据的 HTTP 地址；`LLM_PROXY_URL` 可覆盖自动检测，空字符串禁用。无此开关时保留原有手动 LLM 配置方式。

已有本机演示账号时，可显式运行 `node scripts/verify-codex-api.mjs --real-api` 重做 4 次真实调用；会重写专用 AI 合成纪要并追加专用看板卡片，调用向所配置供应商发送正文并可能计费。先查看脚本及本机 `.local-run/codex-api-demo-access.md`，不要在正式展示期间重跑。脚本依赖忽略的本机演示账号文件；新机器需先按[展示流程](../../../06-deliverables/demo-runbook-2026-12-01.md)准备演示账号。不要将账号文件共享或提交。

## 结论边界

本结果证明本机当前供应商的接口与页面链路可用，不是 EVAL-01 准确率、节时率或性能评估，也未验证真实模型经独立 AI peer 直接写入。前端未新增绕过人工确认的路径。生成中撤权/并发、独立受限 AI 身份、SQLite 崩溃恢复、跨设备/生产部署及 MySQL/Compose 不在本轮范围。

网关连接超时为 10 秒、请求设置为 90 秒；InputStream 阻塞读取仍没有独立的全程/空闲截止，前端取消不会保证立即中断上游。没有本轮真人评审、远程 CI 或实际 PR 的通过记录，见[可审阅草稿](../../../06-deliverables/codex-api-review-request-2026-11-29.md)。已有展示 PPT/PDF 仍为 11/27 快照。

[SHA-256 清单](sha256.json)标记本批实现、测试与证据文件，不包含密钥、数据库、演示账号或清单自身。
