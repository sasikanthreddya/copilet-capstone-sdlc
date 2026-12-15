---
name: code-review
description: Review CollegeManagement story code for correctness, security, error handling, tests, clarity, duplication, dependencies, configuration and PR identification.
---

# Code Review

Follow the [SDLC workflow instructions](../../instructions/sdlc-workflow.instructions.md) for review and evidence rules.

Review the real code and diff, not summaries.

## 1. Correctness
- Does the code do what `requirements.md` and `architecture.md` say?
- Does it match the approved plan and the overview's names and conventions?

## 2. Security
- Are secrets, tokens and `.env` values kept out of code, logs and output?
- Is user input validated?

## 3. Error handling
- Are failures reported in the overview's error format, with the right status and `code`?
- Are missing and invalid inputs handled?

## 4. Test coverage
- Was every test `impl-plan.md` names actually written?
- Are happy paths, error paths and edge cases covered?

## 5. Code clarity
- Are names clear, logic easy to follow and abstractions appropriate?

## 6. DRY
- Is logic duplicated where reuse would be simpler?

## 7. Dependency safety
- Are new dependencies needed and their versions sensible?
- Inspect `pom.xml` and `package.json`/`package-lock.json` changes. Without scanner output, mark this area `Not Verified`, not passed.

## 8. Workflow configuration
- When workflow files are in scope: is configurable data kept in `SDLCWorkflowConfig.json` rather than repeated in prompts, and is the JSON valid?
- Otherwise mark `Not Applicable` with a reason.

## 9. AI-generated PR identification
- When PR preparation is in scope: does the PR title use the configured `[AI-generated]` prefix and is the `ai-generated` label applied?
- Otherwise mark `Not Applicable` with a reason.

# Finding format

For each finding record: ID (`CR-1`, ...), severity (Critical, High, Medium, Low), area, file and line, evidence, impact, recommended fix, and status (Open, Resolved, Accepted, Deferred).

# Required sections of review-notes.md

1. Scope: the branch, commit and diff reviewed
2. Summary and recommendation
3. Result for each of the nine areas (Passed, Failed, Not Verified, Not Applicable)
4. Findings table
5. Test results (command, exit code, result)
6. Open risks and limitations
7. Final status: Approved, Changes Requested or Blocked
