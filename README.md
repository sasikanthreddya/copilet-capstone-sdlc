# capstone-copilot

CollegeManagement (Jira project key `CM`) — Agentic SDLC pipeline, reused from
the `doc-sync-capstone` / ECART setup. See `.github/copilot-instructions.md`
for how to run it.

## Setup before first use

1. Fill in your own Atlassian token in `.vscode/mcp.json` (gitignored — never
   commit the real value).
2. There is no code or architecture yet. `docs/architecture-overview.md` is a
   stub; Stage 2 (Architecture Design) on the first story (`CM-2`) must
   propose the initial tech stack and architecture, not just a story-scoped
   change, and it needs your approval before later stages proceed.
3. `.github/agents/SDLCWorkflowConfig.json` → `testCommands` is intentionally
   empty until a stack is chosen. Add real entries there once Stage 2 settles
   the stack, so Stage 7 (Verification) has real commands to run instead of
   reporting `Not Found`.

## Starting a story

Open the **SDLC Orchestrator** agent and give it a Jira key, e.g. `CM-2`.
