# 12月1日展示讲稿与幻灯片说明

准备日期：2026-11-27；内容更新：2026-11-29。英文幻灯片，内置中文讲稿、英文口播和操作备注。两种口播任选一种，不重复翻译。

**最新通知：2026-12-01（周二）09:30–12:20，AC5-515；每组5分钟展示与演示、2分钟问答、1分钟换场。** 本组具体时段仍须查邮件附件；本材料不推断发言语言或全员发言要求。

默认只展示第1–5页，共300秒；第6–10页为问答/故障时的离线备份，不自动播放。

[可编辑PPTX](presentation-2026-12-01.pptx) · [离线PDF](presentation-2026-12-01.pdf) · [详细演示流程](demo-runbook-2026-12-01.md)

## 第1页：Problem and objective

时间：00:00–00:30（30秒）

**英文口播**

Small software teams often discuss work in one place, keep notes in another, and track tasks somewhere else. DevCollab brings shared editing, a collaborative task board, and resource permissions into one workspace. Today we will show the integrated local prototype, then explain what our evaluation supports and what remains open.

**中文口播**

小型软件团队常把讨论、会议纪要和任务放在不同工具里，信息容易脱节。DevCollab 把共享文档、团队看板和资源权限放进同一个工作区。今天展示可运行的本地原型，并说明评估结果及尚未完成的边界。

**操作备注**

打开第1页；不要现场注册或介绍全部需求。30秒切到第2页。英文与中文二选一讲，不要重复翻译。

## 第2页：Design and team contribution

时间：00:30–01:15（45秒）

**英文口播**

The frontend uses Vue, Tiptap and Yjs. Shared edits travel through Hocuspocus and are stored in SQLite. Spring Boot handles accounts, resources and membership; the local profile stores this metadata in H2. The work was divided across workspace, security, editor integration, backend APIs, CRDT and AI-peer support, and board evaluation. We retained original author attribution when integrating the modules. The demo uses this integrated branch.

**中文口播**

前端使用 Vue、Tiptap 和 Yjs；文档与看板的共享修改经过 Hocuspocus，并存入 SQLite。Spring Boot 负责账号、资源和成员权限，本机业务数据使用 H2。团队分别完成工作区、安全、编辑器集成、业务接口、CRDT 与 AI peer、看板测试等模块；整合时保留了原作者记录。

**操作备注**

沿上方协作数据通道、下方业务权限通道各指一次。贡献按现有证据说明；Capybaza 与 E 的实名映射仍待确认，不临场编造。当前使用 H2/SQLite，本次没有验证 MySQL/Compose。

## 第3页：Live demonstration

时间：01:15–03:30（135秒）

**英文口播**

We are using two independent signed-in sessions. First, I add a decision to the document. The peer receives it and adds a follow-up; we can also see the remote caret. Now I create a task with an owner and due date. The peer edits it, and I move it to Done. A refresh retains the board state. Finally, the owner changes the peer to viewer. The existing session stops accepting writes, and a refresh confirms read-only access.

**中文口播**

这里是两个独立登录的会话。我先在文档中补一条决定，对方收到后再补一句，远端光标也能看到。随后创建一张有负责人和日期的卡片，由对方编辑，再移入 Done。刷新后内容和位置保留。最后把协作者降为只读，已有连接停止编辑，刷新后仍是只读。

**操作备注**

1:15–1:50 文档35秒；1:50–3:05 看板75秒；3:05–3:30 降权25秒。已预登录，不展示密码。两个普通标签页共享 localStorage，必须使用独立会话。新增临时卡→改标题→拖到Done→刷新→确认删除临时卡；已有三张种子卡保留。降权最后做，不要求现场恢复。拖动卡住则“编辑→所属列”完成同一任务；单步故障超过10秒切备份截图并说明。

## 第4页：Evaluation and limits

时间：03:30–04:30（60秒）

**英文口播**

On 29 November, 63 backend tests, 35 board checks, 32 editor, API and AI checks, and 20 permission checks passed. These categories overlap. Two-session concurrent editing also converged after reload. The 13 default-stack demo checks are from 27 November. Separately, four real-provider project requests passed five integration checks on 29 November. The 32-check suite uses a model stub. These results support the integration paths; they do not establish model quality, time savings, cross-device latency, production load or crash durability.

**中文口播**

11月29日本地回归通过后端63项、看板35项、编辑器/API/AI32项和权限20项，双端并发刷新后也收敛，类别交叉不能相加。13项默认栈演示检查来自11月27日。同日另有4次真实供应商请求完成5项链路检查；32项套件使用模型桩。它们证明接入链路，尚未证明模型质量、节时、跨设备性能或崩溃恢复。

**操作备注**

当前63/35/32/20与双端并发是11/29未提交工作区实测；19项前端和3项peer另有记录。13项默认端口证据及界面截图保留11/27日期。4次真实项目调用属于11/29稍早API批次，随后增加3项流式限时/取消测试达到63；没有对最终代码再次付费调用。不要相加当独立样本，不引用历史毫秒数作为当前跨设备性能。

## 第5页：Takeaway and next steps

时间：04:30–05:00（30秒）

**英文口播**

