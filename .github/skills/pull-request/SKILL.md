---
name: pull-request
description: Prepare a review-ready, AI-identified CollegeManagement pull request with description, changelog, test evidence and reviewer checklist.
---

# Pull Request Preparation

Follow the [SDLC workflow instructions](../../instructions/sdlc-workflow.instructions.md) for GitHub and authorization rules.

Read [SDLCWorkflowConfig.json](../../agents/SDLCWorkflowConfig.json) and use its branch values, `commit.trailer`, `pullRequest.titlePattern` and both AI-generated markers. If either marker cannot be applied, report a blocker instead of creating a partly identified PR.

1. Check the implementation, review and verification artifacts.
2. Inspect Git status, the source and target branches, staged, unstaged and untracked changes. If no baseline diff exists, readiness is `Blocked`.
3. List every added, changed and deleted file from the real diff, with the reason for each.
4. Take test evidence from real runs in `verify-notes.md` or a confirmed CI run.
5. Carry every open item from `review-notes.md` and `verify-notes.md` into Known Limitations, as-is.
6. Check the description matches the actual diff.

# Title and label

- Title: `[AI-generated] <JIRA-KEY>: <short summary>`.
- Label: `ai-generated`.
- Record both in `pr-summary.md` and check both on the created PR.

# Required PR description

## Summary
What was built and why, in 2–3 sentences, with the Jira key.

## Changes Made
Files and components changed, grouped by area, with the reason for each.

## Test Evidence
Real commands and results, or a confirmed CI link. Name any failed, blocked or skipped check.

## Known Limitations
Every open item from `review-notes.md` and `verify-notes.md`, accepted risks, `Not Found` items and out-of-scope work. Do not drop or soften any.

## Reviewer Checklist
- [ ] Each acceptance criterion (list AC-1, AC-2, ...) is met
- [ ] Implementation matches `architecture.md` and the architecture overview
- [ ] Secrets and sensitive values are excluded
- [ ] Error handling and invalid-input cases are covered
- [ ] Unit and integration test results reviewed
- [ ] Changelog and known limitations are accurate
- [ ] Source and target branches and the file list match the diff

# Changelog
Follow the repository's existing changelog format if there is one; otherwise propose an entry. Describe only verified changes. Never invent version numbers or dates.

# Required sections of pr-summary.md
1. PR title and label
2. Full PR description
3. Changelog entry
4. Source and target branches
5. Exact file list
6. Readiness status and open blockers
7. Commit hash and PR URL, only once confirmed

Preparing, approving the draft, committing, pushing and creating the PR are separate actions, each needing its own authorization.
