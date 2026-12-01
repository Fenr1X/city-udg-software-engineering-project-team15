# 12月1日展示：中英双语演讲者提词

更新：2026-12-01。第4页为两项非功能需求及其设计理由，第5页为三个Sprint的工作介绍。前5页主展示共300秒，后5页隐藏备用。中英口播任选一种，不逐句重复翻译；方括号时间和操作说明不朗读。

**展示安排：2026-12-01（周二）09:30–12:20，AC5-515；5分钟展示与演示＋2分钟问答＋1分钟换场。** 本组时段仍需查邮件附件，语言及全员发言要求未明确。

[含有声演示视频PPTX](Group_15.pptx) · [原版PPTX（已内嵌全部提词）](presentation-2026-12-01.pptx) · [主屏PDF](presentation-2026-12-01.pdf) · [离线大字提词页](presenter-cues-2026-12-01.html) · [详细演示流程](demo-runbook-2026-12-01.md)

## 怎样打开演讲者模式

1. 用桌面版PowerPoint打开PPTX，在“幻灯片放映”勾选“使用演讲者视图”。投影使用扩展桌面；投影显示幻灯片，电脑显示备注和下一页。上台前核对屏幕方向。
2. 按F5从头开始，或Shift+F5从当前页开始。放映中可右键选择“显示演讲者视图”；单屏可在放映中尝试Alt+F5，具体取决于PowerPoint版本。
3. 如备注被折叠，在编辑视图点底部“备注”；演讲者视图中可调备注字号和滚动。PDF只导出主屏，不含演讲者提词。
4. 演示应用时可把大字提词页留在讲者屏幕或第二台设备，选择中文/English/双语；它不会控制PPT，也不会访问项目账号或API。只在大字提词页有焦点时，方向键切页；空格暂停/继续计时。
5. PPT第6–10页隐藏，正常放映只走1–5页；需要备用时，在PPT放映中输入6/7/8/9/10再回车。解释后输入4或5回车，继续主流程或问答。PDF仍保留全部10页。

## 五分钟速记

| 页 | 累计时间 | 关键词 |
| --- | --- | --- |
| 1 | 00:00–00:30 | 问题：分散 → 一个工作区 |
| 2 | 00:30–01:15 | 两条路径：协作状态 / 业务权限 |
| 3 | 01:15–03:30 | 登录与文档/AI45秒 → 邀请协作30秒 → 文档只读15秒 → 看板45秒 |
| 4 | 03:30–04:30 | 同步P95 <500ms与收敛；REST/WS统一权限及持续复验 |
| 5 | 04:30–05:00 | Sprint 1 基础原型 → Sprint 2 服务模块 → Sprint 3 集成、验证与演示材料；Questions |

应用演示超过10秒仍未恢复，使用第6–7页离线截图并说明日期；备用解释替代原演示时间，不延长五分钟。AI在文档环节介绍功能及已生成的backlog，详细技术问答见第9页。第8页为旧看板权限证据，与本次文档只读演示的资源不同。

## 第1页：问题与目标 / Problem and objective

**时间：00:00–00:30 · 30秒 / 30 seconds**

速记：Scattered work → one workspace / 信息分散 → 同一工作区

### English cues

**[00:00]** Good morning. We are Team 15, and our project is DevCollab, a shared workspace for small software teams.

**[00:10]** The problem is fragmentation: decisions stay in notes, tasks live elsewhere, and access changes as people join or leave.

**[00:22]** We bring shared editing, task tracking and access control together. Here is how we built that workflow.

### 中文提词

**[00:00]** 大家上午好，我们是第15组。我们的项目是 DevCollab，一个面向小型软件团队的共享工作区。

**[00:10]** 我们想解决的是信息分散：决定留在纪要里，任务放在别处，成员变化时还要重新管理权限。

**[00:22]** 所以我们把共享编辑、任务跟踪和权限控制放在一起。接下来介绍它的实现。

### 操作提示（不朗读）

- **00:00** 停一拍，看向听众；介绍产品名，不把产品名当作已确认的正式队名。
- **00:10** 依次指向三张问题卡；不逐字念卡片。
- **00:22** 00:30切第2页；转场句与下一页连起来讲。

