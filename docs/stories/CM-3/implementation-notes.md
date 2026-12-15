# CM-3 Implementation Notes

## Tasks completed (IDs) and tasks still open

- **Completed:** T1, T2, T3, T4, T5, T6, T7, T8; approved Stage 5 test-only corrections for Code Review finding CR-1 and stored-username/no-persistence/password-log coverage.
- **Still open:** None for the approved CM-3 Stage 5 scope or these test-only corrections.

## Summary of changes

- T1–T3 login DTO/repository/error contracts are present and preserved.
- T4 implemented `StudentService.login(...)`: username is trimmed only, password is passed unchanged to BCrypt, stored `Student.username` is used in success, and unknown/wrong credentials use `InvalidCredentialsException`.
- T5 added `POST /api/students/login` and returned HTTP 200 through `StudentLoginResponse`.
- T6 added exact `INVALID_CREDENTIALS` 401 handling and exact field-specific 400 missing-field handling.
- T7 added service unit tests and H2/MockMvc integration coverage for the confirmed login contract.
- T8 ran focused and full Maven checks, `git diff --check`, worktree/diff review, secret/session/source scans, and confirmed no schema or overview change.
- The approved stored-username/no-persistence/password-log correction extends only `StudentServiceTest.java`: the success case now distinguishes the trimmed lookup username from `Student.username` and verifies the repository has no interaction beyond lookup; an output-capture test checks that the submitted password is absent from captured stdout/stderr during successful login.
- CR-1 correction adds a service unit case for a whitespace-only password and integration cases for an omitted password and a whitespace-only password. Both HTTP cases assert the exact `400` body `{"code":"MISSING_FIELD","message":"password is required"}`. Existing blank-password handling remains covered.

## Files added, changed or deleted

**Added**

- `src/main/java/com/collegemanagement/student/dto/StudentLoginRequest.java`
- `src/main/java/com/collegemanagement/student/dto/StudentLoginResponse.java`
- `src/main/java/com/collegemanagement/student/exception/InvalidCredentialsException.java`
- `src/test/java/com/collegemanagement/student/StudentLoginDtoTest.java`
- `docs/stories/CM-3/implementation-notes.md`

**Changed**

- `src/main/java/com/collegemanagement/student/StudentRepository.java`
- `src/main/java/com/collegemanagement/common/ErrorCode.java`
- `src/main/java/com/collegemanagement/student/StudentService.java`
- `src/main/java/com/collegemanagement/student/StudentController.java`
- `src/main/java/com/collegemanagement/common/GlobalExceptionHandler.java`
- `src/test/java/com/collegemanagement/student/StudentServiceTest.java`
- `src/test/java/com/collegemanagement/student/StudentControllerIntegrationTest.java`

For the approved CR-1 correction, the only code files edited were `StudentServiceTest.java` and `StudentControllerIntegrationTest.java`. No production code or other story artifact was changed; this file is the permitted implementation-notes update.

**Deleted:** None.

The existing untracked CM-3 artifacts (`architecture.md`, `design-review.md`, `impl-plan.md`, `requirements.md`, and `workflow-session.json`) were preserved and not edited. Nothing was staged or committed.

## Commands run, with exit codes and real results

- Historical T1–T3 verification before T4–T8: `mvn -Dtest=StudentLoginDtoTest test` — **exit 0**; 3 tests passed. Historical `mvn test` — **exit 0**; 20 tests passed.
- `mvn -Dtest=StudentLoginDtoTest test` — **exit 0**; 3 tests passed, 0 failures, 0 errors, 0 skipped. The initial focused run reported an unchecked-conversion compiler warning in the test; the test was updated to use a typed Jackson `TypeReference`.
- `mvn -Dtest=StudentServiceTest test` — **exit 0**; `BUILD SUCCESS`; 15 tests passed, 0 failures, 0 errors, 0 skipped.
- `mvn -Dtest=StudentControllerIntegrationTest test` — **exit 0**; `BUILD SUCCESS`; 13 tests passed, 0 failures, 0 errors, 0 skipped.
- `mvn test` — **exit 0**; `BUILD SUCCESS`; 32 tests passed, 0 failures, 0 errors, 0 skipped.
- `git diff --check` — **exit 0**; no whitespace errors.
- `git status --short --untracked-files=all` — **exit 0**; reported only the T1–T8 implementation/test modifications plus the pre-existing untracked CM-3 artifacts. No files were staged or committed.
- `git diff --stat` / `git diff --name-only` — reviewed 7 tracked implementation/test files; no migration, schema, overview, workflow, or protected workflow file change is present in the diff.
- Source scans — no `Set-Cookie`, `Authorization`, JWT/session/token implementation, password logging, or password/hash response fields found in login production code. The H2 integration test verifies `Set-Cookie` absence and secret JSON fields absence.

`SDLCWorkflowConfig.json` has no configured `testCommands`; Maven commands above follow the approved implementation plan's testing strategy.

### Approved Stage 5 CR-1 correction verification

- `mvn -Dtest=StudentServiceTest test` — **exit 0**, `BUILD SUCCESS`; 16 tests passed, 0 failures, 0 errors, 0 skipped.
- `mvn -Dtest=StudentControllerIntegrationTest test` — **exit 0**, `BUILD SUCCESS`; 15 tests passed, 0 failures, 0 errors, 0 skipped.
- `mvn test` — **exit 0**, `BUILD SUCCESS`; 35 tests passed, 0 failures, 0 errors, 0 skipped.
- `git diff --check` — **exit 0**; no whitespace errors.
- `git status --short --untracked-files=all` — exit 0; showed the pre-existing login implementation modifications, test modifications, untracked CM-3 artifacts and login DTO/exception artifacts. Those unrelated modifications/artifacts were preserved. `git diff --cached --name-only` returned no paths; nothing was staged.

### Approved Stage 5 stored-username/no-persistence/password-log test correction

- Updated only `src/test/java/com/collegemanagement/student/StudentServiceTest.java` for this correction. The successful login test supplies `"  request-user  "`, looks up `"request-user"`, and returns the stored entity username `"stored-user"`; it also verifies the repository's only interaction is the read lookup. The log-capture test successfully exercises login and asserts the submitted password is absent from captured stdout and stderr.
- `mvn -Dtest=StudentServiceTest test` — **exit 0**; 17 tests passed, 0 failures, 0 errors, 0 skipped; `BUILD SUCCESS`.
- `mvn test` — **exit 0**; 36 tests passed, 0 failures, 0 errors, 0 skipped; `BUILD SUCCESS`. The existing concurrency test emitted its H2 unique-constraint diagnostic while passing.
- `git diff --check` — **exit 0**; no whitespace errors at the time of this run.
- No production code, dependency, or other story artifact was changed for this correction. The pre-existing implementation changes and untracked story artifacts were preserved; nothing was staged or committed.

## Deviations from the plan, and who approved them

- No production-scope deviation. Existing untracked CM-3 artifacts were left untouched; no checkpoint, Jira, overview, requirements, architecture, Git staging/commit, or later-stage work was performed.
- The plan's accepted/deferred timing distinction was preserved: no dummy hash or timing equalization was added or tested.
- The HTTP missing-field and service validation branches use the existing `RegistrationValidationException`/`MISSING_FIELD` mapping; no new missing-field exception component was added.
- CR-1 was addressed solely with the approved missing/blank password test coverage; existing production behavior and all out-of-scope files were left unchanged.

## Open blockers

- None for the approved CM-3 Stage 5 scope or CR-1 correction.
