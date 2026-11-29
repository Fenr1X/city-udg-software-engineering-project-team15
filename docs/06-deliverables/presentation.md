# DevCollab · Seven-Minute Defense Script

CS5351 Software Engineering · Team 15 · 27 November integration

**Target duration:** 7:00, including 1:30 for the demo. Only quoted paragraphs are spoken. Use either the live or screenshot track on slide 3.

| Slide | Time | Seconds |
| --- | --- | ---: |
| 1. DevCollab: From Discussion to Action | 0:00–0:40 | 40 |
| 2. One Workspace, Two Service Boundaries | 0:40–1:35 | 55 |
| 3. Live Demo: From Document to Board | 1:35–3:05 | 90 |
| 4. Keeping Permissions Current | 3:05–4:15 | 70 |
| 5. What the Local Tests Show | 4:15–5:30 | 75 |
| 6. Three Sprints of Engineering Work | 5:30–6:20 | 50 |
| 7. What We Can Claim Today | 6:20–7:00 | 40 |

## 1. DevCollab: From Discussion to Action

**0:00–0:40 · 40 seconds**

> Good morning. We are Team Fifteen, and this is DevCollab, a collaboration tool for small software teams. Imagine your team is preparing a release. Someone writes “verify the release notes” in a shared checklist, and the team needs a place to track that work. In DevCollab, a teammate can review the suggestion, put it on a shared board, and follow the card back to the checklist. We'll follow that task and show how we built and tested the workflow.


## 2. One Workspace, Two Service Boundaries

**0:40–1:35 · 55 seconds**

> The browser gives users one workspace. Vue runs the interface, and Tiptap provides the rich-text editor. Spring Boot handles accounts, resources, and member roles through REST. Hocuspocus handles WebSocket connections, and Yjs synchronizes document and board state across clients.

> We considered putting a second permission store in the collaboration service. That would save a network request, but it could disagree with Spring Boot after a role change. We kept one policy source, so collaboration asks Spring Boot for the current decision and denies access when it cannot get one. That choice adds a network dependency. For local synchronization, we set a P95 target below five hundred milliseconds. Here's how those two choices show up in the workflow.


## 3. Live Demo: From Document to Board

**1:35–3:05 · 90 seconds**

**Before presenting.** Have one Owner and one Viewer session open on the same demo document and board. Use the simulated provider. Keep this slide ready as a fallback.

### Live demonstration

**1:35–1:53** · *Add a short release follow-up in the Owner session. Point to it in the Viewer session.*

> Here are two sessions on the same workspace. I'll add a release follow-up in the first session. You can see the update appear in the second.

**1:53–2:17** · *Select the text and open task generation. Review a candidate and edit its title.*

> I select the follow-up and request a task candidate. This demo uses a simulated provider. I can edit the suggestion before I decide to import it.

**2:17–2:39** · *Select To Do and import. Show the source link, then return to the board if you open it.*

> I'll put the confirmed task in To Do. The card includes a link back to the shared document, so the team can recover the context.

**2:39–3:05** · *Drag the new card to In Progress and show the new column in Viewer. Return to the deck.*

> Now I'll move the card to In Progress. The second session sees the new column with Viewer access. That brings us to what happens when someone's role changes during an open connection.

### Screenshot fallback

Stay on slide 3 if either browser session or the provider is unavailable. Follow the four steps on the left, then point to the second card and its highlighted source link. Use the same timing windows. If switching mid-demo, continue from the next step.

**1:35–1:53**

> This screenshot is from the local editor and AI acceptance run. The release-checklist example follows the same path. Two people can open the same note, and an edit becomes visible in the other session.

**1:53–2:17**

> The AI interaction used a simulated provider. The presenter selects the relevant text, reviews a task candidate, edits it if needed, and confirms the import. That confirmation is the action that creates the card.

**2:17–2:39**

> Look at the second card in To Do. The highlighted link takes the reader back to the source document, where they can see the discussion that led to the task.

**2:39–3:05**

> An editor can then move the card to In Progress and the other session can see the new position. The access question is what happens if the editor's role changes while that connection is still open.


## 4. Keeping Permissions Current

**3:05–4:15 · 70 seconds**

> Suppose an owner changes an editor to a viewer while that editor still has the workspace open. The first implementation checked access when the connection opened. That left the old connection with write access after the role changed.

> We moved enforcement into the collaboration server's connection lifecycle. Before processing an incoming message, it asks Spring Boot for the current permission. It also checks idle connections periodically, so someone who has stopped typing can still be disconnected when their access changes. When the server detects a change, it closes the old connection. On reopening, the current role controls what the user can do.

> We exercised the repaired behavior in local authorization checks. There is still a timing window when a permission changes just after a check and a message is already in flight. That boundary matters when we interpret the results.


## 5. What the Local Tests Show

**4:15–5:30 · 75 seconds**

> On November twenty-seventh, the integrated workspace passed thirty-two editor, API, and simulated AI checks, thirty-five Kanban checks, and twenty authorization checks. The Java build passed forty-three unit tests. In a two-session run, both browsers agreed on the moved card and the shared document after refresh.

> We measured latency in a separate run on November twenty-sixth. Five of six local browser sessions edited in parallel, and we waited for the other five sessions to see each action. The ninety-fifth percentile was 97.12 milliseconds for document input and 44.44 for board moves, starting at mouse release. There were twelve hundred samples and no timeouts.

> The functional regression and the latency run used different revisions. Together they show which paths work locally and what the measured workload can tell us. Real model quality and performance on a networked deployment are separate questions.


## 6. Three Sprints of Engineering Work

**5:30–6:20 · 50 seconds**

> In Sprint One, we defined user stories, made architecture decisions, and built the foundations for editing and the board. In Sprint Two, we delivered modules, checked code quality, and ran our first local integration. Real interfaces exposed mismatches in identifiers and response formats, which helped us see the value of testing a small workflow early.

> In Sprint Three, we repaired permission changes on open connections and automated the regression. In Week Twelve, C integrated the member branches. A port conflict stopped the first check. After we isolated the service ports, the same workflow passed. That rerun gave us a repeatable check for changes to the collaboration path.


## 7. What We Can Claim Today

**6:20–7:00 · 40 seconds**

> Let's return to the release checklist. A team member can confirm a task, move it on a shared board, and follow the card back to the discussion. We demonstrated that workflow locally, including a Viewer who can see the move.

> The next questions concern everyday use. How does the workflow behave when collaborators join from different devices? How much editing does a suggested task need on real project notes? Those are the next things we would measure. Thank you.

## Evidence references

- [27 November integration and test scope](../05-evaluation/evidence/2026-11-27-team-integration/README.md)
- [26 November parallel-browser measurements](../05-evaluation/evidence/2026-11-26-member-f-parallel-load/README.md)
- [22 November task-import screenshot and verification](../05-evaluation/evidence/2026-11-22/README.md)
- [Team 15 engineering work and role attribution](../04-process/weekly-records/team-weeks-01-12.md)
