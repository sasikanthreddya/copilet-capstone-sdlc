# CM-2 Pull Request Summary: StudentAPIRegistration

## 1. PR title and label

- **Title:** `[AI-generated] CM-2: Add student API registration`
- **Label:** `ai-generated`

## 2. Full PR description

### Summary

CM-2 implements `POST /api/students/register` for CollegeManagement, and since no code or architecture existed before this story, it also establishes the project's initial tech stack (Spring Boot 3, Java 17, PostgreSQL/H2, BCrypt). The endpoint validates registration fields and password rules, enforces case-sensitive username uniqueness (backed by a database constraint, not just an application check), and returns per-constraint error codes.

### Changes Made

**Project scaffold (new):**
- `pom.xml` — Maven/Spring Boot 3 project definition (Web, Data JPA, Validation, spring-security-crypto, PostgreSQL runtime driver, H2 test driver)
- `src/main/java/com/collegemanagement/CollegeManagementApplication.java` — application entry point
- `src/main/resources/application.yml`, `src/test/resources/application.yml` — datasource config (PostgreSQL for the app, H2 for tests)

**Student registration feature (new):**
- `src/main/java/com/collegemanagement/student/Student.java` — JPA entity for the `students` table, with the named unique constraint on `username`
- `src/main/java/com/collegemanagement/student/StudentRepository.java` — Spring Data JPA repository
- `src/main/java/com/collegemanagement/student/dto/StudentRegistrationRequest.java`, `StudentRegistrationResponse.java` — request/response DTOs
- `src/main/java/com/collegemanagement/student/StudentService.java` — validation, password hashing, uniqueness enforcement (service pre-check plus DB-constraint race guard, discriminated by constraint name)
- `src/main/java/com/collegemanagement/student/StudentController.java` — `POST /api/students/register`
- `src/main/java/com/collegemanagement/common/ApiErrorResponse.java`, `ErrorCode.java`, `GlobalExceptionHandler.java`, `PasswordEncoderConfig.java` — shared error contract and BCrypt bean
- `src/main/java/com/collegemanagement/student/exception/RegistrationValidationException.java`, `UsernameTakenException.java` — domain exceptions

**Tests (new):**
- `src/test/java/com/collegemanagement/student/StudentServiceTest.java` — unit tests: hashing, password mismatch/policy, uniqueness pre-check, DB-race discrimination (9 tests)
- `src/test/java/com/collegemanagement/student/StudentControllerIntegrationTest.java` — integration tests covering AC-1–AC-7 (7 tests)
- `src/test/java/com/collegemanagement/student/StudentConcurrencyTest.java` — concurrent-registration race test (1 test)
- `src/test/java/com/collegemanagement/student/StudentTestFixtures.java` — shared test fixtures, used by all three test classes

**Documentation (changed/new):**
- `docs/architecture-overview.md` — changed from an empty stub to the full initial architecture (tech stack, services, API, data model, cross-cutting concerns, component diagram)
- `docs/stories/CM-2/` — full SDLC trail: `requirements.md`, `architecture.md`, `design-review.md`, `impl-plan.md`, `implementation-notes.md`, `review-notes.md`, `verify-notes.md`, `workflow-session.json`

### Test Evidence

From `verify-notes.md` (independent Stage 7 run):

| Command | Exit code | Result |
|---|---|---|
| `mvn -q test` | 0 | `StudentServiceTest`: 9/9 passed · `StudentControllerIntegrationTest`: 7/7 passed · `StudentConcurrencyTest`: 1/1 passed — **17/17 total, 0 failures, 0 errors, 0 skipped** |
| `mvn -q -DskipTests package` | 0 | `target/college-management-0.1.0-SNAPSHOT.jar` produced |

Every acceptance criterion (AC-1–AC-7) and non-functional requirement (NFR-1–NFR-3) is mapped to a named, passing test in `verify-notes.md`'s coverage table. No CI run exists yet for this branch (GitHub Actions is separate from these agents; none has run).

### Known Limitations

Carried from `review-notes.md` and `verify-notes.md`, unchanged:

