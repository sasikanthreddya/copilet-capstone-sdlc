# CM-2 Verification: StudentAPIRegistration

## Summary and overall status

Independently re-ran the full build and test suite. All tests pass, the project packages, and every acceptance criterion and non-functional requirement is covered by a named, passing test. **Status: Verified.**

## Environment

- Maven 3.9.16
- JDK 21.0.13 (Eclipse Temurin), compiling to Java 17 bytecode (`pom.xml` `<java.version>17</java.version>`)
- H2 in-memory database for tests (`src/test/resources/application.yml`)
- **Limitation:** `SDLCWorkflowConfig.json`'s `testCommands` is empty (see `impl-plan.md`'s "Risks and assumptions" — that file is under a protected workflow path and can't be edited as part of this ticket). `mvn test` and `mvn package` were run directly instead of a configured command.

## Commands run

| Command | Purpose | Exit code | Result |
|---|---|---|---|
| `mvn -q test` | Run the full test suite | 0 | `StudentServiceTest`: 9/9 passed · `StudentControllerIntegrationTest`: 7/7 passed · `StudentConcurrencyTest`: 1/1 passed — **17/17 total, 0 failures, 0 errors, 0 skipped** |
| `mvn -q -DskipTests package` | Confirm the application packages into a runnable jar | 0 | `target/college-management-0.1.0-SNAPSHOT.jar` produced |

## AC/NFR coverage table

| ID | Test(s) | Status |
|---|---|---|
| AC-1 | `StudentControllerIntegrationTest.register_withValidRequest_returns201WithUsernameAndNoPasswordFields` | Passed |
| AC-2 | `StudentControllerIntegrationTest.register_withMissingField_returns400MissingField` | Passed |
| AC-3 | `StudentControllerIntegrationTest.register_withMismatchedPasswords_returns400PasswordMismatch`, `StudentServiceTest.register_withMismatchedPasswords_throwsPasswordMismatch` | Passed |
| AC-4 | `StudentControllerIntegrationTest.register_withTooShortPassword_returns400PasswordPolicyViolation`, `StudentServiceTest.register_withPolicyViolatingPassword_throwsPasswordPolicyViolation` (short-password case) | Passed |
| AC-5 | `StudentControllerIntegrationTest.register_withPasswordMissingDigit_returns400PasswordPolicyViolation`, `StudentServiceTest.register_withPolicyViolatingPassword_throwsPasswordPolicyViolation` (missing-uppercase/lowercase/digit cases) | Passed |
| AC-6 | `StudentControllerIntegrationTest.register_withDuplicateUsername_returns409UsernameTaken`, `StudentServiceTest.register_withTakenUsername_throwsUsernameTakenException`, `StudentConcurrencyTest.concurrentRegistrations_withSameUsername_exactlyOneSucceeds` | Passed |
| AC-7 | `StudentControllerIntegrationTest.register_withValidRequest_returns201WithUsernameAndNoPasswordFields` (asserts `password`/`confirmPassword` absent from response) | Passed |
| FR-1–FR-9 | See `impl-plan.md` traceability table; all covered by the tests above plus `StudentServiceTest.register_withValidRequest_hashesPasswordAndReturnsResponse` | Passed |
| NFR-1 | `StudentServiceTest.register_withValidRequest_hashesPasswordAndReturnsResponse` (password is hashed before save), `StudentControllerIntegrationTest.register_withValidRequest_returns201WithUsernameAndNoPasswordFields` (response excludes password fields) | Passed |
| NFR-2 | Every error-path test above asserts the specific `code` (`MISSING_FIELD`, `PASSWORD_MISMATCH`, `PASSWORD_POLICY_VIOLATION`, `USERNAME_TAKEN`), not just the HTTP status | Passed |
| NFR-3 | `StudentConcurrencyTest.concurrentRegistrations_withSameUsername_exactlyOneSucceeds` (real concurrent threads against the DB unique constraint) | Passed |

## Security and error-handling checks

- Verified `StudentControllerIntegrationTest` asserts `$.password` and `$.confirmPassword` are absent from the success response (NFR-1).
- Verified no test, log output, or source file contains a hardcoded password or secret; the project's own secrets (Atlassian token) live only in `.vscode/mcp.json`, which is gitignored and untouched by this story.
- Verified each `400`/`409` error path returns the exact `code` agreed in Design Review (DR-3), not just a correct HTTP status.
- Verified username uniqueness is case-sensitive as decided in Design Review (DR-1): `StudentControllerIntegrationTest.register_usernameUniqueness_isCaseSensitive`.

## Open items, carried from `review-notes.md`

- Area 7 (Dependency safety): **Not Verified** — no vulnerability scanner was run; this remains open and is not resolved by this stage.
- No rate-limiting on the registration endpoint — accepted risk from Design Review, not re-raised here, not a blocker.
- CR-1 and CR-2 from Code Review are Resolved (confirmed again here via the passing `register_withUnrelatedConstraintViolation_doesNotMaskItAsUsernameTaken` test).

## Final verdict

**Verified.** No failing, blocked, or unaddressed Critical/High/Medium items. Ready for Stage 8, Pull Request.
