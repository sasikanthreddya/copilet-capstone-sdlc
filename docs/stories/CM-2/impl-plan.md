# CM-2 Implementation Plan: StudentAPIRegistration

## Context

Jira key: CM-2. Sources: `requirements.md` (approved), `architecture.md` (approved, post-review), `design-review.md` (approved). No existing code — this plan scaffolds the whole Spring Boot project plus the registration feature.

## Tasks

| Task | Priority | Size | Description | Files | FR/NFR | Depends on | Acceptance check | Tests | Status |
|---|---|---|---|---|---|---|---|---|---|
| T1 | P0 | S | Scaffold Maven/Spring Boot 3 project (Web, Data JPA, Validation, H2 test scope, PostgreSQL driver) | `pom.xml`, `src/main/java/com/collegemanagement/CollegeManagementApplication.java`, `src/main/resources/application.yml` | — (foundation) | none | App builds and starts | None (infra) | Not Started |
| T2 | P0 | S | `Student` JPA entity per data model (lengths, unique constraint, not-null) | `src/main/java/com/collegemanagement/student/Student.java` | FR-5, FR-9 | T1 | Entity maps to `students` table with correct constraints | Covered by T10/T11 | Not Started |
| T3 | P0 | S | `StudentRepository` (Spring Data JPA) with `existsByUsername` | `src/main/java/com/collegemanagement/student/StudentRepository.java` | FR-5, NFR-3 | T2 | Repository compiles, query method works | Covered by T10/T11 | Not Started |
| T4 | P0 | S | Request/response DTOs (`StudentRegistrationRequest`, `StudentRegistrationResponse`) with `@NotBlank` field validation | `src/main/java/com/collegemanagement/student/dto/StudentRegistrationRequest.java`, `.../StudentRegistrationResponse.java` | FR-1, FR-2, FR-9 | T1 | Missing fields trigger bean validation | Covered by T11 | Not Started |
| T5 | P0 | M | Password rule validation (8–64 chars, upper/lower/digit) + match check | `src/main/java/com/collegemanagement/student/StudentService.java` (validation methods) | FR-3, FR-4 | T4 | AC-3, AC-4, AC-5 pass | T10 | Not Started |
| T6 | P0 | S | `ApiErrorResponse` DTO + exceptions (`ValidationException` with code enum, `UsernameTakenException`) | `src/main/java/com/collegemanagement/common/ApiErrorResponse.java`, `src/main/java/com/collegemanagement/student/exception/*.java` | NFR-2 | T1 | Error codes match DR-3 (`MISSING_FIELD`, `PASSWORD_MISMATCH`, `PASSWORD_POLICY_VIOLATION`, `USERNAME_TAKEN`) | Covered by T11 | Not Started |
| T7 | P0 | M | `StudentService.register()`: validate → uniqueness pre-check → BCrypt hash → save → map to response | `src/main/java/com/collegemanagement/student/StudentService.java` | FR-1–FR-9, NFR-1, NFR-3 | T2, T3, T4, T5, T6 | AC-1–AC-7 pass | T10 | Not Started |
| T8 | P0 | S | `StudentController` — `POST /api/students/register` | `src/main/java/com/collegemanagement/student/StudentController.java` | FR-1, FR-6, FR-7, FR-8 | T7 | Endpoint returns 201/400/409 as designed | T11 | Not Started |
| T9 | P0 | S | `GlobalExceptionHandler` (`@ControllerAdvice`) mapping validation/bean-validation/conflict exceptions to the error contract | `src/main/java/com/collegemanagement/common/GlobalExceptionHandler.java` | NFR-2 | T6, T8 | All error paths return the correct `code`/`message`/status | T11 | Not Started |
| T10 | P0 | M | Unit tests: password rule, mismatch, hashing, uniqueness pre-check (mocked repository) | `src/test/java/com/collegemanagement/student/StudentServiceTest.java` | FR-3, FR-4, NFR-1 | T7 | All unit tests pass | Self | Not Started |
| T11 | P0 | M | Integration tests: full `POST /api/students/register` flow against H2, covering AC-1–AC-7 | `src/test/java/com/collegemanagement/student/StudentControllerIntegrationTest.java` | FR-1–FR-9, AC-1–AC-7 | T8, T9 | All integration tests pass | Self | Not Started |
| T12 | P1 | M | Concurrency test: two simultaneous registrations with the same username → exactly one `201`, one `409` | `src/test/java/com/collegemanagement/student/StudentConcurrencyTest.java` | NFR-3, AC-6 | T9 | Test demonstrates DB-constraint race safety | Self | Not Started |
| T13 | P0 | S | Apply "Proposed changes to the architecture overview" to `docs/architecture-overview.md` | `docs/architecture-overview.md` | — | T9 | Overview reflects tech stack, services, API, data model, cross-cutting concerns, component diagram | None | Not Started |

## Dependency order

T1 → T2, T4, T6 (parallel) → T3, T5 → T7 → T8 → T9 → T10, T11 (parallel) → T12 → T13

## Blocked tasks

None currently. All tasks have a real, satisfiable dependency chain.

## Dependency graph

```mermaid
graph TD
    T1 --> T2
    T1 --> T4
    T1 --> T6
    T2 --> T3
    T4 --> T5
    T2 --> T7
    T3 --> T7
    T4 --> T7
    T5 --> T7
    T6 --> T7
    T7 --> T8
    T6 --> T9
    T8 --> T9
    T7 --> T10
    T8 --> T11
    T9 --> T11
    T9 --> T12
    T9 --> T13
```

## Testing strategy

- **Unit:** `StudentServiceTest` — password policy, mismatch detection, hashing, uniqueness pre-check logic in isolation (mocked repository).
- **Integration:** `StudentControllerIntegrationTest` — full HTTP flow against an H2 in-memory DB, one test per acceptance criterion (AC-1–AC-7).
- **Edge case / concurrency:** `StudentConcurrencyTest` — two threads racing to register the same username, verifying the DB unique constraint (not just the service pre-check) produces exactly one success.

## Traceability

| Requirement | Task IDs |
|---|---|
| FR-1 | T4, T7, T8 |
| FR-2 | T4, T7 |
| FR-3 | T5, T7 |
| FR-4 | T5, T7 |
| FR-5 | T2, T3, T7 |
| FR-6 | T7, T8 |
| FR-7 | T7, T8, T9 |
| FR-8 | T3, T7, T9 |
| FR-9 | T2, T4, T7 |
| NFR-1 | T7, T10 |
| NFR-2 | T6, T9 |
| NFR-3 | T2, T3, T7, T12 |

## Risks and assumptions

- **Assumption:** no existing build/CI config — T1 creates the Maven project from scratch.
- **Assumption:** schema managed via Hibernate (`ddl-auto`) rather than a migration tool (e.g. Flyway) — reasonable for the first story, but worth a future story if the team wants versioned migrations. Not Found whether a migration tool is actually wanted long-term.
- **Open item (not a task, needs separate authorization):** `.github/agents/SDLCWorkflowConfig.json`'s `testCommands` is empty, and the README suggests populating it once the stack is settled. That file is under the configured `protectedPaths` (`.github/agents`), so it cannot be edited as part of this ticket's work — it needs a separate workflow-customization request, outside CM-2. Until then, Stage 7 (Verification) will report test commands as `Not Found` and run tests directly instead (e.g. `mvn test`).

## Approval status

**Approved on 2026-12-15.** Approved batch for Stage 5: T1–T9.
