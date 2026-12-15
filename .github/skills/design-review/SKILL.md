---
name: design-review
description: Structured senior review of an CollegeManagement story's architecture before implementation, including consistency with the architecture overview.
---

# Design Review

Follow the [SDLC workflow instructions](../../instructions/sdlc-workflow.instructions.md) for artifact and review rules.

Review `architecture.md` against the approved requirements, `docs/architecture-overview.md` and the real code.

## Review areas

1. Requirement coverage: every FR, NFR and AC is met by something in the design.
2. Component responsibilities and boundaries.
3. Data flow and API contracts.
4. Security, secrets and sensitive data.
5. Error handling and failure scenarios.
6. Scalability, maintainability and testability.
7. Dependencies, assumptions and operational concerns.
8. **Consistency with the architecture overview**:
   - uses the overview's components, services, APIs and data model, and adds no new architecture or tech stack for the story;
   - follows the overview's error format, auth, guest-cart and logging rules;
   - lists every new or changed API, table or component under "Proposed changes to the architecture overview".

## Finding format

For every finding record: ID (`DR-1`, `DR-2`, ...), severity (Critical, High, Medium, Low), area, evidence (the architecture section or code), impact, recommended fix, whether it is a **blocker** (with its exact unblocking condition) or a **risk** that can be accepted or deferred, the user's decision (Accepted, Rejected, Deferred) and status (Open, Resolved, Accepted, Deferred).

Do not report a guess as a confirmed defect. Mark areas you could not check as `Not Verified`.

## Required sections of design-review.md

- Scope and artifacts reviewed
- Summary and overall recommendation
- Findings table
- User decisions on each Critical, High and Medium finding
- Agreed design decisions, and the changes made to `architecture.md`
- Accepted or deferred risks
- Open questions
- Final review status
