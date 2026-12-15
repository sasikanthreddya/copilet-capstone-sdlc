---
name: requirements-analysis
description: Analyze an CollegeManagement Jira story and produce clear, testable, traceable functional and non-functional requirements.
---

# Requirements Analysis

Follow the [SDLC workflow instructions](../../instructions/sdlc-workflow.instructions.md) for artifact and approval rules.

1. Record the source actually reviewed: the Jira key, title and link, plus any comments, epic or linked pages read. Mark anything you could not open as `Not Found`.
2. Identify the business goal, what is in and out of scope, functional and non-functional requirements, business rules, acceptance criteria, dependencies, security concerns and edge cases.
3. Find ambiguities, conflicts, missing information and requirements that cannot be tested.
4. Ask focused questions only for gaps that change what gets built. Never invent requirements or measurable targets.
5. Number items with stable IDs: `FR-1`, `NFR-1`, `AC-1`. Later stages, code comments, tests and the PR refer to these IDs.
6. Keep confirmed facts, assumptions and open questions separate.
7. Map every FR and NFR to the acceptance criteria that test it.

# Required sections of requirements.md

- Story summary (Jira key, title and link)
- Scope (in scope, out of scope)
- Functional requirements (FR-1, FR-2, ...)
- Non-functional requirements (NFR-1, NFR-2, ...)
- Acceptance criteria (AC-1, ...) in Given / When / Then form
- Business and validation rules
- Error scenarios and edge cases
- Dependencies and constraints
- Assumptions
- Open questions
- Clarifications (each question asked, with the user's answer)
- Traceability (FR/NFR → AC)
- Approval status (Draft, Approved on <date>)
