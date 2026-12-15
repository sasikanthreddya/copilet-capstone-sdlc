---
name: verification
description: Verify an CollegeManagement story against its acceptance criteria and NFRs with real test runs and honest statuses.
---

# Verification

Follow the [SDLC workflow instructions](../../instructions/sdlc-workflow.instructions.md) for verification and evidence rules.

## 1. Find the tests
- Read the existing unit and integration tests for the changed components.
- Use the `testCommands` in `SDLCWorkflowConfig.json`; run those that apply to the changed scope.

## 2. Run the checks
- Run the unit and integration tests, and the web type-check and build when the frontend changed.
- Record each command, exit code and real result.
- A failure that existed before this story and is unrelated to it does not block the story, but it is reported separately and never called passed.

## 3. Check behavior
- Map every AC and NFR to the test(s) that exercise it.
- Check error responses, invalid input, missing data and secret exclusion where they apply.
- Mark checks that do not apply as `Not Applicable`, with the reason.

## 4. Statuses
Every check is one of `Passed`, `Failed`, `Blocked`, `Not Verified` or `Not Applicable`. Never mark a check `Passed` without running it or seeing hard evidence. An approved exception lets the workflow continue but never changes the status to `Passed`.

# Required sections of verify-notes.md

1. Summary and overall status
2. Environment (tools and versions used, limitations)
3. Commands run (command, purpose, exit code, result)
4. AC/NFR coverage table (ID, test(s), status)
5. Security and error-handling checks
6. Open items, including every open item carried from `review-notes.md`
7. Final verdict: Verified, Failed or Blocked, with the reason