提醒：

- 英文或中文任选一种讲；时间表不包含逐句翻译。
- 已预登录，不在五分钟内注册或输入密码。

## 第2页：架构与团队整合 / Architecture and integration

**时间：00:30–01:15 · 45秒 / 45 seconds**

速记：Shared state + business permissions / 协作状态 + 业务权限

### English cues

**[00:30]** There are two paths. On top, Vue and Tiptap use Yjs for shared state. Hocuspocus synchronizes changes over WebSocket, with SQLite for storage.

**[00:47]** Below, Spring Boot handles accounts, resources and membership. This local profile stores that business data in H2.

**[01:00]** The six workstreams cover workspace, security, editor integration, APIs, CRDT and AI-peer support, and board evaluation. We integrated them while retaining author history. Now, the workflow in action.

### 中文提词

**[00:30]** 架构可以分成两条路径。上方是协作状态：Vue 和 Tiptap 使用 Yjs，经 Hocuspocus 同步，存储使用 SQLite。

**[00:47]** 下方是业务与权限：Spring Boot 负责账号、资源和成员关系，本地配置使用 H2 存储这些数据。

**[01:00]** 六条工作线覆盖工作区、安全、编辑器集成、业务接口、CRDT 与 AI peer、看板评估。整合保留了原作者历史。下面看实际操作。

### 操作提示（不朗读）

- **00:30** 从左到右指上方三块；无需解释所有库。
- **00:47** 指下方业务路径。文档/看板协作状态与账号元数据是两条路径。
- **01:00** 01:15切第3页并进入应用。C负责编辑器与集成；Capybaza实名映射未确认，不能直接归给E。

提醒：

- 本次证据使用Windows本机H2/SQLite；不声称已验证MySQL、Compose或跨设备部署。
- 团队身份详见贡献台账；不按提交次数编造贡献比例。

## 第3页：现场演示 / Live demonstration

**时间：01:15–03:30 · 135秒 / 135 seconds**

速记：Log in → document + AI → invite + edit → document read-only → Kanban / 登录 → 文档与AI → 邀请协作 → 文档只读 → 看板

### English cues

**[01:15–01:30]** First, let me log in and open a document.

**[01:30–01:50]** This is an online rich-text editor with integrated AI features. Once an API key is configured, we can use AI to polish and revise the text.

**[01:50–02:00]** The backlog you see here was also generated using AI.

**[02:00–02:30]** Next, I'll invite another user to collaborate. The document now appears in their document list. They can open it, and we can edit it together in real time.

**[02:30–02:45]** Now I'll change their document permission to read-only. As you can see, they can no longer edit the document.

**[02:45–03:00]** Next, let's look at the Kanban board. It also supports multiple collaborators viewing and working on the same board at the same time.

**[03:00–03:30]** I'll create a card, and it appears in both views. When I drag the card to another column, the other user's board updates in real time.

### 中文提词

**[01:15–01:30]** 首先，我们先登录账号，然后打开一个文档。

**[01:30–01:50]** 这是一个集成了AI功能的在线富文本编辑器。配置API密钥后，就可以用AI对文本进行润色和修改。

**[01:50–02:00]** 目前大家看到的这份backlog，也是我用AI生成的。

**[02:00–02:30]** 接下来，我邀请另一位用户协同工作。对方的文档列表中会出现这个文档，打开后，我们就可以实时共同编辑。

**[02:30–02:45]** 现在，我把这位用户的文档权限改为只读。可以看到，对方已经无法继续编辑这个文档。

**[02:45–03:00]** 接下来是Kanban看板功能，它同样支持多名协作者同时查看和协作。

**[03:00–03:30]** 比如我现在创建一张卡片，两边都可以看到。随后把它拖到另一列，另一位协作者的看板也会实时更新。

### 操作提示（不朗读）

