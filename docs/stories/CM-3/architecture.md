# CM-3 Architecture: StudentAPILogin

## Context and goals

CM-3 adds credential validation and login authentication to the existing CollegeManagement student application. The change reuses the Spring Boot REST stack, `StudentController`, `StudentService`, `StudentRepository`, `Student` entity, BCrypt `PasswordEncoder`, `GlobalExceptionHandler`, `ApiErrorResponse`, and `ErrorCode`.

- FR-1–FR-3: accept `POST /api/students/login`, validate required fields, trim username whitespace only, and leave the password unchanged.
- FR-4–FR-5: return the exact success response or the identical invalid-credentials response.
- FR-6–FR-7: use the trimmed username for lookup and verify the unchanged submitted password against BCrypt storage.
- FR-8–FR-9: issue no session/token and never expose a password or password hash.
- NFR-1: retain the overview's `{ "code": string, "message": string }` error shape.
- NFR-2: make unknown-user and wrong-password outcomes identical.
- NFR-3: verify against the stored BCrypt hash and preserve plaintext-protection behavior.

## Components touched

### Existing frontend and backend components

The overview does not identify a frontend component. No frontend change is specified.

- **`StudentController`** — add the `POST /api/students/login` handler. It will bind the login request, delegate validation and authentication to `StudentService`, and return `ResponseEntity` responses.
- **`StudentService`** — add login validation and authentication behavior. It trims only the username, leaves the password unchanged, looks up the student, and verifies the password with the existing BCrypt `PasswordEncoder`.
- **`StudentRepository`** — add lookup of a student by username for login. It remains a Spring Data JPA repository over `Student`.
- **`GlobalExceptionHandler`** — map login missing-field and invalid-credential failures to the existing `ApiErrorResponse` JSON shape.
- **`ApiErrorResponse`** — reused unchanged for login errors.
- **`ErrorCode`** — add `INVALID_CREDENTIALS`; retain `MISSING_FIELD`.
- **`PasswordEncoderConfig`** — reused unchanged; the existing BCrypt `PasswordEncoder` bean is used for verification.
- **`Student`** — reused unchanged. Login reads `username` and `passwordHash`; no plaintext password field exists.
- **PostgreSQL/H2** — reused as the data store; no schema change is proposed.

### New components

- **NEW `StudentLoginRequest`** — DTO containing `username` and `password`. It retains the submitted password exactly and applies only required-field rules.
- **NEW `StudentLoginResponse`** — success DTO containing `username` and `message`.
- **NEW `InvalidCredentialsException`** — service-level typed exception mapping unknown users and wrong passwords to the exact HTTP 401 invalid-credentials body.

No new service or authentication subsystem is needed. The existing `StudentService`, `StudentRepository`, and BCrypt `PasswordEncoder` satisfy the story without adding sessions or tokens.

## APIs added or changed

### NEW `POST /api/students/login`

**Request body**

```json
{
  "username": "string",
  "password": "string"
}
```

**Success — `200 OK`**

The body is exactly:

```json
{"username":"<stored-student-username>","message":"Login successful"}
```

`<stored-student-username>` is the authenticated student's stored `Student.username`. It is not merely the trimmed request username.

**Missing/blank field — `400 Bad Request`**

Username:

```json
{"code":"MISSING_FIELD","message":"username is required"}
```

Password:

```json
{"code":"MISSING_FIELD","message":"password is required"}
```

Validation rules:

- Trim leading/trailing whitespace only from `username`.
- A missing username or one empty after trimming is a missing field.
- Never trim or alter `password`.
- Precedence if both fields are missing is **Not Found**.

**Invalid credentials — `401 Unauthorized`**

Unknown username and wrong password use exactly:

```json
{"code":"INVALID_CREDENTIALS","message":"Invalid username or password"}
```

**Unspecified behavior**

- Malformed JSON behavior is **Not Found**.
- Backend failure behavior is **Not Found**.
- Login does not issue or return a session, JWT, cookie, or other token.

### Reused APIs

- `POST /api/students/register` remains unchanged.

## Data changes

**None.**

- No table, column, constraint, or migration is added or changed.
- Authentication reads `students.username` and `students.password_hash`.
- The lookup preserves the existing case-sensitive username behavior described in the architecture overview.
- Passwords remain BCrypt hashes in `password_hash`; no plaintext login value is persisted.

## Sequence diagram

```mermaid
sequenceDiagram
    actor Client
    participant StudentController
    participant StudentService
    participant StudentRepository
    participant Student
    participant PasswordEncoder

    Client->>StudentController: POST /api/students/login
    StudentController->>StudentService: login(StudentLoginRequest)

    alt username missing or blank after trim
        StudentService-->>StudentController: MISSING_FIELD username
        StudentController-->>Client: 400 {code, message}
    else password missing or blank
        StudentService-->>StudentController: MISSING_FIELD password
        StudentController-->>Client: 400 {code, message}
    else fields present
        StudentService->>StudentService: trim(username only)
        StudentService->>StudentRepository: find by trimmed username
        StudentRepository->>Student: query students
        Student-->>StudentRepository: Student or no result

        alt unknown username
            StudentRepository-->>StudentService: no Student
            StudentService-->>StudentController: InvalidCredentialsException
            StudentController-->>Client: 401 identical invalid-credentials body
        else student found
            StudentRepository-->>StudentService: Student/passwordHash
            StudentService->>PasswordEncoder: matches(unmodified password, passwordHash)
            PasswordEncoder-->>StudentService: false
            alt wrong password
                StudentService-->>StudentController: InvalidCredentialsException
                StudentController-->>Client: 401 identical invalid-credentials body
            else password matches
                StudentService-->>StudentController: authenticated Student
                StudentController-->>Client: 200 with authenticated Student.username
            end
        end
    end
```

