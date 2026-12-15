# CM-3 Implementation Plan: StudentAPILogin

## Context

- **Jira key:** CM-3
- **Story:** StudentAPILogin
- **Status:** Finalized; Stage 4 implementation plan approved by the user.
- **Requirements source:** `docs/stories/CM-3/requirements.md`
- **Architecture source:** `docs/stories/CM-3/architecture.md`
- **Design-review source:** `docs/stories/CM-3/design-review.md`
- **Shared overview:** `docs/architecture-overview.md`
- **Repository:** Java 17, Spring Boot 3, Spring Data JPA, Spring Validation, `spring-security-crypto`, PostgreSQL in production, H2 for tests, Maven.

The implementation adds `POST /api/students/login` to the existing student components. It makes no schema or migration change, creates no session or token, and does not change `POST /api/students/register`.

## Approved contracts

### Request

```json
{"username":"string","password":"string"}
```

### Success

```http
200 OK
```

```json
{"username":"<stored-student-username>","message":"Login successful"}
```

`<stored-student-username>` must be read from the authenticated `Student` entity (`Student.getUsername()` / `Student.username`), not reconstructed from or substituted by the request or its trimmed value.

### Missing field

Username:

```json
{"code":"MISSING_FIELD","message":"username is required"}
```

Password:

```json
{"code":"MISSING_FIELD","message":"password is required"}
```

Trim only leading and trailing whitespace from `username`. If the trimmed username is empty, return the username error. Never trim or normalize `password`.

### Invalid credentials

```http
401 Unauthorized
```

```json
{"code":"INVALID_CREDENTIALS","message":"Invalid username or password"}
```

Unknown username and wrong password use this exact response. The plan deliberately does not add dummy-hash verification or timing normalization: the timing difference is an accepted/deferred risk.

## Tasks

| Task | Priority | Size | Description | Files | FR/NFR | Depends on | Acceptance check | Tests | Status |
|---|---|---:|---|---|---|---|---|---|---|
| T1 | P0 | S | Add `StudentLoginRequest` and `StudentLoginResponse` DTOs. The request has `username` and `password` fields and required-field validation; setters and Jackson binding must not trim or normalize either value. The success response exposes only `username` and `message`. | `src/main/java/com/collegemanagement/student/dto/StudentLoginRequest.java` (NEW); `src/main/java/com/collegemanagement/student/dto/StudentLoginResponse.java` (NEW) | FR-1, FR-2, FR-3, FR-8, FR-9, NFR-1 | None | DTO binding accepts a username/password pair; missing or blank values are bean-validation failures; password text is retained unchanged; success DTO serialization has exactly `username` and `message` and no password/hash/session/token field. | Unit test DTO/JSON shape checks and HTTP missing-field integration cases. | Not Started |
| T2 | P0 | S | Add repository lookup for login using an exact student username lookup method. Preserve existing case-sensitive database behavior and do not alter the schema or registration repository behavior. | `src/main/java/com/collegemanagement/student/StudentRepository.java` | FR-5, FR-6, NFR-2 | None | `findByUsername(trimmedUsername)` is declared and used without creating, updating, or deleting student data. | Unit verify lookup receives the trimmed username; integration verify registered user and unknown user outcomes. | Not Started |
| T3 | P0 | S | Add `INVALID_CREDENTIALS` to `ErrorCode` and create `InvalidCredentialsException` for the service-level credential-failure branch. Preserve the existing `ApiErrorResponse` and error shape. | `src/main/java/com/collegemanagement/common/ErrorCode.java`; `src/main/java/com/collegemanagement/student/exception/InvalidCredentialsException.java` (NEW) | FR-5, FR-9, NFR-1, NFR-2 | None | Unknown username and wrong password throw the same typed exception; exception carries no username/password/hash and maps conceptually to the exact 401 body. | Unit test both service branches produce `InvalidCredentialsException`; no credential values are in exception payload or response. | Not Started |
| T4 | P0 | M | Implement `StudentService.login(...)`: validate username/password, trim username only, leave password unchanged, look up the student, verify with `PasswordEncoder.matches(submittedPassword, student.passwordHash)`, and return success from the authenticated `Student`. For unknown/wrong credentials throw `InvalidCredentialsException`. | `src/main/java/com/collegemanagement/student/StudentService.java` | FR-2, FR-3, FR-4, FR-5, FR-6, FR-7, FR-9, NFR-2, NFR-3 | T1, T2, T3 | Missing/trim-empty username and missing/blank password return field-specific 400 at the HTTP boundary; lookup receives `"  Ada  "` as `"Ada"`; password `"  Secret1  "` is passed unchanged to BCrypt; success username equals the stored `Student.username`; unknown and wrong-password branches converge on one 401 exception/result. No plaintext password or hash is logged or persisted by login. | Unit tests for success, stored-username source, username trim, password no trim, unknown, wrong password, and missing fields. | Not Started |
| T5 | P0 | S | Add `POST /api/students/login` to `StudentController` and delegate the bound `StudentLoginRequest` to `StudentService.login(...)`; return `200 OK` with `StudentLoginResponse`. | `src/main/java/com/collegemanagement/student/StudentController.java` | FR-1, FR-4, FR-8, FR-9 | T1, T4 | Controller has the exact route and no session/token/cookie output; success response is HTTP 200 and exact success JSON; registration endpoint remains unchanged. | Integration tests for route, success JSON, and absence of password/hash/session/token fields. | Not Started |
| T6 | P0 | S | Add exception handling for `InvalidCredentialsException` and exact login missing-field behavior in `GlobalExceptionHandler`. Missing-field handling must preserve the exact field-specific message; 401 handling must use `ApiErrorResponse(ErrorCode.INVALID_CREDENTIALS.name(), "Invalid username or password")`. | `src/main/java/com/collegemanagement/common/GlobalExceptionHandler.java` | FR-2, FR-3, FR-5, FR-9, NFR-1, NFR-2 | T3 | Missing username and password map to exact 400 bodies; unknown and wrong password map to the exact identical 401 body. Unknown cases such as malformed JSON and simultaneous missing-field precedence are not given custom behavior. | Integration tests for exact username/password 400 bodies and identical unknown/wrong 401 bodies. | Not Started |
| T7 | P0 | L | Implement unit and H2 integration coverage for the login behavior and full AC set. Use the real BCrypt bean for integration tests where practical; mock repository/encoder only for isolated service assertions. | `src/test/java/com/collegemanagement/student/StudentServiceTest.java`; `src/test/java/com/collegemanagement/student/StudentControllerIntegrationTest.java`; `src/test/java/com/collegemanagement/student/StudentTestFixtures.java` (as needed) | FR-1–FR-9, NFR-1–NFR-3, AC-1–AC-8 | T2, T4, T5, T6 | Tests cover exact statuses/bodies, stored username, username trimming, password preservation, unknown/wrong credentials, missing fields, no token/session/cookie fields, no password/hash fields, and BCrypt verification. No test asserts timing equality or calls a dummy hash because timing equalization is deferred. | Unit and integration commands in the Testing Strategy below; targeted and full Maven test runs. | Not Started |
| T8 | P0 | S | Run final consistency and Maven acceptance checks, verify that no data-model/schema/session/token change slipped into the implementation plan, and confirm the shared overview needs no edit. Do not edit `docs/architecture-overview.md`. | `pom.xml` only for existing dependencies; no schema/migration file; no shared overview edit | FR-8, FR-9, NFR-1–NFR-3, AC-7, AC-8 | T7 | Full Maven test suite passes; registration behavior remains green; login exact-contract tests pass; no `Set-Cookie`/authorization token appears and no password/password hash is serialized; repository diff contains no table/column/migration change and no overview edit. | `mvn test` and targeted login test commands below; acceptance evidence is real command output only. | Not Started |

