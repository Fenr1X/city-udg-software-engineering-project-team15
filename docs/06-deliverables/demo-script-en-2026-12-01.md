# DevCollab — English Presentation and Live Demo Script

Prepared: 30 November 2026 · Team 15 · Presentation: 1 December 2026

This is a five-minute script for the existing slides 1–5. Read the **Say** blocks aloud; the **Do** instructions are for the operator. The live demonstration takes 2 minutes 15 seconds within the five minutes. AI stays in the Q&A material. This file adds a standalone script; it does not change the notes embedded in the PPTX or the separate cue viewer.

## 1. Start the project before presenting

Use the current project folder, not the older folder named “Software Engineering  Project”. Open PowerShell and run:

~~~powershell
Set-Location -LiteralPath 'C:/Users/Administrator/Desktop/software project'
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start-local.ps1
~~~

Startup entry: [scripts/start-local.ps1](../../scripts/start-local.ps1).

Wait for “DevCollab is ready”, then open **http://127.0.0.1:5173**. Keep using 127.0.0.1 in both sessions. If the project is already running, open this address without starting another copy. The default local profile uses H2 and SQLite; a real AI key is not needed for this demonstration.

For the optional AI workflow, use `-UseCodexApi` on the first successful startup. This computer then remembers that choice, so the ordinary command above reloads the current Codex provider after a restart. Credentials remain in the local Codex configuration. Use `-NoCodexApi` to skip the saved choice for one launch.

To prepare or restore the dedicated demonstration resources after the services are ready:

~~~powershell
node scripts/prepare-presentation-demo.mjs
~~~

This command resets the dedicated demo document and board cards recorded in .local-run/presentation-demo.json, restores the collaborator’s editor role, and runs 13 preparation checks. Keep real work out of these demo resources. Check that it reports success; a failed run is not a ready scene. Close old demo windows before resetting for another rehearsal.

Open the local file `.local-run/presentation-demo-access.md` for the two accounts and document/board links. It contains private login details: read it before projecting. It is intentionally excluded from Git and public submissions.

Open two regular Edge tabs at http://127.0.0.1:5173 and sign in separately as the owner and the collaborator. Login and workspace state are isolated per browser tab and survive a page refresh. After closing a tab, sign in again if needed; registered accounts remain saved. Refresh and sign in again on pages opened before this update. Sign in and open both resources before the five-minute timer starts. Leave the collaborator as editor at the start.

Open the [PPTX](presentation-2026-12-01.pptx) in presenter view. The [PDF](presentation-2026-12-01.pdf) contains the backup pages too. A second person can operate the collaborator window, or the presenter can use Alt+Tab between the two independent sessions.

## 2. Five-minute running order

| Clock | Screen | Duration |
| --- | --- | --- |
| 00:00–00:30 | Slide 1: problem and objective | 30 seconds |
| 00:30–01:15 | Slide 2: architecture and technical challenge | 45 seconds |
| 01:15–01:50 | Slide 3 → application: shared document | 35 seconds |
| 01:50–03:05 | Application: board card workflow | 75 seconds |
| 03:05–03:30 | Application: board permissions | 25 seconds |
| 03:30–04:30 | Slide 4: non-functional requirements | 60 seconds |
| 04:30–05:00 | Slide 5: takeaway | 30 seconds |

Do not add a separate talk over slide 3; it is the transition into the application. The two-minute Q&A and one-minute changeover follow the five-minute presentation.

## 3. Read-aloud script and actions

### 00:00–00:30 · Slide 1 · Problem and objective

**Say**

> Good morning. We are Team 15, and our project is DevCollab, a shared workspace for small software teams.
>
> Decisions often stay in meeting notes, tasks live somewhere else, and access changes when members join or leave.
>
> Inspired by shared notes and Kanban tools, we bring collaborative editing, task tracking and access control into one workflow.

**Do:** Start on slide 1. At 00:30, move to slide 2.

