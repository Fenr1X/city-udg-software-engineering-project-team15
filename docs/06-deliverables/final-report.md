# DevCollab: Engineering an Authorized Collaborative Workspace for Small Software Teams

**Team 15 · Submission review manuscript · 29 November 2026**

**Group number:** 15

**Team name:** Pending team confirmation

**GitHub repository:** https://github.com/Fenr1X/city-udg-software-engineering-project-team15

**Repository publication:** The public GitHub repository contains the existing source and branch history. Its default branch is `codex/team-integration-20261127`; main retains the Sprint 1 snapshot. The original [Gitee Team 15](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15) remains available. Anonymous repository, source and commit-history access passed on 29 November. The formal team name still requires confirmation. [Publication evidence](github-publication-2026-11-29.md) · [Final-notice checklist](submission-notice-2026-11-29.md)

The 21 November baseline is the archived repair working tree based on `b44112c` and packaged in `586293c` on `codex/submission-ready-20261121`. [Baseline evidence manifest](../05-evaluation/evidence/2026-11-21/after-fix/manifest.json)

Sections 2–8 explain the architecture using the historical baseline, with current feature status corrected where necessary. All numerical results in Section 8 and Sections 9.1–9.6 retain their original dates and revisions. Section 9.7 is the current 29 November regression and real-provider status. The editor and AI increment on `70bee79` covers remote carets and selections, an AI preview and confirmation interface, and document-to-board task import with a source-document link. Its AI checks used a simulated provider. Section 9.5 records F's subsequent browser, synchronization, and test-automation evidence separately. Section 9.6 records local integration regression on code `7d291a8` and the remaining review and acceptance boundaries. [22 November editor and AI addendum](member-c-addendum-2026-11-22.md) · [Acceptance status by revision](../05-evaluation/acceptance-status-2026-11-25.md) · [W1–12 process record](../04-process/weekly-records/team-weeks-01-12.md)

| Member | Student number | Role / attribution status |
| --- | --- | --- |
| 吴凌云 (Wu Lingyun) | 72610720 | A; Git author `wly` confirmed |
| 韩文健 (Han Wenjian) | 72611010 | B |
| 肖人元 (Xiao Renyuan) | 72610884 | C; integration and editor |
| 孙瑞延 (Sun Ruiyan) | 72610534 | D |
| 朱门第 (Zhu Mendi) | 72610208 | E; Git identity not yet confirmed |
| 温尔轩 (Wen Erxuan) | 72610048 | F |

Romanizations accompany the supplied Chinese names and require member confirmation for formal authorship. `Capybaza` is a separately recorded Git author awaiting a real-name mapping, not an additional member. Personal biographies, reflections, and relative contribution statements await the six members' approval. This file is the updated manuscript source. The matching HTML, IEEEtran source, PDF, and word-count record are regenerated from this manuscript. The PDF uses the IEEEtran Computer Society journal class; this is a course manuscript, not a journal submission or an assertion of editorial approval. The teacher's final notice confirms a deadline of 1 December 2026 at 23:59 Beijing time (UTC+8): one member uploads one PDF per group to the Canvas assignment “Mini-project Report and Source Code”. The first page must identify the group, team, project and all members with student IDs, and link to an accessible GitHub repository showing source code and weekly development history. The screenshot does not provide the Canvas URL.

## Abstract

DevCollab combines collaborative rich text, a shared Kanban board, and resource permissions for small software teams. Vue, Tiptap, Yjs, Hocuspocus, and Spring Boot separate interaction, synchronization, and authorization. Local integration repairs stale permissions on established connections and preserves explicit confirmation for assisted edits. The latest regression passed 63 backend tests, 35 board checks, 32 editor and API checks, and 20 authorization probes. Two independent browser sessions converged after concurrent document edits and card moves. Four real provider calls validated summary generation, preview cancellation, confirmed synchronization, and task import, without establishing model accuracy or productivity gains. Earlier controlled browser experiments each collected 1,200 operations with no timeouts; their loopback measurements remain distinct from current functional evidence. The report documents design alternatives, three sprint increments, reproducible checks, and limitations. Human approval, original process measurements, individual reflections, and deployment evaluation remain outstanding and are explicitly distinguished from completed implementation and automated validation.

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

