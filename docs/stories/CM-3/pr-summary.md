# CM-3 Pull Request Draft — StudentAPILogin

## 1. PR title and label

- **Title:** `[AI-generated] CM-3: Add student API login`
- **Required label:** `ai-generated`
- Both configured AI-generated markers are specified for the future PR. No GitHub PR or label has been created or applied.

## 2. Full PR description

### Summary

CM-3 adds student credential login at `POST /api/students/login` so registered students can authenticate using the existing student account and BCrypt password-hash flow. The endpoint trims the username only, returns the authenticated student's stored username on success, and uses the specified field-validation and indistinguishable invalid-credential responses without issuing a session or token.

### Changes Made

**Login endpoint and authentication**

- `src/main/java/com/collegemanagement/student/StudentController.java` — exposes the login route and returns the successful login response.
- `src/main/java/com/collegemanagement/student/StudentService.java` — validates and trims username only, looks up the student, verifies the unchanged submitted password with the configured encoder, and returns the stored username; it does not persist login data.
- `src/main/java/com/collegemanagement/student/StudentRepository.java` — provides the username lookup used for authentication.
- `src/main/java/com/collegemanagement/student/dto/StudentLoginRequest.java` — adds the required-field request DTO without mutating submitted values.
- `src/main/java/com/collegemanagement/student/dto/StudentLoginResponse.java` — adds the success response DTO containing username and message only.

**Credential errors**

- `src/main/java/com/collegemanagement/common/ErrorCode.java` — adds `INVALID_CREDENTIALS`.
- `src/main/java/com/collegemanagement/common/GlobalExceptionHandler.java` — maps invalid credentials and missing fields to the specified error responses.
- `src/main/java/com/collegemanagement/student/exception/InvalidCredentialsException.java` — represents the shared unknown-user/wrong-password failure.

**Tests**

- `src/test/java/com/collegemanagement/student/StudentControllerIntegrationTest.java` — covers login HTTP contracts, validation, credential failures, and response exposure.
- `src/test/java/com/collegemanagement/student/StudentServiceTest.java` — covers service behavior including stored-username source, password preservation, no persistence, and password-log checking.
- `src/test/java/com/collegemanagement/student/StudentLoginDtoTest.java` — covers request-value preservation, validation, and response DTO shape.

**Story and workflow artifacts included in the PR**

- `docs/stories/CM-3/requirements.md` — records the confirmed login contract and acceptance criteria.
- `docs/stories/CM-3/architecture.md` — records the approved component and API design.
- `docs/stories/CM-3/design-review.md` — records design findings, decisions, and the accepted/deferred timing risk.
- `docs/stories/CM-3/impl-plan.md` — records the approved implementation tasks and test strategy.
- `docs/stories/CM-3/implementation-notes.md` — records implementation scope and test evidence.
- `docs/stories/CM-3/review-notes.md` — records code-review findings, resolution, and remaining review limitations.
- `docs/stories/CM-3/verify-notes.md` — records Stage 7 verification results and open limitations.
- `docs/stories/CM-3/workflow-session.json` — orchestrator-owned workflow checkpoint, included at the user's latest direction and managed only through `checkpoint.cjs`.
- `docs/stories/CM-3/pr-summary.md` — this Stage 8 draft artifact.

No schema, migration, dependency, or shared architecture overview change appears in the observed diff. A separate, already-committed workflow-customization change on this branch (the `.github/hooks/sdlc-policy.cjs` checkpoint-staging fix) is not part of this PR's CM-3 diff: it matches `main` exactly and introduces no change relative to it.

### Test Evidence

Evidence recorded in `docs/stories/CM-3/verify-notes.md`:

- `mvn test` — exit code 0; `BUILD SUCCESS`; 36 tests, 0 failures, 0 errors, 0 skipped.
- `git diff --check` — exit code 0; no whitespace errors.
- The configured `testCommands` list is empty; no additional configured test commands apply.
- No CI run was available as verification evidence. Dependency scanning was not run.

During this PR preparation, `git diff --check main --` also completed with exit code 0. Maven tests were not rerun for this draft; the test result above is the recorded Stage 7 evidence.

### Known Limitations

- **Accepted/deferred username timing risk:** Unknown-user lookup and known-user BCrypt verification may have different timing. Dummy-hash/timing equalization is explicitly not required and was not implemented or tested.
- **Dependency Safety — Not Verified:** No dependency scanner result is available. Scanner evidence remains outstanding; no dependency change was made for the approved Stage 5 test-only correction.
- **Unspecified malformed JSON behavior:** Not Found; not inferred.
- **Unspecified simultaneous missing-field precedence:** Not Found; not inferred.
- **Unspecified backend-failure behavior:** Not Found; not inferred.
- **Authorization response-header assertion:** No explicit test asserts absence of an `Authorization` response header. Source inspection confirms the login controller returns `ResponseEntity.ok(response)` without adding headers, and the login service does not issue a token.
- **AI-generated PR identification:** Not Applicable at verification; PR preparation was out of scope then. This draft specifies the configured title prefix and label, but neither has been applied to a GitHub PR because no PR was created.
- **Out of scope:** Registration behavior is unchanged. Password reset or credential changes, session/JWT/token-based authentication, authorization to student features after login, account lockout, rate limiting, CAPTCHA, and credential recovery are not included.
- **Workflow checkpoint disposition:** The user directed inclusion of `docs/stories/CM-3/workflow-session.json`; its content was updated only through `checkpoint.cjs`.
- Code review reports no open Critical or High findings. CR-1 (Medium) is resolved. Verification reports overall status **Verified**; the limitations above remain limitations, not passes or approved exceptions.

