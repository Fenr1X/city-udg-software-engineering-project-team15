# DevCollab: Engineering an Authorized Collaborative Workspace for Small Software Teams

**Team 15 · Submission review manuscript · 1 December 2026**

**Group number:** 15

**Team name:** team15

**GitHub repository:** https://github.com/Fenr1X/city-udg-software-engineering-project-team15

**Gitee repository:** https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15

**Repository publication:** Development commits were primarily recorded on Gitee. GitHub mirrors the preserved branch history and publishes the latest delivery; its default branch is `codex/team-integration-20261127`, while main retains the Sprint 1 snapshot. The original Gitee repository remains the development-history reference; the two remote branch tips may differ. See the [1 December delivery record](delivery-2026-12-01.md) for the actual uploaded revision and checks. Publication does not imply a Canvas upload or team approval.

The 21 November baseline is the archived repair working tree based on `b44112c` and packaged in `586293c` on `codex/submission-ready-20261121`. [Baseline evidence manifest](../05-evaluation/evidence/2026-11-21/after-fix/manifest.json)

Sections 2–8 explain the architecture using the historical baseline, with current feature status corrected where necessary. All numerical results in Section 8 and Sections 9.1–9.6 retain their original dates and revisions. Section 9.7 records the 29 November regression and real-provider status; Section 9.8 adds existing 30 November deletion and session results; Section 9.9 records the complete 1 December local regression. Section 7.5 and Appendix B add retrospective process evidence and figures. The editor and AI increment on `70bee79` covers remote carets and selections, an AI preview and confirmation interface, and document-to-board task import with a source-document link. Its AI checks used a simulated provider. Section 9.5 records F's subsequent browser, synchronization, and test-automation evidence separately. Section 9.6 records local integration regression on code `7d291a8` and the remaining review and acceptance boundaries. [22 November editor and AI addendum](member-c-addendum-2026-11-22.md) · [Acceptance status by revision](../05-evaluation/acceptance-status-2026-11-25.md) · [W1–12 process record](../04-process/weekly-records/team-weeks-01-12.md)

| Member | Student number |
| --- | --- |
| 吴凌云 (Wu Lingyun) | 72610720 |
| 韩文健 (Han Wenjian) | 72611010 |
| 肖人元 (Xiao Renyuan) | 72610884 |
| 孙瑞延 (Sun Ruiyan) | 72610534 |
| 朱门第 (Zhu Mendi) | 72610208 |
| 温尔轩 (Wen Erxuan) | 72610048 |

Romanizations accompany the supplied Chinese names and require member confirmation for formal authorship. `Capybaza` is attributed to Zhu Mendi through repository self-identification at `ead6aa4` and `163f321`; it is not an additional member. Personal biographies, reflections, and relative contribution statements await the six members' approval. This file is the updated manuscript source. The matching HTML, IEEEtran source, PDF, and word-count record are regenerated from this manuscript. The PDF uses the IEEEtran Computer Society journal class; this is a course manuscript, not a journal submission or an assertion of editorial approval. The teacher's final notice confirms a deadline of 1 December 2026 at 23:59 Beijing time (UTC+8): one member uploads one PDF per group to the Canvas assignment “Mini-project Report and Source Code”. The first page must identify the group, team, project and all members with student IDs, and link to an accessible GitHub repository showing source code and weekly development history. The screenshot does not provide the Canvas URL.

## Abstract

DevCollab combines collaborative rich text, a shared Kanban board, and resource permissions for small software teams. Vue, Tiptap, Yjs, Hocuspocus, and Spring Boot separate interaction, synchronization, and authorization. Local integration repairs stale permissions on established connections and preserves explicit confirmation for assisted edits. The latest regression passed 67 backend tests, 35 board checks, 40 editor and API checks, and 20 authorization probes. Two independent browser sessions converged after concurrent document edits and card moves. Four real provider calls validated summary generation, preview cancellation, confirmed synchronization, and task import, without establishing model accuracy or productivity gains. Earlier controlled browser experiments each collected 1,200 operations with no timeouts; their loopback measurements remain distinct from current functional evidence. The report documents design alternatives, three sprint increments, reproducible checks, and limitations. Human approval, original process measurements, individual reflections, and deployment evaluation remain outstanding and are explicitly distinguished from completed implementation and automated validation.

## 1. Introduction

### 1.1 Problem and intended users

Software project groups maintain several representations of the same work. A discussion document captures context, alternatives, unanswered questions, and decisions. A task board compresses selected decisions into short items with a status, an owner, and a due date. A source repository captures implementation changes. Moving between these representations is necessary, but their connection is often informal. A task may lose its original acceptance condition when copied into a board, and a later document edit may leave the copied description outdated. These are the motivating scenarios for DevCollab; they are project hypotheses rather than findings from a completed interview study.

The intended setting is a small software team, broadly matching the course's five-to-eight-person group size. Such a team needs understandable permissions and a demonstration that can run without a large operations environment. It also needs to distinguish a participant who can read from one who can edit, and to remove access when collaboration ends. Even a modest workspace therefore combines interaction design, distributed state, identity management, storage, and integration work. A single attractive board screen does not resolve the full engineering problem.

The proposed product connects shared notes with task execution inside one workspace. Its assisted workflow would extract task candidates from meeting notes, show their source passages, ask a human to correct and confirm them, and create cards after approval. The 21 November baseline implements the authenticated document and board workspace. At that point the assisted workflow was still under development. The later preview and import evidence is described in Section 9.4.

### 1.2 Questions and contributions

The report addresses three engineering questions. First, can independently developed authentication, document, editor, collaboration, and board modules form a runnable local system with a coherent account and resource model? Second, how should an established collaboration connection react when its member role or session becomes invalid? Third, what can local functional tests and controlled update measurements establish about the result, and what remains outside their scope? These questions direct attention to observable behavior and integration decisions rather than a count of implemented screens.

The resulting contribution is an integrated demonstrator with real account registration and login, resource creation and listing, collaborative rich text, shared card and column operations, and owner-managed resource membership. The repair work adds server-side reauthorization across the connection lifecycle and a frontend state that stays disabled after access changes. Reproducible scripts exercise the browser and raw collaboration protocol against an isolated business backend. Archived JSON, CSV, screenshots, and hashes connect the reported outcomes to the relevant working tree.

The evaluation distinguishes synchronization from durable acknowledgement, CRDT convergence from board business invariants, and automated results from human acceptance. Historical frontend material remains archived. The baseline predates remote carets and the AI interface described in the editor addendum. The user-value experiment and some original process evidence remain outstanding.

### 1.3 Scope and reading guide

The implementation baseline preserves the earlier frontend submission on `main` and combines subsequent member work on a review branch. The current local startup path targets Windows, Node, Java, and Maven, with H2 for business metadata and SQLite for collaborative state. Existing MySQL and container configurations are retained but were not executed during this validation. The security model and measurements are evaluated on local services, not a public deployment with production credentials or hostile network conditions.

The remaining sections compare relevant tool capabilities, define the system's concepts, trace requirements into architecture, explain integration, and report evidence. Process discussion uses repository artifacts without inventing meetings or acceptance decisions. Evaluation treats controlled observations as bounded results. The final discussion prioritizes work needed for a defensible course submission and future product development. Member declarations and owner/instructor review of the IEEEtran layout remain pending.

## 2. Related Work and Comparison Baselines

### 2.1 Collaboration infrastructure