### 00:30–01:15 · Slide 2 · Architecture and challenge

**Say**

> Vue and Tiptap provide the editor. Yjs manages shared state, and Hocuspocus synchronizes changes over WebSocket, with SQLite for storage. Spring Boot handles accounts and resource permissions, using H2 in this local setup.
>
> One challenge is changing access while a collaborator is already connected. We recheck permissions on the server and reflect the result in the interface.
>
> Our team integrated the workspace, security, editor, APIs, CRDT support and board evaluation. I focused on editor integration. Let me show the workflow.

**Do:** Point to the collaboration path and the business/permission path. Briefly show slide 3, then switch to the two prepared document sessions at 01:15.

### 01:15–01:50 · Shared document · 35 seconds

**Say**

> These are two independently signed-in users. I add a decision, and the collaborator adds a follow-up. Both views show the shared text and the other user’s cursor.

**Do:**

1. In the owner window, append: **Decision: complete acceptance checks before release.**
2. Switch to the collaborator. Show the received text, then append: **Follow-up: C will organize the acceptance results.**
3. Return to the owner. Point to the follow-up and remote caret, keeping the other user’s cursor inside the document.
4. Switch both sessions to the prepared board.

Pause while the change appears. Describe what the audience can see; do not promise zero latency.

### 01:50–02:10 · Create a card · 20 seconds

**Say**

> Next, I create a task with a description, an assignee label and a due date. It appears on the collaborator’s board too.

**Do:** In the owner’s To Do column, click **＋新增卡片** and enter:

| Field | Value |
| --- | --- |
| Title / 标题 | Live demo task |
| Description / 说明 | A temporary task for this demonstration. |
| Assignee / 负责人 | Xiao Renyuan |
| Due date / 截止日期 | 2026-12-01 |

Click **创建卡片**, then show the same card in the collaborator window. The assignee is a text label; this step does not invite an account or send a notification.

### 02:10–02:25 · Edit the card · 15 seconds

**Say**

> The collaborator edits the same card. The owner receives the updated title and description.

**Do:** In the collaborator window, click **编辑**. Change the title to **Live demo task (updated)** and the description to **Updated by the collaborator.** Click **保存修改**. Return to the owner and point to the updated card.

### 02:25–02:40 · Move the card · 15 seconds

**Say**

> I move the card to Done. Both users now see the same task status.

**Do:** In the owner window, use the card’s dotted drag handle to move it to **Done**. Check the collaborator window. If dragging is awkward, use **编辑 → 所属列 → Done → 保存修改**, or the card’s move menu, and continue.

### 02:40–02:50 · Refresh · 10 seconds

**Say**

> After a refresh, the card remains in Done.

**Do:** Refresh the owner window with Ctrl+R, wait for **已同步**, and point to the retained card. This demonstrates the observed reload behavior; it is not a crash-recovery test.

### 02:50–03:05 · Delete the temporary card · 15 seconds

**Say**

> Finally, I delete the temporary card. It disappears from the collaborator’s view as well.

**Do:** Delete only **Live demo task (updated)** and click **确认删除**. Show the result in the collaborator window. Keep the three seed cards and the board columns.

### 03:05–03:30 · Change board permissions · 25 seconds

**Say**

> The owner changes this board member from editor to viewer. The existing collaborator session becomes read-only, and remains read-only after a refresh. Next, we explain our non-functional requirements.

**Do:** In the owner window, scroll to the top, open **成员**, find the collaborator, and change **编辑** to **只读**. Switch to the collaborator, wait for the permission change, show disabled write controls, then refresh and show that the board remains read-only. Return directly to slide 4 at 03:30.

This changes the current board’s membership; document permissions are separate. Server rechecks include message-time checks and an idle check roughly once per second. Access changes have detection and in-flight boundaries. Leave the viewer role in place at the end; restore it with the preparation script before the next rehearsal.

### 03:30–04:30 · Slide 4 · Non-functional requirements

**Say**

