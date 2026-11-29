# 12月1日展示：中英双语演讲者提词

更新：2026-11-29。前5页主展示共300秒，后5页隐藏备用。中英口播任选一种，不逐句重复翻译；方括号时间和操作说明不朗读。

**展示安排：2026-12-01（周二）09:30–12:20，AC5-515；5分钟展示与演示＋2分钟问答＋1分钟换场。** 本组时段仍需查邮件附件，语言及全员发言要求未明确。

[可编辑PPTX（已内嵌全部提词）](presentation-2026-12-01.pptx) · [主屏PDF](presentation-2026-12-01.pdf) · [离线大字提词页](presenter-cues-2026-12-01.html) · [详细演示流程](demo-runbook-2026-12-01.md)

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
| 3 | 01:15–03:30 | 文档35秒 → 看板75秒 → 看板降权25秒 |
| 4 | 03:30–04:30 | 63 / 35 / 32 / 20；证据范围与下一步评估 |
| 5 | 04:30–05:00 | 共享讨论 → 跟踪行动 → 控制修改；Questions |

应用演示超过10秒仍未恢复，使用第6–8页离线截图并说明日期；备用解释替代原演示时间，不延长五分钟。AI只作问答备用。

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

速记：Edit 35s → cards 75s → board access 25s / 文档 → 看板 → 看板权限

### English cues

**[01:15–01:50]** These are two independent signed-in sessions. I add a decision; the peer receives it and adds a follow-up. Both views show the shared text and remote caret.

**[01:50–02:10]** Next, I create a task with an owner and a due date. It appears in the peer's board.

**[02:10–02:25]** The peer can update the same card, and the owner sees the new title.

**[02:25–02:40]** I move the card to Done. The status changes in both sessions.

**[02:40–02:50]** After a refresh, this card and its column are retained.

**[02:50–03:05]** Finally, I delete the temporary card. It disappears from the peer's board too.

**[03:05–03:30]** The owner now changes this board member to viewer. The existing session becomes read-only, including after a refresh. Let us look at the evidence behind these results.

### 中文提词

**[01:15–01:50]** 这里是两个独立登录的会话。我先补一条决定，对方收到后再补一句。两边都能看到共享内容和远端光标。

**[01:50–02:10]** 接着创建一张带负责人和截止日期的任务卡，协作者的看板也会出现它。

**[02:10–02:25]** 协作者修改同一张卡片，所有者也能看到更新后的标题。

**[02:25–02:40]** 我把卡片移动到 Done，两边的任务状态都会更新。

**[02:40–02:50]** 刷新后，这张卡片及其所在列仍然保留。

**[02:50–03:05]** 最后删除临时卡片，协作者一侧也会同步消失。

**[03:05–03:30]** 现在把这张看板的协作者改为只读。已有会话停止编辑，刷新后仍是只读。接下来介绍验证结果。

### 操作提示（不朗读）

- **01:15–01:50** 切应用。所有者输入“决定：发布前完成验收。”；协作者输入“补充：由C整理验收结果。”；回所有者指远端光标。
- **01:50–02:10** To Do→新增卡片：标题“现场演示任务”，说明“这是一张演示卡片”，负责人“肖人元”，日期2026-12-01；创建。
- **02:10–02:25** 协作者点编辑→标题改“现场演示任务（已编辑）”、说明改“由协作者更新”→保存；回所有者。
- **02:25–02:40** 拖右上角手柄到Done；拖动不顺则编辑→所属列→Done，继续。
- **02:40–02:50** Ctrl+R，等“已同步”，确认卡片仍在Done；只说明观察到的刷新保留。
- **02:50–03:05** 删除→确认删除；保留三张原有种子卡，不删除列。
- **03:05–03:30** 所有者回顶部→成员→协作者改只读；切协作者确认写操作禁用并刷新。03:30回PPT直接进第4页。

提醒：

- 操作时停顿，让听众看结果；不要持续念所有按钮。两个普通标签页共享登录，需InPrivate或独立浏览器配置文件。
- 本页讲解和操作合计135秒；不额外叠加AI展示。看板降权不等于文档降权。
- 单步异常处理超过10秒：说“我切换到准备时的验证截图 / I will switch to our recorded verification screenshots.”，文档跳6、看板跳7、权限跳8；解释后回4。
- 故障备用占用当前演示时段，不额外延长五分钟；不要现场排查密钥或清空数据。

## 第4页：验证与边界 / Evaluation and limits

**时间：03:30–04:30 · 60秒 / 60 seconds**

速记：Observed behavior → traceable checks → remaining evaluation / 行为 → 证据 → 边界