The functional core starts with registration, login, and logout. A logged-in participant can list accessible resources and create a document or board. The owner can invite an existing account by numeric identifier, choose editor or viewer access, change that role, and remove a member. The owner cannot be demoted or removed through membership operations. These restrictions preserve an administrator; ownership transfer is outside the interface and should not be implied by the role selector.

Inside a document, participants use headings, lists, quotations, inline formatting, and collaborative editing. The editor relies on Tiptap rather than a custom text engine. Markdown-style input rules are convenience interactions, not complete Markdown import/export fidelity. Selected synchronization and refresh checks pass, but all formatting combinations, input methods, and browser accessibility paths were not exhaustively evaluated. Remote carets and selections were added on 22 November and pass selected multi-session checks. Physical input methods and the complete collaboration acceptance scope remain unverified.

Inside a board, participants create, edit, move, and delete cards, and create, rename, and delete columns. Card editing supports title, description, assignee text, and due date. The assignee field does not create an account assignment or send notifications. Movement is available by drag interaction and a menu alternative. Empty boards and zero-column boards remain empty after reload rather than being reseeded with demonstration content. Deleting a nonempty column requires confirmation because its currently assigned cards are removed as well.

The original AI requirements go further: stream a preview, allow cancellation, insert only after confirmation, model an authorized virtual collaborator, and derive task candidates with source links. The frontend now supports streaming preview, cancellation, explicit confirmation, candidate review, and import into the Yjs board with a document link. The real-provider chain was verified on 29 November. A separate restricted AI identity, immutable source-passage references, and a user-value study remain open; a document link alone is not a frozen citation.

### 4.2 Nonfunctional requirements and alternatives

Access control and interactive synchronization are the two principal nonfunctional concerns addressed with choices and measurements. Access control requires backend enforcement for REST and WebSocket paths, including established sessions. A frontend-only approach is simpler but cannot constrain an independent client. Handshake-only checking reduces overhead but leaves stale grants active. The selected approach centralizes policy and rechecks at message handling and during idle periods. Limitations include extra backend calls, temporary failure affecting availability, and races around concurrent revocation.

Synchronization responsiveness has a local target of a P95 below 500 milliseconds in the controlled evaluation range. The experiment measures all-peer receipt of tiny shared markers with two and six clients. This is a precise subset of a broader user-facing latency requirement. It excludes DOM rendering, human perception, large documents, wide-area networks, and sustained simultaneous editing. Meeting the local threshold supports feasibility within that setup, while the full requirement needs deployment-specific evidence.

Maintainability and reproducibility are additional concerns. The repository separates business metadata, collaboration, and presentation so integration contracts are visible. Dependency locks, startup scripts, verification commands, and archived results support inspection. The cost is a three-process local system and multiple storage formats. A single-server implementation might reduce operational complexity, while a managed collaboration service might reduce infrastructure work. Neither alternative was experimentally compared here, so the rationale rests on existing team modules and inspectable control flow rather than proven total cost.

### 4.3 Acceptance matrix and exclusions

| Area | Current acceptance evidence | Remaining boundary |
| --- | --- | --- |
| Accounts and resources | Real registration, login, listing, creation, logout | Full input audit; production account policy |
| Text collaboration | Content, remote carets, selections and refresh | Physical IME and broad browser matrix |
| Cards and columns | CRUD, movement, empty states, selected concurrency | Arbitrary concurrent business invariants |
| Membership | Owner controls, viewer/nonmember probes, live changes | Ownership transfer; search; all timing races |
| Storage | Fresh-reader recovery after normal restart | Crash, disk failure, coordinated backup |
| Performance | 1,200 local measured propagations | Multi-device, DOM, long-document workloads |
| AI assistance | Preview, confirmation and source-document task import | Restricted identity, frozen source passage, value study |

Acceptance is scenario-based. There is no defensible overall completion percentage derived from story counts, commit counts, or passing assertions. Stories differ in size, and some contain multiple unfulfilled conditions. The relevant question is whether a claim has an implementation and an observation that matches it. A broad “real-time collaboration complete” label would conceal the remaining input-method, deployment, and performance limits; a qualified content-collaboration claim is more informative.

