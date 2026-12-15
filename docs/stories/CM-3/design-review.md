# CM-3 Design Review: StudentAPILogin

## Scope and artifacts reviewed

- Jira key: `CM-3`
- Story: StudentAPILogin
- Review stage: Stage 3, finalization
- Artifacts reviewed:
  - `docs/architecture-overview.md`
  - `docs/stories/CM-3/requirements.md`
  - `docs/stories/CM-3/architecture.md`
- Repository code inspected for the existing component and data-model claims, especially `StudentController`, `StudentService`, `StudentRepository`, `Student`, `PasswordEncoderConfig`, and shared error classes.
- Production implementation for login is not present, which is expected at the design-review stage.

## Summary and overall recommendation

**Overall verdict: Passed.** There are no open Critical or High blockers. The approved design covers the confirmed login contract, reuses the existing Spring Boot/BCrypt components, adds no schema change or authentication subsystem, and keeps the login response free of passwords and password hashes.

The user's exact approval is: `approved`.

## Findings

| ID | Severity | Area | Evidence | Impact | Recommendation | Classification / exact unblocking condition | User decision | Status |
|---|---|---|---|---|---|---|---|---|
| DR-1 | High | Success response identity | `requirements.md` AC-1 and AC-2 require `<username>` to be the authenticated student's stored `Student.username`, not merely the trimmed request username. `architecture.md` success contract and sequence explicitly return `Student.getUsername()`/`Student.username` from the authenticated entity. | A design that echoed or reconstructed the request username could return the wrong identity or permit a behavioral mismatch on whitespace/canonicalization. | Keep success username sourced from the authenticated `Student` entity and verify this in implementation tests. | Blocker; resolved by the architecture clarification and evidence. No remaining unblocking condition. | Approved/resolved | Resolved |
| DR-2 | Medium | Username-enumeration timing | `architecture.md` records repository lookup and BCrypt timing differences for unknown versus known usernames; the requirements require identical `401` status and body but do not require timing equalization or dummy-hash verification. | Unknown-user and wrong-password paths can take observably different times, which may enable timing-based username enumeration. | Defer timing equalization and dummy-hash verification unless a later requirement adds it. Keep identical status/body for both specified credential failures. | Accepted/deferred risk; no blocker. This risk remains outside the confirmed contract. | Accepted/deferred | Deferred |
| DR-3 | Low | Test coverage planning | The architecture defines endpoints and flows but does not prescribe a separate test matrix. The requirement has acceptance criteria for success, unknown/wrong credentials, field validation, password whitespace, no token, and no secret fields. | A lack of explicit testing detail could make acceptance behavior easier to miss during implementation. | Do not add implementation tests or production code during this stage. Stage 4 remains subject to workflow requirements to include tests and acceptance checks in its implementation plan; no separate test matrix is approved. | Closed/disagreed as an architecture finding; it is a planning gap, not an architecture defect. No blocker. | Disagreed/closed | Closed |

## User decisions on Critical, High and Medium findings

- **DR-1 (High):** Resolved. The final architecture uses the authenticated `Student.username`; the finding is closed.
- **DR-2 (Medium):** Accepted/deferred. The timing risk is recorded as an accepted/deferred risk, not a blocker.
- No open Critical findings.
- No open High findings.
- No open Medium findings.

## Agreed design decisions

- `POST /api/students/login` uses the existing `StudentController`, `StudentService`, `StudentRepository`, `PasswordEncoder`, `ApiErrorResponse`, and `GlobalExceptionHandler` components.
- Trim only the username for lookup.
- Preserve the submitted password exactly for BCrypt verification.
- Return exact success `200` JSON with the authenticated stored `Student.username`.
- Return the exact identical `401` JSON for unknown username and wrong password.
- Return exact field-specific `400 MISSING_FIELD` responses for missing/blank username or password.
- Login creates or returns no session, JWT, cookie, or token.
- Login responses expose neither plaintext passwords nor password hashes.
- No data-model or production-code change is made in this stage.
- No architecture overview or shared overview edit is made.

## Accepted or deferred risks

**DR-2 — timing distinction between unknown and known usernames**

Repository lookup and BCrypt verification are not timing-equalized. The architecture does not require dummy-hash verification or a timing-normalization mechanism. This is explicitly accepted/deferred because the confirmed requirements specify identical HTTP status and body only, not identical response timing. It must not be confused with the resolved success-identity finding DR-1.

## Open questions and preserved unspecified cases

These cases remain unchanged and **Not Found**; they are intentionally not resolved by this review:

1. **Malformed JSON:** no specified status or JSON body.
2. **Both required fields missing simultaneously:** no specified field-precedence rule.
3. **Backend failures:** no specified status or JSON body.
4. **Plaintext password logging exposure:** the architecture requires plaintext protection, but implementation verification belongs to implementation and review stages.

No behavior is inferred for these unspecified cases.

## Check for no other blockers

The review found no additional Critical or High blocker outside DR-1. DR-1 is resolved. DR-2 is an accepted/deferred risk, and DR-3 is closed/disagreed and not an implementation blocker. Existing requirement coverage and component reuse are consistent with the architecture overview. The absence of login implementation code is expected for this pre-production stage and is not a design defect.

## Proposed changes to architecture

- **Architecture file:** no edit is required or made for the approved findings.
- **Architecture overview:** no edit is required or made.
- **Stage 4:** implementation planning must include tests and acceptance checks for the full acceptance criteria and exact-contract coverage, including the unspecified-case boundary. This does not mandate a separate test matrix.

## Final review status

- **Verdict:** Passed
- **Open Critical/High blockers:** None
- **Accepted/deferred risk:** DR-2
- **Resolved finding:** DR-1
- **Closed/disagreed finding:** DR-3
- **Stage 3 status:** Passed
- **Next-stage authorization:** None; do not start Stage 4.