- **01:15–01:30** 从第3页切到应用，登录所有者账号并打开准备好的文档；另一用户保留独立标签页。
- **01:30–01:50** 展示文档编辑界面与AI入口；提前配置API，现场介绍功能，不展示密钥或临时输入配置。
- **01:50–02:00** 指向文档里事先用AI生成的backlog内容，给听众时间看清。
- **02:00–02:30** 在文档成员设置中邀请已注册的协作者并授予编辑权限；切到对方文档列表打开文档，双方各输入一句，展示同步。
- **02:30–02:45** 在当前文档的成员设置中将该用户改为只读；切到对方已有文档页面，等权限状态更新后展示编辑被禁用。
- **02:45–03:00** 打开已提前邀请该协作者的看板，两端进入同一看板；文档和看板的权限分别管理。
- **03:00–03:30** 所有者创建一张演示卡片，展示两端可见；拖到另一列并展示协作者同步更新。03:30切回PPT第4页。

提醒：

- 按用户指定顺序演示：登录→打开文档→介绍AI与已生成backlog→邀请协作→文档只读→看板创建和拖动。操作后停顿，让听众看结果。
- 两个普通标签页支持分别登录；演示前确认各自账号和资源。先准备好API配置与backlog，现场只介绍AI功能和已有结果，不展示凭据。
- 本页预算135秒，需按实际操作彩排；时间分配不是已通过的真人计时结果。提前确认协作者未加入待邀请文档，且已加入演示看板。
- 只读操作针对文档。看板成员权限独立，提前保留可访问权限。第8页旧权限截图展示的是看板，不能作为本次文档降权的同一证据。
- 单步异常超过10秒可切离线备用：第6页文档、第7页看板；说明截图日期与范围，随后回第4页。故障说明占用当前时段，不现场排查密钥。

## 第4页：非功能需求 / Non-functional requirements

**时间：03:30–04:30 · 60秒 / 60 seconds**

速记：Fast sync + convergence → consistent authorization / 毫秒级同步与收敛 → 跨通道统一授权

### English cues

**[03:30]** We focus on two non-functional requirements. First, real-time synchronization should keep P95 below 500 milliseconds and make concurrent clients converge. We use Yjs CRDT with Hocuspocus WebSocket to merge edits without serial locks, avoiding the complexity of custom OT.

**[03:50]** Second, access control must stay consistent across REST and WebSocket. Non-members are denied, and viewers cannot write. Spring provides one membership source; the collaboration service enforces it and rechecks messages and idle connections, so role changes affect existing sessions.

**[04:12]** These choices connect quality goals to architecture. The performance target applies to our measured local workloads. Revocation includes detection and in-flight boundaries; it is not instantaneous. Together, the requirements support responsive, controlled collaboration.

### 中文提词

**[03:30]** 我们重点设计了两项非功能需求。第一是实时同步性能与收敛：P95低于500毫秒，并发修改后各端保持一致。我们采用Yjs CRDT和Hocuspocus WebSocket，合并并发修改，避免锁串行化以及自研OT的复杂度。

**[03:50]** 第二是安全性与权限控制：REST和WebSocket使用同一套成员与角色规则，非成员不能访问，只读成员不能写。Spring集中判定权限，协作服务执行，并对消息和空闲连接持续复验，让角色变化也能作用于已有会话。

**[04:12]** 这两项需求把质量目标落实到架构设计中。性能指标针对已测的本地负载；撤权存在检测和在途操作边界，并不承诺瞬间生效。二者共同支撑响应及时、权限可控的协作。

### 操作提示（不朗读）

- **03:30** 指左栏，按“性能目标→CRDT/WebSocket→选择理由”讲解；P95读作ninety-fifth percentile。
- **03:50** 指右栏，强调服务端统一判定及持续复验；仅隐藏按钮或只在连接时检查均不充分。
- **04:12** 简述页底适用范围；04:30切第5页。不读历史回归数量、候选提交或CI状态。

提醒：

- 需求与设计依据：docs/02-requirements/nfr-architecture.md及报告4.2节。这两项是本项目选择的重点，不声称课程指定了名称。
- 被问性能证据时：11/26同机六浏览器会话、五人同批操作，每类600个有效样本；文档P95 97.12ms、看板44.44ms，非跨设备或生产承诺。归档见2026-11-26-member-f-parallel-load/README.md。
- 权限复验：逐消息及约1秒空闲轮询，回调2秒超时；不承诺瞬时撤权或严格1秒上限。仅前端隐藏按钮及仅握手鉴权不足以覆盖已有连接。
- 本页为非功能需求及架构理由，不作为最终提交状态或本次新增产品测试结果。