> We focus on two non-functional requirements. First, real-time synchronization should keep P95 below 500 milliseconds and make concurrent clients converge. We use Yjs CRDT with Hocuspocus WebSocket to merge edits without serial locks, avoiding the complexity of custom OT.
>
> Second, access control must stay consistent across REST and WebSocket. Non-members are denied, and viewers cannot write. Spring provides one membership source; the collaboration service enforces it and rechecks messages and idle connections, so role changes affect existing sessions.
>
> These choices connect quality goals to architecture. The performance target applies to our measured local workloads. Revocation includes detection and in-flight boundaries; it is not instantaneous. Together, the requirements support responsive, controlled collaboration.

**Do:** Point to performance on the left, then security on the right. Explain each requirement, design and rationale. Mention the local-workload and revocation boundaries at the end. Switch to slide 5 at 04:30.

### 04:30–05:00 · Slide 5 · Takeaway

**Say**

> DevCollab connects three practical needs: discuss together, track the next action, and control who can change it. Our integrated local prototype supports this workflow.
>
> Next, we will focus on usability, AI evaluation and data durability. Our source code, development history and evidence are available on GitHub.
>
> Thank you. We welcome your questions.

**Do:** Finish by 05:00. Stay on slide 5 for questions.

## 4. If the live demonstration fails

Spend at most ten seconds on a failed step, then use the relevant saved screenshot. Backup explanation replaces the remaining live-demo time; it does not extend the presentation.

**Say**

> I will switch to our verification screenshots from 27 November. These are recorded results rather than a live connection.

In PowerPoint slide show, enter the page number and press Enter:

| Backup slide | Topic |
| --- | --- |
| 6 | Shared document and remote caret |
| 7 | Board cards and controls |
| 8 | Board role change and read-only interface |

Return to slide 4 when the demo time ends. A static screenshot illustrates the interface; refer to the archived checks for the complete workflow. Do not troubleshoot accounts, keys or server configuration during the talk.

## 5. Short answers for Q&A

**Why did you use Yjs?**

“Yjs merges shared changes across clients. We use it for the document and board state, and tested concurrent changes and reload consistency.”

**Is access control only a disabled button?**

“No. Spring checks resource membership, and the collaboration service rechecks permissions on existing connections. The interface reflects that result. There is a detection interval and an in-flight boundary.”

**Does refresh prove that data can never be lost?**

“No. It demonstrates the reload path we observed. Crash recovery and the exact durable-write boundary need further validation.”

**What is your own contribution?**

“I am member C. My main work was editor integration and connecting the shared editing interface with the project’s APIs and collaboration flow.”

**Does the project support AI?**

“Yes. We tested generation, preview, confirmation and task import with a real provider on 29 November. Four project requests covered five integration checks. We are not demonstrating it live today, and we have not measured accuracy or time savings.”

**How does this relate to tools such as Notion or Trello?**

“Those tools informed our shared-note and Kanban workflow. Our contribution is the implemented integration and its acceptance checks. We have not run a comparative study claiming better performance.”

**Have you collected user feedback?**

“We have automated local verification, but broader independent user feedback is still to be collected.”

## 6. Sources and rehearsal notes

- [Detailed Chinese runbook](demo-runbook-2026-12-01.md)
- [Existing bilingual slide notes](presentation-2026-12-01.md)
- [Existing offline cue viewer](presenter-cues-2026-12-01.html) — select English; its cues are the existing PPT version, not this standalone revision.
- [27 November default-stack demo evidence](../05-evaluation/evidence/2026-11-27-presentation/README.md)
- [29 November regression evidence](../05-evaluation/evidence/2026-11-29-submission/README.md)
- [29 November real-provider integration evidence](../05-evaluation/evidence/2026-11-29-codex-api/README.md)

The timestamps are a rehearsal plan, not a record of a completed timed rehearsal. Practice the full five minutes with the actual windows and projector. Reset only the dedicated demo resources between rehearsals.