Course acceptance includes process and communication requirements. Three sprint structures, weekly records, alternatives and rationale, testing, the updated five-minute presentation, and a substantial report are not interchangeable with code. Original attendance, actual burndown values, member reflections, and contribution explanations must come from participants or contemporaneous records. This draft organizes available material and identifies gaps. It cannot retrospectively manufacture the social process that the course expects teams to demonstrate.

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

The course identifies three sprint ranges, W2–5, W6–9, and W10–13. The repository now contains a plan or retrospective document for each. A verified mapping between these teaching weeks and calendar dates is not available, so this report does not infer deadlines from the current date. It organizes delivered increments by their observable content and uses Git dates only for source events. A commit date is evidence that a snapshot was recorded, not that every associated task was performed on that exact day or discussed in a meeting.

The first increment established the engineering and documentation skeleton, the initial editor, authentication-related frontend work, and a board demonstration. Xiao Renyuan's initial skeleton is recorded at `74bbb17`; the frontend submission at `018a5f7` preserves the requested migration scope. Wu Lingyun's `cbc4f81` adds account and resource frontend work, and Wen Erxuan's September commits add the board interface and test materials. The CRDT data work recorded under `Capybaza` is retained with its original author. These components were not yet one verified full-stack product at that stage.

The second increment added the services needed to move beyond mocks and static demonstration data. Han Wenjian's authentication and permission work appears at `70b84d5`. Sun Ruiyan's resource/member and AI-gateway work appears at `18e731f` and `6daf57f`. Further board movement and testing work is recorded by Wen Erxuan. This created substantial modules, but a module's presence on a member branch did not prove end-to-end compatibility. Resource identifiers, response wrappers, service configuration, and collaboration authorization still needed integration.

The third increment includes the November integration, card interface, later backend security changes, and the current repair and delivery work. Integration commits such as `ee42fa5` and `3c572d2` connect the earlier modules rather than replacing their authorship. The current branch also contains Han Wenjian's `89ffafa` and `15807a4` updates. The final local audit found an established-connection authorization defect, which prompted the repair and new regression probes. The sequence is a retrospective reconstruction from source evidence, not a claim that all three sprint reviews or retrospectives were held as specified.

### 7.2 Integration practice and contract mismatches

The main integration challenge was making independently plausible assumptions consistent. A frontend can compile while expecting a different response envelope from the real backend. A resource route can work with a local identifier while the permission callback expects a business UUID. A login abstraction can expose a username under an identifier-like name while a membership API needs the numeric account key. These are contract mismatches: they are not solved by merging files alone, and may remain hidden when each branch uses a mock of its own assumptions.

The integrated startup and real-service browser tests provide a common execution path for those assumptions. Registering actual accounts and creating actual resources ensures the test uses values produced by the backend. Joining through the returned UUID exercises the callback and room naming together. Member invitation through the displayed account identifier exercises the identity distinction. Refreshing and restarting with fresh readers checks that content is not merely retained by the currently open page. Each scenario crosses a boundary that a single-component demonstration could avoid.

Future integration should occur earlier and more frequently. A small vertical slice containing registration, one resource, one edit, one permission denial, and one reload would reveal more contract risk than a large collection of isolated mock screens. That recommendation follows from the observed integration boundaries; it is not a retrospective claim that the team already followed continuous integration throughout the project. The GitHub Actions workflow started after publication on 29 November. Its actual revision, jobs and results are recorded separately from the earlier local runs. [Publication and CI status](github-publication-2026-11-29.md)

### 7.3 Records, burndown, and attribution

The documentation includes earlier personal weekly records, a team work log, risk tracking, and sprint materials. Some records were reconstructed later at the user's request. They are labelled as retrospective organization where applicable and cannot serve as contemporaneous attendance evidence. A reasonable narrative timeline is not equivalent to a verified list of meetings, hours, or decisions. This report keeps source milestones separate from estimated daily activity and does not infer a member's effort from the number of commits carrying their name.

