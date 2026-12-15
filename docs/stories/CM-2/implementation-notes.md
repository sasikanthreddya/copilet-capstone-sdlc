# CM-2 Implementation Notes: StudentAPIRegistration

## Tasks completed and open

**Completed (approved batches T1–T9, then T10–T13):** T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13.

**Still open:** None. All planned tasks are complete.

## Summary of changes

Scaffolded the CollegeManagement Spring Boot project from scratch and implemented the `POST /api/students/register` endpoint per `architecture.md` and `impl-plan.md`:

- Maven/Spring Boot 3 project (Web, Data JPA, Validation, spring-security-crypto, PostgreSQL runtime driver, H2 test driver).
- `Student` JPA entity mapping to the `students` table with the column lengths and unique constraint agreed in Design Review (DR-1, DR-2).
- `StudentRepository` with `existsByUsername`.
- Request/response DTOs with bean validation (`@NotBlank`) for required-field checks (FR-2).
- `StudentService.register()`: password match and password-policy validation (FR-3, FR-4), username uniqueness pre-check (FR-5), BCrypt password hashing (NFR-1), save, and a catch for `DataIntegrityViolationException` so a concurrent duplicate still resolves to `409` via the DB unique constraint (NFR-3).
- `StudentController` exposing `POST /api/students/register`, returning `201 Created` with `{id, username}` (FR-6, FR-9).
- `GlobalExceptionHandler` mapping bean-validation failures to `400 MISSING_FIELD`, `RegistrationValidationException` to `400 PASSWORD_MISMATCH`/`400 PASSWORD_POLICY_VIOLATION`, and `UsernameTakenException` to `409 USERNAME_TAKEN` — the per-constraint error codes agreed in Design Review (DR-3).

Batch 2 (T10–T13) added:

- `StudentServiceTest` (unit, mocked repository/encoder): valid registration (hashing + response mapping), password mismatch, four password-policy-violation variants (too short, no uppercase, no lowercase, no digit), username-taken pre-check, and the DB-race path (`DataIntegrityViolationException` → `UsernameTakenException`).
- `StudentControllerIntegrationTest` (full Spring context + MockMvc + H2): one test per AC-1–AC-7, plus a dedicated case confirming username uniqueness is case-sensitive (DR-1).
- `StudentConcurrencyTest` (full Spring context, real threads): two threads race to register the same username; asserts exactly one succeeds and exactly one row exists, proving the DB unique constraint — not just the service pre-check — is what prevents duplicates (NFR-3).
- `docs/architecture-overview.md` updated from its empty stub to the full initial architecture (tech stack, services, API, data model, cross-cutting concerns, component diagram), applying every item listed under `architecture.md`'s "Proposed changes to the architecture overview".

## Files added

- `pom.xml`
- `src/main/java/com/collegemanagement/CollegeManagementApplication.java`
- `src/main/resources/application.yml`
- `src/test/resources/application.yml` (H2 test datasource config, needed so a future test run uses H2 instead of the Postgres URL)
- `src/main/java/com/collegemanagement/student/Student.java`
- `src/main/java/com/collegemanagement/student/StudentRepository.java`
- `src/main/java/com/collegemanagement/student/dto/StudentRegistrationRequest.java`
- `src/main/java/com/collegemanagement/student/dto/StudentRegistrationResponse.java`
- `src/main/java/com/collegemanagement/common/ApiErrorResponse.java`
- `src/main/java/com/collegemanagement/common/ErrorCode.java`
- `src/main/java/com/collegemanagement/common/PasswordEncoderConfig.java`
- `src/main/java/com/collegemanagement/common/GlobalExceptionHandler.java`
- `src/main/java/com/collegemanagement/student/exception/RegistrationValidationException.java`
- `src/main/java/com/collegemanagement/student/exception/UsernameTakenException.java`
- `src/main/java/com/collegemanagement/student/StudentService.java`
- `src/main/java/com/collegemanagement/student/StudentController.java`
- `src/test/java/com/collegemanagement/student/StudentServiceTest.java`
- `src/test/java/com/collegemanagement/student/StudentControllerIntegrationTest.java`
- `src/test/java/com/collegemanagement/student/StudentConcurrencyTest.java`

## Files changed

- `docs/architecture-overview.md` — populated from its empty stub per the approved "Proposed changes to the architecture overview" in `architecture.md` (T13).

