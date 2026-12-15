# CollegeManagement — Architecture Overview

**Status: Initial version, established by CM-2 (StudentAPIRegistration).**

This file is the single shared description of the whole CollegeManagement app:
tech stack, frontend, backend services, existing REST APIs, data model,
cross-cutting concerns and a component diagram.

## Tech stack

- **Language/runtime:** Java 17
- **Framework:** Spring Boot 3 (Spring Web, Spring Data JPA, Spring Validation)
- **Database:** PostgreSQL in production; H2 in-memory for tests
- **Build:** Maven
- **Password hashing:** BCrypt (`spring-security-crypto`)
- **API style:** REST/JSON, synchronous HTTP

## Services

- **`StudentController`** — REST controller for student registration.
- **`StudentService`** — validation, uniqueness enforcement, password hashing for student registration.
- **`StudentRepository`** — Spring Data JPA repository over the `Student` entity.
- **`GlobalExceptionHandler`** — maps validation and conflict exceptions to the standard error format.

## Existing REST APIs

### `POST /api/students/register`

- Request body: `{ "firstName": string, "lastName": string, "username": string, "password": string, "confirmPassword": string }`
- Success response: `201 Created` — `{ "id": number, "username": string }` (never includes password fields)
- Errors:
  - `400 Bad Request` — `{ "code": "<code>", "message": "<detail>" }`, with `code` one of:
    - `MISSING_FIELD` — a required field was not provided
    - `PASSWORD_MISMATCH` — `password` and `confirmPassword` differ
    - `PASSWORD_POLICY_VIOLATION` — password fails the 8–64/upper/lower/digit rule
  - `409 Conflict` — `{ "code": "USERNAME_TAKEN", "message": "Username already registered" }`

## Data model

### `students`

| Column | Type | Constraint |
|---|---|---|
| `id` | bigint | PK, auto-increment |
| `first_name` | varchar(100) | not null |
| `last_name` | varchar(100) | not null |
| `username` | varchar(64) | **unique** (case-sensitive), not null |
| `password_hash` | varchar | not null (BCrypt hash, never the raw password) |
| `created_at` | timestamp | not null, default now |

## Cross-cutting concerns

- **Error format:** every error response is `{ "code": string, "message": string }`, with HTTP status matching the error's category (`400` validation, `409` conflict).
- **Password hashing policy:** passwords are hashed with BCrypt before persistence and are never logged, stored in plaintext, or returned in any response.
- **Username uniqueness:** case-sensitive, enforced both at the service layer (pre-check) and the database layer (unique constraint on `students.username`), so concurrent registrations cannot create duplicates.

## Component diagram

```mermaid
graph LR
    Client --> StudentController
    StudentController --> StudentService
    StudentService --> StudentRepository
    StudentRepository --> PostgreSQL[(PostgreSQL)]
```