### Reviewer Checklist

- [x] Each acceptance criterion is covered by the Stage 7 verification record: AC-1, AC-2, AC-3, AC-4, AC-5, AC-6, AC-7, AC-8.
- [x] Implementation matches `architecture.md` and the architecture overview; verification reports the login behavior checked.
- [x] Secrets and sensitive values are excluded, based on the recorded source and response checks.
- [x] Error handling and invalid-input cases in the confirmed contract are covered; unspecified cases remain Not Found.
- [x] Unit and integration test results are recorded above from `verify-notes.md`.
- [x] Changelog and known limitations are recorded.
- [x] Source/target branch and file inventory are recorded below from current Git status and comparison against local `main`.

### Changelog

- Added student login at `POST /api/students/login` with username-only trimming, BCrypt credential verification, and the specified validation and invalid-credential responses.

## 3. Changelog entry

Proposed entry (no existing repository changelog format was found):

> Added student login at `POST /api/students/login` with username-only trimming, BCrypt credential verification, and the specified validation and invalid-credential responses.

## 4. Source and target branches

- **Source:** `feature/cm-3-studentapilogin`
- **Target:** `main`
- **Remote:** `origin` is configured; the user authorized pushing this branch after staging and committing.

## 5. Exact file list

Observed changes against local `main`, including all existing untracked files in the worktree and this newly prepared draft. No deletions were found.

**Modified (7):**

1. `src/main/java/com/collegemanagement/common/ErrorCode.java` — add invalid-credentials error code.
2. `src/main/java/com/collegemanagement/common/GlobalExceptionHandler.java` — add login validation and invalid-credential mappings.
3. `src/main/java/com/collegemanagement/student/StudentController.java` — expose login endpoint.
4. `src/main/java/com/collegemanagement/student/StudentRepository.java` — add login username lookup.
5. `src/main/java/com/collegemanagement/student/StudentService.java` — implement login validation and authentication.
6. `src/test/java/com/collegemanagement/student/StudentControllerIntegrationTest.java` — add HTTP integration coverage.
7. `src/test/java/com/collegemanagement/student/StudentServiceTest.java` — add service behavior and security-related test coverage.

**Added, previously untracked and included in the PR (12 before this draft):**

8. `docs/stories/CM-3/architecture.md` — story architecture artifact.
9. `docs/stories/CM-3/design-review.md` — story design-review artifact.
10. `docs/stories/CM-3/impl-plan.md` — story implementation-plan artifact.
11. `docs/stories/CM-3/implementation-notes.md` — story implementation evidence artifact.
12. `docs/stories/CM-3/requirements.md` — story requirements artifact.
13. `docs/stories/CM-3/review-notes.md` — story code-review artifact.
14. `docs/stories/CM-3/verify-notes.md` — story verification artifact.
15. `docs/stories/CM-3/workflow-session.json` — orchestrator-owned workflow checkpoint, included at the user's latest direction and updated only through `checkpoint.cjs`.
16. `src/main/java/com/collegemanagement/student/dto/StudentLoginRequest.java` — login request DTO.
17. `src/main/java/com/collegemanagement/student/dto/StudentLoginResponse.java` — success response DTO.
18. `src/main/java/com/collegemanagement/student/exception/InvalidCredentialsException.java` — shared invalid-credential exception.
19. `src/test/java/com/collegemanagement/student/StudentLoginDtoTest.java` — DTO validation and serialization tests.

**Added by this Stage 8 preparation (1):**

20. `docs/stories/CM-3/pr-summary.md` — this PR draft.

## 6. Readiness status and open blockers

- **Draft status:** User-approved. The user explicitly directed that the checkpoint be excluded from the actual PR file list and authorized commit, push, and PR creation.
- **Observed baseline diff:** Present against `origin/main`: approved CM-3 implementation and story artifacts, PR draft, and orchestrator checkpoint. (The branch's separate `.github/hooks/sdlc-policy.cjs` workflow-customization commit matches `main` exactly and contributes no diff.)
- **Verification status:** Stage 7 says **Verified**; no open Critical or High review finding is reported. The limitations above remain disclosed.
- **PR publication status:** Not created; the configured `ai-generated` label is specified but not applied. The user has explicitly authorized staging/commit, push, and PR creation.
- **Checkpoint disposition:** Included in the PR file list at the user's latest direction; checkpoint changes are made only through `checkpoint.cjs`.
- **Authorization:** The user authorized commit, push, and PR creation, then explicitly requested staging the source/doc files together with the checkpoint, committing and pushing. If `gh` remains unavailable after push, stop and report that the branch is ready for manual PR creation.

## 7. Commit hash and PR URL

- **Commit hash:** `eb5a5f7` (login implementation and story artifacts); the checkpoint and this corrected PR summary are committed separately on top.
- **PR URL:** None yet; branch is pushed and ready. `gh` is unavailable in this environment, so the PR must be opened manually on GitHub against `main`.
