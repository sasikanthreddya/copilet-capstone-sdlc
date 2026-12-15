# Project instructions for GitHub Copilot

This repo is a GitHub Copilot capstone: an Agentic SDLC pipeline.
Jira (project key CM, project name CollegeManagement) holds the user stories. Copilot reaches Jira through
the `atlassian` MCP server in .vscode/mcp.json.

## Shared architecture overview
`docs/architecture-overview.md` describes the whole CollegeManagement app once: tech stack,
frontend, backend services, existing REST APIs, data model, cross-cutting
concerns and a component diagram. Steps 2-4 read it first and stay consistent
with it. A story's architecture.md describes only that story's change against
the overview; it never defines a new architecture. Changes a story needs in the
overview are listed under "Proposed changes to the architecture overview" in
that story's architecture.md and applied to the overview only after approval.

## Running the pipeline
Pick the **SDLC Orchestrator** agent and give it a Jira key (e.g. `CM-2`).
It runs the 8 stage agents one at a time, in order, and stops for your
approval between stages. Each stage agent can also be run on its own.
- Configuration (stages, agents, files, branches, test commands, commit
  trailer, PR markers): `.github/agents/SDLCWorkflowConfig.json`
- Stage checklists: `.github/skills/<stage>/SKILL.md`
- Shared rules: `.github/instructions/sdlc-workflow.instructions.md`
- Hooks that enforce the gates: `.github/hooks/`

## One folder per story
Every SDLC artifact for a story lives in `docs/stories/<JIRA-KEY>/`:
- requirements.md          (Stage 1)
- architecture.md          (Stage 2)
- design-review.md         (Stage 3)
- impl-plan.md             (Stage 4)
- implementation-notes.md  (Stage 5)
- review-notes.md          (Stage 6)
- verify-notes.md          (Stage 7)
- pr-summary.md            (Stage 8)
- workflow-session.json    (checkpoint, written only by the orchestrator)
Never put one story's content in another story's folder.

## Rules for every step
- Always ask for, or confirm, the Jira issue key first.
- Read the earlier step's file from that story's folder before you start.
- Never invent requirements. If something is unclear, ask the user.
- Number requirements (FR-1, NFR-1) and refer to those numbers in later steps,
  code comments, tests and the PR.
- Show the file to the user and wait for approval before finishing.
- Never print, log or commit secrets such as tokens.
- Put the Jira key in commit messages and PR titles. Commits: "CM-2: ..."
  ending with the Copilot `Co-authored-by` trailer from the config. PR titles:
  "[AI-generated] CM-2: ..." with the `ai-generated` label.
