# CM-3 Stage 7 Verification Notes

## 1. Summary and overall status

The full Maven suite was rerun after the approved test-only correction and repeat Code Review. All 36 tests passed with 0 failures, 0 errors, and 0 skipped. The configured `testCommands` list is empty.

All acceptance criteria and behavioral NFRs are verified by the current test suite and supporting source inspection. The tests now distinguish the stored username from the trimmed request username, verify login does not perform repository writes, and capture output to ensure the submitted password is not logged. The dependency-safety review item remains Not Verified because no scanner result is available; no dependency changes were made or reported. This limitation is recorded separately and does not block the login behavior verification.

**Overall status: Verified.**

## 2. Environment (tools and versions used, limitations)

- OS: Windows 11, amd64.
- Java: OpenJDK 21.0.13 (Eclipse Adoptium); the project targets Java 17.
- Maven: Apache Maven 3.9.16.
- Project: Spring Boot 3.3.4; integration tests use H2.
- Workflow configuration: `.github/agents/SDLCWorkflowConfig.json` has `"testCommands": []`; no additional configured commands apply.
- No CI run was available as verification evidence.
- Dependency scan: Not run; no scanner evidence is available. The dependency-safety limitation is carried forward from Code Review. No dependency manifest changes were made for the approved test-only correction.
- The full suite emits an H2 unique-constraint diagnostic from the existing concurrency test while that test passes; this did not cause test failures.

## 3. Commands run (command, purpose, exit code, result)

| Command | Purpose | Exit code | Result |
|---|---|---:|---|
| Configured `testCommands` (`[]`) | Run project-configured tests applicable to this scope | N/A | No commands configured. |
| `mvn test` | Full Maven suite, including login unit, DTO, H2/MockMvc integration, and registration/concurrency regression coverage | 0 | `BUILD SUCCESS`; 36 tests, 0 failures, 0 errors, 0 skipped. Surefire reports: controller integration 15, service 17, DTO 3, concurrency 1. |
| `git diff --check` | Check tracked changes for whitespace errors | 0 | No whitespace errors. |

No commands failed or were blocked. No unrelated baseline test failures were observed.

## 4. AC/NFR coverage table

| ID | Test(s) and evidence | Status |
|---|---|---|
| AC-1 | `StudentControllerIntegrationTest.login_withValidCredentials_returns200StoredUsernameAndNoSecrets` asserts HTTP 200 and exact success JSON. `StudentServiceTest.login_withValidCredentials_returnsStoredUsernameWithoutPersisting` asserts the returned `"stored-user"` differs from the trimmed `"request-user"` and equals the stored entity username. | Passed |
| AC-2 | The success integration test submits `"  Ada  "` and expects the successful response. `login_withValidCredentials_returnsStoredUsernameWithoutPersisting` verifies repository lookup uses `"request-user"` after trimming `"  request-user  "`. | Passed |
| AC-3 | `StudentControllerIntegrationTest.login_withUnknownUsername_returnsExact401` asserts HTTP 401 and the exact `INVALID_CREDENTIALS` body. | Passed |
| AC-4 | `StudentControllerIntegrationTest.login_withWrongPassword_matchesUnknownCredentialResponse` asserts HTTP 401 and the identical body as AC-3. | Passed |
| AC-5 | `StudentControllerIntegrationTest.login_withMissingOrBlankUsername_returnsExact400` checks omitted and whitespace-only username bodies; service tests cover missing and trim-empty username validation. | Passed |
| AC-6 | `login_withMissingPassword_returnsExact400`, `login_withOmittedPassword_returnsExact400`, and `login_withWhitespaceOnlyPassword_returnsExact400` assert the exact password-specific 400 body. Service tests cover missing/blank password, and the successful-login unit test verifies submitted password whitespace is passed unchanged to `PasswordEncoder.matches`. | Passed |
| AC-7 | `StudentControllerIntegrationTest.login_withValidCredentials_returns200StoredUsernameAndNoSecrets` checks no `token` or `session` JSON fields and no `Set-Cookie`; it also asserts the exact success response body. Source inspection confirms the login service does not issue authentication tokens. An explicit `Authorization` response-header assertion is not present. | Passed |
| AC-8 | The success integration test checks absence of `password` and `passwordHash`; the success DTO JSON is exact. `StudentLoginDtoTest.response_serializesOnlyUsernameAndMessage` asserts the DTO has only `username` and `message`. | Passed |
| NFR-1 | Integration tests for missing username/password and invalid credentials assert the exact `{code,message}` JSON bodies. | Passed |
| NFR-2 | Unknown-username and wrong-password integration tests assert the identical HTTP 401 status and body. | Passed |
| NFR-3 | `StudentServiceTest.login_withValidCredentials_returnsStoredUsernameWithoutPersisting` verifies the original submitted password reaches `PasswordEncoder.matches` with the stored hash and verifies the repository's only interaction is the read lookup; it also verifies no password encoding/write operation. `login_doesNotLogSubmittedPassword` captures stdout/stderr and asserts the submitted plaintext is absent. H2/MockMvc integration exercises BCrypt-backed registration and authentication, and response tests exclude password/hash fields. | Passed |

