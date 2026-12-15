# CM-3 Code Review Notes

## 1. Scope: branch, commit and diff reviewed

- **Branch:** `feature/cm-3-studentapilogin`
- **HEAD:** `ff8091b897a9fba24c036df8ced5d76cfb765a4e`
- **Diff reviewed:** the current real unstaged implementation and test diff against HEAD, plus every relevant untracked login source/test file. The unstaged diff contains 7 tracked files with 291 insertions and 1 deletion:
  - `src/main/java/com/collegemanagement/common/ErrorCode.java`
  - `src/main/java/com/collegemanagement/common/GlobalExceptionHandler.java`
  - `src/main/java/com/collegemanagement/student/StudentController.java`
  - `src/main/java/com/collegemanagement/student/StudentRepository.java`
  - `src/main/java/com/collegemanagement/student/StudentService.java`
  - `src/test/java/com/collegemanagement/student/StudentControllerIntegrationTest.java`
  - `src/test/java/com/collegemanagement/student/StudentServiceTest.java`
- **Relevant untracked source/test files reviewed:** `src/main/java/com/collegemanagement/student/dto/StudentLoginRequest.java`, `src/main/java/com/collegemanagement/student/dto/StudentLoginResponse.java`, `src/main/java/com/collegemanagement/student/exception/InvalidCredentialsException.java`, and `src/test/java/com/collegemanagement/student/StudentLoginDtoTest.java`.
- **Evidence compared:** `docs/architecture-overview.md`, `docs/stories/CM-3/requirements.md`, `docs/stories/CM-3/architecture.md`, `docs/stories/CM-3/impl-plan.md`, `docs/stories/CM-3/implementation-notes.md`, and the real source/test changes listed above.
- **Staged diff:** no paths; nothing was staged.
- **Preservation:** existing unrelated and untracked CM-3 files, including `workflow-session.json` and `verify-notes.md`, were not edited or otherwise changed.

## 2. Summary and recommendation

The CM-3 login implementation and the latest approved test-only Stage 5 correction are complete and consistent with the confirmed contract. The login service trims only the username for lookup, preserves the submitted password, verifies it with BCrypt, returns the stored `Student.username`, and rejects unknown and wrong-password credentials through the same typed exception and exact 401 response.

The latest `StudentServiceTest` correction is present and effective:

- the success test uses trimmed input `"  request-user  "` and a distinct stored username `"stored-user"`;
- it asserts the returned username is the stored username and is distinct from the trimmed input;
- it verifies `findByUsername("request-user")` is the repository's only interaction and that login performs no save/persistence;
- `login_doesNotLogSubmittedPassword` uses `CapturedOutput` and asserts the submitted password is absent from captured stdout and stderr.

CR-1 has been corrected in test coverage by adding omitted and whitespace-only password integration cases and a whitespace-only password unit case, all of which assert the exact required missing-field behavior. No production code edit is included in this repeat review.

**Recommendation:** Approved.

## 3. Result for each of the nine areas

| Area | Result | Review result |
|---|---|---|
| 1. Correctness | Passed | `POST /api/students/login` returns 200 with the stored username and success message; missing/blank username and password return field-specific 400s; unknown and wrong-password credentials return 401; username lookup is trimmed and password handling is not trimmed or normalized. |
| 2. Security | Passed | BCrypt `PasswordEncoder.matches(...)` verifies the submitted password, success DTOs expose only username/message, and no token, session, password hash, or password field is returned. The log-capture test verifies the submitted password is absent from captured stdout/stderr. |
| 3. Error handling | Passed | Exact 400 `MISSING_FIELD` field messages and exact 401 `INVALID_CREDENTIALS` body are implemented and covered. Unknown and wrong-password branches converge on the same exception and handler. |
| 4. Test coverage | Passed | Every plan-named login unit, integration, and DTO test is present. Coverage includes success, unknown/wrong credentials, missing/blank/whitespace username, missing/blank/whitespace password, password whitespace preservation, stored username, no persistence, no password log, and absent secrets/tokens/session headers. |
| 5. Code clarity | Passed | Names and boundaries are clear. The login flow has direct validation, one lookup, one password verification, and one response. |
| 6. DRY | Passed | Both invalid-credential branches use `InvalidCredentialsException`; HTTP mapping is centralized in `GlobalExceptionHandler`. The missing-field exception reuse avoids duplicate HTTP mapping. |
| 7. Dependency safety | Not Verified | No `pom.xml` dependency change is in the current diff and no dependency safety scanner is configured or available. Without scanner evidence, this area cannot be marked Passed. |
| 8. Workflow configuration | Not Applicable | Workflow files, workflow configuration values, and protected workflow files are not in the implementation diff. PR preparation is not in scope. |
| 9. AI-generated PR identification | Not Applicable | No PR is being prepared or created in this review. |

## 4. Findings table

| ID | Severity | Area | File and line | Evidence | Impact | Recommended fix | Status |
|---|---|---|---|---|---|---|---|
| CR-1 | Medium | Test coverage | `StudentServiceTest.java:211-228`; `StudentControllerIntegrationTest.java:216-238` | The prior review identified incomplete missing/blank password coverage for the approved login contract. The approved test-only correction adds a whitespace-only service unit case and omitted and whitespace-only password integration cases, while the integration cases assert exact `400 MISSING_FIELD` bodies. | Password missing/blank validation regressions could have escaped review or the test suite. | Retain the test-only cases and run the focused and full Maven suites. | Resolved |

No other findings are retained or newly identified.

## 5. Test results

Test data source: the current real Maven runs performed during this repeat review, not implementation notes or historical output alone.

| Command | Exit code | Real result |
|---|---:|---|
| `mvn -Dtest=StudentServiceTest test` | 0 | 17 tests, 0 failures, 0 errors, 0 skipped; `BUILD SUCCESS`. |
| `mvn -Dtest=StudentControllerIntegrationTest test` | 0 | 15 tests, 0 failures, 0 errors, 0 skipped; `BUILD SUCCESS`. |
| `mvn test` | 0 | 36 tests, 0 failures, 0 errors, 0 skipped; `BUILD SUCCESS`. |
| `git diff --check` | 0 | No whitespace errors. |

The implementation-plan test list is represented by DTO, service, and H2/MockMvc integration coverage. The latest test-only correction is exercised by the focused `StudentServiceTest` and full suite runs.

## 6. Open risks and limitations

- **Accepted/deferred — timing distinguishability:** unknown usernames and wrong passwords produce identical HTTP status and body, but no dummy-hash/timing equalization or timing test was added. The reviewed plan and requirements defer this distinction; it is not a new blocker at this stage.
- **Dependency safety Not Verified:** no dependency scanner result is available.
- Malformed JSON, precedence when multiple required fields are missing, backend/database outage handling, and other behavior beyond the confirmed contract remain Not Found or Not Applicable and are not inferred as requirements.
- No Critical or High findings remain open.

## 7. Final status

**Review result: Approved** — CR-1 is Resolved because the correction is present in test code and the focused and full Maven suites pass. User approval to complete Stage 6 and proceed to Stage 7 is pending.