### Batch 3 — Stage 6 fix scope (CR-1, CR-2)

- `src/main/java/com/collegemanagement/student/Student.java` — named the username unique constraint (`Student.USERNAME_UNIQUE_CONSTRAINT = "uk_students_username"`) via `@Table(uniqueConstraints = ...)`, and removed the redundant unnamed `@Column(unique = true)` on `username` that was silently taking precedence over the named constraint in H2's generated DDL.
- `src/main/java/com/collegemanagement/student/StudentService.java` — CR-1 fix: `register()` now inspects the `DataIntegrityViolationException`'s cause chain for a Hibernate `ConstraintViolationException` whose constraint name matches `uk_students_username` before translating it to `UsernameTakenException`; any other constraint violation is now rethrown unmodified instead of being misreported.
- `src/test/java/com/collegemanagement/student/StudentTestFixtures.java` (new) — CR-2 fix: shared constants/builders for a valid registration request, used by all three test classes instead of each hardcoding its own.
- `src/test/java/com/collegemanagement/student/StudentServiceTest.java` — updated to use `StudentTestFixtures`; added `register_withUnrelatedConstraintViolation_doesNotMaskItAsUsernameTaken`, a new test proving the CR-1 fix actually discriminates by constraint name rather than coincidentally passing.
- `src/test/java/com/collegemanagement/student/StudentControllerIntegrationTest.java` — updated to use `StudentTestFixtures`.
- `src/test/java/com/collegemanagement/student/StudentConcurrencyTest.java` — updated to use `StudentTestFixtures`.

No other existing files were changed or deleted.

## Commands run, with exit codes and real results

- `mvn -version` / `java -version` — confirmed Maven 3.9.16, JDK 21 (Temurin) available. Project targets Java 17 bytecode (`pom.xml` `<java.version>17</java.version>`), which JDK 21 compiles without issue.
- `mvn -q -DskipTests compile` — **exit code 0**, no compiler errors or warnings printed.
- `git status --short` — confirmed only `pom.xml`, `src/`, and `docs/stories/CM-2/` are new from this work; no unrelated files touched, no secrets in the diff.
- `mvn -q test` (batch 1/2, before CR-1/CR-2 fixes) — exit code 0, 16/16 passed.
- `mvn -q test` (after the CR-1/CR-2 fix, first attempt) — **exit code 1**: the fix initially broke 2 tests. `StudentServiceTest.register_withRaceOnInsert_translatesToUsernameTakenException` failed because the mocked `DataIntegrityViolationException` had no cause chain to inspect, and `StudentConcurrencyTest` errored because H2's actual generated constraint name wasn't being matched — traced to the redundant `@Column(unique = true)` creating an unnamed constraint that won over the named one. Fixed both (see Files changed above) and reran.
- `mvn -q test` (final, after fixes) — **exit code 0**. Surefire reports:
  - `StudentServiceTest`: Tests run: 9, Failures: 0, Errors: 0, Skipped: 0
  - `StudentControllerIntegrationTest`: Tests run: 7, Failures: 0, Errors: 0, Skipped: 0
  - `StudentConcurrencyTest`: Tests run: 1, Failures: 0, Errors: 0, Skipped: 0
  - **Total: 17 tests run, 0 failures, 0 errors, 0 skipped.**
  - Note: the console log shows one Hibernate `ERROR`-level log line ("Unique index or primary key violation... UK_STUDENTS_USERNAME_INDEX_9") during `StudentConcurrencyTest` — this is Hibernate logging the expected constraint violation from the losing thread, which the service layer catches and translates to `UsernameTakenException`; it is not a test failure. The index name now visibly includes `UK_STUDENTS_USERNAME`, confirming the named constraint took effect.

## Deviations from the plan, and who approved them

T1–T13 were implemented exactly as specified in `impl-plan.md` and `architecture.md`. Beyond the plan, the user approved one additional fix scope after Stage 6 Code Review: CR-1 (narrow the `DataIntegrityViolationException` handling to the username constraint by name) and CR-2 (deduplicate test fixtures), both applied and re-verified above.

## Open blockers

None. All tasks T1–T13 are complete, the Stage 6 fix scope (CR-1, CR-2) is applied, and all 17 tests pass.