## Dependency order

1. **T1** — create the login request/response contracts.
2. **T2** — add the student lookup method.
3. **T3** — add the 401 error type and code.
4. **T4** — implement login validation and BCrypt verification.
5. **T5** — expose the login controller route.
6. **T6** — map exact login failures to HTTP responses.
7. **T7** — implement unit and integration tests.
8. **T8** — run final consistency and acceptance verification.

T1–T3 have no task dependencies and may be prepared independently. T5 must follow T4 and T6 must follow T3; T7 is integration-gated by T4–T6.

## Blocked tasks

| Task | Blocked by | Why | Exact unblocking condition |
|---|---|---|---|
| T4 | T1, T2, T3 | The service needs the DTO, repository lookup, and credential exception contract. | T1, T2, and T3 are implemented and compile. |
| T5 | T4 | The controller delegates to the login service method. | T4 exposes `login(StudentLoginRequest)`. |
| T6 | T3 | `InvalidCredentialsException` must exist before its handler is added. | T3 is implemented and the exception is available to the advice. |
| T7 | T4, T5, T6 | Acceptance tests require a runnable endpoint and exact error mapping. | T4–T6 compile and expose the confirmed behavior. |
| T8 | T7 | Final acceptance verification requires the test suite. | T7 has been implemented and test commands can run. |

There are no open blockers. The simultaneously-missing-fields precedence, malformed JSON behavior, and backend-failure behavior remain **Not Found** and must not be invented.

## Dependency graph

```mermaid
flowchart LR
    T1["T1 Login DTOs"] --> T4["T4 Login service"]
    T2["T2 Username lookup"] --> T4
    T3["T3 Invalid credential contract"] --> T4
    T3 --> T6["T6 HTTP exception mapping"]
    T4 --> T5["T5 Login controller"]
    T4 --> T7["T7 Login tests"]
    T5 --> T7
    T6 --> T7
    T2 --> T7
    T7 --> T8["T8 Final acceptance checks"]
```

