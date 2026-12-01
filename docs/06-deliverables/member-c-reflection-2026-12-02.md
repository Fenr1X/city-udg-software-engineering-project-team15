# Individual Reflection

**Xiao Renyuan | Student ID: 72610884 | Team 15 | Member C**

**Project: DevCollab | Date: 2 December 2026**

## Responsibilities and contribution

My main responsibility in DevCollab was the rich-text editor and its AI interactions. My work also extended to integrating teammates' modules, improving card and member management, preparing local startup and regression procedures, and organizing the report and presentation. This made the project more than an exercise in building separate pages. A useful application needed authentication, resource permissions, shared state, editing and AI assistance to work together. My contribution depended on the account, backend, collaboration, board and testing work of the other members. Integration and interface repairs were part of my role; they did not make me the original author of those modules.

## Technical lessons

The most instructive problems appeared at the boundaries between components. For example, making an editor read-only in the browser was insufficient if an established collaboration connection still allowed writes. Permission changes needed enforcement in the services handling those writes, as well as clear feedback in the interface. Another reported problem was that logging into a second account changed the identity used in an existing tab. Addressing this required attention to session storage and connection lifecycles, beyond the appearance of the login page. These cases showed why a feature should be checked through a complete user scenario, including role changes, multiple sessions and existing connections.

The AI workflow also required more care than displaying generated text. A suggested replacement could become outdated while another collaborator edited the document. The preview, cancel and explicit confirmation steps therefore mattered to collaboration correctness. Generated Markdown also needed conversion into the editor's document structure; otherwise users saw formatting symbols instead of the intended headings and lists. I would retain this emphasis on visible proposals and deliberate application. A successful model response alone does not establish that the resulting edit is appropriate, current or safe to apply.

## Teamwork and planning

The integration stage exposed the cost of allowing independently developed modules to drift apart. Differences in resource identifiers, API expectations, permission handling and startup assumptions became work that had to be resolved before a demonstration could succeed. In another project, I would agree these contracts earlier and maintain a small shared scenario from the first Sprint: log in, create a resource, invite a collaborator, edit together and change access. Running that scenario after each increment would make integration problems visible sooner. I would also reserve explicit time for documentation, demonstration preparation and handover instead of treating them as tasks to fit around coding at the end.

## Evaluation and process limitations

The project made the distinction between implementation and evidence clear. Passing local regression checks supports the scenarios exercised by those checks. Earlier loopback latency measurements do not establish performance on every deployment, and successful real-provider requests do not demonstrate improved writing quality or time savings. The remaining AI identity and source-provenance limitations also deserve attention. For future evaluation, I would define the comparison task and success criteria earlier, retain raw observations and test the intended deployment environment. This would produce stronger conclusions than adding more assertions around the same local workflow.

Our process documentation would also have benefited from continuous maintenance. The original 66-point scope and available weekly records provide a basis for describing progress, but a later weekly estimate is weaker evidence than a remaining-work value recorded at the time. I would update story status, remaining points, blockers and acceptance decisions at each weekly checkpoint, with links to the relevant changes or tests. This would make the burn-down chart useful during development and reduce the effort required to explain progress at submission time.

## Use of assistance and future improvement

AI coding and drafting tools assisted integration repairs, tests, documentation and this reflection. That assistance should remain visible alongside the original contributors' work. A generated solution still requires a student owner who can explain the change, examine its assumptions and challenge unsuitable output; passing automated checks does not supply that judgment. My next priorities would be completing the restricted AI identity and durable provenance work, conducting a genuine user-value comparison, and improving early integration and process recording. These improvements would strengthen both the application and the evidence supporting its claims.