- **Dependency safety (review area 7): Not Verified** — no vulnerability scanner has been run against `pom.xml`'s dependencies.
- **No rate-limiting/throttling** on the registration endpoint — accepted risk from Design Review (`design-review.md`), out of scope for this story.
- **`SDLCWorkflowConfig.json`'s `testCommands` is empty** — that file is under a protected workflow path and can't be edited as part of this ticket; `mvn test`/`mvn package` were run directly instead of a configured command. (See `impl-plan.md`'s "Risks and assumptions".)
- **Schema managed via Hibernate `ddl-auto`**, not a versioned migration tool (e.g. Flyway) — an assumption noted in `architecture.md`, acceptable for the first story but worth revisiting if the team wants versioned migrations.
- **No dependency vulnerability scan** has been run (duplicate note from review area 7, restated here as `verify-notes.md` carries it forward too).

Everything else in `review-notes.md` (CR-1, CR-2) is Resolved, not an open limitation.

### Reviewer Checklist

- [ ] AC-1 — valid request returns `201 Created` with username and no password fields
- [ ] AC-2 — missing required field returns `400 MISSING_FIELD`
- [ ] AC-3 — password/confirmPassword mismatch returns `400 PASSWORD_MISMATCH`
- [ ] AC-4 — password outside 8–64 chars returns `400 PASSWORD_POLICY_VIOLATION`
- [ ] AC-5 — password missing uppercase/lowercase/digit returns `400 PASSWORD_POLICY_VIOLATION`
- [ ] AC-6 — duplicate username returns `409 USERNAME_TAKEN`, including under concurrency
- [ ] AC-7 — success response never contains `password` or `confirmPassword`
- [ ] Implementation matches `architecture.md` and `docs/architecture-overview.md`
- [ ] Secrets and sensitive values are excluded
- [ ] Error handling and invalid-input cases are covered
- [ ] Unit and integration test results reviewed
- [ ] Changelog and known limitations are accurate
- [ ] Source and target branches and the file list match the diff

## 3. Changelog entry

No existing changelog file was found in the repository, so this is a proposed entry for one, if the project starts keeping one:

`CM-2: Add student API registration (POST /api/students/register)`

## 4. Source and target branches

- **Source:** `feature/cm-2-studentapiregistration`
- **Target:** `main`

## 5. Exact file list

Added:
- `pom.xml`
- `src/main/java/com/collegemanagement/CollegeManagementApplication.java`
- `src/main/resources/application.yml`
- `src/test/resources/application.yml`
- `src/main/java/com/collegemanagement/student/Student.java`
- `src/main/java/com/collegemanagement/student/StudentRepository.java`
- `src/main/java/com/collegemanagement/student/dto/StudentRegistrationRequest.java`
- `src/main/java/com/collegemanagement/student/dto/StudentRegistrationResponse.java`
- `src/main/java/com/collegemanagement/student/StudentService.java`
- `src/main/java/com/collegemanagement/student/StudentController.java`
- `src/main/java/com/collegemanagement/common/ApiErrorResponse.java`
- `src/main/java/com/collegemanagement/common/ErrorCode.java`
- `src/main/java/com/collegemanagement/common/GlobalExceptionHandler.java`
- `src/main/java/com/collegemanagement/common/PasswordEncoderConfig.java`
- `src/main/java/com/collegemanagement/student/exception/RegistrationValidationException.java`
- `src/main/java/com/collegemanagement/student/exception/UsernameTakenException.java`
- `src/test/java/com/collegemanagement/student/StudentServiceTest.java`
- `src/test/java/com/collegemanagement/student/StudentControllerIntegrationTest.java`
- `src/test/java/com/collegemanagement/student/StudentConcurrencyTest.java`
- `src/test/java/com/collegemanagement/student/StudentTestFixtures.java`
- `docs/stories/CM-2/requirements.md`
- `docs/stories/CM-2/architecture.md`
- `docs/stories/CM-2/design-review.md`
- `docs/stories/CM-2/impl-plan.md`
- `docs/stories/CM-2/implementation-notes.md`
- `docs/stories/CM-2/review-notes.md`
- `docs/stories/CM-2/verify-notes.md`
- `docs/stories/CM-2/pr-summary.md`
- `docs/stories/CM-2/workflow-session.json`

Changed:
- `docs/architecture-overview.md`

**Explicitly excluded** (pre-existing modifications from before this session, outside CM-2's scope, under protected workflow paths): the modified `.github/agents/*`, `.github/hooks/sdlc-policy.cjs`, `.github/instructions/*`, `.github/skills/*`, and the untracked `.github/hooks/checkpoint.cjs`.

## 6. Readiness status and open blockers

**Ready.** No open Critical, High or Medium findings. No blockers. Open items are limitations only (listed above under Known Limitations).

## 7. Commit hash and PR URL

- **Commit:** `8f7eced` — "CM-2: Add student API registration"
- **PR:** https://github.com/sasikanthreddya/copilet-capstone-sdlc/pull/1 — title `[AI-generated] CM-2: Add student API registration`, label `ai-generated`, merged into `main` (merge commit `1979155`).

