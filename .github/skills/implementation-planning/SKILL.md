---
name: implementation-planning
description: Turn an approved CollegeManagement architecture into a prioritized, dependency-ordered task plan with tests and traceability.
---

# Implementation Planning

Follow the [SDLC workflow instructions](../../instructions/sdlc-workflow.instructions.md) for planning and approval rules.

1. Take the requirements, components, constraints and agreed design decisions from the approved artifacts.
2. Confirm in the repository which files each task creates or changes, inside the components named in the overview.
3. Break the work into small tasks that can each be checked on their own. Number them `T1`, `T2`, ...
4. Give each task a priority (P0, P1, P2) and a size (S, M, L).
5. State dependencies; every one must point to a real task ID.
6. Include test tasks, and a task for each approved item under "Proposed changes to the architecture overview", including updating `docs/architecture-overview.md` itself.
7. Do not mark a task complete. Mark unknown details `Not Found`.

# Required sections of impl-plan.md

1. **Context**: Jira key, requirements and architecture sources.
2. **Tasks**, as a table:

   | Task | Priority | Size | Description | Files | FR/NFR | Depends on | Acceptance check | Tests | Status |
   |---|---|---|---|---|---|---|---|---|---|

3. **Dependency order**: the order tasks will run in.
4. **Blocked tasks**: tasks that cannot start until another finishes, why, and the exact unblocking condition.
5. **Dependency graph** in Mermaid.
6. **Testing strategy**: unit, integration and edge-case tests.
7. **Traceability**: each FR/NFR → task IDs.
8. **Risks and assumptions**.
9. **Approval status**: Draft, Awaiting approval or Approved on <date>. Writing the plan is not approval.
