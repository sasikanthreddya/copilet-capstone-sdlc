---
name: architecture-design
description: Design one CollegeManagement story as a change to the shared architecture overview, with APIs, data changes, diagrams and requirement coverage.
---

# Architecture Design

Follow the [SDLC workflow instructions](../../instructions/sdlc-workflow.instructions.md) for artifact and approval rules.

1. Take the FRs, NFRs, acceptance criteria and constraints from the approved `requirements.md`.
2. Start from `docs/architecture-overview.md` and the real code. Reuse existing components, APIs, data model, error format, auth and logging, using their exact names.
3. Add a new component, API, table or dependency only when nothing existing can meet a requirement, and say why. Mark it NEW.
4. Keep verified existing facts, proposed decisions, assumptions, open questions and risks separate.
5. Mark anything you cannot verify as `Not Found`. Do not invent technical facts.

# Required sections of architecture.md

- **Context and goals**: what the story changes, with FR/NFR numbers.
- **Components touched**: each existing frontend and backend component from the overview that changes, and what changes in it. Mark any new component NEW.
- **APIs added or changed**: method, path, request body, response (status and body) and errors (status and `code` in the overview's error format). Say NEW or CHANGED and, if changed, what differs from the overview. Reused APIs are listed by name only.
- **Data changes**: new or changed tables, columns, constraints and migrations, or "None".
- **Sequence diagram** (Mermaid) of the main flow and the main error flow, using the overview's component names.
- **Security and error handling**: what is validated, what can fail and how each failure is reported.
- **Risks, trade-offs and assumptions**.
- **FR/NFR coverage**: a table mapping every FR and NFR to the components and APIs that meet it.
- **Proposed changes to the architecture overview**: every change this story needs in `docs/architecture-overview.md`, or "None".
- **Approval status**.
