# CM-2 Architecture: StudentAPIRegistration

## Context and goals

First implemented story for CollegeManagement. Establishes the initial tech stack and the `Student` registration capability (FR-1–FR-9, NFR-1–NFR-3) via `POST /api/students/register`.

## Proposed tech stack (NEW — nothing existed before)

- **Language/runtime:** Java 17
- **Framework:** Spring Boot 3 (Spring Web, Spring Data JPA, Spring Validation)
- **Database:** PostgreSQL in production; H2 in-memory for tests
- **Build:** Maven
- **Password hashing:** BCrypt (`spring-security-crypto`) — not an explicit FR, but required to satisfy NFR-1 (credentials never stored or returned in plaintext).
- **API style:** REST/JSON, synchronous HTTP

## Components touched

- **`StudentController`** (NEW) — handles `POST /api/students/register`.
- **`StudentService`** (NEW) — validation orchestration, uniqueness check, password hashing.
- **`StudentRepository`** (NEW) — Spring Data JPA repository over `Student` entity.
- **`Student` entity** (NEW) — maps to `students` table.
- **Global exception handler** (NEW) — translates validation/conflict errors to the standard error body below.

## APIs added or changed

**`POST /api/students/register`** — NEW

- Request body: `{ "firstName": string, "lastName": string, "username": string, "password": string, "confirmPassword": string }`
- Success response: `201 Created` — `{ "id": number, "username": string }` (no password fields, per FR-9/NFR-1)
- Errors:
  - `400 Bad Request` — `{ "code": "<specific code>", "message": "<field/rule that failed>" }` (FR-2–FR-4, FR-7), with `code` one of:
    - `MISSING_FIELD` — a required field was not provided
    - `PASSWORD_MISMATCH` — `password` and `confirmPassword` differ
    - `PASSWORD_POLICY_VIOLATION` — password fails the 8–64/upper/lower/digit rule
  - `409 Conflict` — `{ "code": "USERNAME_TAKEN", "message": "Username already registered" }` (FR-5, FR-8)

## Data changes

New table `students`:

| Column | Type | Constraint |
|---|---|---|
| `id` | bigint | PK, auto-increment |
| `first_name` | varchar(100) | not null |
| `last_name` | varchar(100) | not null |
| `username` | varchar(64) | **unique** (case-sensitive), not null |
| `password_hash` | varchar | not null (BCrypt hash, never the raw password) |
| `created_at` | timestamp | not null, default now |

The DB-level unique constraint on `username` is the source of truth for NFR-3 (concurrent-registration safety); the service layer does a pre-check for a fast `400`-style response path but the constraint is what prevents a real race from creating duplicates.

## Sequence diagram

```mermaid
sequenceDiagram
    participant Client
    participant StudentController
    participant StudentService
    participant StudentRepository
    participant DB

    Client->>StudentController: POST /api/students/register
    StudentController->>StudentService: register(request)
    StudentService->>StudentService: validate fields, password rule, match
    alt validation fails
        StudentService-->>StudentController: ValidationException
        StudentController-->>Client: 400 Bad Request
    else validation passes
        StudentService->>StudentRepository: existsByUsername(username)
        alt username taken
            StudentRepository-->>StudentService: true
            StudentService-->>StudentController: UsernameTakenException
            StudentController-->>Client: 409 Conflict
        else username available
            StudentService->>StudentService: hash password (BCrypt)
            StudentService->>StudentRepository: save(student)
            StudentRepository->>DB: INSERT (unique constraint enforced)
            alt DB unique constraint violation (race)
                DB-->>StudentRepository: constraint violation
                StudentRepository-->>StudentService: DataIntegrityViolationException
                StudentService-->>StudentController: UsernameTakenException
                StudentController-->>Client: 409 Conflict
            else insert succeeds
                DB-->>StudentRepository: student row
                StudentRepository-->>StudentService: Student
                StudentService-->>StudentController: StudentDto
                StudentController-->>Client: 201 Created {id, username}
            end
        end
    end
```

## Security and error handling

- Password and confirmPassword never logged, never returned in any response.
- Password hashed with BCrypt before persistence; raw password discarded after hashing.
- All validation failures return `400` with a specific `code`/`message`, never exposing the password value.
- Duplicate-username race is closed at the DB layer (unique constraint), not just the service pre-check.

## Risks, trade-offs and assumptions

- **Decision (confirmed in Design Review, DR-1):** username uniqueness is case-sensitive (exact string match).
- **Risk (accepted for now):** no rate-limiting/throttling on the endpoint — out of scope for this story.
- **Trade-off:** choosing Spring Boot/PostgreSQL as the whole app's foundational stack now, since nothing existed before — this shapes every future story.

## FR/NFR coverage

| Requirement | Component/API |
|---|---|
| FR-1–FR-3, FR-7 | `StudentController`, `StudentService` |
| FR-4 | `StudentService` (password rule validation) |
| FR-5, FR-8 | `StudentService`, `students.username` unique constraint |
| FR-6, FR-9 | `StudentController` response mapping |
| NFR-1 | BCrypt hashing, response DTO excludes password |
| NFR-2 | Per-constraint error `code`/`message` scheme (`MISSING_FIELD`, `PASSWORD_MISMATCH`, `PASSWORD_POLICY_VIOLATION`, `USERNAME_TAKEN`) |
| NFR-3 | DB unique constraint (not just service-level check) |

## Proposed changes to the architecture overview

Since the overview is currently empty, this populates it fully:

- **Tech stack:** Java 17, Spring Boot 3 (Web, Data JPA, Validation), PostgreSQL (prod) / H2 (test), Maven, BCrypt password hashing.
- **Services:** `StudentService`, `StudentController`, `StudentRepository`.
- **Existing REST APIs:** `POST /api/students/register`.
- **Data model:** `students` table (see Data changes above).
- **Cross-cutting concerns:** standard error format `{code, message}` with per-constraint codes (`MISSING_FIELD`, `PASSWORD_MISMATCH`, `PASSWORD_POLICY_VIOLATION`, `USERNAME_TAKEN`); password hashing policy (BCrypt, never stored/returned in plaintext); username uniqueness is case-sensitive.
- **Component diagram:** Client → `StudentController` → `StudentService` → `StudentRepository` → PostgreSQL.

## Approval status

**Approved on 2026-12-15.**