## 第5页：各Sprint工作介绍 / Sprint overview

**时间：04:30–05:00 · 30秒 / 30 seconds**

速记：Sprint 1: foundation → Sprint 2: core services → Sprint 3: integration / 基础原型 → 服务模块 → 集成验证

### English cues

**[04:30]** In Sprint One, we built the frontend foundation: the rich-text editor, login pages and initial board interface.

**[04:38]** In Sprint Two, we developed authentication, resource APIs, board synchronization and the AI gateway as service modules.

**[04:46]** In Sprint Three, we integrated the full stack, improved collaboration and AI workflows, and prepared regression checks and presentation materials. Thank you. We welcome your questions.

### 中文提词

**[04:30]** 第一个Sprint，我们搭建了前端基础，包括富文本编辑器、登录页面和初版看板界面。

**[04:38]** 第二个Sprint，我们开发了认证和权限、资源接口、看板同步以及AI网关等服务模块。

**[04:46]** 第三个Sprint，我们完成全栈集成，完善协作和AI工作流，并整理回归验证及演示材料。谢谢，欢迎提问。

### 操作提示（不朗读）

- **04:30** 指左侧Sprint 1。介绍基础原型，不暗示此时已完成整套真实协作链路。
- **04:38** 指中间Sprint 2。模块在分支交付，整栈集成放到下一阶段介绍。
- **04:46** 指右侧Sprint 3，05:00停讲并留在本页。GitHub链接保留，不在结尾再启动演示或等待网页加载。

提醒：

- 依据docs/04-process/sprint-plans/sprint1.md、sprint2.md、sprint3.md及team-work-log.md；页面周次采用课程W2–5、W6–9、W10–13，不额外编排自然日期。
- 介绍各阶段开发增量，不宣称全部计划点数、正式Review/Retro、真人评审或所有交付材料已经验收。
- 后5页已设置为隐藏备用，正常翻页会在第5页后结束主展示。问答需要时输入页码并回车跳转：6文档、7看板、8权限、9 AI、10技术。
- 本组有2分钟问答、1分钟换场；不计入主展示300秒。真人计时结果仍待实际记录。

## 第6页：文档离线备用 / Offline document evidence

**时间：备用 / Backup · 替代文档演示，不追加用时**

速记：Shared text + remote caret / 共享内容 + 远端光标

### English cues

**[说明来源 / Disclose]** This is a local verification screenshot captured on 27 November. I am using it as an offline fallback.

**[指出结果 / Point]** The shared document contains the follow-up from the peer, and the remote caret identifies the other editing session. Our recorded checks verified edits in both directions.

### 中文提词

**[说明来源 / Disclose]** 这是11月27日本地验证时保存的截图，现在作为离线备用说明。

**[指出结果 / Point]** 文档里包含协作者补充的内容，远端光标标出另一个编辑会话。归档检查验证了双向修改。

### 操作提示（不朗读）

- **说明来源 / Disclose** 先说明日期和离线性质，不把截图说成现场连接或视频。
- **指出结果 / Point** 指协作者补充和有名字的远端光标；这是验证截图，不是并排双窗口录像。文档备用结束后进入看板，或按剩余时间回4。

提醒：

- 截图路径：docs/05-evaluation/evidence/2026-11-27-presentation/document.png。
- 如被问离线编辑能力：这里只是离线展示材料，不据此宣称应用已完成离线编辑验收。

## 第7页：看板离线备用 / Offline board evidence

**时间：备用 / Backup · 替代看板演示，不追加用时**

速记：Card fields + three columns / 卡片字段 + 三列状态

### English cues

**[说明来源 / Disclose]** This board screen was captured during local verification on 27 November. It is a saved image.

**[指出结果 / Point]** Cards show an owner and a due date, with edit, delete and move controls. The three seed cards remain here because the temporary demonstration card was removed after the recorded checks.

### 中文提词

**[说明来源 / Disclose]** 这是11月27日本地验证时保存的看板界面，当前展示的是截图。

**[指出结果 / Point]** 卡片包含负责人、截止日期，以及编辑、删除和移动入口。这里保留了三张种子卡；临时演示卡在归档检查后已删除。

