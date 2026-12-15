# CM-2 Code Review: StudentAPIRegistration

## Scope: branch, commit and diff reviewed

- **Branch:** `feature/cm-2-studentapiregistration` (no commits yet on this branch beyond the base `main` history; all CM-2 work is currently uncommitted working-tree changes).
- **Files in scope for CM-2** (per `git status --short`): new `pom.xml`, all of `src/` (main and test), `docs/stories/CM-2/*`, and the modification to `docs/architecture-overview.md`.
- **Out of scope:** the modified `.github/agents/*`, `.github/hooks/sdlc-policy.cjs`, `.github/instructions/*`, and `.github/skills/*` files — these were already modified before CM-2 work began and are not part of this ticket (protected workflow paths, never touched during this review).

## Summary and recommendation

The implementation matches `requirements.md`, `architecture.md` and `impl-plan.md`. All 13 planned tasks are present, all named tests exist and pass. Two Low-severity findings were raised in the first review pass (CR-1, CR-2); the user approved fixing both, and both are now Resolved and re-verified below. **Recommendation: Approved**, no blockers for Verification.

## Re-review (after CR-1/CR-2 fix)

- `Student.java`: the `username` unique constraint is now explicitly named (`uk_students_username`) at the table level, and the redundant unnamed `@Column(unique = true)` was removed — it had been silently taking precedence in H2's generated DDL over the named constraint.
- `StudentService.java`: `register()`'s catch block now walks the exception's cause chain for a Hibernate `ConstraintViolationException` and checks its constraint name equals `uk_students_username` before translating to `UsernameTakenException`; any other constraint violation is rethrown unmodified (CR-1 resolved).
- New test `StudentServiceTest.register_withUnrelatedConstraintViolation_doesNotMaskItAsUsernameTaken` proves the discrimination actually works, not just that the happy/race paths still pass.
- `StudentTestFixtures.java` (new) centralizes the valid-registration defaults used by all three test classes (CR-2 resolved).
- Full suite rerun: `mvn -q test` — **exit code 0**, **17/17 tests pass, 0 failures, 0 errors** (`StudentServiceTest` 9, `StudentControllerIntegrationTest` 7, `StudentConcurrencyTest` 1).
- `git status --short` rechecked: scope still limited to `pom.xml`, `src/`, `docs/stories/CM-2/`, `docs/architecture-overview.md`. No secrets, no unrelated files.

## Result for each of the nine areas

| Area | Result |
|---|---|
| 1. Correctness | Passed |
| 2. Security | Passed |
| 3. Error handling | Passed |
| 4. Test coverage | Passed |
| 5. Code clarity | Passed |
| 6. DRY | Passed (minor note, CR-2) |
| 7. Dependency safety | Not Verified — no vulnerability scanner was run; versions come from the Spring Boot 3.3.4 BOM, which is current, but that is not a substitute for a scan |
| 8. Workflow configuration | Not Applicable — no `SDLCWorkflowConfig.json` changes in this story's scope |
| 9. AI-generated PR identification | Not Applicable — Stage 8 (Pull Request) has not started |

## Findings table

| ID | Severity | Area | File / line | Evidence | Impact | Recommended fix | Status |
|---|---|---|---|---|---|---|---|
| CR-1 | Low | Correctness / maintainability | `src/main/java/com/collegemanagement/student/StudentService.java`, `register()` catch block | Any `DataIntegrityViolationException` from `save()` was unconditionally translated to `UsernameTakenException`. | A future unique constraint elsewhere could have been misreported as `USERNAME_TAKEN`. | Inspect the constraint name before mapping | **Resolved** — constraint is now named and checked; proven by a new discrimination test |
| CR-2 | Low | DRY | `StudentServiceTest.validRequest()` and `StudentControllerIntegrationTest.requestBody()` | Both test classes built a near-identical valid registration payload independently | Minor duplication; a future field change needed updating in two places | Extract a shared test fixture | **Resolved** — `StudentTestFixtures` now shared by all three test classes |

No Critical, High or Medium findings.

## Test results

| Command | Exit code | Result |
|---|---|---|
| `mvn -q -DskipTests compile` | 0 | Compiles cleanly |
| `mvn -q test` (final, after CR-1/CR-2 fix) | 0 | `StudentServiceTest`: 9/9 passed · `StudentControllerIntegrationTest`: 7/7 passed · `StudentConcurrencyTest`: 1/1 passed — **17/17 total, 0 failures, 0 errors, 0 skipped** |

(`SDLCWorkflowConfig.json`'s `testCommands` is empty — see `impl-plan.md`'s "Risks and assumptions" for why it can't be populated as part of this ticket — so `mvn test` was run directly instead of a configured command.)

## Open risks and limitations

- CR-1 and CR-2 are both now Resolved; no open findings remain.
- No dependency vulnerability scan has been run (area 7, Not Verified).
- No rate-limiting on the registration endpoint — already an accepted risk from Design Review (`design-review.md`), not re-raised here.

## Final status

**Approved.**