The burndown directory contains an ideal plan and a checkpoint structure, but actual remaining-work measurements are incomplete. Blank values mean unknown, not zero remaining work. No actual Sprint 2, Sprint 3, or overall completion curve is invented to make the figures look finished. A valid burn chart would need a stated unit, an initial scope, dated observations, and a rule for scope changes. Members should supply original records if they exist; otherwise the submission should explain the missing evidence rather than draw a smooth fictional curve.

Attribution follows traceable outputs. Wu Lingyun is confirmed as `wly`. All six student numbers are now supplied, including Han Wenjian (72611010) and Zhu Mendi (72610208), confirmed on 29 November. The mapping from `Capybaza` to Zhu Mendi remains unconfirmed and is not filled by assumption. Relative contributions require a shared explanation across implementation, testing, documentation, review, and coordination. The report therefore leaves percentages and personal reflections to the members instead of presenting generated statements as their own views.

### 7.4 Coding-agent use and review status

The repository's coding-agent contract calls for bounded tasks, repository context, tests, rationale, and a reviewable pull request. It also reserves ownership for the team: an owner must read the diff, challenge the output, and accept, revise, or reject it. The current assistance was authorized to advance the documented gaps, integrate updates, repair behavior, and prepare evidence and delivery materials. It did not authorize bypassing the contract's human review requirement by declaring automatic test success to be acceptance.

The current work is published on `codex/team-integration-20261127`, building on `codex/submission-ready-20261121`, with [draft pull request 1](https://github.com/Fenr1X/city-udg-software-engineering-project-team15/pull/1) against main and explicit limitations. The PR is open for review; no human approval or merge is recorded. The proposed owner should inspect authorization timing, board deletion rules, credential handling, and evidence correspondence, and record real objections or changes. The agent-assistance log captures what was delegated and produced, while the final decision to merge and submit remains with the team.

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

The review branch `codex/team-integration-20261127` combines D's `759c02b` (including B's `72dc74b` and `ae8e2f2`), E-branch `42eed22`, and F's `a52e4ca` with the C baseline. A's branch had no newer update. Original authorship is retained; the real-name mapping of Git author Capybaza remains unconfirmed. C's assisted integration repairs duplicate controllers, pagination and role compatibility, standalone task migration, peer lifecycle and synchronization acknowledgement, permission notifications, and regression port isolation. [Integration and responsibilities](team-integration-2026-11-27.md)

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

Process claims face their own validity problem. Commit histories show authored snapshots, not attendance, time on task, or the quality of discussion. Retrospective weekly records can help members remember work, but cannot establish that a planning or review event occurred. Smooth burndown lines would be especially misleading without actual measurements. The report therefore exposes gaps in meeting, review, and contribution evidence rather than repairing their appearance with fabricated values. This may make the submission less complete, but makes its claims more reviewable.

Generated prose creates a related ownership issue. An assistant can organize facts and draft explanations, but cannot supply a member's authentic learning experience or approval. Each member needs to confirm their identity, describe a real difficulty and decision, and justify contribution relative to the group. The owner must also understand the generated implementation well enough to explain and challenge it. Documenting these pending actions is not a replacement for them; it is a way to keep the remaining responsibility visible and prevent accidental misrepresentation.

## 11. Remaining Work and Submission Plan

### 11.1 Product priorities

The B/D/E/F integration was locally verified on 7d291a8 and the current working tree was regressed on 29 November; the immediate priority is member review and the remaining human acceptance work. The 22 November editor increment includes remote carets and selections. Final-candidate checks should cover room isolation and connection teardown, plus keyboard and physical input-method behavior. The automated composition checks are limited to synthetic events.

The editor and AI increment exercises preview, cancellation, user-confirmed edits, and task import with a document link using a simulated provider. Frozen source-passage or version references remain an open requirement if the team selects that acceptance scope. The independent Provider is integrated and tested with a model stub. The real model has separately validated the human-confirmed preview and task-import route. The direct-write peer still needs a constrained identity or an agreed scope decision, generation-time revocation and concurrency checks, and persistence evidence.

