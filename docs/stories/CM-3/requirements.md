# CM-3 Requirements: StudentAPILogin

## Story summary

- **Jira key:** CM-3
- **Title:** StudentAPILogin
- **Link:** https://sasikanthreddy215.atlassian.net/browse/CM-3
- **Parent epic:** CM-1 — Students
- **Business goal:** Allow a registered student to log in with a username and password to access CollegeManagement student features.
- **Sources reviewed:** Jira CM-3 summary and description, parent epic CM-1, Jira comments (including the existing Stage 1 requirements comment), and `docs/architecture-overview.md`.
- **Linked issues:** None found.

## Confirmed contract

- The endpoint is `POST /api/students/login`.
- A valid login returns HTTP `200` with exactly this JSON body:
  `{"username":"<username>","message":"Login successful"}`
  `<username>` is the authenticated student's stored `Student.username`; it is not merely the trimmed request username.
- Invalid credentials return HTTP `401` with exactly this JSON body:
  `{"code":"INVALID_CREDENTIALS","message":"Invalid username or password"}`
  The same response applies to a wrong password and an unknown username.
- A missing or blank `username` or `password` returns HTTP `400` with the existing `MISSING_FIELD` code and the corresponding exact message:
  - `username`: `{"code":"MISSING_FIELD","message":"username is required"}`
  - `password`: `{"code":"MISSING_FIELD","message":"password is required"}`
- Trim leading and trailing whitespace from `username` only. A username empty after trimming is missing.
- Never trim or otherwise alter the password.
- Login does not issue or return a session, JWT, or any other token.

## Scope

### In scope

- Accept login requests at `POST /api/students/login` with `username` and `password`.
- Validate the required fields and return the specified field-specific `MISSING_FIELD` errors.
- Trim only the username for validation and lookup.
- Preserve the password exactly as submitted for authentication.
- Authenticate registered student credentials.
- Return the exact success or invalid-credentials status and JSON body specified above.
- Ensure that login does not issue or return a session or authentication token.

### Out of scope

- Registration, password reset, or credential changes.
- Session creation, JWTs, or any other token-based authentication.
- Authorization to student features after login.
- Account lockout, rate limiting, CAPTCHA, or credential recovery.
- Defining behavior for malformed JSON, simultaneous missing fields, or backend failures; these remain unspecified.

## Functional requirements

- **FR-1:** The system shall accept login requests at `POST /api/students/login` with `username` and `password` fields.
- **FR-2:** The system shall treat a missing or blank `username` as a missing required field. It shall trim leading and trailing whitespace from `username` only; if the trimmed username is empty, the system shall return HTTP `400` with exactly `{"code":"MISSING_FIELD","message":"username is required"}`.
- **FR-3:** The system shall treat a missing or blank `password` as a missing required field and return HTTP `400` with exactly `{"code":"MISSING_FIELD","message":"password is required"}`. The system shall never trim or otherwise alter the password.
- **FR-4:** For valid credentials, the system shall return HTTP `200` with exactly `{"username":"<username>","message":"Login successful"}`, where `<username>` is the authenticated student's stored `Student.username`, not merely the trimmed request username.
- **FR-5:** For a wrong password or unknown username, the system shall return HTTP `401` with exactly `{"code":"INVALID_CREDENTIALS","message":"Invalid username or password"}`; both cases shall use the same response.
- **FR-6:** The system shall use the username after leading/trailing whitespace has been trimmed for student lookup.
- **FR-7:** The system shall authenticate using the password exactly as submitted, without trimming or normalization.
- **FR-8:** Login shall not issue or return a session, JWT, or any other authentication token.
- **FR-9:** Login responses shall not contain a password or password hash.

## Non-functional requirements

- **NFR-1:** Error responses shall use the JSON object shape `{ "code": string, "message": string }`, with the exact codes and messages specified in the confirmed contract.
- **NFR-2:** Invalid-credential responses shall not reveal whether the username is unknown or the password is wrong; both cases shall return the same status and body.
- **NFR-3:** In accordance with the architecture overview's password-hashing policy, authentication shall verify the submitted password against the stored BCrypt hash; plaintext passwords shall not be logged, stored, or returned.

## Acceptance criteria