Yjs provides shared data types and mechanisms for merging concurrent updates, including familiar map and array abstractions and bindings for collaborative editors. These capabilities make it a relevant implementation foundation for both text and structured board state. They do not specify this project's membership rules or board semantics. The project uses the library's shared structures while defining resource authorization, card ownership, and user-facing state separately. The official documentation is the capability reference; local dependency locks and source inspection determine the version actually evaluated. [Yjs documentation](https://docs.yjs.dev/)

Hocuspocus exposes server lifecycle hooks that can integrate application-specific decisions into collaboration handling. Its documentation describes asynchronous hooks and payloads that allow external requests. Here those hooks connect collaboration to the Spring authorization service. The public documentation covers a newer release line, so it is not sufficient evidence that a particular hook in locked version 2.15.3 is awaited before message handling. That behavior was checked in the installed source and exercised by permission tests. The distinction matters because an unawaited authorization request could finish after an update had already been accepted. [Hocuspocus hooks](https://tiptap.dev/docs/hocuspocus/server/hooks)

### 2.2 Existing workspace and board tools

Notion's sharing documentation supplies an example of permission settings presented as part of a collaborative workspace. It motivates examining who can open a resource and what each participant can do, rather than treating authentication as the entire access model. DevCollab uses a smaller owner/editor/viewer model and a numeric-account invitation interface. This report does not infer that its model is more capable, easier to use, or equivalent to Notion's permission system. No participant study or controlled task comparison against Notion was conducted. [Notion sharing and permissions](https://www.notion.com/help/sharing-and-permissions)

Trello's automation documentation describes rules, buttons, scheduled actions, and due-date actions for board workflows. This establishes an existing tool baseline for connecting board events with actions. DevCollab's proposed contribution would center on traceable human confirmation of candidates derived from shared notes. That value proposition remains a hypothesis: the extraction interface and confirmation-to-card path now work, but no comparative participant experiment has measured their benefit. A comparison table therefore records available categories and verification status, rather than assigning unsupported usability scores or declaring a competitive advantage. [Trello automation overview](https://support.atlassian.com/trello/docs/automation-overview/)

| Comparison dimension | Existing capability reference | Current DevCollab evidence | Required comparison work |
| --- | --- | --- | --- |
| Workspace permissions | Notion sharing settings | Three resource roles; browser and raw-protocol checks | Same-task usability and permission comprehension |
| Board workflow automation | Trello automation | Manual operations and confirmed candidate import | Freeze tasks and run a controlled comparison |
| Concurrent shared state | Yjs shared types | Text/board synchronization and selected concurrency checks | Broader workloads and invariant testing |
| Collaboration lifecycle | Hocuspocus hooks | Central callback; locked-version inspection | Deployed fault and load experiments |

### 2.3 What a fair comparison would require

An informative comparison should hold the source material and desired tasks constant. Participants would receive the same meeting notes, produce a board with the same required fields, and resolve deliberately ambiguous statements. Completion time alone would be inadequate: a tool could appear faster by creating incomplete tasks. The planned protocol therefore includes correctness and source traceability, plus time spent correcting candidates. A manual baseline should be documented well enough that another group could repeat the procedure without guessing what counted as completion.

The available work does not satisfy those conditions. The candidate workflow has since been implemented and exercised with a real provider, but there is no frozen meeting-note dataset or completed blinded scoring exercise. Consequently, this report makes no numerical claim about productivity, task-extraction accuracy, or superiority over existing products. The comparison informs design choices and future evaluation. The present evaluation instead asks whether the implemented workspace behaves correctly in specified scenarios and how quickly tiny shared updates propagate in a controlled local setup. Those are useful prerequisites, but they answer a different question from whether the product improves a team's work.

## 3. Preliminaries and System Concepts

### 3.1 Identity, resources, and roles

An account has a username for recognition and a numeric identifier used by membership operations. The frontend needed a careful distinction between these values: a string called `userId` in an authentication abstraction could contain the username, whereas the member API expected the numeric account identifier. The integration now exposes a separate `accountId` string and displays it in the member dialog. A participant can share that identifier with the owner, who can invite the correct account. This avoids silently sending a display name where a database identity is required.

A resource is either a document or a board. Its relational row has an internal primary key, while the public `docId` is a UUID used in routes, APIs, and collaboration room names. Those identifiers serve different purposes and must not be substituted. Resource membership associates an account with an owner, editor, or viewer role. The owner can administer membership; an editor can modify content; a viewer can read content. A person who owns one resource does not thereby gain access to another room.

The roles describe application policy rather than merely visual states. Hiding a button helps explain the permitted interaction, but an independently constructed HTTP request or collaboration client must receive the same denial. The system therefore checks membership in the backend and passes read-only decisions to the collaboration server. Role changes also affect connections that are already open. A successful handshake grants access under one decision at one time, and cannot be treated as permission to continue indefinitely after membership or session state changes.

### 3.2 Shared state and business meaning

The browser holds a Yjs document for a collaboration room. For rich text, Tiptap's collaboration extension binds editor content to that document. For the board, shared maps hold metadata and cards, while shared arrays represent columns and ordering references. Operations change local shared structures and are transmitted to other participants. The same mechanism supports both free-form content and structured tasks, but the application imposes different interpretation rules on each.

A card has a stable identifier, title, description, optional assignee text, optional due date, and a current column identifier. Columns hold stable identifiers, titles, and ordered card references. A card's current `columnId` expresses its resolved destination. An array reference alone is insufficient evidence that the card still belongs to a column, because concurrent movement can leave stale references. The board view filters and deduplicates references according to effective ownership. This is a business-level interpretation layered on shared data, not an automatic consequence of using a CRDT.

Convergence means replicas receiving the relevant updates settle on compatible shared state. A business invariant, such as displaying a card once in its effective column or avoiding deletion of a card that has moved elsewhere, is a separate property. A converged map and array can still encode undesirable relationships if application operations are poorly designed. Selected data-layer tests and browser scenarios examine those relationships. They do not constitute a proof over every possible interleaving, disconnection pattern, and malformed client operation.

### 3.3 Synchronization, acknowledgement, and recovery

The frontend distinguishes connecting, synchronized, disconnected, read-only, and access-changed states. It disables normal editing before synchronization and after connection loss. A synchronized provider state indicates progress in the collaboration protocol; it is not a separate acknowledgement that a particular edit has reached stable storage. Calling the state “saved to disk” would require stronger evidence and a persistence protocol that the interface does not expose.

SQLite persistence is provided by the collaboration service, while H2 or MySQL stores business data. A normal restart test can establish that content was recovered under the tested sequence. It cannot establish crash consistency, protection against disk failure, correct backup retention, or recovery of both databases to one mutually consistent point. The restart scenario closes old clients before starting a fresh reader so that client memory cannot repopulate the server and conceal a persistence failure.

The two storage domains have different lifecycles. An account or membership change belongs to the business backend; rich text and board content belong to collaborative state. There is no distributed transaction across them. A future deletion or backup operation must coordinate both explicitly. The local startup keeps their files under an ignored runtime directory for convenience, but directory proximity does not provide atomicity. Operational claims must therefore be narrower than “all project state is safely stored.”

### 3.4 Evidence levels

This report uses several evidence levels. Source inspection establishes that a mechanism exists and reveals intended control flow. Data-layer tests examine selected transformations. Browser tests connect controls to actual services. Raw-provider tests bypass the interface to probe server behavior. A controlled performance experiment measures a deliberately limited workload. Human review and user evaluation would establish additional properties, but neither can be inferred from the automated layers.

Evidence is version-specific. A passing result on a repaired working tree cannot be assigned to an earlier commit merely because the tree was based on it. The archived manifest records the base commit and hashes of relevant sources and result artifacts. Documentation edits after that snapshot are recorded separately. This supports review without pretending tests were executed after every wording change. The release packages the matching executable sources, while members remain responsible for examining the diff and accepting or rejecting the result.

## 4. Requirements and Acceptance Boundaries

### 4.1 Functional requirements

The functional core starts with registration, login, and logout. A logged-in participant can list accessible resources and create a document or board. The owner can invite an existing account by numeric identifier, choose editor or viewer access, change that role, and remove a member. The owner cannot be demoted or removed through membership operations. These restrictions preserve an administrator; ownership transfer is outside the interface and should not be implied by the role selector. Owners can also delete an entire document or board after explicit confirmation, while editors and viewers cannot perform that operation. Ordinary browser tabs use session-scoped credentials so separate accounts can collaborate on one computer; logout and unauthorized-session cleanup affect the current tab. These deletion and session behaviors pass the nine-scenario resource/session regression.

Inside a document, participants use headings, lists, quotations, inline formatting, and collaborative editing. The editor relies on Tiptap rather than a custom text engine. Markdown-style input rules are convenience interactions, not complete Markdown import/export fidelity. Selected synchronization and refresh checks pass, but all formatting combinations, input methods, and browser accessibility paths were not exhaustively evaluated. Remote carets and selections were added on 22 November and pass selected multi-session checks. Physical input methods and the complete collaboration acceptance scope remain unverified.

Inside a board, participants create, edit, move, and delete cards, and create, rename, and delete columns. Card editing supports title, description, assignee text, and due date. The assignee field does not create an account assignment or send notifications. Movement is available by drag interaction and a menu alternative. Empty boards and zero-column boards remain empty after reload rather than being reseeded with demonstration content. Deleting a nonempty column requires confirmation because its currently assigned cards are removed as well.

The original AI requirements go further: stream a preview, allow cancellation, insert only after confirmation, model an authorized virtual collaborator, and derive task candidates with source links. The frontend now supports streaming preview, cancellation, explicit confirmation, candidate review, and import into the Yjs board with a document link. The real-provider chain was verified on 29 November. A separate restricted AI identity, immutable source-passage references, and a user-value study remain open; a document link alone is not a frozen citation.

### 4.2 Nonfunctional requirements and alternatives

Access control (NFR-02) and interactive synchronization (NFR-01) are the two principal nonfunctional concerns addressed with choices and measurements. Access control requires backend enforcement for REST and WebSocket paths, including established sessions: nonmembers must be denied access, viewers must not write, and withdrawn grants must affect existing connections. The selected-scenario acceptance criterion is zero successful unauthorized operations, supported by the twenty-probe regression. A frontend-only approach is simpler but cannot constrain an independent client. Handshake-only checking reduces overhead but leaves stale grants active. The selected approach centralizes policy and rechecks at message handling and during idle periods. The approximately one-second idle interval and two-second callback timeout are implementation settings, not a guaranteed revocation deadline. Limitations include extra backend calls, temporary failure affecting availability, and races around concurrent revocation.

Synchronization responsiveness has a local target of a P95 below 500 milliseconds and final state convergence in the controlled evaluation range. The original experiment measures all-peer receipt of tiny shared markers with two and six clients, excluding DOM rendering. A separate historical six-browser experiment includes browser-visible updates with five concurrent writers: six hundred document inputs and six hundred card moves produced aggregate P95 values of 97.12 and 44.44 milliseconds respectively, with zero timeouts and refresh convergence. Its timing method differs from the marker experiment, so the datasets are reported separately in Section 9. Both are local loopback workloads at their archived revisions. They do not establish wide-area, long-document or production performance, and the 1 December functional regression collected no new timing samples. Meeting these local thresholds supports feasibility within the measured setups; deployment-specific acceptance remains open.

Maintainability and reproducibility are additional concerns. The repository separates business metadata, collaboration, and presentation so integration contracts are visible. Dependency locks, startup scripts, verification commands, and archived results support inspection. The cost is a three-process local system and multiple storage formats. A single-server implementation might reduce operational complexity, while a managed collaboration service might reduce infrastructure work. Neither alternative was experimentally compared here, so the rationale rests on existing team modules and inspectable control flow rather than proven total cost.

### 4.3 Acceptance matrix and exclusions

| Area | Current acceptance evidence | Remaining boundary |
| --- | --- | --- |
| Accounts and resources | Real registration, login, listing, creation, owner-only confirmed deletion, tab-isolated sessions and logout | Full input audit; production account policy |
| Text collaboration | Content, remote carets, selections and refresh | Physical IME and broad browser matrix |
| Cards and columns | CRUD, movement, empty states, selected concurrency | Arbitrary concurrent business invariants |
| Membership | Owner controls, viewer/nonmember probes, live changes | Ownership transfer; search; all timing races |
| Storage | Fresh-reader recovery after normal restart | Crash, disk failure, coordinated backup |
| Performance | 1,200 local measured propagations | Multi-device, DOM, long-document workloads |
| AI assistance | Preview, confirmation and source-document task import | Restricted identity, frozen source passage, value study |

Acceptance is scenario-based. There is no defensible overall completion percentage derived from story counts, commit counts, or passing assertions. Stories differ in size, and some contain multiple unfulfilled conditions. The relevant question is whether a claim has an implementation and an observation that matches it. A broad “real-time collaboration complete” label would conceal the remaining input-method, deployment, and performance limits; a qualified content-collaboration claim is more informative.

Course acceptance includes process and communication requirements. Three sprint structures, weekly records, alternatives and rationale, testing, the updated five-minute presentation, and a substantial report are not interchangeable with code. All six members' available work records are now included in the process dossier. The weekly remaining-work curve is a retrospective estimate, not recovered measurement or formal acceptance. Original attendance, member reflections and approval require participants' own evidence; organizing records does not establish that a meeting occurred.

## 5. Architecture and Design Rationale

### 5.1 Service boundaries

The browser application is built with Vue and TypeScript. It provides authentication pages, a resource list, a workspace with resource tabs, the rich-text editor, and the board. REST requests go to Spring Boot for accounts, resource metadata, and membership. Collaborative document updates go to Hocuspocus over WebSocket. Before granting access, the collaboration service asks the business backend to evaluate the user token against the requested resource. The backend remains the policy authority instead of duplicating member tables and token interpretation in the Node service.

This division follows the delivered team modules while making their contracts explicit. The business backend owns password and session decisions as well as resource membership. The collaboration service owns update exchange and document snapshots. The browser owns interaction state and renders the current role, but cannot authorize itself. The backend model gateway supports Chat Completions and Responses, including streaming previews. Ordinary collaboration starts without provider credentials. Real assistance requires a configured backend provider; browser clients receive neither its key nor local Codex configuration.

The separation introduces failure boundaries. A frontend may load while the business service is unavailable, and a valid account may fail to join if collaboration cannot reach authorization. Metadata and content can be unavailable independently. Error presentation should therefore identify the affected action rather than collapse every failure into “login failed.” Existing API error mapping and connection messages improve that distinction. A future operational deployment would additionally need health checks and service monitoring; a successful local startup is not a substitute for those controls.

### 5.2 Central policy instead of parallel permission stores

Duplicating authorization inside the collaboration service would remove a network request but create a second interpretation of membership and token revocation. A JWT signature alone cannot express every subsequent server-side change, especially removal from one resource or logout through a blacklist. Central callbacks let REST and WebSocket access use the same business decision. The callback carries the user's bearer token and an internal service credential; these are service inputs rather than content broadcast to other participants.

The callback uses the resource UUID as `docId`, receives allowed and read-only information plus the role, and has a two-second timeout. An unavailable or invalid response rejects access. This choice favors denying uncertain operations over continuing with an indefinitely stale grant. It also couples collaboration availability to the backend's health. The report therefore records backend-outage denial as an intended observed behavior, while recognizing that a production team may require a more nuanced availability policy and carefully bounded caching.

The internal credential in development configuration is a local convenience, not a production secret-management design. Runtime credentials and databases are excluded from the release. A deployed service would need intentional secret provisioning, transport protection, credential rotation, and configuration review. Those tasks were not exercised here. The repair is specifically about authorization correctness in the local integrated system, and should not be expanded into a broad assertion that the service is safe to expose unchanged on the public internet.

### 5.3 Reauthorization across a connection lifecycle

The discovered defect was that successful connection authentication could outlive the condition that justified it. An editor demoted to viewer, logged out, or removed from a resource could retain an established connection. A browser might hide editing controls after a separate UI refresh, but an existing provider could still transmit updates. The repair therefore acts where the server handles messages, not only where the browser chooses to render controls. It also considers idle readers, who may otherwise continue receiving content after access is removed.

On authentication, the server calls the backend and sets the connection's read-only property. It retains the token in server context for later checks. Before handling an incoming protocol message, it awaits reauthorization. The installed Hocuspocus 2.15.3 implementation was inspected to confirm that this hook participates before message processing and that read-only state constrains writes. An additional check after document loading covers changes during that interval. These checks are important because the document-loading path is not instantaneous even when the initial callback succeeds.

Idle connections are checked approximately once per second. A guard prevents overlapping idle checks for the same connection. A timer is released on close so disconnected clients do not accumulate recurring requests. If authorization fails, membership disappears, or the role differs from the role captured at connection establishment, the connection is latched closed, made read-only, sent an `access-changed` notification, and closed with code 4403. Any role change requires a fresh resource view, including a promotion, so the old connection is not silently reused under changed assumptions.

There are explicit timing limits. Revocation may occur immediately after a successful callback, while a message is already in flight. An idle participant can remain connected until a subsequent check completes. The two-second request timeout bounds an individual pending request, not the complete time from every possible revocation event to every client reaction. There is no transactional permission version barrier spanning authorization and content application. The chosen design improves the observed defect without claiming instant or linearizable revocation under arbitrary concurrency.

### 5.4 State storage and deployment alternatives

H2 file storage supports the standalone business profile. It avoids requiring a separate MySQL server for the demonstration and makes the local setup reproducible with the available Java runtime. MySQL remains an intended deployment option in existing configuration. Using H2 in compatibility mode is not evidence that every MySQL behavior, schema migration, or container startup path works. The report restricts its execution claims to H2 because that is the database used in the completed integration checks.

SQLite snapshots store the collaboration documents. Board cards are consequently not mirrored into a separate REST card database. Maintaining both copies would create another consistency problem unless one were clearly authoritative and updates were coordinated. The chosen design keeps shared card content in the same document as its columns and ordering. It simplifies live interaction but leaves questions about server-side schema validation, garbage collection, and coordinated metadata deletion. Those questions are technical debt, not reasons to present an unimplemented second store as a completed safeguard.

A single database and a single service could simplify backup and transactional operations, but would require a different integration effort for live text and board updates. A managed service could offer operational features while changing cost and trust assumptions. The project did not benchmark these alternatives. Its rationale is pragmatic: reuse the working member modules, expose their boundaries, and make the local demonstration inspectable. Architecture decisions record this context so future changes can revisit the rationale without assuming that the original choice was universally optimal.

## 6. Implementation of the Integrated Workspace

### 6.1 Account and resource entry

The integrated entry path uses actual backend accounts rather than the earlier mock flow. Registration returns a token, login establishes a session, and the current-user endpoint returns both account identity and username. The API layer stores and supplies the token for subsequent requests. Resource listing and creation call the backend and use the returned resource UUID when opening a workspace tab. This unifies the route identity, member API identity, and collaboration room identity instead of allowing separate demonstration values to drift apart.

The workspace can open documents and boards through a common shell while rendering different content components. A member button exposes resource membership without requiring users to construct API calls. The dialog is keyed by resource so state from one resource is not reused as if it described another. This matters for both correctness and explanation: an owner in one tab may be a viewer in another. The controls derive from the active resource's role, while backend enforcement remains decisive if a stale page or independent request bypasses the controls.

The numeric account identifier is visible in the member dialog. Invitations use a positive integer format and do not reinterpret arbitrary text as a username. User search, email invitations, and organization-wide directories are outside the implemented scope. The modest interface is sufficient to demonstrate membership with accounts created for the test, but it introduces a usability step: an invitee must tell the owner their identifier. A later usability study should include that step rather than timing only the final button press.

### 6.2 Collaborative editor lifecycle

The editor creates a Yjs document and a Tiptap instance with collaboration enabled. Common nodes and marks come from StarterKit, with heading levels restricted to the visible toolbar choices. Its regular history extension is disabled in favor of the collaboration integration's history behavior. The toolbar reflects formatting state after transactions and selection changes. Character count is derived from editor text and refreshed on changes. These are interaction details of the application; the team did not implement the underlying rich-text engine.

The provider initially leaves editing disabled. A successful synchronized event enables editing only if the resource is writable and access has not been invalidated. Disconnection disables editing and displays a reconnecting state. Authentication failure produces a permission or login prompt. When the server sends `access-changed`, the component latches that state, disables the editor, disconnects, and asks the user to refresh or log in again. A later synchronized event cannot override that latch and re-enable a revoked session.

On component teardown, the editor, provider, WebSocket provider, and shared document are destroyed. This release path matters when switching tabs or navigating away: otherwise obsolete listeners and connections could keep applying updates or requesting authorization. Selected browser tests exercise opening, writing, synchronizing, and refreshing text. They do not establish every keyboard shortcut, Chinese input-method composition sequence, clipboard format, or assistive-technology interaction. Those remaining checks are documented so a reviewer can separate tested lifecycle behavior from assumed library functionality.

### 6.3 Card editing and collaborative drafts

Card editing uses a local draft rather than binding every keystroke in a modal directly to shared state. Saving validates the required title and applies the fields the user actually changed. Cancelling abandons the draft. This interaction prevents an unfinished edit from appearing as a committed change on another participant's screen. It also gives a clear point for title validation and destructive confirmation. Assignee and date fields can be cleared, so an empty optional value is a meaningful update rather than an instruction to retain stale content.

The save operation is careful about concurrent changes outside the user's edit. If another participant changes the description while the local user changes only the title, saving the title should not restore an old description from the original draft. Likewise, moving the card remotely should not be undone by an unrelated field edit. The implementation computes a patch from modified fields and checks that the card still exists. If another participant deleted it, the old modal does not recreate it. These behaviors are directly represented in regression scenarios.

There is no complete conflict-resolution interface for two users intentionally changing the same field. Their updates follow the shared structure's resolution behavior. The project does not present a three-way textual merge or an audit history for card fields. This distinction is useful during the demonstration: preserving untouched remote fields is an implemented safeguard, while explaining and choosing between competing edits to one field is future work. The existing tests support the former claim without implying the latter.

### 6.4 Movement, ordering, and column operations

Movement changes a card's effective column and its ordering reference. Drag interactions cover same-column sorting, cross-column movement, and movement into an empty destination. A menu offers an alternative to dragging. Display normalization handles stale and duplicate references so the effective card is shown once according to its current destination. Stable identifiers keep edits attached to the same logical card even when its position changes. Selected concurrent-movement tests exercise this interpretation separately from the visible drag controls.

The new column dialog supports creation and renaming with trimmed, required titles and a maximum of eighty characters. It can delete an empty column directly after the relevant confirmation interaction and requires an explicit checkbox when cards will also be deleted. The dialog shows the current affected count. If that count changes while the modal is open, confirmation resets, preventing a previous acknowledgement from being reused without noticing that the affected set has changed. Permission and stale-resource checks are repeated when applying an action.

Column deletion uses each card's current `columnId` as the deletion criterion. Iterating only the deleted column's historical reference array could wrongly delete a card that had already moved to another column but left a stale reference. The revised operation removes cards still assigned to the target and cleans card references across columns when deleting a card. This is a concrete example of translating a concurrency concern into an application rule. It does not prove that all possible concurrent deletion and movement interleavings satisfy every desired invariant.

Board initialization distinguishes a new board from an intentionally emptied one. A new resource starts with three empty workflow columns rather than demonstration cards. Removing all cards or all columns does not cause a later synchronization or reload to repopulate sample content. That behavior is important because an empty state can be an intentional outcome, especially after a deletion test. The browser regression includes both an empty board and a zero-column state so that initialization is not accepted solely from its first successful appearance.

### 6.5 Member administration and read-only behavior

The membership dialog lists current participants and shows the local numeric account identifier. Owners can add an account, change a nonowner between editor and viewer, or remove a member after confirmation. Owner rows are protected in both UI and service logic. Editors and viewers see the list without administration controls. Busy state suppresses duplicate submissions, errors remain visible, and successful operations refresh the list rather than relying only on an optimistic local row update.

The removal endpoint is owner-only and returns an error for missing members. It does not silently remove the owner or treat a malformed account identifier as a successful operation. Existing upsert behavior also protects ownership. On the collaboration side, changing a member causes the old connection to lose its authorization assumption and close. The affected participant must refresh to establish a new valid role. This makes the visible transition conservative and avoids an obsolete metadata value independently re-enabling content editing.

At a 375-pixel viewport, the dialog wraps controls and permits scrolling instead of expanding beyond the screen. Screenshots and browser assertions cover this particular mobile-sized layout, including member actions and card editing. They do not constitute a complete responsive-device certification. Full keyboard navigation, focus return, screen-reader announcements, and touch dragging merit further manual testing. The menu movement alternative and labelled controls are useful foundations, but accessibility acceptance requires observation across the intended interaction methods.

### 6.6 Supported local operations

The startup script prepares a three-service local environment and checks readiness. It uses project-local portable Java and Maven when available, otherwise documented system tools. Conservative JVM defaults make the backend build and runtime usable on this machine, with explicit environment overrides for other environments. Tool binaries, dependencies, databases, credentials, and logs remain outside version control. The release includes source, dependency locks, scripts, and selected sanitized evidence, not a copy of the user's running data.

The script records process identity using more than a numeric PID. A later invocation can identify stale records without stopping an unrelated process that reused a PID. If none of the recorded processes match, the stale record is archived before startup. Shutdown similarly acts only on recorded identities that still match. This operational change is deliberately narrow: it supports repeatable local work without presenting the script as a general process manager. The tested machine already had tools and dependencies, so a completely fresh machine's download and installation path remains unverified.

## 7. Development Process, Integration, and Ownership

### 7.1 Three increments and the available chronology

The course identifies three sprint ranges, W2–5, W6–9, and W10–13. The repository contains a plan or retrospective document for each. For the weekly reconstruction, the team recalled Sprint 1 ending around National Day, Sprint 2 in early November, and Sprint 3 on 24 November. The chart uses approximate boundaries of 5 October, 2 November and 24 November; 25 November–1 December is a separate closeout. These are not a verified official teaching-week calendar. A Git date records a source snapshot, not every task's performance date or a meeting.

The first increment established the engineering and documentation skeleton, the initial editor, authentication-related frontend work, and a board demonstration. Xiao Renyuan's initial skeleton is recorded at `74bbb17`; the frontend submission at `018a5f7` preserves the requested migration scope. Wu Lingyun's `cbc4f81` adds account and resource frontend work, and Wen Erxuan's September commits add the board interface and test materials. Zhu Mendi's CRDT data work recorded under `Capybaza` is retained with its original author. These components were not yet one verified full-stack product at that stage.

The second increment added the services needed to move beyond mocks and static demonstration data. Han Wenjian's authentication and permission work appears at `70b84d5`. Sun Ruiyan's resource/member and AI-gateway work appears at `18e731f` and `6daf57f`. Further board movement and testing work is recorded by Wen Erxuan. This created substantial modules, but a module's presence on a member branch did not prove end-to-end compatibility. Resource identifiers, response wrappers, service configuration, and collaboration authorization still needed integration.

The third increment includes the early-November integration, card interface, backend security changes, authorization repair, editor improvements and branch-level AI work through 24 November. Integration commits such as `ee42fa5` and `3c572d2` connect earlier modules without replacing their authorship. The later B/D/E/F merges on 27 November, real-provider checks on 29 November, deletion and session repairs, and final report and presentation preparation belong to closeout. They are not backdated into Sprint 3. This chronology reconstructs source evidence without claiming that all sprint meetings occurred or stories were formally accepted at those boundaries.

### 7.2 Integration practice and contract mismatches

The main integration challenge was making independently plausible assumptions consistent. A frontend can compile while expecting a different response envelope from the real backend. A resource route can work with a local identifier while the permission callback expects a business UUID. A login abstraction can expose a username under an identifier-like name while a membership API needs the numeric account key. These are contract mismatches: they are not solved by merging files alone, and may remain hidden when each branch uses a mock of its own assumptions.

The integrated startup and real-service browser tests provide a common execution path for those assumptions. Registering actual accounts and creating actual resources ensures the test uses values produced by the backend. Joining through the returned UUID exercises the callback and room naming together. Member invitation through the displayed account identifier exercises the identity distinction. Refreshing and restarting with fresh readers checks that content is not merely retained by the currently open page. Each scenario crosses a boundary that a single-component demonstration could avoid.

Future integration should occur earlier and more frequently. A small vertical slice containing registration, one resource, one edit, one permission denial, and one reload would reveal more contract risk than a large collection of isolated mock screens. That recommendation follows from the observed integration boundaries; it is not a retrospective claim that the team already followed continuous integration throughout the project. The GitHub Actions workflow started after publication on 29 November. Its actual revision, jobs and results are recorded separately from the earlier local runs. [Publication and CI status](github-publication-2026-11-29.md)

### 7.3 Records, burndown, and attribution

The documentation includes personal weekly records, a team work log, risk tracking, and sprint materials. On 1 December, nine supplied ZIPs from A/B/D/E were archived byte for byte: 69 entries contain 63 distinct files and six exact duplicates. These supplement C's 14 earlier records and F's archived W1–12 summary. C's overlapping weekly, cross-week and single-day accounts are included without counting the same output twice. Different versions of a member's week remain separate source files, not separate work. B's expressly unexecuted plans do not count as completed work. Some records were organized retrospectively and are not attendance evidence. [Supplied originals and hashes](../04-process/archive/member-weekly-2026-12-01/README.md) · [C's records](../04-process/weekly-records/README.md) · [F's source summary](../04-process/archive/member-f-2026-11-30/team-weeks-01-12.md)

The original requirements file has now been recovered byte for byte. Its 21 stories sum to 66 points, with the original owners and individual estimates retained. On 1 December the user explicitly confirmed that this was the team's allocation and instructed the report to reuse it. This is the selected project baseline. A separate later four-sprint draft totals 105 points and includes re-estimation, additional stories, technical items, testing and buffer; it is preserved as history and is not added to or substituted for the selected 66 points. The previous 27-point Sprint 1 ideal line belongs to that later draft.

For the three course increments, the original scope is grouped retrospectively as 15 points for accounts, resources and collaboration foundations, 27 for board interaction and assisted writing, and 24 for AI instructions, tasks, testing and delivery. The mapping retains every original story exactly once. It was prepared on 1 December rather than recovered as a dated three-sprint planning decision. Cross-cutting testing and integration occurred throughout the project. The planning reference shows 66, 51, 24 and zero remaining at the relative sprint boundaries; those are planned values, not observed completion.

The weekly reconstruction estimates remaining implementation, integration and delivery work at 14 checkpoints from 8 September to 1 December. The sequence is 66, 65, 63, 56, 54, 50, 46, 42, 38, 28, 23, 18, 17 and 1 points. Exact deductions were not present in the logs: they are editorial estimates informed by the work and chronology, including partial-story progress. The final point belongs to US-503 for human owner review and member contribution confirmation. No extra scope is introduced and carryover is counted only within its original story. Zero estimated implementation work is not formal story acceptance.

Contemporaneous remaining-point observations, scope-change measurements and formal acceptance deductions remain unavailable. Their fields stay blank, meaning unknown rather than zero. The course material requires standups at least weekly, use of burndown charts and a whole-project chart; it does not explicitly require daily sampling. This report therefore uses weekly estimates while identifying their uncertainty. Commit counts and test totals are not numerical progress observations. Appendix B, the weekly source-path CSV and per-story ledger make the distinction inspectable. [Method and weekly figures](../04-process/burndown/weekly-burndown-notes.md)

Attribution follows traceable outputs. Wu Lingyun is confirmed as wly. Capybaza identifies as zhumendi in ead6aa4 and 163f321, supporting attribution to member E, Zhu Mendi, through repository self-identification. All six student numbers are recorded. Appendix A now provides each member's contribution and its rationale from actual changes. Percentages, hours and authentic first-person reflections are not invented from this evidence. [Six-member contribution record](../04-process/contributions.md)

### 7.4 Coding-agent use and review status

The repository's coding-agent contract calls for bounded tasks, repository context, tests, rationale, and a reviewable pull request. It also reserves ownership for the team: an owner must read the diff, challenge the output, and accept, revise, or reject it. The current assistance was authorized to advance the documented gaps, integrate updates, repair behavior, and prepare evidence and delivery materials. It did not authorize bypassing the contract's human review requirement by declaring automatic test success to be acceptance.

The current work is published on `codex/team-integration-20261127`, building on `codex/submission-ready-20261121`, with [draft pull request 1](https://github.com/Fenr1X/city-udg-software-engineering-project-team15/pull/1) against main and explicit limitations. The PR is open for review; no human approval or merge is recorded. The proposed owner should inspect authorization timing, board deletion rules, credential handling, and evidence correspondence, and record real objections or changes. The agent-assistance log captures what was delegated and produced, while the final decision to merge and submit remains with the team.

### 7.5 Retrospective process evidence and measurement limits

The 30 November consolidation preserves 24 dated delivery milestones and a Git export with full hashes, author dates, committer dates, names and subjects. It remains a historical offline snapshot. For example, authentication commit 70b84d5 has an author date of 29 October and a committer date of 30 October; process records through 23 November were committed on 27 November as 369b72b. These differences are retained rather than rewritten as contemporaneous daily reporting.

On 1 December both remotes were fetched, the initial point tables were recovered, and F's later documentation branch was inspected. Its source materials and the supplied A/B/D/E ZIPs are archived without wholesale replacement of newer delivery files. E's week-12 statements in the earlier summary remain self-reported because corresponding implementation and raw results were not located; the newly supplied E records extend through W11. B's undated week labels and inconsistent versions are not mapped directly onto calendar dates; identifiable Git events supply the chronology for its submitted changes. The three coordination summaries describe outputs, dependencies and improvements without asserting meeting attendance or decisions.

Appendix B now plots the reconstructed weekly estimate against a retrospective planning reference for the confirmed 66-point scope and 15/27/24 grouping. A measured actual series remains unavailable. The curve supports a qualified discussion of early module work, later integration and closeout, rather than a claim about historical velocity or acceptance. A future protocol should preserve observations at a fixed weekly time: scope, additions, removals, accepted stories, remaining points and supporting records. Missing checkpoints remain missing. [Process dossier](../04-process/burndown/README.md) · [Coordination summaries](../04-process/meeting-minutes/retrospective-index-2026-12-01.md)

## 8. Evaluation Methodology

### 8.1 Objectives and environment

Evaluation asks whether the implemented local increment supports specified workflows, whether permission rules hold in selected independent-client scenarios, and how small shared updates propagate under controlled conditions. The evidence is split into build/data checks, browser integration, raw-protocol authorization, and synchronization measurements. This avoids combining unlike observations into a single inflated “test total.” It also lets a reviewer identify which result supports a specific claim and which part of the architecture that observation actually exercises.

The recorded machine runs Windows 11, version 10.0.26100, with an Intel i7-11800H, sixteen logical processors, and approximately 15.79 GB of memory. The JavaScript runtime is Node 24.21.0; Java and Maven are JDK 17 and Maven 3.9.9. Browser checks use Edge 157.0.4341.60 through Chromium automation. The business service for audit runs separately on port 18080 with H2 data. Test collaboration services use isolated SQLite files and separate ports. The tests do not use the user's ordinary application database.

No external model was invoked in the historical 21 November evaluation described in this section. The separate 29 November real-provider checks appear in Section 9.7. Docker, MySQL deployment, public networking, and multi-device scenarios were not executed. The environment is sufficient to observe the implemented local behavior, but it is a favorable setting for network delay and operational reliability. Another machine may produce different latency values or installation issues. The scripts and evidence preserve enough detail to repeat the method, while the interpretation remains bounded by these conditions and by the workloads selected.

### 8.2 Build and data-layer checks

Frontend type checking and the production build pass. The build transforms 233 modules and reports a workspace bundle of approximately 617.83 kB, or 198.81 kB compressed. The over-500-kB warning is retained as a performance concern. A successful build establishes that the checked sources can be transformed and linked under this dependency set. It does not measure first interaction, prove that every route behaves correctly, or establish an acceptable download experience on a slower network.

The Node test runner reports nine passing entries and no failures. Eight are explicit tests; one is an older discovered test module. Internal assertions inside that module are not counted again as independent runner tests. Data-level checks are useful for board projections and selected concurrent transformations because they can construct stale references without relying on difficult browser timing. Their scope remains selected transformations, not exhaustive model checking. The report uses the runner's actual accounting rather than adding nested assertion counts to enlarge the result.

At the 21 November baseline, Maven packaging succeeded and compiled fifty-three source files. That historical output stated there were no tests to run; it must not be presented as a passing unit-test suite. Subsequent member work and gateway changes supply the 63-test suite reported in Section 9.7, including permission, JWT lifecycle, todo extraction, and provider contract tests. Runtime REST and WebSocket probes complement these unit checks. Broader membership race and deployment coverage remain useful future work.

### 8.3 Browser integration method

The browser script creates real accounts and resources against the isolated backend. It opens multiple browser contexts to exercise owner, editor, viewer, and other-user paths. It interacts with the visible controls for cards, columns, and members, observes changes on another client, and checks refresh behavior. This provides stronger evidence of integration than a static component render or a mocked API response. It also exposes accessible names and status messages as part of the automation contract.

The 21 November browser run recorded 34 passing checks, no failed checks, and zero captured JavaScript errors. Covered paths include text synchronization, resource creation, card fields and cancellation, preservation of another user's untouched changes, stale deletion protection, same-column and cross-column movement, empty destinations, and column management. It also includes room isolation, permission behavior, a 375-pixel viewport, disconnection and reconnection, and fresh-reader recovery after a normal collaboration-service restart. The test file and JSON enumerate the scenarios.

Some intermediate failures came from selectors for the new column control and revoked-access status role. Those were automation mismatches; the selectors were corrected and the complete browser run was repeated successfully. In contrast, the earlier raw-provider revocation failure represented a product defect and was repaired in server logic. Keeping this distinction matters when interpreting an audit trail. Not every red test means a new product bug, but a test adjustment must not be used to conceal a genuine unauthorized update.

### 8.4 Independent authorization probes

The security script uses REST and raw collaboration providers so that a disabled button cannot make the test pass. A permitted editor is a positive control: if all writes were broken, rejected viewer writes alone would be uninformative. The probes include viewer read and denied write, nonmember access, missing and random tokens, owner protection, active demotion, logout and old-token reconnection, member removal, idle logout, token expiry, and authorization-backend interruption. Twenty assertions pass in the final archived run.

The script signs short-lived tokens only for the isolated test backend using a test secret supplied through its environment. Tokens and secrets are not copied into the evidence. Expiry time values can be recorded without recording the credential itself. This setup permits a controlled expiry scenario, but is not a production token issuance path or a reason to run the probe against real accounts. Reproduction instructions explicitly require a dedicated backend and corresponding test configuration.

Negative observations have finite windows. Many raw-write probes watch for 450 milliseconds and then verify that an unauthorized update has not propagated; a subsequent fresh connection is used where appropriate. Such a result supports denial in the tested sequence, not a proof that no delayed update could ever occur. Idle logout closure, removal closure, and expiry notification are recorded as particular observed delays. The methodology does not treat the polling interval as a mathematical guarantee over arbitrary request scheduling or network failure.

### 8.5 Controlled synchronization experiment

The synchronization experiment evaluates two and six connected clients, with three rounds for each scenario. Each round has ten warm-up operations followed by two hundred measured operations. A writer adds a uniquely identified marker to a shared map, and the harness waits until every other client observes that marker before starting the next measurement. The writer rotates among clients. This gives six hundred measured operations per client-count scenario and twelve hundred overall, excluding sixty warm-up operations from the latency sample.

All client objects run in one Node process and use one monotonic `performance.now()` clock. The measured interval starts at the local write and ends when the last other client's callback observes the corresponding marker. It is therefore an all-peer propagation measure for this harness, not an estimate formed by subtracting unsynchronized machine clocks. It includes the local callback and protocol path, but no browser DOM update, human action, or rendered editor frame. Sequential measurement intentionally avoids ambiguous overlap between marker completion times.

Each operation has a five-second timeout. Failed or timed-out operations would be reported separately rather than silently removed from the sample. The final run has no timeouts. The script records raw values in CSV and round summaries in JSON, using a nearest-rank P95 calculation. At the end, each scenario's replicas agree on six hundred thirty markers, including warm-up entries. This convergence check confirms receipt of the complete marker set under the test sequence; it does not establish board-field correctness or concurrent text-edit semantics.

The design is reproducible but intentionally narrow. Shared event-loop scheduling, loopback transport, a tiny document, warm-up effects, and sequential writes all influence the values. Six clients do not model six independent users on separate machines. More clients producing a smaller measured P95 would not demonstrate better scalability because the experiment is not a controlled load-scaling study. The result can be compared with the local 500-millisecond threshold, while broader latency and capacity claims require different workloads and deployment measurements.

### 8.6 Reproduction and artifact integrity

The archived evidence directory contains the browser JSON, security JSON, latency JSON and CSV, and six application screenshots. Its manifest stores source and artifact SHA-256 hashes together with the base commit and an explicit working-tree flag. The earlier failed permission probe and browser snapshot remain in the parent directory. This arrangement allows a reviewer to inspect both the defect and the repaired result without replacing the historical record with the final green run.

Reproduction begins with the documented local setup and a separate test backend. The verification script runs frontend type checks, Node tests, and the production build, with options for integration and evaluation. Security testing additionally requires the isolated backend's test signing configuration. Tests create accounts and resources, so the ordinary application database should not be used casually. The scripts clean up their child services, while diagnostic runtime files remain ignored. Only selected credential-free artifacts are included in the release.

The source manifest is preserved as an observation-time record. Three module README files were revised afterward to match the current implementation; a release check records those documentation-only differences. Executable source, test harness, and workflow hashes remain subject to comparison. This avoids two errors: pretending the manifest describes every later sentence, or discarding useful functional results because unrelated prose changed. The final commit can be checked against the archived source list and the documented exceptions without requiring a redundant full functional run for report editing alone.

## 9. Results and Interpretation

### 9.1 Integrated behavior

The combined build and runtime evidence supports a local end-to-end path: register or log in, create a document or board, invite another account, collaborate on content, maintain cards and columns, change permissions, and reopen persisted state. Browser and raw-provider checks both pass in the final run. This directly addresses the first engineering question about integration. The result goes beyond merely placing member branches in one directory because it exercises the returned account and resource identities through actual service calls and synchronization.

The result applies to the tested environments and recovery scenarios. Remote carets were absent in this baseline and were checked later on the editor increment. Assignee text does not create an account assignment or notification. The acceptance matrix records the baseline boundaries.

### 9.2 Permission repair outcome

Before repair, an established connection could retain stale write capability after an access change. After repair, all twenty specified permission assertions pass, including positive editor behavior and independent denial probes. The tested unauthorized updates were not propagated. Active expiry, demotion, removal, and logout cause the relevant old connections to become unusable under the tested sequences. The frontend also stays disabled after the server's access-change signal rather than allowing a later synchronization event to restore editing.

Observed idle logout closure was approximately 717.9 milliseconds, member-removal closure approximately 475.9 milliseconds, and active expiry notification approximately 586 milliseconds after the recorded expiry. These are individual observations, not measured worst-case bounds. They support the conclusion that the idle and lifecycle mechanisms operate in the audited setup. They do not eliminate the documented interval between authorization and a simultaneous revocation, nor prove behavior under every stalled request. Stronger transactional guarantees would require a redesigned permission barrier and additional evidence.

### 9.3 Synchronization results

| Clients | Round | Successful samples | Median (ms) | P95 (ms) | Maximum (ms) |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 2 | 1 | 200 | 5.063 | 6.559 | 9.823 |
| 2 | 2 | 200 | 3.908 | 5.319 | 7.998 |
| 2 | 3 | 200 | 3.398 | 4.569 | 7.427 |
| 6 | 1 | 200 | 3.521 | 5.224 | 8.051 |
| 6 | 2 | 200 | 2.962 | 4.077 | 6.382 |
| 6 | 3 | 200 | 2.601 | 3.744 | 6.905 |

Every round is below the local 500-millisecond target, with round P95 values from approximately 3.744 to 6.559 milliseconds. All twelve hundred measured operations succeed with zero timeouts, and each scenario converges on the expected marker set. These findings answer the controlled performance part of the third engineering question. They show that the integrated local path can exchange small updates promptly in this setup, including its authorization mechanism, without an observed timeout in the experiment.

No inference of production capacity follows from these numbers. The later rounds are faster, and the six-client scenario is not slower than the two-client scenario, but runtime warm-up and scheduling can affect such a small local test. There is no randomized deployment trial or independent machine replication. Reporting the per-round distributions is more useful than selecting the fastest round or combining all observations into one promotional number. Raw values permit a reviewer to recompute the summary and inspect outliers.

### 9.4 Unanswered value question

The intended EVAL-01 comparison asks whether assisted task extraction achieves acceptable correctness and reduces total work, including correction. The 21 November baseline lacked the source-linked candidate and human-confirmation path. The planned participant comparison has yet to produce a dataset or scoring result. At least eighty-percent precision and fifty-percent time reduction remain proposed criteria for a pilot.

The 22 November increment subsequently exercised candidate review and confirmation with a simulated provider. A document link identifies the source document. Precision, effort, and user value still require the planned participant comparison with representative real samples. [22 November editor and AI addendum](member-c-addendum-2026-11-22.md)

### 9.5 F acceptance and collaboration evidence

F's 24 November local acceptance used the working tree based on `9a8532f`. The Kanban suite passed 35 checks. It covered a blocked Viewer drag, an Editor's synchronized drag across three sessions, movement in both directions, empty destinations, and sorting within a column. Both editable sessions checked the complete card order for each move from Done to In Progress, Done to To Do, and In Progress to To Do into the space below existing cards. In the same-round conflict test the card appeared once, both sessions agreed on its destination after refresh, and both edits to a shared document were retained. The test accepts either of the attempted destinations if the sessions converge. [F test report and evidence](../05-evaluation/evidence/2026-11-24-member-f/README.md)

The browser measurements used six isolated Edge contexts on one host with local services. Each operation type ran for three rounds of 10 warm-ups and 200 timed operations. The controller measured from browser input dispatch until the other five pages showed the change. Each run produced 600 valid document-input samples and 600 valid pointer-drag samples, with zero timeouts and convergence of the final board and document. Table values are nearest-rank P95 in milliseconds.

| 24 November run | Document input P95 | Pointer drag P95 |
| --- | ---: | ---: |
| Original browser run | 42.91 | 88.98 |
| Repository-script rerun | 23.32 | 142.30 |

Both runs met the local target of P95 below 500 ms. The figures include browser observation and remain specific to the tested workloads and environment. The 24 November Y.Map rerun separately measured callback delivery for 2 and 6 clients. Its 1,200 marker samples had zero timeouts and a per-round P95 range of 1.48–2.09 ms. Section 9.3 describes the 21 November protocol measurements. [Browser and Y.Map evidence](../05-evaluation/evidence/2026-11-24-member-f/README.md)

The original editor run stopped after 11 passes and one failure because the assertion for content images also matched ProseMirror's source-less cursor separator. The corrected assertion skips only the inert separator. It still checks for content images and verifies that the simulated response stays literal text. The editor suite then passed all 25 checks, including legitimate image insertion and synchronization. Editor application code was outside this test change. [Editor rerun evidence](../05-evaluation/evidence/2026-11-24-member-f/editor-ai-after-assertion-fix.json)

On 25 November, F added the two-session browser check to the existing GitHub Actions workflow. The local `--concurrency-only` run passed the same-card and same-document checks after refresh, using two contexts and collecting zero timed samples. The default command retains the six-context measurement entry point. The code-only commit `26a875fffc59bd6a5230aad60ae01fb0c6a8bb4b` was published on the F review branch and its history is now retained on GitHub. The integrated version triggered a remote workflow on 29 November; its results belong to that revision, while human review and a main-branch merge remain pending. [Local regression result](../05-evaluation/evidence/2026-11-25-member-f/member-f-browser-concurrency.json) · [Publication status](github-publication-2026-11-29.md)

### 9.6 Team integration and regression on 27 November

The review branch `codex/team-integration-20261127` combines D's `759c02b` (including B's `72dc74b` and `ae8e2f2`), E-branch `42eed22`, and F's `a52e4ca` with the C baseline. A's branch had no newer update. Original authorship is retained; Capybaza is attributed to Zhu Mendi by the repository self-identification described in Section 7.3. C's assisted integration repairs duplicate controllers, pagination and role compatibility, standalone task migration, peer lifecycle and synchronization acknowledgement, permission notifications, and regression port isolation. [Integration and responsibilities](team-integration-2026-11-27.md)

| Check | Result on integration code 7d291a8 |
| --- | --- |
| Maven package | 43 tests passed; zero failures, errors, or skips |
| Frontend Node runner | 19 passed; nested historical assertions not counted twice |
| Peer state tests | 3 passed; assert-based text helpers passed separately |
| Type checking and build | Passed; 256 modules; Workspace 731.82 kB / gzip 236.95 kB; >500 kB warning remains |
| Editor, API and AI integration | 32 passed |
| Kanban browser and REST | 35 passed |
| Authorization probes | 20 passed |
| F two-session entry | Same-card uniqueness and same-document writes converge after refresh; zero performance samples |

Maven ran at c57057b; 7d291a8 changes regression ports and verification wiring without Java changes. Evidence includes JSON, a screenshot, source hashes, and the earlier port-conflict failure followed by the complete successful rerun. Tests use Windows, Node 24.21.0, JDK17, Maven3.9.9, Edge158, isolated H2/SQLite, and a local model stub. F's earlier latency measurements remain tied to their own revisions. [27 November evidence](../05-evaluation/evidence/2026-11-27-team-integration/README.md)

The independent Provider appends plain text using the triggering owner's token, rather than a separate constrained AI identity. Server SyncStatus acknowledges application and does not establish SQLite flush. Cancellation after application cannot promise rollback. Revocation during generation, actual concurrent 409 behavior, crash recovery, physical IME, a second human participant, real-model quality, and remote CI are not verified in this batch. D's relational doc_task endpoints and the Yjs board remain separate stores without automatic transfer. Member approval and final owner acceptance remain pending.

### 9.7 Current regression and provider integration on 29 November

The local regression used the working tree based on `693f2b40ebd2f69ff633ae55d75a746fda4a3c9c`; that implementation and its delivery materials were subsequently committed as `9851e7b94869131aae0747e707847bdbd102203c` and published to GitHub. Publication does not constitute a new local test run. The regression ran the packaged backend with disposable H2 data, a randomly generated test JWT secret, separate collaboration stores, and no real-provider variables. It used Edge 158 and the existing local Node and Java tools. The reproducible entry point is `python scripts/verify-submission.py` after packaging the backend and installing frontend dependencies. The raw JSON and source manifest distinguish these results from prior evidence. [Current evidence](../05-evaluation/evidence/2026-11-29-submission/README.md)

| Check on the 29 November working tree | Result |
| --- | --- |
| Backend package and JUnit | 63 passed; no failures, errors or skips |
| Gateway subset within JUnit | 20 passed, including stalled bodies, partial stalled streams and cancellation |
| Python API launcher | 5 passed without real model calls |
| Frontend Node / peer state | 19 / 3 passed; separate text helpers also passed |
| Frontend types and production build | Passed; large-chunk warning retained |
| Board browser and REST | 35 passed |
| Editor, API and simulated AI | 32 passed |
| Independent authorization probes | 20 passed |
| Two-session concurrency | Card uniqueness and document merge persisted after refresh; zero latency samples |

These categories overlap and are not summed into independent samples. No new performance result is inferred from the concurrency-only run. The gateway adds a total streaming deadline and a cancellation signal checked by a watchdog. Once the server detects cancellation, it closes the upstream body rather than waiting indefinitely for a newline. Browser disconnection detection can lag; the total deadline remains the fallback. Partial output is a preview and a stalled stream is reported as an error, not as a complete successful answer.

A separate earlier run on 29 November used the active local provider, lingsuan.top with gpt-6.1-sol through Responses. Four successful project requests supported five checks: a summary response, cancellation without either document changing, explicit append confirmation synchronizing to the peer and surviving refresh, creation of three source-linked board cards, and no uncaught page errors. A preliminary connectivity probe and unsuccessful integration attempts are retained separately. This was a functional demonstration, not a model-quality experiment. The latest timeout change was checked with local deterministic servers rather than repeating paid requests. [Real-provider evidence](../05-evaluation/evidence/2026-11-29-codex-api/README.md)

Provider credentials are read locally and passed only to the backend child process. They are absent from frontend storage, launch arguments, public reports, and source packages. The launcher tests examine selection, proxy handling, temporary environment injection, and safe errors. This design reuses an existing local configuration without distributing it to teammates. Another machine must configure its own provider or use the credential-free collaboration workflow. The archive includes source and reproducible commands, not private accounts or runtime databases.

### 9.8 Existing resource and session checks archived on 30 November

The 30 November frontend increment adds confirmation interfaces for deleting a whole document or board, and stores account state per browser tab. Existing results contain nine passing resource/session scenarios, 32 passing editor and simulated-AI checks, and 35 passing board checks, with empty error lists. The resource scenarios cover three account identities in ordinary tabs, refresh, collaboration roles, viewer restrictions, deletion permissions, cancellation and retry, and logout or unauthorized responses affecting only the current tab. These overlapping categories are reported separately.

The JSON results were copied byte for byte from the local test-results directory during documentation consolidation; no tests or real model calls were repeated for this archival step. Editor and board results identify `28ebe4b` plus a working tree. The resource/session result does not embed a revision, so the archival manifest records that limitation. Source hashes observed when archiving establish archival provenance, not a reconstructed execution-time snapshot. At the archival checkpoint the code was uncommitted and no new remote CI result had been verified. Section 9.9 supersedes that checkpoint for local regression; current publication status is recorded separately. These checks do not establish multiple-human acceptance, physical input-method behavior, crash recovery or production deployment. [Archived results and hashes](../05-evaluation/evidence/2026-11-30-resources-session/README.md)

### 9.9 Complete local regression on 1 December

The submission regression ran from 17:19:43 to 17:22:27 Beijing time on 1 December, using 28ebe4b plus the feature working tree. The backend and frontend were built before the browser run. The environment used Windows, Node 24.21.0, JDK 17, Maven 3.9.9 and Edge 158.0.4370.45. Disposable H2 and SQLite stores separated test accounts and documents from user data. This batch made zero real-model requests.

| Check on the 1 December working tree | Result |
| --- | --- |
| Backend package and JUnit | 67 passed; zero failures, errors or skips |
| Frontend Node entries | 21 passed |
| Frontend type check and production build | Passed; existing large-chunk warning retained |
| Peer state and Markdown helper | 3 state tests and separate helper assertions passed |
| Python API launcher | 7 passed |
| Board browser and REST | 35 passed |
| Editor, API and simulated AI | 40 passed |
| Independent authorization | 20 passed |
| Whole-resource deletion and per-tab sessions | 9 passed |
| Two-session concurrency | Document merge, card uniqueness and refresh convergence passed; zero latency samples |

The increment adds whole-document and whole-board deletion with explicit owner confirmation, per-tab account storage so different tabs can use different accounts, remembered local API activation without storing credentials in the project, empty-document AI instructions, and structured Markdown preview and insertion. The simulated-AI suite checks formatting and cancellation without a paid provider. The dedicated resource/session entry starts isolated collaboration services and a temporary store, then cleans them up; it is also wired into CI.

Raw JSON and logs are archived without rewriting their results. The manifest records source hashes observed after execution, so it is archival provenance rather than a fabricated execution-time snapshot. Test categories overlap and are not summed. No new latency, production, crash-recovery, physical-IME, model-quality or multiple-human acceptance claim follows. Earlier real-provider runs retain their own dates and scope. [Raw evidence and hashes](../05-evaluation/evidence/2026-12-01-submission/README.md)

## 10. Discussion and Threats to Validity

### 10.1 Correctness beyond library guarantees

The board illustrates why selecting a synchronization library is only part of application correctness. Stable identifiers, effective card ownership, ordering references, draft fields, and destructive actions interact under concurrency. The stale-reference deletion repair has a concrete rationale: a card that moved away should not be deleted because an old array still names it. Preserving another user's untouched draft field is similarly an application decision. These safeguards express intended behavior that would remain necessary even if the underlying library always converged exactly as designed.

The current representation still deserves broader adversarial testing. A custom editor client could construct unusual shared-map values or large updates rather than using the normal form controls. The authorization layer constrains who may write, but is not a complete server-side board schema validator. Simultaneous column deletion and movement, repeated reconnection, and long histories could expose relationships outside the tested examples. Future work should define invariants in executable form and generate operation sequences, while keeping network authorization tests separate from data-model tests.

### 10.2 Authorization and availability trade-offs

Per-message callbacks make the current policy easy to trace: an established connection is not trusted solely because it once passed authentication. The cost is an external request before every inbound protocol message and additional idle traffic. A slow or unavailable business service can therefore interrupt otherwise healthy collaboration. The local marker results do not quantify callback throughput under many rooms, account changes, or a loaded backend. Production sizing would need measurements that vary connection count, operation rate, callback delay, and failure frequency.

A possible future alternative is a short-lived authorization cache with a permission version or invalidation channel. Such a design could reduce request overhead but would need explicit rules for stale decisions and missed invalidations. Another alternative is serializing authorization changes and content application through a resource-level barrier. That could provide stronger ordering at the cost of coordination complexity. Neither is implemented here. The report records them as alternatives to evaluate, rather than using their names to imply that the present polling solution has their guarantees.

Logout revocation also has a storage boundary. The backend blacklist is in memory, with cleanup behavior in the delivered backend update. Restarting the business service does not provide a demonstrated persistent revocation guarantee. The normal collaboration restart test concerns content and does not answer token-blacklist recovery. A public deployment should specify whether tokens remain valid after backend restart, how logout is represented durably, and which service owns revocation. That policy should be tested as a separate lifecycle requirement.

### 10.3 Internal, construct, and external validity

Internal validity is limited by finite scenario coverage and shared test infrastructure. A test can accidentally pass if it observes the wrong room, an unrelated stale value, or an overly short window. Positive controls, unique markers, fresh readers, isolated databases, and retained raw results reduce these risks without removing them. Some browser selector failures required correction, which also illustrates that automation is maintained software. A reviewer should inspect the assertions and fixture construction instead of treating the final pass count as self-explanatory.

Construct validity concerns what was actually measured. Marker propagation represents receipt by callbacks, not the time until a user sees a changed card. A normal restart represents a controlled recovery sequence, not power-loss durability. Rejected unauthorized writes in selected windows represent observed policy enforcement, not a comprehensive penetration test. Explicit names and limitations help ensure that the reported construct matches the requirement subset being claimed. Where it does not match, the requirement remains open rather than being quietly redefined as satisfied.

External validity is limited by one machine, loopback networking, one automated browser family, small data, and locally provisioned accounts. Larger teams, mobile networks, shared hosting, substantial documents, and simultaneous work may behave differently. The project's six-member context gives a sensible demonstration scale but is not a representative user sample. There are no interviews, production logs, or comparative participant outcomes supporting broad generalization. Reproduction on another environment would strengthen confidence in the method, while a deployed workload and user study would address different generalization questions.

### 10.4 Process validity and responsible authorship

Process claims face their own validity problem. Commit histories show authored snapshots, not attendance, time on task or discussion quality. The archived member records provide additional accounts, but cannot establish that a planning or review event occurred. The weekly curve is explicitly an estimate prepared on 1 December: the logs support work descriptions and chronology, not its exact point deductions. Partial-story estimates, approximate boundaries, conflicting week labels and later integration can affect its shape. It must not be presented as measured historical velocity, formal acceptance, individual effort or contribution percentages. Source files, hashes and the numerical ledger are retained for review.

Generated prose creates a related ownership issue. An assistant can organize facts and draft explanations, but cannot supply a member's authentic learning experience or approval. Each member needs to confirm their identity, describe a real difficulty and decision, and justify contribution relative to the group. The owner must also understand the generated implementation well enough to explain and challenge it. Documenting these pending actions is not a replacement for them; it is a way to keep the remaining responsibility visible and prevent accidental misrepresentation.

## 11. Remaining Work and Submission Plan

### 11.1 Product priorities

The B/D/E/F integration was locally verified on 7d291a8 and the current feature working tree was fully regressed on 1 December; the immediate priority is member review and the remaining human acceptance work. The 22 November editor increment includes remote carets and selections. Final-candidate checks should cover room isolation and connection teardown, plus keyboard and physical input-method behavior. The automated composition checks are limited to synthetic events.

The editor and AI increment exercises preview, cancellation, user-confirmed edits, and task import with a document link using a simulated provider. Frozen source-passage or version references remain an open requirement if the team selects that acceptance scope. The independent Provider is integrated and tested with a model stub. The real model has separately validated the human-confirmed preview and task-import route. The direct-write peer still needs a constrained identity or an agreed scope decision, generation-time revocation and concurrency checks, and persistence evidence.

At the historical F test revision, the other member branches contained changes outside that tree. B's `72dc74b` updates backend APIs and repairs build and contract issues, and `ae8e2f2` records the security report and defense material. D's `8e05679` and `88409fc` add task-extraction and permission-event paths. D's records for `759c02b` report 43 passing tests and successful Maven packaging. E's branch contains a virtual-peer write path at `42eed22`. These B/D/E changes are now included with F a52e4ca in the locally tested 27 November integration; the earlier individual results retain their original scope. Remaining acceptance requires member review and the boundaries listed in Section 9.6, including a decision on relational tasks versus the Yjs board. [B commit](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15/commit/72dc74b) · [D commit](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15/commit/759c02b) · [E commit](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15/commit/42eed22)

Storage and operational work should define what “saved” means, coordinate backup of metadata and CRDT state, and test failure recovery independently from normal restart. The workspace bundle should be inspected for route or feature splitting, with loading measurements used to evaluate any change. Backend unit coverage should target membership protections and token transitions. None of these improvements should be claimed from the existing local pass counts. They require their own implementation and evidence because they address different risks from the scenarios already exercised.

### 11.2 Evaluation priorities

A broader synchronization experiment should vary data size, simultaneous writers, network delay, and service load, and should measure browser-rendered completion separately from protocol receipt. Reporting warm-up, timeouts, sample counts, and distributions should remain mandatory. A multi-device run would remove the shared-event-loop assumption, though it would require careful clock or round-trip measurement design. Fault experiments should include authorization delay, service restart, and interrupted storage, each with a clear expected outcome rather than a vague resilience label.

The assisted workflow is now available for EVAL-01, but the experiment has not been performed. The group should freeze representative notes, establish a reference task set with independent human judgement, and pilot the scoring rubric. Participants should perform both baseline and assisted tasks with ordering effects considered. Time should include reading, reviewing, correcting, and resolving missing fields. Accuracy, omissions, duplicates, and source correctness should be reported alongside completion time. Until then, the report can justify the experiment but cannot honestly predict its result or declare the original value proposition validated.

### 11.3 Course materials and human review

The delivery candidate contains the updated report source, IEEEtran journal-format PDF and build instructions, an editable presentation and offline PDF, bilingual notes, a timed demonstration guide, regression artifacts, and a clean source archive. The latest presentation allocates 300 seconds, followed by the announced two minutes of questions and one minute for changeover. The presentation is on 1 December, 09:30–12:20 in AC5-515; the group's exact slot remains in the email attachment. The final Group_15.pptx embeds the user's 89.514-second H.264/AAC demonstration on slide 3, with sound enabled. Its media stream was retained byte for byte and native playback was checked; human audio listening, classroom playback and a timed human rehearsal were not recorded. Slide 5 introduces the three sprint increments.

The final teacher notice sets the deadline at 23:59 Beijing time (UTC+8) on 1 December 2026. One member per group must upload one PDF to the Canvas assignment Mini-project Report and Source Code. The public GitHub repository now provides the integrated source and preserved branch history; anonymous access passed, although existing history does not establish complete weekly coverage. All six student numbers are recorded, and the user confirmed the formal team name as team15 on 30 November. Capybaza is attributed to Zhu Mendi by repository self-identification; the basis is linked in Section 7.3. GitHub publication does not imply a Canvas upload, main-branch merge or team acceptance.

The current word-count artifact measures approximately twelve thousand body words, excluding tables, references, front matter, and individual statements, with a 150-word abstract. The PDF uses the unmodified IEEEtran class and Computer Society journal option; successful typesetting and inspection are distinct from instructor acceptance. All six members' available weekly materials and the reconstructed weekly burndown are now linked. Original meeting records and contemporaneous point observations remain unavailable, and the weekly estimates do not replace them. Individual reflections and relative contribution agreement still require the members' own input.

The published review branch and draft PR make the final decision concrete. An owner should read the implementation and evidence, request changes where necessary, and record a real acceptance decision through the repository's review process. Remote workflow results are linked in the publication record and must be checked for the selected submission revision. Only after those steps should the team decide what to merge and submit. Keeping review separate from preparation protects both technical quality and the members' ability to explain the work as their own responsibility.

## 12. Conclusion

DevCollab now has a runnable integrated local foundation combining real accounts, resources, collaborative text, a shared board, and resource membership. The most significant repair addresses stale authorization on established collaboration connections through awaited message checks, idle rechecks, and a latched frontend response. Card and column operations include concrete safeguards for stale drafts and references, while the supported startup and verification paths make the result easier to inspect and reproduce.

The latest working-tree checks passed 67 backend tests, 21 frontend Node entries, 3 peer-state tests, 7 launcher tests, 35 board checks, 40 editor/API/AI checks, 20 independent authorization probes, and 9 resource/session scenarios. The two-session concurrency entry also passed without collecting performance samples. Four earlier real-provider requests validated the human-confirmed assistance route. Historical performance experiments remain attached to their own revisions and loopback workloads. These results establish selected local integration behavior, not production capacity, universal security, crash durability, extraction accuracy, or productivity gains.

The course delivery candidate includes matching report exports, presentation materials, reproducible scripts, a source package and a public repository with preserved history. Remote checks retain their actual revision and outcome. The original 66-point scope and owners are confirmed, all six members' available records are organized, and a labelled weekly estimate traces the three increments and subsequent closeout. Original meeting records, contemporaneous point measurements, authentic personal reflections, human rehearsal and team approval remain unresolved. Their status distinguishes delivered implementation and reconstructed process evidence from unperformed evaluation and decisions that belong to the team.


## References

1. Yjs. Official documentation, accessed 21 November 2026. [Introduction and shared types](https://docs.yjs.dev/).
2. Tiptap. Hocuspocus official documentation, accessed 21 November 2026. [Server hooks](https://tiptap.dev/docs/hocuspocus/server/hooks). The tested dependency is 2.15.3; current online documentation is not substituted for inspection of that version.
3. Notion. Official help, accessed 21 November 2026. [Sharing and permissions](https://www.notion.com/help/sharing-and-permissions).
4. Atlassian. Trello official support, accessed 21 November 2026. [Automation overview](https://support.atlassian.com/trello/docs/automation-overview/).
5. Team 15. [Verification results and limitations](../05-evaluation/results.md), 21 November 2026; includes links to raw evidence.
6. Team 15. [Architecture](../03-design/architecture.md), [authorization ADR](../03-design/adr/ADR-0002-authorization-model.md), and [CRDT ADR](../03-design/adr/ADR-0001-crdt-vs-ot.md).
7. Team 15. [Contribution record](../04-process/contributions.md), [team chronology](../04-process/team-work-log.md), and [agent assistance](../04-process/agent-assistance.md).
8. Team 15. [22 November editor and AI addendum](member-c-addendum-2026-11-22.md) and [24 November F test report](../05-evaluation/evidence/2026-11-24-member-f/README.md).

9. Team 15. [29 November submission regression](../05-evaluation/evidence/2026-11-29-submission/README.md) and [real-provider integration](../05-evaluation/evidence/2026-11-29-codex-api/README.md).
10. Michael Shell. [IEEEtran class and journal templates](https://www.michaelshell.org/tex/ieeetran/), version 1.8b; [CTAN distribution](https://ctan.org/pkg/ieeetran).

## Appendix A. Evidence-Based Member Contributions

The following six statements describe observable work in the third person. They supply contribution explanations and rationale from Git history, not fabricated first-person reflections, hours or approved percentages. Original authorship is preserved when modules are integrated. [Detailed contribution record](../04-process/contributions.md)

### A.1 Wu Lingyun — A — 72610720

Wu Lingyun, confirmed as Git author wly, developed the account and resource frontend: login and registration interactions, API/state handling, route guards, resource listing and creation. Commits cbc4f81 and 9e24835 connect those entry paths to the workspace and board and improve error feedback. This work supports original stories US-201 and US-205 and the frontend entry of US-301. The contribution is the usable navigation and resource flow around the editor, rather than authorship of the underlying authentication or CRDT services. The integration tests exercise actual accounts and resources produced by the backend. Member-specific learning and first-person reflection remain for Wu to confirm.

### A.2 Han Wenjian — B — 72611010

Han Wenjian developed backend authentication and authorization, including token handling, collaboration permission callbacks, consistent errors and subsequent revocation/blacklist changes. The traceable series includes 70b84d5, 89ffafa, 15807a4, ae8e2f2 and 72dc74b. Deployment notes, security analysis and defense material accompany the code. The original responsibilities include US-101/102 and deployment/process collaboration under US-502/503. This contribution is central to making browser roles enforceable at service boundaries. Later integration repairs and established-connection tests are separately attributed, so their results do not imply every safeguard existed in B's initial module. Original author and committer dates are retained; personal reflection and final approval await Han's input.

### A.3 Xiao Renyuan — C — 72610884

Xiao Renyuan developed the project/document skeleton, migrated the initial editor frontend, and worked on Tiptap interaction and AI frontend flow. Commits 74bbb17, 018a5f7, ee42fa5, 3c572d2, 586293c and 9c9a752 record the skeleton, editor, module integration, card interface and later interaction repairs. The assisted integration series d04c5a4, 4e60666, 7a48509, c57057b and 7d291a8 combines B/D/E/F changes, resolves API and lifecycle mismatches and provides regression entry points. Publication and presentation work is recorded in 9851e7b, 73910f7 and 28ebe4b; the 1 December working tree adds the documented deletion, session, API-startup and Markdown corrections.

C's original responsibilities include the editor, the frontend side of US-401 and the US-402 streaming interface. Later work adds preview/confirmation, command/task-import interfaces, local launchers, evidence consolidation, report exports, bilingual presentation notes and repository publication. The contribution rationale includes both user interaction and cross-module coordination. Substantial repairs and documentation use disclosed coding-agent assistance. This work depends on the other members' business services, authentication, shared model and board; C does not claim independent authorship of the entire product. Personal learning statements and final owner acceptance remain C's responsibility.

### A.4 Sun Ruiyan — D — 72610534

Sun Ruiyan supplied document/resource and member business APIs, the model gateway and SSE/prompt handling, followed by REST task extraction, permission notifications, internal callbacks, Swagger and backend test material. Commits 18e731f, 6daf57f, 8e05679, 88409fc and 759c02b identify the progression. Original responsibilities cover US-203/204, the backend of US-301 and US-401, and collaboration on US-404. These services replace frontend-only assumptions with real accounts, resource identifiers and permission decisions. The latest 67-test suite includes subsequent integration and gateway repairs, so that total is not assigned exclusively to D. Relational doc_task entries and Yjs cards remain separate stores. D's authentic reflection and final contribution agreement still require personal input.

### A.5 Zhu Mendi — E — 72610208

Zhu Mendi is associated with Capybaza through repository self-identification: ead6aa4 renames E to zhumendi and 163f321 marks zhumendi as Developer. Contributions include the Yjs board model, shared columns/cards and CRDT design/tests at 10f2c77 and d29d4e5, followed by the virtual-collaborator Provider/UI at 42eed22. Original responsibilities include collaboration support and the data side of US-304/305/307/403/404. This work provides the shared state on which visible board and AI operations depend. The peer still uses the triggering owner's token; acknowledgement does not prove SQLite flush or a separate constrained identity. E's later week-12 claims are preserved as self-reported material without treating missing source or raw results as integrated validation. No personal percentage is derived from the self-reported S1 estimate. Reflection and final agreement remain for Zhu.

### A.6 Wen Erxuan — F — 72610048

Wen Erxuan developed the three-column Kanban interface and card interactions, then added drag ordering, cross/empty-column movement, move menus and synchronization checks. The early sequence is 00cb80d, 2be8f18, 1979050 and 1eae8ed. Subsequent work, including 26a875f, dbeb232 and a52e4ca, supplies browser/concurrency evidence, controlled pressure experiments and the CI entry. Test plans, interim/final reports, weekly summaries and defense materials appear with the implementation; b975d04 and 7aea2bd provide later document deliveries, retained separately where they would replace newer files.

Original responsibilities cover US-302/303, the interaction side of US-304, US-306 and quality/deployment work under US-501/502. The contribution rationale is both the visible board workflow and reproducible quality checks. Historical latency and six-session results remain tied to their tested revisions; current concurrency checks do not renew those measurements. F's supplied reflection about testing right-to-left drops is retained in the historical source rather than generated anew as an approved statement. Final personal reflection and group contribution agreement remain for Wen to confirm.


## Appendix B. Original Point Baseline and Reconstructed Process Evidence

The original requirements table contains 21 stories totalling 66 points. The user confirmed this scope and its original owners on 1 December. The table was archived without altering its bytes; the recovery manifest retains source paths and SHA-256 values. The separate 105-point four-sprint draft is historical and is not the selected baseline. The three-course-sprint grouping below was prepared retrospectively, not recovered as an original dated planning decision.

| Course increment | Original story IDs | Points |
| --- | --- | --- |
| S1 W2–5 | US-101/102, US-201–205, US-301 | 15 |
| S2 W6–9 | US-302–307, US-401/402 | 27 |
| S3 W10–13 | US-403/404, US-501–503 | 24 |
| Total | 21 original stories; owners and estimates unchanged | 66 |

![Whole-project weekly burndown reconstruction, prepared 1 December 2026 from six members' records and source milestones. Solid line: estimated remaining work; dashed line: retrospective planning reference. These are not measured actuals or accepted-story totals. Approximate team-recalled sprint boundaries are 5 October, 2 November and 24 November; closeout follows through 1 December. One US-503 process point remains for human review and contribution confirmation.](../04-process/burndown/weekly-burndown.png)

![Original sprint scopes and closeout detail, prepared 1 December 2026. The 15/27/24 groups retain their original stories and owners. Work can start before its main sprint and unfinished scope carries over without adding points. Curves are estimates; they are not formal acceptance.](../04-process/burndown/weekly-sprint-burndown.png)

The nine original ZIPs, 63 distinct supplied files and their hashes are archived with a source index. C's 14 earlier records and F's summary are included alongside these files. Duplicate accounts and overlapping summaries do not increase completed scope, and expressly unexecuted plans are excluded. The weekly CSV lists the exact source paths; the per-story ledger preserves all 21 original estimates and owners at every checkpoint. [Original member files](../04-process/archive/member-weekly-2026-12-01/README.md) · [Weekly CSV](../04-process/burndown/weekly-burndown-estimates.csv) · [Story ledger](../04-process/burndown/weekly-story-estimates.csv) · [Method and limitations](../04-process/burndown/weekly-burndown-notes.md) · [Preserved original planning reference](../04-process/burndown/selected-66-point-plan.png)

The delivery timeline below was reconstructed on 30 November from locally available Git history and dated evidence. Equal row spacing indicates event order, not elapsed time, effort or story acceptance. It is retained as a historical snapshot; the 1 December regression and recovery are documented separately.

![Traceable delivery checkpoints reconstructed on 30 November 2026.](../04-process/burndown/delivery-timeline.png)

The three retrospective coordination summaries identify outputs, problems, dependencies and suggested actions. They are not original minutes: no attendance, meeting dates, speeches, votes or signatures have been invented. Contemporaneous remaining-point and scope-change observations, formal acceptance deductions and original meeting records remain unavailable. The course does not explicitly require daily sampling; this weekly reconstruction is labelled separately from the missing measurements. The 27 November merges, 29 November real-provider validation and subsequent delivery work remain in closeout. [Point tables, sources and scripts](../04-process/burndown/README.md) · [Three-stage summaries](../04-process/meeting-minutes/retrospective-index-2026-12-01.md) · [1 December delivery status](delivery-2026-12-01.md)