## Testing strategy

### Unit tests

Add isolated `StudentServiceTest` coverage:

- valid credentials return `StudentLoginResponse` with `Student.username`;
- repository lookup receives the username after `.trim()` and not the original whitespace;
- `PasswordEncoder.matches(...)` receives the submitted password exactly, including surrounding whitespace;
- unknown username throws `InvalidCredentialsException`;
- wrong password throws `InvalidCredentialsException`;
- missing/blank username and password are rejected with exact field names/messages;
- login never calls password encode or persistence for authentication;
- no success/error DTO can expose a password or password hash.

Mockito must verify behavior rather than create a fake hash: use mock encoder return values only for isolated logic. It must not introduce a dummy hash into the implementation.

### Integration tests

Extend `StudentControllerIntegrationTest` with H2 + MockMvc coverage:

- register a real student, then POST valid credentials and assert `200`, exact success JSON, and absence of `password`, `passwordHash`, `confirmPassword`, `token`, `session`, and `Set-Cookie`;
- submit leading/trailing username whitespace and assert the stored username in the success body;
- POST an unknown username and assert exact `401`/`INVALID_CREDENTIALS`;
- POST a wrong password and assert the exact same `401` status/body as the unknown case;
- POST missing/blank username and assert exact username `400`;
- POST missing/blank password and assert exact password `400`;
- submit a non-blank password with surrounding whitespace and verify it remains untrimmed (real BCrypt or service mock verification);
- assert every login response contains no secret fields.

The architecture does not define an edge-case test matrix; only confirmed AC cases and explicit **Not Found** boundaries are planned.

### Maven commands

Run from the repository root:

```bash
mvn test
```

Target the login unit tests:

```bash
mvn -Dtest=StudentServiceTest test
```

Target the login/controller integration tests:

```bash
mvn -Dtest=StudentControllerIntegrationTest test
```

Package after tests if a build artifact is needed for later stages:

```bash
mvn -DskipTests package
```

Use real output for T8. Do not report a pass until the command executes successfully.

## Traceability

| Requirement | Task IDs | Acceptance coverage |
|---|---|---|
| FR-1 | T1, T4, T5, T7, T8 | AC-1–AC-6 |
| FR-2 | T1, T4, T6, T7, T8 | AC-2, AC-5 |
| FR-3 | T1, T4, T6, T7, T8 | AC-6 |
| FR-4 | T4, T5, T7, T8 | AC-1, AC-2 |
| FR-5 | T3, T4, T6, T7, T8 | AC-3, AC-4 |
| FR-6 | T2, T4, T7, T8 | AC-2, AC-5 |
| FR-7 | T4, T7, T8 | AC-1, AC-4, AC-6 |
| FR-8 | T1, T5, T8 | AC-7 |
| FR-9 | T1, T3, T4, T6, T7, T8 | AC-8 |
| NFR-1 | T1, T3, T6, T7, T8 | AC-3, AC-4, AC-5, AC-6 |
| NFR-2 | T2, T3, T4, T6, T7, T8 | AC-3, AC-4 |
| NFR-3 | T4, T7, T8 | AC-1, AC-3, AC-4, AC-6 |

| Acceptance criterion | Task IDs |
|---|---|
| AC-1 | T4, T5, T7, T8 |
| AC-2 | T1, T2, T4, T5, T7, T8 |
| AC-3 | T3, T4, T6, T7, T8 |
| AC-4 | T3, T4, T6, T7, T8 |
| AC-5 | T1, T4, T6, T7, T8 |
| AC-6 | T1, T4, T6, T7, T8 |
| AC-7 | T1, T5, T8 |
| AC-8 | T1, T3, T4, T6, T7, T8 |

## Risks and assumptions

### Accepted/deferred risk

- **DR-2 username-enumeration timing:** repository lookup and BCrypt verification can take observably different amounts of time for unknown usernames and known usernames with wrong passwords. Timing equalization and dummy-hash verification are explicitly **not required**. Do not implement or test them.

### Existing facts

- `Student.username` is case-sensitive and unique in the existing model.
- Authentication reads `Student.username` and `Student.passwordHash`; no plaintext password field exists.
- The stored BCrypt hash comes from registration and is available in `students.password_hash`.
- The existing `PasswordEncoderConfig` provides BCrypt verification.
- No schema, migration, session, JWT, cookie, or token change is approved.
- `docs/architecture-overview.md` has no approved edit; T8 verifies no edit is needed.

### Unknown cases

- Malformed JSON behavior: **Not Found**.
- Precedence when both required fields are missing: **Not Found**.
- Backend failure status/body: **Not Found**.
- Additional token/session/cookie behavior: not applicable; login creates none.
- Plaintext password logging exposure: not specified as a response contract, but NFR-3 requires implementation review to ensure no logging or persistence; T7/T8 check secret response fields and source behavior.

## Approval status

**Approved on 2026-12-15.** User's exact approval text: `approved`.