### 操作提示（不朗读）

- **说明来源 / Disclose** 说明来源；不把静态图中的列位置说成正在拖动。
- **指出结果 / Point** 指字段、操作按钮和三列；增改删、拖动和刷新保留的过程证据见demo-check.json，不声称这张图本身证明完整过程。

提醒：

- 原图：docs/05-evaluation/evidence/2026-11-27-presentation/board.png。
- 如问REST任务：它与Yjs看板是独立存储，不能把两类任务说成自动互通。按时间跳8或回4。

## 第8页：权限离线备用 / Offline permission evidence

**时间：备用 / Backup · 替代看板降权演示，不追加用时**

速记：Owner changes role → peer read-only / 所有者改角色 → 协作者只读

### English cues

**[说明来源 / Disclose]** These are saved verification screens from 27 November. On the left, the owner changes the board member to viewer.

**[指出结果 / Point]** On the right, the existing peer session is read-only. The recorded checks also cover refresh and denied write attempts. Authorization is checked by the services as well as reflected in the interface.

### 中文提词

**[说明来源 / Disclose]** 这两张图来自11月27日的验证。左边是所有者将看板协作者改为只读。

**[指出结果 / Point]** 右边是已有协作者会话进入只读。归档检查还覆盖了刷新和写入被拒绝；权限由服务端检查，也会反映在界面上。

### 操作提示（不朗读）

- **说明来源 / Disclose** 指左图协作者角色，明确是看板这一资源的成员设置。
- **指出结果 / Point** 指右图只读提示。问答可补充约1秒空闲复查及在途边界，不承诺零延迟撤权。解释后回第4页。

提醒：

- 原图：docs/05-evaluation/evidence/2026-11-27-presentation/members.png和readonly.png。
- 该操作不等于文档同时降权，也不代表独立AI身份已完成验收。

## 第9页：AI问答边界 / AI scope

**时间：仅问答 / Q&A only**

速记：Integration checked; usefulness unmeasured / 链路已检查，收益未评估

### English cues

**[是否真实接入 / Real API?]** Yes. On 29 November, four real-provider project requests completed five integration checks covering summary, preview cancellation, confirmed append with peer reload, and source-linked task import.

**[效果与权限 / Benefits and access?]** We have not measured accuracy or time savings. The AI peer currently reuses the owner token, and its direct-write checks used a model stub. A separate restricted AI identity still needs validation.

### 中文提词

**[是否真实接入 / Real API?]** 已经真实接入。11月29日用4次项目请求完成5项检查，覆盖摘要、预览取消、确认追加后的双端刷新，以及带来源的任务导入。

**[效果与权限 / Benefits and access?]** 目前没有准确率或节时结论。AI peer 仍复用所有者令牌，直接写入测试使用模型桩；独立受限的AI身份仍待验证。

### 操作提示（不朗读）

- **是否真实接入 / Real API?** 仅按提问回答；不在问答临时调用供应商或展示配置、凭据。
- **效果与权限 / Benefits and access?** 真实API是较早批次，后续流式限时修复未再次付费调用。REST任务与Yjs看板仍为独立存储。

提醒：

- AI不加入本次默认五分钟演示；本页只供被问到时使用。
- 证据：docs/05-evaluation/evidence/2026-11-29-codex-api/README.md。回答后输入5并回车回结束页。

## 第10页：技术问答速查 / Technical questions

**时间：仅问答 / Q&A only · 每问约15–20秒**

速记：Yjs · server authorization · revoke timing · durability / 收敛 · 鉴权 · 撤权 · 持久化

### English cues

**[Why Yjs? / 为什么用Yjs？]** Yjs merges concurrent changes to shared state. We use it for document content and board state; the tested sessions converged after reload. This does not prove every possible conflict scenario.

**[Where is access enforced? / 权限在哪里执行？]** Spring checks resource membership. The collaboration service also authorizes connections and rechecks permissions. Hiding an edit button alone is not the access boundary.

**[How fast is revocation? / 撤权多久生效？]** There are per-message checks and roughly one-second idle rechecks. Detection and in-flight operations have timing boundaries, so we do not claim instant revocation.