### English cues

**[03:30]** Our local regression on 29 November passed 63 backend tests, 35 board checks, 32 editor, API and AI checks, and 20 permission checks. These categories overlap; they are not one combined sample.

**[03:50]** The checks cover shared editing, card changes, refresh retention and role changes. Earlier real-provider testing used four project requests for five integration checks. The published candidate also passed all three CI jobs at commit 73910f7.

**[04:12]** This supports the tested integration paths. AI quality and time savings still need evaluation, as do cross-device performance and crash recovery. Those are our next validation steps.

### 中文提词

**[03:30]** 11月29日的本地回归通过了63项后端、35项看板、32项编辑器/API/AI和20项权限检查。类别有交叉，不能相加当成独立样本。

**[03:50]** 检查覆盖共享编辑、卡片操作、刷新保留和权限变化。较早的真实API批次用4次请求完成5项链路检查；已发布候选73910f7的三项CI也全部通过。

**[04:12]** 这些结果支持已测试的集成链路。AI质量与节时效果、跨设备性能和崩溃恢复仍需进一步评估，也是下一步验证重点。

### 操作提示（不朗读）

- **03:30** 指四组数字，不把所有检查数量相加。32项使用模型桩。
- **03:50** 指覆盖范围及GitHub/CI条。CI为记录中73910f7版本的通过结果，不声称PPT本轮改动已经再次运行CI。
- **04:12** 04:30切第5页；剩余边界用一句话讲清，不再展开技术问答。

提醒：

- 11/29产品回归基于693f2b4之后的工作树；已随9851e7b发布。不是本轮PPT编辑后重跑产品全套。
- 13项默认栈演示及备用截图保留11/27日期。4次真实请求属11/29较早API批次；最终流式限时/取消修复用桩回归，未再次付费验证。
- 不把历史同机毫秒数说成跨设备表现；刷新成功不等于断电/崩溃耐久性。

## 第5页：成果与下一步 / Takeaway and next steps

**时间：04:30–05:00 · 30秒 / 30 seconds**

速记：Discuss → track → control / 共享讨论 → 跟踪行动 → 控制修改

### English cues

**[04:30]** DevCollab connects three practical needs: discuss together, track the next action, and control who can change it. The integrated local prototype supports that workflow.

**[04:46]** Our next step is broader validation of usability, AI benefits and durability. Source code, history and evidence are available on GitHub. Thank you. We welcome your questions.

### 中文提词

**[04:30]** DevCollab 把三个实际需求串在一起：共同讨论、跟踪下一步行动，以及控制谁能修改。目前本地集成原型已支持这条工作流。

**[04:46]** 下一步重点验证可用性、AI收益和持久化边界。源码、历史和证据已经放在 GitHub。谢谢，欢迎提问。

### 操作提示（不朗读）

- **04:30** 指三行总结；不要在结尾再启动演示。
- **04:46** 05:00停讲，留在本页。链接可点击，但不在正式五分钟内等待网页加载。

提醒：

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

- [11/29本地回归与源文件哈希](../05-evaluation/evidence/2026-11-29-submission/README.md)：基于693f2b4之后的工作树，产品改动已随9851e7b发布。后端63、前端19、peer3、启动器5、看板35、编辑器/API/模型桩32、权限20及并发检查通过；类别交叉，不合计为独立样本。
- [11/29较早真实API证据](../05-evaluation/evidence/2026-11-29-codex-api/README.md)：4次真实请求完成5项集成检查，后续流式限时/取消修复仅用桩回归。质量和节时未评估。
- [11/27默认栈13项检查](../05-evaluation/evidence/2026-11-27-presentation/demo-check.json)：备用截图保留11/27实际日期。
- [公开GitHub](https://github.com/Fenr1X/city-udg-software-engineering-project-team15)与[已记录的CI](https://github.com/Fenr1X/city-udg-software-engineering-project-team15/actions/runs/46251519065)：73910f7的launcher、frontend、integration三项通过；不是对后续PPT变更的CI结果。
- [成员贡献台账](../04-process/contributions.md)：Capybaza实名映射未确认，不直接归给E。
- 本轮只优化展示材料；未新增真实模型调用、人工评审批准或真人计时彩排。

重建：编辑[presentation-cues-2026-12-01.json](presentation-cues-2026-12-01.json)和生成脚本，运行 `python scripts/build-presentation.py`；再运行 `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/export-presentation.ps1` 导出PDF。手工直接修改PPT备注后再重建会被覆盖，请把要保留的提词同步回JSON源。
