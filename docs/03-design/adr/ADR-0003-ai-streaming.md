# ADR-0003：AI 经后端网关流式预览，确认后写入

- 状态：六类动作、前端预览/人工确认与任务导入已实现；11/29增补真实供应商链路验证。独立受限 AI 身份和真实模型效果评估未完成。
- 原草案：2026-09-10；实现核对：2026-11-22。
- 关联：US-401、US-402、US-403（仅指令界面）、US-404（来源文档链接）。

## 决策与理由

沿用 D 的 Spring Boot 网关，浏览器只持有业务会话令牌。`POST /api/agent/run` 和 `/stream` 支持 polish、translate、summarize、continue、instruction、tasks。每次请求必须提供来源 docId；服务端先检查文档存在、成员资格、资源类型及角色，前四项至少 editor，instruction/tasks 仅 owner。正文限 1–20000 字符、语言 40、指令 2000；完整接口见[后端 README](../../../code/backend/README.md)。

采用带 Bearer 的 fetch 读取 SSE，处理 UTF-8、CR/LF 边界、多行 data、delta/done/error、取消及输出长度。上游 JSON 损坏或未收到 `[DONE]` 即断流时失败，不能把部分结果视为完成。前端 125 秒超时，服务端 SseEmitter 120 秒；停止会禁用写入并忽略迟到结果。服务端在完成/断开后标记关闭，并在下一次发送/增量时停止消费；这不保证立即打断已经阻塞的上游读取。

选区浮动菜单和工具栏打开预览，显示加载、错误、重试、停止、替换、追加和取消。结果以纯文本节点插入，不解释模型 HTML。生成开始时保存正文 JSON 和选区；只要正文发生任何变化便禁用替换，可重新打开预览或追加到文末。这种保守策略避免覆盖远端修改，但无关段落变化也会阻止替换。没有实现相对位置重定位，也没有服务器端通用 AI 提交账本。一次确认后面板关闭；正文写入仍走原 Yjs 权限链路。

## 文档到看板

tasks 返回 1–20 项标题/描述候选；格式无效则不能创建卡片。用户可修改、勾选、选现有或新建看板，并在目标看板选择列后再次确认。草稿存在 sessionStorage，绑定当前账号、目标看板和 24 小时期限。该机制用于单浏览器流程恢复，不是服务器持久化任务队列。

确认时在本地 Yjs 事务中创建稳定 ID 卡片和 `task-imports` 回执，防止同批次重放及已删除卡片复活；现有卡片保留。卡片保存 sourceDocId/sourceTitle/importBatchId，负责人和日期留空。来源指向当前文档，不是不可变的原文片段；源文档权限与目标看板权限分别校验。页面同步提示不代表磁盘确认。详见[数据模型补充](../board-yjs-data-model.md)。

## 验证与尚未实现

[11 月 22 日证据](../../05-evaluation/evidence/2026-11-22/README.md)记录 25 项编辑器/AI 检查、34 项既有浏览器/REST 回归、20 项权限检查和 19 项 Node 测试。真实后端与协作服务连接本地模拟模型；未设置真实模型密钥、未向外部模型发送正文。

Owner 指令面板仍以人的身份生成并确认文本。独立受限 AI 身份、房间接入、授权生命周期和自主协作由 D/E 后续实现，不能把面板等同于完整 US-403。EVAL-01 还需真实样本、至少三位参与者、盲评及完整等待/审阅/纠错成本；目前不报告准确率或节时率。见[评估约定](../../05-evaluation/evaluation-contract.md)。

## 2026-11-29：适配本机 Codex 的 Responses API

用户要求接入当前 Codex API。供应商使用 `/responses`，与旧 `/chat/completions` 的请求体和完成事件不同，因此新增显式 `LLM_WIRE_API`，默认仍保留旧协议。Responses 请求使用 instructions/input、stream=true、store=false 和可选 reasoning.effort，不发送 temperature；非流式业务接口在后端聚合 SSE，前端接口不变。只消费 output_text.delta，必须以状态 completed 的 response.completed 结束；failed/incomplete/error、非法 JSON 与提前 EOF 失败，不把推理文本写入文档。

启动器读取活动 Codex 配置，凭据经一次性环境传入并仅注入后端；不改 Codex 设置，不写入项目配置或浏览器。附加请求头不可覆盖鉴权/传输头，网关错误不返回上游原文或凭据。最初 Java 直连两次失败；通过本机 HTTP 代理的无鉴权探测可达供应商（401），随后配置 LLM 专用代理并跑通完整链路。启动器按目标读取环境/Windows 系统代理与绕过列表，也支持显式 LLM_PROXY_URL；只支持不含凭据的 HTTP 代理，其他类型需自行提供兼容代理。

[11/29证据](../../05-evaluation/evidence/2026-11-29-codex-api/README.md)：60项后端、5项启动器与32项模拟回归通过，4次真实项目请求完成5项检查（摘要、预览取消、确认追加双端同步/刷新、3张任务卡片导入与来源、页面无异常）。只发送专用资源中的合成文本；不是EVAL-01准确率、收益、独立AI身份或崩溃恢复验收。前文11/22测试和11/27模型桩结果仍按原日期理解。HTTP响应超时与取消依旧不保证立即中止阻塞的SSE正文读取。

协议参考：[Responses create](https://developers.openai.com/api/reference/resources/responses/methods/create)、[Streaming responses](https://developers.openai.com/api/docs/guides/streaming-responses)。