- **AC-1:** **Given** a registered student and the correct username and password, **when** the student submits a login request, **then** the response is HTTP `200` with exactly `{"username":"<username>","message":"Login successful"}`, and `<username>` is the authenticated student's stored `Student.username`, not merely the trimmed request username.
- **AC-2:** **Given** valid registered credentials, **when** the submitted username has leading and/or trailing whitespace, **then** the system trims that whitespace from the username for lookup and returns the exact successful response in AC-1, with `<username>` sourced from the authenticated student's stored `Student.username`.
- **AC-3:** **Given** an unknown username, **when** the student submits the login request, **then** the response is HTTP `401` with exactly `{"code":"INVALID_CREDENTIALS","message":"Invalid username or password"}`.
- **AC-4:** **Given** a registered username and a wrong password, **when** the student submits the login request, **then** the response is HTTP `401` with exactly `{"code":"INVALID_CREDENTIALS","message":"Invalid username or password"}`, identical to AC-3.
- **AC-5:** **Given** a login request with a missing or blank username, including a username that becomes empty after leading/trailing whitespace is trimmed, **when** the request is submitted, **then** the response is HTTP `400` with exactly `{"code":"MISSING_FIELD","message":"username is required"}`.
- **AC-6:** **Given** a login request with a missing or blank password, **when** the request is submitted, **then** the response is HTTP `400` with exactly `{"code":"MISSING_FIELD","message":"password is required"}`; the system does not trim or otherwise alter the password.
- **AC-7:** **Given** any login request, **when** login is processed, **then** the system does not issue or return a session, JWT, or any other authentication token.
- **AC-8:** **Given** any login response, **when** the response is returned, **then** it contains neither a password nor a password hash.

## Business and validation rules

- `username` and `password` are required.
- A missing or blank username/password maps to HTTP `400`, code `MISSING_FIELD`, and its field-specific message.
- Leading and trailing whitespace is trimmed from the username only. A username empty after trimming is missing.
- The password is never trimmed or otherwise altered.
- A wrong password and an unknown username are intentionally indistinguishable and return the same HTTP `401` body.
- Login does not issue or return a session or token.
- Password handling shall follow the architecture overview's BCrypt and plaintext-protection policy.

## Error scenarios and edge cases

- Missing or blank username; username empty after trimming.
- Missing or blank password.
- Unknown username.
- Wrong password.
- Username with leading and/or trailing whitespace.
- Password whitespace must not be trimmed or otherwise altered.
- Malformed JSON: behavior is **Not Found**.
- Both required fields missing at once: which field-specific error takes precedence is **Not Found**.
- Backend failure behavior: **Not Found**.

## Dependencies and constraints

- **Dependency:** A student account must exist for successful authentication.
- **Dependency:** Student credentials use the BCrypt storage policy described in the architecture overview.
- **Constraint:** The endpoint, HTTP statuses, response bodies, field validation, and whitespace behavior must match the confirmed contract in this document.
- **Constraint:** No session or authentication token may be issued or returned by this login operation.
- **Not Found:** Behavior for malformed JSON, precedence when both fields are missing, and backend failures.

## Assumptions

- No behavior beyond the confirmed contract is assumed.

## Accepted or deferred risks

- Repository lookup and BCrypt verification timing may differ between unknown users and known users, potentially increasing timing-based username enumeration risk. This timing difference is accepted/deferred: the confirmed contract remains identical HTTP status and body for wrong-password and unknown-username cases, and timing equalization is not a new requirement. The `<username>` token in the exact success-body template denotes the username value represented by that response field; additional transformation or echoing behavior is **Not Found**.

## Open questions

- What response, if any, should be returned for malformed JSON? **Not Found; unspecified.**
- When both fields are missing, which field-specific error takes precedence? **Not Found; unspecified.**
- What response should be returned for backend failures? **Not Found; unspecified.**

## Clarifications

- **Q-1: What is the successful login contract?**
  - **Answer:** HTTP `200` with exactly `{"username":"<username>","message":"Login successful"}`. `<username>` is the authenticated student's stored `Student.username`, not merely the trimmed request username.
- **Q-2: What should happen for a wrong password or unknown username?**
  - **Answer:** Both return HTTP `401` with exactly `{"code":"INVALID_CREDENTIALS","message":"Invalid username or password"}`.
- **Q-3: What should happen when a required field is missing or blank?**
  - **Answer:** HTTP `400` with code `MISSING_FIELD` and the field-specific message `username is required` or `password is required`.
- **Q-4: How should username whitespace be handled?**
  - **Answer:** Trim leading and trailing whitespace from username only; username empty after trimming is missing.
- **Q-5: How should password whitespace be handled?**
  - **Answer:** Never trim or otherwise alter the password.
- **Q-6: Should login issue or return a session or token?**
  - **Answer:** No. Login does not issue or return a session, JWT, or any other token.

## Traceability

| Requirement | Acceptance criteria |
|---|---|
| FR-1 | AC-1, AC-2, AC-3, AC-4, AC-5, AC-6 |
| FR-2 | AC-2, AC-5 |
| FR-3 | AC-6 |
| FR-4 | AC-1, AC-2 |
| FR-5 | AC-3, AC-4 |
| FR-6 | AC-2, AC-5 |
| FR-7 | AC-1, AC-4, AC-6 |
| FR-8 | AC-7 |
| FR-9 | AC-8 |
| NFR-1 | AC-3, AC-4, AC-5, AC-6 |
| NFR-2 | AC-3, AC-4 |
| NFR-3 | AC-1, AC-3, AC-4, AC-6 |

## Approval status

**Approved on 2026-12-15.** User's exact approval text for the corrected draft: `approved`.
