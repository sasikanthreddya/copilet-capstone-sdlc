# CM-2 Design Review: StudentAPIRegistration

## Scope and artifacts reviewed

- `docs/stories/CM-2/requirements.md` (approved)
- `docs/stories/CM-2/architecture.md` (approved draft, pre-review version)
- `docs/architecture-overview.md` (empty — first story)

No production code existed yet to inspect at this stage.

## Summary and overall recommendation

No Critical findings. One High finding (DR-1) and one Medium finding (DR-2) were raised and accepted by the user, with changes already applied to `architecture.md`. One Low finding (DR-3) was also accepted. No open blockers remain. **Recommendation: proceed to Stage 4, Implementation Planning.**

## Findings table

| ID | Severity | Area | Evidence | Impact | Recommended fix | Blocker/Risk | User decision | Status |
|---|---|---|---|---|---|---|---|---|
| DR-1 | High | Requirement coverage (AC-6) | `requirements.md` left username case-sensitivity as an open question; `architecture.md` only noted it as an unresolved assumption | Ambiguous default risked AC-6 behaving inconsistently between H2 (test) and PostgreSQL (prod) default collations | Confirm username uniqueness is case-sensitive (exact match) | Risk, not a hard blocker | Accepted | Resolved — `architecture.md` updated to a confirmed decision |
| DR-2 | Medium | Data model | `students` table columns had no length constraints | Unbounded `varchar` behaves inconsistently across DBs and lets unvalidated-length input through | Add explicit lengths: `username varchar(64)`, `first_name`/`last_name varchar(100)` | Risk | Accepted | Resolved — `architecture.md` updated |
| DR-3 | Low | Error handling / NFR-2 | All `400` responses shared one generic `code: "VALIDATION_ERROR"` | Clients branching on `code` (not message text) could not distinguish failure types | Use per-constraint codes: `MISSING_FIELD`, `PASSWORD_MISMATCH`, `PASSWORD_POLICY_VIOLATION` | Risk, deferrable | Accepted | Resolved — `architecture.md` updated |
| DR-4 | — | Consistency with overview | Overview was empty before this story | N/A — this story populates the overview | None needed | Not a finding | N/A | Resolved by design |

## User decisions on each Critical, High and Medium finding

- **DR-1 (High):** Accepted — username uniqueness is case-sensitive.
- **DR-2 (Medium):** Accepted — explicit column lengths added.

## Agreed design decisions, and the changes made to `architecture.md`

- Username uniqueness is case-sensitive (exact string match) — moved from "assumption" to a confirmed decision in "Risks, trade-offs and assumptions".
- Added column lengths to the `students` table: `username varchar(64)`, `first_name`/`last_name varchar(100)`.
- Replaced the single generic `VALIDATION_ERROR` code with three specific codes (`MISSING_FIELD`, `PASSWORD_MISMATCH`, `PASSWORD_POLICY_VIOLATION`) in the API error contract, cross-cutting concerns, and FR/NFR coverage table.

`architecture.md` was re-checked against `requirements.md` after these changes: all FRs, NFRs and ACs remain covered.

## Accepted or deferred risks

- No rate-limiting/throttling on the registration endpoint — accepted as out of scope for this story.

## Open questions

- None remaining from Stage 1/2. All prior open questions relevant to this story's acceptance criteria were resolved in DR-1.

## Final review status

**Passed.** No open blockers. Ready for Stage 4, Implementation Planning.