## Security and error handling

- **Username validation:** missing or `null` username and username empty after trimming return `400 MISSING_FIELD` with `username is required`. Only leading/trailing whitespace is removed.
- **Password validation:** missing or blank password returns `400 MISSING_FIELD` with `password is required`. The password is never trimmed or normalized.
- **Credential lookup:** use the trimmed username and existing case-sensitive database username value.
- **Password verification:** pass the submitted password unchanged and the stored BCrypt hash to `PasswordEncoder.matches(...)`. A mismatch and unknown username return the same `INVALID_CREDENTIALS` result.
- **Success username:** source `username` from the authenticated `Student` entity returned by lookup, using `Student.getUsername()`/the stored `Student.username`, not the request input or only its trimmed value.
- **Response secrecy:** success/error DTOs expose only username/message or code/message. Password and `passwordHash` are not serialized or logged.
- **No authentication state:** no session, JWT, cookie, or token is created or returned.
- **Existing error format:** `GlobalExceptionHandler` returns `ApiErrorResponse` with `{"code":"...","message":"..."}`.
- **Malformed JSON:** behavior is **Not Found** and must not be inferred from framework defaults.
- **Both fields missing:** field precedence is **Not Found**.
- **Backend failures:** behavior is **Not Found**; no response contract is added without an approved requirement.

## Risks, trade-offs and assumptions

| Item | Classification | Assessment |
|---|---|---|
| Repository lookup and BCrypt timing can differ for unknown usernames versus known usernames, potentially increasing timing-based username enumeration risk | **Accepted/deferred risk** | The confirmed contract requires identical HTTP status and body for unknown usernames and wrong passwords. Timing equalization and dummy-hash verification are **not required** by this story. |
| Success response username | Existing fact | The success `<username>` value comes from the authenticated student's stored `Student.username`, not the trimmed request username. |
| Precedence when both fields are missing | **Not Found** | The design does not claim a precedence rule. |
| Malformed JSON behavior | **Not Found** | No custom malformed-JSON contract is proposed. |
| Backend failure behavior | **Not Found** | No status/body mapping is proposed beyond confirmed login failures. |
| Case sensitivity of username lookup | Existing fact | Reuse the overview's case-sensitive `students.username` behavior. |
| BCrypt dependency | Existing fact | Reuse `PasswordEncoderConfig` and `PasswordEncoder.matches(...)`; no plaintext comparison or password storage change. |
| Plaintext password exposure | Risk | The implementation must ensure request DTO values and BCrypt operations never enter logs or response DTOs. |

## FR/NFR traceability

| Requirement | Architecture coverage | API/component |
|---|---|---|
| FR-1 | Add login endpoint and request DTO | `StudentController`, `StudentLoginRequest`, `POST /api/students/login` |
| FR-2 | Trim username only; missing/trim-empty returns exact 400 | `StudentLoginRequest`, `StudentService`, `GlobalExceptionHandler` |
| FR-3 | Missing/blank password returns exact 400; password is not trimmed or normalized | `StudentLoginRequest`, `StudentService`, `GlobalExceptionHandler` |
| FR-4 | Successful authentication returns exact 200 body with the stored `Student.username` | `StudentService`, `StudentLoginResponse`, `StudentController` |
| FR-5 | Unknown user and wrong password share exact 401 body | `StudentRepository`, `PasswordEncoder`, `InvalidCredentialsException`, `GlobalExceptionHandler` |
| FR-6 | Lookup uses username after leading/trailing trimming | `StudentService`, `StudentRepository` |
| FR-7 | BCrypt verification receives submitted password unchanged | `StudentService`, `PasswordEncoderConfig` |
| FR-8 | No session or token component/field is added | `StudentController`, `StudentLoginResponse` |
| FR-9 | Login success and error DTOs exclude password and hash | `StudentLoginResponse`, `ApiErrorResponse`, `StudentController` |
| NFR-1 | Reuse `{code,message}` errors and exact login codes/messages | `ApiErrorResponse`, `GlobalExceptionHandler`, `ErrorCode` |
| NFR-2 | Unknown and wrong-password branches converge on identical response | `StudentService`, `InvalidCredentialsException`, `GlobalExceptionHandler` |
| NFR-3 | Verify plaintext submitted password against stored BCrypt hash without logging or persisting plaintext | `PasswordEncoder`, `Student.passwordHash`, `StudentService` |

## Proposed changes to the architecture overview

- **Services:** extend `StudentController` with `POST /api/students/login`; extend `StudentService` with login validation and BCrypt credential verification; extend `StudentRepository` with username lookup.
- **Existing REST APIs:** add `POST /api/students/login` with the exact request, success, missing-field, and invalid-credentials contracts documented above.
- **Data model:** no change. Login reads the existing `students.username` and `students.password_hash` columns.
- **Cross-cutting concerns:** add `INVALID_CREDENTIALS` to the standard error-code set and document that unknown users and wrong passwords intentionally share the same 401 response.
- **Component diagram:** add `StudentController -> StudentService -> StudentRepository -> PostgreSQL` and a `StudentService -> PasswordEncoder` edge for login verification; no session or token component is added.
- **Password handling:** record that `PasswordEncoder.matches(...)` verifies the submitted password unchanged against the stored BCrypt hash.

The overview file itself is not modified by this story.

## Approval status

**Approved** for Stage 2 by the user's exact approval text: `apprvoed`.