**[Does refresh prove durability? / 刷新是否证明耐久性？]** It proves the observed reload case. A synchronization acknowledgement is not a SQLite flush, and refresh retention does not establish crash recovery.

### 中文提词

**[Why Yjs? / 为什么用Yjs？]** Yjs 用来合并共享状态的并发修改。文档和看板都使用它，已测会话刷新后能够收敛；这不代表穷尽了所有冲突场景。

**[Where is access enforced? / 权限在哪里执行？]** Spring 检查资源成员关系，协同服务还会对连接鉴权并复查权限。界面按钮只是权限状态的一种呈现。

**[How fast is revocation? / 撤权多久生效？]** 目前有逐消息检查和约一秒的空闲复查。检测及在途操作存在时间边界，所以不承诺即时撤权。

**[Does refresh prove durability? / 刷新是否证明耐久性？]** 它只证明观察到的刷新保留。同步确认不等于 SQLite 已落盘，刷新成功也不能证明崩溃恢复。

### 操作提示（不朗读）

- **Why Yjs? / 为什么用Yjs？** 只回答当前问题，不连续念四问。
- **Where is access enforced? / 权限在哪里执行？** 可指第8页；按服务边界回答，不承诺所有竞态均消除。
- **How fast is revocation? / 撤权多久生效？** 不要把约1秒说成跨设备实测延迟或严格上限。
- **Does refresh prove durability? / 刷新是否证明耐久性？** 证据随仓库交付；回答结束输入5并回车，保持结束页。

提醒：

- 历史性能如被问起：仅能说11/21同机回环标记实验，不能说当前跨设备DOM延迟。
- 公开仓库与现有历史已经发布；真人批准、个人反思和原始过程材料仍待实际完成，不以CI代替人工接受。

## 证据与版本

- 第5页于12/1改为Sprint工作介绍，依据[Sprint 1](../04-process/sprint-plans/sprint1.md)、[Sprint 2](../04-process/sprint-plans/sprint2.md)、[Sprint 3](../04-process/sprint-plans/sprint3.md)及[团队工作记录](../04-process/team-work-log.md)；区分模块开发与后续集成，不把阶段介绍作为全项验收证明。
- 第4页已于11/30替换为[非功能需求及架构理由](../02-requirements/nfr-architecture.md)，性能目标为P95 <500ms及状态收敛，安全目标为REST/WS统一授权。下列测试与CI均为历史证据，不是本次改稿的新测试结果。
- [11/29本地回归与源文件哈希](../05-evaluation/evidence/2026-11-29-submission/README.md)：基于693f2b4之后的工作树，产品改动已随9851e7b发布。后端63、前端19、peer3、启动器5、看板35、编辑器/API/模型桩32、权限20及并发检查通过；类别交叉，不合计为独立样本。
- [11/29较早真实API证据](../05-evaluation/evidence/2026-11-29-codex-api/README.md)：4次真实请求完成5项集成检查，后续流式限时/取消修复仅用桩回归。质量和节时未评估。
- [11/27默认栈13项检查](../05-evaluation/evidence/2026-11-27-presentation/demo-check.json)：备用截图保留11/27实际日期。
- [公开GitHub](https://github.com/Fenr1X/city-udg-software-engineering-project-team15)与[已记录的CI](https://github.com/Fenr1X/city-udg-software-engineering-project-team15/actions/runs/46251519065)：73910f7的launcher、frontend、integration三项通过；不是对后续PPT变更的CI结果。
- [成员贡献台账](../04-process/contributions.md)：Capybaza实名映射未确认，不直接归给E。
- 本轮只优化展示材料；未新增真实模型调用、人工评审批准或真人计时彩排。

仅更新第5页并保留视频及其他手工编辑：运行 `python scripts/build-presentation.py --slide5-only`，含视频版再运行 `python scripts/build-presentation.py --slide5-only --target docs/06-deliverables/Group_15.pptx`。完整重建则编辑[presentation-cues-2026-12-01.json](presentation-cues-2026-12-01.json)和生成脚本，运行 `python scripts/build-presentation.py`；完整重建不会保留手工修改或嵌入视频。之后运行 `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/export-presentation.ps1` 导出PDF。请把要保留的提词同步回JSON源。
