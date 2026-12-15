---
name: implementation
description: Implement approved CollegeManagement plan tasks one small step at a time, with tests and recorded evidence.
---

# Implementation

Follow the [SDLC workflow instructions](../../instructions/sdlc-workflow.instructions.md) for implementation and approval rules.

1. Take the next approved task whose dependencies are complete.
2. Confirm its acceptance check, files and tests.
3. Read the existing code and tests first, and follow their conventions.
4. Make the smallest change that satisfies the task.
5. Write or update the tests the task names: the happy path, error cases and edge cases it lists.
6. Run the relevant `testCommands` from `SDLCWorkflowConfig.json`.
7. Check the diff for unrelated changes and secrets.
8. Record the evidence in `implementation-notes.md`.

# Quality rules

- Do not change unrelated behavior or add unnecessary dependencies.
- Validate input and handle failures the way the overview's error format says.
- Keep manually maintained documentation as it is.
- Never fabricate test results or completion.

# Required sections of implementation-notes.md

- Tasks completed (IDs) and tasks still open
- Summary of changes
- Files added, changed or deleted
- Commands run, with exit codes and real results
- Deviations from the plan, and who approved them
- Open blockers
