# CM-2 Requirements: StudentAPIRegistration

## Story summary

- **Jira key:** CM-2
- **Title:** StudentAPIRegistration
- **Link:** https://sasikanthreddy215.atlassian.net/browse/CM-2
- **Epic:** CM-1 - Students
- **Source reviewed:** Jira issue summary and parent epic; Jira description, comments, and linked issues were Not Found.

## Confirmed facts

- The registration operation is `POST /api/students/register`.
- Required request fields are `firstName`, `lastName`, `username`, `password`, and `confirmPassword`.
- `username` is the unique registration identifier across students.
- A valid password is 8–64 characters and contains at least one uppercase letter, one lowercase letter, and one digit.
- Success returns `201 Created`; validation and mismatch errors return `400 Bad Request`; duplicate username returns `409 Conflict`.
- Password and confirm-password values shall not be returned in the response.

## Business goal

Allow a student to register through an API so the new account can later authenticate with the username and password.

## Scope

### In scope

- Register a student through `POST /api/students/register`.
- Validate the registration request fields and password confirmation.
- Enforce username uniqueness.
- Return registration success or a validation/conflict error.

### Out of scope

- Login behavior for CM-3.
- Email verification.
- Student profile management beyond registration.

## Functional requirements

- **FR-1:** The system shall accept a registration request with `firstName`, `lastName`, `username`, `password`, and `confirmPassword`.
- **FR-2:** The system shall require every registration field to be provided.
- **FR-3:** The system shall ensure `password` and `confirmPassword` match.
- **FR-4:** The system shall require passwords to be 8–64 characters and contain at least one uppercase letter, one lowercase letter, and one digit.
- **FR-5:** The system shall enforce that `username` is unique across students.
- **FR-6:** The system shall return `201 Created` with the new student's `username` and may include an internal id.
- **FR-7:** The system shall return `400 Bad Request` for missing required fields or password mismatch.
- **FR-8:** The system shall return `409 Conflict` when the username is already taken.
- **FR-9:** The successful response shall not include `password` or `confirmPassword`.

## Non-functional requirements

- **NFR-1:** Registration credentials shall not be returned in API responses.
- **NFR-2:** Validation responses shall clearly identify the failed registration constraint without exposing passwords.
- **NFR-3:** Username uniqueness shall be enforced across concurrent registration attempts.

## Acceptance criteria

- **AC-1:** **Given** a registration request with all required fields, **when** the password is valid and the username is available, **then** the system returns `201 Created` with the username and no password fields.
- **AC-2:** **Given** one or more missing required fields, **when** the student submits the registration request, **then** the system returns `400 Bad Request` and identifies the missing field constraint.
- **AC-3:** **Given** a password and confirm-password value that differ, **when** the student submits the request, **then** the system returns `400 Bad Request`.
- **AC-4:** **Given** a password shorter than 8 characters or longer than 64 characters, **when** the student submits the request, **then** the system returns `400 Bad Request`.
- **AC-5:** **Given** a password without an uppercase letter, lowercase letter, or digit, **when** the student submits the request, **then** the system returns `400 Bad Request`.
- **AC-6:** **Given** a username already used by a registered student, **when** another student registers with that username, **then** the system returns `409 Conflict`.
- **AC-7:** **Given** successful registration, **when** the response is returned, **then** it contains the username and may contain an internal id but never `password` or `confirmPassword`.

## Business and validation rules

- Username is the unique login identifier for the planned CM-3 login flow.
- A password is valid only when it is 8–64 characters and contains at least one uppercase letter, one lowercase letter, and one digit.
- `password` and `confirmPassword` must exactly match.
- All five request fields are required.
- `username` uniqueness applies across students.

## Error scenarios and edge cases

- Missing `firstName`, `lastName`, `username`, `password`, or `confirmPassword`.
- Password and confirm-password mismatch.
- Password below 8 characters or above 64 characters.
- Password missing uppercase, lowercase, or digit characters.
- Duplicate username.
- Concurrent registrations using the same username.

## Dependencies and constraints

- **Dependency:** CM-3 Login uses `username` and `password` to authenticate the student.
- **Constraint:** The API is `POST /api/students/register`.
- **Constraint:** Password and confirm-password values shall not be echoed in responses.
- **Not Found:** Persistence technology and storage-level uniqueness mechanism.

## Assumptions

- A `201 Created` response may include a system-generated internal id in addition to the username.
- Username matching and uniqueness behavior, including case sensitivity, is Not Found.

## Open questions

- What is the exact behavior for whitespace in required text fields?
- Is username uniqueness case-sensitive or case-insensitive?
- What field name should contain or represent the internal student id if one is included?

## Clarifications

- **Q-1:** What HTTP operation and endpoint should be used?
  - **Answer:** `POST /api/students/register`.
- **Q-2:** What request fields are required?
  - **Answer:** `firstName`, `lastName`, `username`, `password`, and `confirmPassword`.
- **Q-3:** What password rule should apply?
  - **Answer:** 8–64 characters with uppercase, lowercase, and digit characters.
- **Q-4:** What identifier is unique across students?
  - **Answer:** `username`; `studentId` is not the unique registration identifier.
- **Q-5:** What response and error behavior should apply?
  - **Answer:** `201 Created` on success; `400 Bad Request` for validation and mismatch errors; `409 Conflict` for duplicate username; password fields shall not be returned.

## Traceability

| Requirement | Acceptance criteria |
|---|---|
| FR-1 | AC-1, AC-2, AC-7 |
| FR-2 | AC-2 |
| FR-3 | AC-3 |
| FR-4 | AC-4, AC-5 |
| FR-5 | AC-6 |
| FR-6 | AC-1, AC-7 |
| FR-7 | AC-2, AC-3, AC-4, AC-5 |
| FR-8 | AC-6 |
| FR-9 | AC-1, AC-7 |
| NFR-1 | AC-1, AC-7 |
| NFR-2 | AC-2, AC-3, AC-4, AC-5, AC-6 |
| NFR-3 | AC-6 |

## Approval status

**Approved on 2026-12-15.**