The result is a working local loop from shared discussion to visible tasks, with enforced access roles. The core demo is ready on this machine. The report and presentation have been updated for the first of December. Human rehearsal, member review and missing process records remain open. We also need a real evaluation before claiming AI benefits. Thank you. We are ready for questions.

**中文口播**

目前已经形成共享讨论、任务跟踪和资源权限的本地闭环，这台电脑可以演示核心流程。报告和展示材料已按12月1日提交更新；仍需真人彩排、成员评审及缺少的过程记录。如果宣称AI收益，还需要真实评估。谢谢，下面欢迎提问。

**操作备注**

05:00结束主展示。Q&A仅在被问到时进入第6–10页。剩余2分钟问答、1分钟换场属于通知安排，不计入5分钟。

## 第6页：Shared document · captured local UI

时间：备用，不进入5分钟默认流程

**英文口播**

This is a captured local verification screen from 27 November, not a live view. It records the state used to prepare the presentation.

**中文口播**

这是11月27日的本地验证截图，用来说明已验证的界面和状态；当前展示的是离线备份。

**操作备注**

现场失败超过10秒时使用；明确告诉老师这是11/27的实测截图，不能称为当前实时连接或录像。可打开原始PNG放大。

## 第7页：Task board · captured local UI

时间：备用，不进入5分钟默认流程

**英文口播**

This is a captured local verification screen from 27 November, not a live view. It records the state used to prepare the presentation.

**中文口播**

这是11月27日的本地验证截图，用来说明已验证的界面和状态；当前展示的是离线备份。

**操作备注**

现场失败超过10秒时使用；明确告诉老师这是11/27的实测截图，不能称为当前实时连接或录像。可打开原始PNG放大。

## 第8页：Permission change · captured local UI

时间：备用，不进入5分钟默认流程

**英文口播**

This is a captured local verification screen from 27 November, not a live view. It records the state used to prepare the presentation.

**中文口播**

这是11月27日的本地验证截图，用来说明已验证的界面和状态；当前展示的是离线备份。

**操作备注**

现场失败超过10秒时使用；明确告诉老师这是11/27的实测截图，不能称为当前实时连接或录像。可打开原始PNG放大。

## 第9页：AI scope

时间：仅问答使用

**英文口播**

Four real-provider project requests passed five checks on 29 November: summary, preview cancellation, confirmed append with peer reload, and source-linked task import. Virtual peer direct-write remains supported by stub evidence. We have not measured real provider quality or benefits. The peer reuses the owner token; REST tasks and the shared board remain separate.

**中文口播**

11月29日4次真实项目请求完成摘要、取消、确认后双端同步刷新和带来源任务导入等5项检查；虚拟peer直接写入仍为模拟证据。真实质量、提效和独立受限身份尚未验收，REST待办与Yjs看板没有自动互通。

**操作备注**

本机已接入现有供应商，不投影凭据。可选AI展示用30秒替换看板时间，不额外叠加；网络超过10秒转11/29真实截图。若问提效、准确率或独立机器人身份，按本页边界回答。

## 第10页：Questions and evidence

时间：仅问答使用

**英文口播**

Yjs supports convergence of shared client state. Authorization is enforced by backend membership checks and collaboration rechecks. Role change has detection latency and in-flight timing boundaries. A successful refresh does not establish crash durability, and a synchronization acknowledgement is not a database flush.

**中文口播**

Yjs负责客户端共享状态的收敛，权限由业务接口和协同服务重新校验。撤权存在检测与在途时序边界，刷新成功不等于崩溃恢复，也不能把同步确认当作数据库落盘。

**操作备注**

证据目录和原始JSON均随仓库交付。历史性能实验如被问起，只能说11/21同机回环标记实验，不能说当前跨设备/DOM延迟。

## 证据与版本

- 11/29回归：[原始检查与哈希](../05-evaluation/evidence/2026-11-29-submission/README.md)。HEAD 693f2b4 + 工作区；后端63、前端19、peer3、启动器5、看板35、编辑器/API/模拟AI32、权限20，以及双端并发通过；本轮无新增付费调用或性能样本。
- 真实AI：[11/29 API证据](../05-evaluation/evidence/2026-11-29-codex-api/README.md)，4次真实项目调用完成5项检查；随后新增流式限时/取消测试，没有重复付费验证。质量/节时仍未评估。
- 默认端口演示：[11/27的13项检查](../05-evaluation/evidence/2026-11-27-presentation/demo-check.json)。截图均保留11/27实际日期。
- [成员贡献与身份](../04-process/contributions.md)：B韩文健72611010，E朱门第72610208；Capybaza实名映射待确认，不直接归为朱门第。
- 教师最终通知：12月1日23:59（北京时间UTC+8）前，每组一人向Canvas的Mini-project Report and Source Code上传一份PDF；首页须有GitHub链接及完整身份信息。见[通知核对](submission-notice-2026-11-29.md)。本组展示场次仍待查附件。
- 没有录像、真人彩排或组员批准；本地脚本和导出成功不能替代这些记录。

重建PPTX：`python scripts/build-presentation.py`（需要 python-pptx、Pillow）。PDF由本机PowerPoint另行导出。