## 5. Security and error-handling checks

- **Success/error bodies:** Integration tests assert exact HTTP 200 success, identical HTTP 401 unknown-user/wrong-password responses, and exact field-specific HTTP 400 responses.
- **Username handling:** Padded usernames are trimmed for lookup. Blank and trim-empty usernames are rejected. The service test proves the successful response comes from a distinct stored username rather than echoing the trimmed request.
- **Password handling:** DTO/service tests verify surrounding password whitespace is preserved and passed unchanged to BCrypt; the integration test verifies a padded password does not authenticate against the unpadded registered password.
- **Credential failures:** Unknown username and wrong password converge on the same error type and exact status/body.
- **No persistence or logging:** The login unit test verifies only a repository lookup occurs and captures output to check the submitted plaintext password is not logged. The inspected `StudentService.login` does not save student data or log credentials.
- **Password hashing and response exposure:** The integration path uses the configured BCrypt encoder; the success response omits password and hash fields and contains only username/message.
- **Authentication artifacts:** Tests assert there are no token/session response fields or `Set-Cookie` header; source inspection confirms the login service issues no token. The tests do not explicitly assert absence of an `Authorization` response header; this is a residual test-coverage limitation, not an observed response artifact.

## 6. Open items, including items carried from `review-notes.md`

Carried from Code Review:

1. **Accepted/deferred username timing risk:** Unknown-user lookup and known-user BCrypt verification may have different timing. Dummy-hash/timing equalization is explicitly not required and was not implemented or tested.
2. **Dependency Safety — Not Verified:** No dependency scanner result is available. No dependency change was made for the approved Stage 5 test-only correction; scanner evidence remains outstanding but is not a login acceptance criterion.
3. **Unspecified malformed JSON behavior:** Not Found; not inferred.
4. **Unspecified simultaneous missing-field precedence:** Not Found; not inferred.
5. **Unspecified backend-failure behavior:** Not Found; not inferred.
6. **AI-generated PR identification:** Not Applicable at verification; PR preparation is not in scope.
7. **Authorization response-header assertion:** No explicit test asserts absence of an `Authorization` response header. Source inspection of `StudentController.login` confirms it returns `ResponseEntity.ok(response)` without adding headers, and the login service does not issue a token.

Review finding **CR-1 (Medium)** is **Resolved**: omitted and whitespace-only password integration cases and a whitespace-only service validation case are present and passed. No open Critical or High review findings remain.

## 7. Final verdict

**Verified.** `mvn test` passed all 36 tests and `git diff --check` passed. The acceptance criteria and login behavior NFRs are verified. The dependency scanner limitation and unspecified/deferred items above remain recorded but do not prevent verification of the approved CM-3 login scope.