At the historical F test revision, the other member branches contained changes outside that tree. B's `72dc74b` updates backend APIs and repairs build and contract issues, and `ae8e2f2` records the security report and defense material. D's `8e05679` and `88409fc` add task-extraction and permission-event paths. D's records for `759c02b` report 43 passing tests and successful Maven packaging. E's branch contains a virtual-peer write path at `42eed22`. These B/D/E changes are now included with F a52e4ca in the locally tested 27 November integration; the earlier individual results retain their original scope. Remaining acceptance requires member review and the boundaries listed in Section 9.6, including a decision on relational tasks versus the Yjs board. [B commit](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15/commit/72dc74b) · [D commit](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15/commit/759c02b) · [E commit](https://gitee.com/Fenr1X/city-udg-software-engineering-project-team15/commit/42eed22)

Storage and operational work should define what “saved” means, coordinate backup of metadata and CRDT state, and test failure recovery independently from normal restart. The workspace bundle should be inspected for route or feature splitting, with loading measurements used to evaluate any change. Backend unit coverage should target membership protections and token transitions. None of these improvements should be claimed from the existing local pass counts. They require their own implementation and evidence because they address different risks from the scenarios already exercised.

### 11.2 Evaluation priorities

A broader synchronization experiment should vary data size, simultaneous writers, network delay, and service load, and should measure browser-rendered completion separately from protocol receipt. Reporting warm-up, timeouts, sample counts, and distributions should remain mandatory. A multi-device run would remove the shared-event-loop assumption, though it would require careful clock or round-trip measurement design. Fault experiments should include authorization delay, service restart, and interrupted storage, each with a clear expected outcome rather than a vague resilience label.

The assisted workflow is now available for EVAL-01, but the experiment has not been performed. The group should freeze representative notes, establish a reference task set with independent human judgement, and pilot the scoring rubric. Participants should perform both baseline and assisted tasks with ordering effects considered. Time should include reading, reviewing, correcting, and resolving missing fields. Accuracy, omissions, duplicates, and source correctness should be reported alongside completion time. Until then, the report can justify the experiment but cannot honestly predict its result or declare the original value proposition validated.

### 11.3 Course materials and human review

The delivery candidate contains the updated report source, IEEEtran journal-format PDF and build instructions, an editable presentation and offline PDF, bilingual notes, a timed demonstration guide, regression artifacts, and a clean source archive. The latest presentation allocates 300 seconds, followed by the announced two minutes of questions and one minute for changeover. The presentation is on 1 December, 09:30–12:20 in AC5-515; the group's exact slot remains in the email attachment. Human rehearsal and recording have not occurred.

The final teacher notice sets the deadline at 23:59 Beijing time (UTC+8) on 1 December 2026. One member per group must upload one PDF to the Canvas assignment Mini-project Report and Source Code. The public GitHub repository now provides the integrated source and preserved branch history; anonymous access passed, although existing history does not establish complete weekly coverage. All six student numbers are recorded, while the formal team name and the real-name mapping of Capybaza remain unconfirmed. GitHub publication does not imply a Canvas upload, main-branch merge or team acceptance.

The current word-count artifact measures approximately ten thousand body words, excluding tables, references, front matter, and individual statements, with a 150-word abstract. The PDF is generated with the unmodified IEEEtran class and the Computer Society journal option. The template build and visual inspection are distinct from instructor acceptance. Original meeting records and measured burndown values are unavailable. Individual reflections and relative contributions still require members' own input and agreement. If those materials cannot be recovered, the limitations must remain visible in the submission.

The published review branch and draft PR make the final decision concrete. An owner should read the implementation and evidence, request changes where necessary, and record a real acceptance decision through the repository's review process. Remote workflow results are linked in the publication record and must be checked for the selected submission revision. Only after those steps should the team decide what to merge and submit. Keeping review separate from preparation protects both technical quality and the members' ability to explain the work as their own responsibility.

## 12. Conclusion

DevCollab now has a runnable integrated local foundation combining real accounts, resources, collaborative text, a shared board, and resource membership. The most significant repair addresses stale authorization on established collaboration connections through awaited message checks, idle rechecks, and a latched frontend response. Card and column operations include concrete safeguards for stale drafts and references, while the supported startup and verification paths make the result easier to inspect and reproduce.

The latest working-tree checks passed 63 backend tests, 19 frontend Node entries, 3 peer-state tests, 35 board checks, 32 editor/API/AI checks, and 20 independent authorization probes. The two-session concurrency entry also passed without collecting performance samples. Four earlier real-provider requests validated the human-confirmed assistance route. Historical performance experiments remain attached to their own revisions and loopback workloads. These results establish selected local integration behavior, not production capacity, universal security, crash durability, extraction accuracy, or productivity gains.

The course delivery candidate includes matching report exports, presentation materials, reproducible scripts, a source package and a public repository with preserved history. Remote checks are recorded with their actual revision and outcome. Original process data, individual statements, human rehearsal and team approval remain unresolved. Their status is retained explicitly so a reviewer can distinguish delivered implementation from unperformed evaluation and decisions that belong to the team.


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

## Appendix A. Member Statements Awaiting Confirmation

| Member | Biography | Personal reflection | Relative contribution and rationale |
| --- | --- | --- | --- |
| 吴凌云 | Pending member input | Pending member input | Pending group confirmation |
| 韩文健 | Pending member input | Pending member input | Pending group confirmation |
| 肖人元 | Draft A.2 below | Personal response pending | Draft evidence; group confirmation pending |
| 孙瑞延 | Pending member input | Pending member input | Pending group confirmation |
| 朱门第 | Pending member input | Pending member input | Pending group confirmation |
| 温尔轩 | Draft below | Draft below, pending personal approval | See individual contribution below |

Each statement should identify an actual responsibility, a linked output, a decision or difficulty the member can explain, what they learned, and a justified contribution assessment agreed by the team. This is a collection guide, not a set of declarations already made by the members.

### A.1 Wen Erxuan's draft statement

**Biography and work.** Wen Erxuan (72610048) was responsible for DevCollab's Kanban interface, testing, and related documentation. He built the initial three-column board and its card components, then added drag sorting, movement across columns and into empty columns, and a move menu. He connected those actions to the shared Yjs board model and checked synchronization, refresh, reconnection, and recovery after a normal restart. [Contribution record](../04-process/contributions.md)

**Self-reflection.** I initially verified that cards could be dragged between columns. The behavior still failed for a right-to-left drag into the space below cards in a populated column. I changed how that area accepts a drop and added browser cases for the movement. Checking the complete card order in a second session gave me a way to verify the shared result as well as the drag itself. In a future board, I would include both directions and drops below existing cards when I first write the test plan.

**Individual contribution.** I verified Viewer restrictions and tested two sessions acting on the same card or document. I ran the six-session browser measurements and added the two-session regression to the existing CI workflow.

I wrote the initial team test plan, the interim test records, and the final test report. I also compiled my weekly records and wrote the section of the team evaluation covering Kanban and collaboration tests. The test documentation includes manual acceptance steps, commands to reproduce the runs, screenshots, and raw results. The board implementation and earlier tests are recorded in `00cb80d`, `2be8f18`, `1979050`, and `1eae8ed`. The later acceptance and CI changes are in `9a8532f` and `26a875f`. [F verification evidence](../05-evaluation/evidence/2026-11-24-member-f/README.md)

### A.2 Xiao Renyuan's contribution draft

Xiao Renyuan (72610884, member C) works on rich-text editing, AI interaction, frontend integration, and delivery preparation. Repository evidence includes the editor and AI increment, integration repairs, local startup scripts, and the current verification and reporting materials. These changes build on the account, business-service, CRDT, gateway, and board work supplied by other members; they are not claimed as an independently authored whole system. Coding-agent assistance is disclosed in the contract and assistance log. A linked personal-material draft lists decisions the member must explain and review. The authentic first-person reflection, time records, owner approval, and any relative contribution percentage remain for the member and team to supply. [C personal-material draft](member-c-personal-draft.md)

## Appendix B. Process Evidence Still Required

Actual sprint and overall burndown observations, original weekly meeting records and attendance, authentic review outcomes, and final owner acceptance have not been supplied. Existing plans and retrospective summaries must not be relabelled as those observations. See the [burndown notes](../04-process/burndown/README.md) and [current submission status](submission-readiness-2026-11-29.md) for the gaps. Earlier frontend-stage materials are preserved in the archive and are historical, not the current integration report.
