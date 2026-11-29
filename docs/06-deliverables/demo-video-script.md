# DevCollab Demonstration Guide

Team 15 · 27 November integration · 5:30 recording plan

Use a local standalone workspace with demo data and a simulated AI provider. Open an Owner and a Viewer in separate browser sessions. Prepare one shared document and one board with To Do and In Progress columns.

| Time | Show | Narration cue |
| --- | --- | --- |
| 0:00–0:30 | Open the workspace and identify the two roles. | DevCollab links shared discussion to work on a board. |
| 0:30–1:15 | Enter a follow-up in the shared document. Show the second session update. | Yjs applies shared changes across the collaboration sessions. |
| 1:15–2:15 | Ask for a task candidate, edit it, then confirm the import. Open the source link on the new card. | The user reviews a candidate before it becomes a task. The card retains the source document. |
| 2:15–3:05 | Move the card to In Progress. Show the Viewer receiving the update. | The Viewer can see the move with read-only access. |
| 3:05–4:00 | Use a separate Editor session to show the effect of a role change. Explain the authorization recheck. | Spring Boot supplies the permission decision. The collaboration service rechecks it on incoming messages and while idle. |
| 4:00–5:00 | Show the integration history and the failed and corrected regression records. | The first run exposed an overlapping service port. The team isolated the ports and reran the tests. |
| 5:00–5:30 | Show the 27 November test table and explain its scope. | The regression uses local services and a model stub. The browser latency experiment is recorded separately. |

Evidence: [27 November integration](team-integration-2026-11-27.md), [recorded regression](../05-evaluation/evidence/2026-11-27-team-integration/README.md), and [task-import screenshot](../05-evaluation/evidence/2026-11-22/editor-task-import.png).
