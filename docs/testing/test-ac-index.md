# PulseFlow - Test / Acceptance Criteria Traceability Index

Index of named test declarations and annotated assertion blocks in the current source, for both Backend and Frontend. Search for an AC ID here or in the source (Ctrl+Shift+F). The links point directly to the annotated line.

- `[AC-xxx-y]`: related acceptance criterion; an individual test may verify only part of it (including mocked UI/API behavior). Multiple adjacent tags indicate multiple related criteria.
- `[UC-xxx]` / `[BR-...]`: use case or business rule when no individual AC fully describes the assertion.
- `[TECH]`: technical / regression test without a specific business AC. `[SUITE]`: grouped test; see its named subtests or annotated assertion blocks.
- A row is a source declaration or assertion block, not necessarily a separate executed test. Parameterized cases can expand to several tests. No claim of 100% coverage or test pass rate.
## Coverage interpretation and limitations

- **Direct**: assertions verify a specific behavior in the acceptance criterion. **Partial**: assertions verify only some of its conditions. **Support**: relevant technical checks, not independent proof that the criterion is satisfied. The index records relationships, not a per-criterion coverage verdict.
- Backend assertions alone do not establish UI behavior. Frontend browser tests use mocked API responses; they do not establish real backend persistence, permissions, transactions or delivery of email. Backend [auth HTTP integration](../../backend/tests/auth/backendAuthE2e.test.ts) also mocks PostgreSQL despite its filename.
- Database integration tests require the database-integration opt-in (`RUN_DB_INTEGRATION=1`) and an isolated test database. [Document service smoke](../../backend/tests/ai/documentServiceSmoke.ts) is a separate smoke script, excluded from `npm run test:all`.
- `AC-012-3-G` and `AC-012-4-G` are separate criteria from the personal-task calendar criteria with similar IDs.
- [Personal tasks mobile regression](../../frontend/tests/e2e/personal-tasks.spec.ts) uses `test.fail()` to track the known horizontal overflow at 390px. It is an expected failure, not proof that the layout is fixed.
- Future/proposed criteria and unimplemented behavior are not assumed to be covered. Personal Tasks has no search/filter controls ([BR-TASK-14](../../specs/personal-feature/business-rules.md#br-task-14)); Calendar task details are read-only. Legacy scheduling component tests do not establish that scheduling is exposed in the current Calendar page.

Counts from earlier review snapshots are omitted; use the actual test runner report for the current revision.

## Backend

### `backend/tests/ai/aiApiIntegration.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L40](../../backend/tests/ai/aiApiIntegration.test.ts#L40) | SUITE | AI API: authentication, permissions and draft generation |
| [L222](../../backend/tests/ai/aiApiIntegration.test.ts#L222) | AC-027-6 | Reject unauthenticated requests |
| [L236](../../backend/tests/ai/aiApiIntegration.test.ts#L236) | AC-027-6 | Reject invalid session tokens |
| [L259](../../backend/tests/ai/aiApiIntegration.test.ts#L259) | AC-002-1 | Reject users without usernames |
| [L273](../../backend/tests/ai/aiApiIntegration.test.ts#L273) | AC-027-6 | Reject Worker before calling LLM |
| [L287](../../backend/tests/ai/aiApiIntegration.test.ts#L287) | AC-027-6 | Reject outsider before calling LLM |
| [L301](../../backend/tests/ai/aiApiIntegration.test.ts#L301) | TECH | Reject invalid group ID |
| [L318](../../backend/tests/ai/aiApiIntegration.test.ts#L318) | AC-027-5 | Reject empty text without calling LLM |
| [L332](../../backend/tests/ai/aiApiIntegration.test.ts#L332) | AC-027-1, AC-027-8, AC-027-22 | Host can generate a valid AI draft |
| [L414](../../backend/tests/ai/aiApiIntegration.test.ts#L414) | AC-027-26 | Handle LLM provider failure |
| [L433](../../backend/tests/ai/aiApiIntegration.test.ts#L433) | AC-027-26 | Reject invalid AI output structure |
| [L450](../../backend/tests/ai/aiApiIntegration.test.ts#L450) | AC-027-27 | Fourth Host request is throttled before the provider call |
| [L461](../../backend/tests/ai/aiApiIntegration.test.ts#L461) | AC-027-29 | Daily group limit blocks LLM calls without consuming the restored token |
| [L477](../../backend/tests/ai/aiApiIntegration.test.ts#L477) | AC-027-25 | Return an empty draft when no tasks are found |

### `backend/tests/ai/aiConfirmApiIntegration.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L79](../../backend/tests/ai/aiConfirmApiIntegration.test.ts#L79) | SUITE | AI Confirm API: HTTP integration |
| [L294](../../backend/tests/ai/aiConfirmApiIntegration.test.ts#L294) | AC-027-19 | Reject unauthenticated user |
| [L307](../../backend/tests/ai/aiConfirmApiIntegration.test.ts#L307) | AC-002-1 | Reject user without username |
| [L322](../../backend/tests/ai/aiConfirmApiIntegration.test.ts#L322) | AC-027-19 | reject Worker before transaction |
| [L335](../../backend/tests/ai/aiConfirmApiIntegration.test.ts#L335) | AC-027-19 | reject outsider before transaction |
| [L350](../../backend/tests/ai/aiConfirmApiIntegration.test.ts#L350) | TECH | Reject invalid group ID |
| [L365](../../backend/tests/ai/aiConfirmApiIntegration.test.ts#L365) | AC-027-17 | reject invalid task title without INSERT |
| [L387](../../backend/tests/ai/aiConfirmApiIntegration.test.ts#L387) | AC-027-17 | Reject invalid assignee UUID |
| [L409](../../backend/tests/ai/aiConfirmApiIntegration.test.ts#L409) | AC-027-17 | reject mixed valid and invalid tasks before transaction |
| [L432](../../backend/tests/ai/aiConfirmApiIntegration.test.ts#L432) | AC-027-28 | reject empty confirmation before transaction |
| [L451](../../backend/tests/ai/aiConfirmApiIntegration.test.ts#L451) | AC-027-15, AC-027-16 | confirm edited tasks and subtasks |
| [L520](../../backend/tests/ai/aiConfirmApiIntegration.test.ts#L520) | AC-027-20 | INSERT failure triggers rollback |

### `backend/tests/ai/aiConfirmPostgres.integration.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L154](../../backend/tests/ai/aiConfirmPostgres.integration.ts#L154) | SUITE | AI Confirm: real PostgreSQL transaction |
| [L175](../../backend/tests/ai/aiConfirmPostgres.integration.ts#L175) | AC-027-15, AC-027-16 | save three tasks, three subtasks and edited titles |
| [L284](../../backend/tests/ai/aiConfirmPostgres.integration.ts#L284) | AC-027-19 | Worker cannot confirm or create tasks |
| [L309](../../backend/tests/ai/aiConfirmPostgres.integration.ts#L309) | AC-027-19 | outsider cannot confirm or create tasks |
| [L336](../../backend/tests/ai/aiConfirmPostgres.integration.ts#L336) | AC-027-18 | reject non-member assignee |
| [L368](../../backend/tests/ai/aiConfirmPostgres.integration.ts#L368) | AC-027-17 | reject invalid task title |
| [L400](../../backend/tests/ai/aiConfirmPostgres.integration.ts#L400) | AC-027-17 | mixed valid and invalid tasks create nothing |
| [L434](../../backend/tests/ai/aiConfirmPostgres.integration.ts#L434) | AC-027-28 | empty confirm draft creates nothing |
| [L461](../../backend/tests/ai/aiConfirmPostgres.integration.ts#L461) | AC-027-20 | fourth task INSERT failure rolls back all five tasks |

### `backend/tests/ai/aiConfirmRepo.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L214](../../backend/tests/ai/aiConfirmRepo.test.ts#L214) | SUITE | AI Confirm Repository: transaction tests |
| [L215](../../backend/tests/ai/aiConfirmRepo.test.ts#L215) | AC-027-15, AC-027-16 | Host creates all tasks and subtasks in one transaction |
| [L308](../../backend/tests/ai/aiConfirmRepo.test.ts#L308) | AC-027-15 | Host can create tasks without assignees |
| [L353](../../backend/tests/ai/aiConfirmRepo.test.ts#L353) | AC-027-19 | Worker cannot confirm AI tasks |
| [L395](../../backend/tests/ai/aiConfirmRepo.test.ts#L395) | AC-027-19 | Outsider cannot confirm AI tasks |
| [L434](../../backend/tests/ai/aiConfirmRepo.test.ts#L434) | AC-027-18 | Invalid assignee rejects the entire draft |
| [L474](../../backend/tests/ai/aiConfirmRepo.test.ts#L474) | AC-027-20 | Task INSERT failure triggers rollback |
| [L513](../../backend/tests/ai/aiConfirmRepo.test.ts#L513) | AC-027-20 | Subtask INSERT failure triggers rollback |

### `backend/tests/ai/aiConfirmService.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L228](../../backend/tests/ai/aiConfirmService.test.ts#L228) | SUITE | AI Confirm Service: validation and transaction |
| [L229](../../backend/tests/ai/aiConfirmService.test.ts#L229) | AC-027-15, AC-027-16 | Host can confirm valid tasks and subtasks |
| [L273](../../backend/tests/ai/aiConfirmService.test.ts#L273) | AC-027-19 | Worker cannot confirm AI draft |
| [L300](../../backend/tests/ai/aiConfirmService.test.ts#L300) | AC-027-19 | Outsider cannot confirm AI draft |
| [L328](../../backend/tests/ai/aiConfirmService.test.ts#L328) | AC-027-17 | Invalid task title prevents database writes |
| [L356](../../backend/tests/ai/aiConfirmService.test.ts#L356) | AC-027-17 | Invalid assignee UUID prevents database writes |
| [L383](../../backend/tests/ai/aiConfirmService.test.ts#L383) | AC-027-17 | Invalid deadline prevents database writes |
| [L412](../../backend/tests/ai/aiConfirmService.test.ts#L412) | AC-027-18 | Non-member assignee triggers rollback |
| [L446](../../backend/tests/ai/aiConfirmService.test.ts#L446) | AC-027-20 | Subtask INSERT failure triggers rollback |

### `backend/tests/ai/aiDraftLimit.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L5](../../backend/tests/ai/aiDraftLimit.test.ts#L5) | AC-027-27 | AI draft bucket refills continuously per host and caps at three |

### `backend/tests/ai/aiDraftService.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L77](../../backend/tests/ai/aiDraftService.test.ts#L77) | AC-027-1, AC-027-8 | AI Draft: generate valid tasks with relative deadlines |
| [L119](../../backend/tests/ai/aiDraftService.test.ts#L119) | AC-027-11 | AI Draft: preserve explicit date and time |
| [L147](../../backend/tests/ai/aiDraftService.test.ts#L147) | AC-027-9 | AI Draft: unresolved relative deadline becomes null |
| [L172](../../backend/tests/ai/aiDraftService.test.ts#L172) | AC-027-23 | AI Draft: discard invalid items and retain valid items |
| [L219](../../backend/tests/ai/aiDraftService.test.ts#L219) | AC-027-7, AC-027-23 | AI Draft: remove assignees, importance and unknown fields |
| [L267](../../backend/tests/ai/aiDraftService.test.ts#L267) | AC-027-25 | AI Draft: allow empty task draft |
| [L288](../../backend/tests/ai/aiDraftService.test.ts#L288) | AC-027-22 | AI Draft: redact private information and call LLM once |
| [L368](../../backend/tests/ai/aiDraftService.test.ts#L368) | AC-027-26 | AI Draft: reject invalid JSON from LLM |
| [L392](../../backend/tests/ai/aiDraftService.test.ts#L392) | AC-027-26 | AI Draft: reject invalid task draft structure |
| [L410](../../backend/tests/ai/aiDraftService.test.ts#L410) | AC-027-26 | AI Draft: propagate provider errors safely |
| [L428](../../backend/tests/ai/aiDraftService.test.ts#L428) | AC-027-5 | AI Draft: reject empty input without calling LLM |

### `backend/tests/ai/aiFileApiIntegration.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L84](../../backend/tests/ai/aiFileApiIntegration.test.ts#L84) | SUITE | AI File API: upload integration |
| [L262](../../backend/tests/ai/aiFileApiIntegration.test.ts#L262) | AC-027-6 | reject unauthenticated upload before processing |
| [L276](../../backend/tests/ai/aiFileApiIntegration.test.ts#L276) | AC-027-6 | reject Worker before processing file |
| [L290](../../backend/tests/ai/aiFileApiIntegration.test.ts#L290) | AC-027-6 | reject outsider before processing file |
| [L302](../../backend/tests/ai/aiFileApiIntegration.test.ts#L302) | AC-027-6 | reject Worker before validating malformed PDF |
| [L312](../../backend/tests/ai/aiFileApiIntegration.test.ts#L312) | AC-027-6 | reject outsider before validating malformed PDF |
| [L324](../../backend/tests/ai/aiFileApiIntegration.test.ts#L324) | AC-027-2 | reject upload without file |
| [L338](../../backend/tests/ai/aiFileApiIntegration.test.ts#L338) | AC-027-3 | reject XLSX without calling LLM |
| [L352](../../backend/tests/ai/aiFileApiIntegration.test.ts#L352) | AC-027-3 | reject files over 20 MiB without calling LLM |
| [L367](../../backend/tests/ai/aiFileApiIntegration.test.ts#L367) | AC-027-4 | reject zero-byte PDF without calling LLM |
| [L379](../../backend/tests/ai/aiFileApiIntegration.test.ts#L379) | AC-027-4 | reject zero-byte DOCX without calling LLM |
| [L391](../../backend/tests/ai/aiFileApiIntegration.test.ts#L391) | AC-027-4 | reject image-only scanned PDF without calling LLM |
| [L403](../../backend/tests/ai/aiFileApiIntegration.test.ts#L403) | AC-027-4 | reject password-protected PDF without calling LLM |
| [L415](../../backend/tests/ai/aiFileApiIntegration.test.ts#L415) | AC-027-4 | reject DOCX with no readable text without calling LLM |
| [L429](../../backend/tests/ai/aiFileApiIntegration.test.ts#L429) | AC-027-4 | reject corrupted PDF without calling LLM |
| [L446](../../backend/tests/ai/aiFileApiIntegration.test.ts#L446) | AC-027-4 | reject corrupted DOCX without calling LLM |
| [L463](../../backend/tests/ai/aiFileApiIntegration.test.ts#L463) | AC-027-2 | reject unexpected upload field |
| [L481](../../backend/tests/ai/aiFileApiIntegration.test.ts#L481) | AC-027-2 | reject multiple uploaded files |
| [L503](../../backend/tests/ai/aiFileApiIntegration.test.ts#L503) | AC-027-2 | Host generates text-only draft from PDF |
| [L544](../../backend/tests/ai/aiFileApiIntegration.test.ts#L544) | AC-027-2 | Host generates text-only draft from DOCX |

### `backend/tests/ai/aiOutputValidationService.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L12](../../backend/tests/ai/aiOutputValidationService.test.ts#L12) | AC-027-23 | AI Output: accept valid task draft |
| [L33](../../backend/tests/ai/aiOutputValidationService.test.ts#L33) | AC-027-23 | AI Output: trim text and normalize optional fields |
| [L61](../../backend/tests/ai/aiOutputValidationService.test.ts#L61) | AC-027-23 | AI Output: discard tasks without valid titles |
| [L87](../../backend/tests/ai/aiOutputValidationService.test.ts#L87) | AC-027-23 | AI Output: discard invalid subtasks |
| [L115](../../backend/tests/ai/aiOutputValidationService.test.ts#L115) | AC-027-7, AC-027-23 | AI Output: discard assignee, importance and unknown fields |
| [L154](../../backend/tests/ai/aiOutputValidationService.test.ts#L154) | AC-027-9 | AI Output: normalize invalid meeting dates to null |
| [L179](../../backend/tests/ai/aiOutputValidationService.test.ts#L179) | AC-027-9 | AI Output: accept valid leap year meeting date |
| [L190](../../backend/tests/ai/aiOutputValidationService.test.ts#L190) | AC-027-26 | AI Output: reject invalid response structures |
| [L212](../../backend/tests/ai/aiOutputValidationService.test.ts#L212) | AC-027-25 | AI Output: allow an empty task list |
| [L227](../../backend/tests/ai/aiOutputValidationService.test.ts#L227) | TECH | AI Output: does not modify the original response |

### `backend/tests/ai/deadlineService.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L10](../../backend/tests/ai/deadlineService.test.ts#L10) | AC-027-10 | Deadline: explicit Vietnamese date defaults to 23:59 |
| [L17](../../backend/tests/ai/deadlineService.test.ts#L17) | AC-027-10 | Deadline: explicit ISO date defaults to 23:59 |
| [L26](../../backend/tests/ai/deadlineService.test.ts#L26) | AC-027-11 | Deadline: preserve specific time with colon |
| [L33](../../backend/tests/ai/deadlineService.test.ts#L33) | AC-027-11 | Deadline: preserve Vietnamese hour notation |
| [L42](../../backend/tests/ai/deadlineService.test.ts#L42) | AC-027-8 | Deadline: next Friday uses meeting date |
| [L52](../../backend/tests/ai/deadlineService.test.ts#L52) | AC-027-8 | Deadline: current Friday uses meeting week |
| [L62](../../backend/tests/ai/deadlineService.test.ts#L62) | AC-027-8 | Deadline: next Sunday uses Monday-based week |
| [L72](../../backend/tests/ai/deadlineService.test.ts#L72) | AC-027-8 | Deadline: relative weekday can include a time |
| [L84](../../backend/tests/ai/deadlineService.test.ts#L84) | AC-027-9 | Deadline: relative date without meeting date is null |
| [L91](../../backend/tests/ai/deadlineService.test.ts#L91) | AC-027-12 | Deadline: invalid calendar dates are null |
| [L103](../../backend/tests/ai/deadlineService.test.ts#L103) | AC-027-10 | Deadline: valid leap day is accepted |
| [L112](../../backend/tests/ai/deadlineService.test.ts#L112) | AC-027-9 | Deadline: multiple distinct dates are ambiguous |
| [L122](../../backend/tests/ai/deadlineService.test.ts#L122) | AC-027-9 | Deadline: mixed absolute and relative dates are ambiguous |
| [L132](../../backend/tests/ai/deadlineService.test.ts#L132) | AC-027-9 | Deadline: multiple relative weekdays are ambiguous |
| [L144](../../backend/tests/ai/deadlineService.test.ts#L144) | AC-027-12 | Deadline: invalid time must not become 23:59 |
| [L153](../../backend/tests/ai/deadlineService.test.ts#L153) | AC-027-12 | Deadline: unsupported expressions return null |

### `backend/tests/ai/inputValidationService.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L15](../../backend/tests/ai/inputValidationService.test.ts#L15) | AC-027-5 | AI Input: reject missing input |
| [L28](../../backend/tests/ai/inputValidationService.test.ts#L28) | AC-027-5 | AI Input: reject non-string input |
| [L48](../../backend/tests/ai/inputValidationService.test.ts#L48) | AC-027-5 | AI Input: reject empty and unreadable text |
| [L70](../../backend/tests/ai/inputValidationService.test.ts#L70) | TECH | AI Input: normalize text formatting |
| [L87](../../backend/tests/ai/inputValidationService.test.ts#L87) | TECH | AI Input: normalize Vietnamese Unicode |
| [L100](../../backend/tests/ai/inputValidationService.test.ts#L100) | TECH | AI Input: preserve Markdown and deadlines |
| [L120](../../backend/tests/ai/inputValidationService.test.ts#L120) | AC-027-22 | AI Input: redact emails and identifiers |
| [L153](../../backend/tests/ai/inputValidationService.test.ts#L153) | TECH | AI Input: preserve original source text |
| [L166](../../backend/tests/ai/inputValidationService.test.ts#L166) | TECH | AI Input: repeated processing is stable |
| [L183](../../backend/tests/ai/inputValidationService.test.ts#L183) | AC-027-5 | AI Input: accept Vietnamese task descriptions |

### `backend/tests/ai/llmService.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L113](../../backend/tests/ai/llmService.test.ts#L113) | AC-027-22 | LLM: Gemini receives redacted text and is called once |
| [L234](../../backend/tests/ai/llmService.test.ts#L234) | TECH | LLM: OpenAI uses the correct endpoint |
| [L272](../../backend/tests/ai/llmService.test.ts#L272) | AC-027-5 | LLM: invalid input does not call the provider |
| [L304](../../backend/tests/ai/llmService.test.ts#L304) | TECH | LLM: missing API key prevents provider calls |
| [L341](../../backend/tests/ai/llmService.test.ts#L341) | AC-027-26 | LLM: provider HTTP errors are handled safely |
| [L381](../../backend/tests/ai/llmService.test.ts#L381) | AC-027-26 | LLM: invalid completion JSON is rejected |
| [L410](../../backend/tests/ai/llmService.test.ts#L410) | AC-027-26 | LLM: truncated completions are rejected |

### `backend/tests/ai/privacyService.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L12](../../backend/tests/ai/privacyService.test.ts#L12) | AC-027-22 | Privacy: redact email addresses |
| [L28](../../backend/tests/ai/privacyService.test.ts#L28) | AC-027-22 | Privacy: redact CCCD and CMND |
| [L46](../../backend/tests/ai/privacyService.test.ts#L46) | AC-027-22 | Privacy: redact UUID identifiers |
| [L59](../../backend/tests/ai/privacyService.test.ts#L59) | AC-027-22 | Privacy: redact labeled identifiers |
| [L84](../../backend/tests/ai/privacyService.test.ts#L84) | AC-027-22 | Privacy: preserve dates and task content |
| [L101](../../backend/tests/ai/privacyService.test.ts#L101) | AC-027-22 | Privacy: redact personal data in Markdown |
| [L133](../../backend/tests/ai/privacyService.test.ts#L133) | AC-027-22 | Privacy: repeated redaction is stable |
| [L147](../../backend/tests/ai/privacyService.test.ts#L147) | AC-027-22 | Privacy: handle empty input |

### `backend/tests/auth/authSessionExpiry.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L11](../../backend/tests/auth/authSessionExpiry.test.ts#L11) | SUITE | seven-day session expiry (HTTP integration) |
| [L77](../../backend/tests/auth/authSessionExpiry.test.ts#L77) | AC-001-5 | expired token is rejected without database access |
| [L94](../../backend/tests/auth/authSessionExpiry.test.ts#L94) | AC-001-5 | token within seven days remains valid |
| [L121](../../backend/tests/auth/authSessionExpiry.test.ts#L121) | AC-001-5 | modified session token is rejected |

### `backend/tests/auth/backendAuthE2e.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L9](../../backend/tests/auth/backendAuthE2e.test.ts#L9) | SUITE | Auth: HTTP integration with mocked PostgreSQL |
| [L188](../../backend/tests/auth/backendAuthE2e.test.ts#L188) | AC-028-1, AC-028-4, AC-002-1 | register, verify email, login, reject wrong password and issue 7-day session |
| [L306](../../backend/tests/auth/backendAuthE2e.test.ts#L306) | AC-005-1 | logout clears cookie without revoking copied token |

### `backend/tests/auth/googleAuthIntegration.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L12](../../backend/tests/auth/googleAuthIntegration.test.ts#L12) | SUITE | Google Authentication: real PostgreSQL and mocked OAuth |
| [L175](../../backend/tests/auth/googleAuthIntegration.test.ts#L175) | AC-001-1 | first verified Google login creates user and seven-day session |
| [L225](../../backend/tests/auth/googleAuthIntegration.test.ts#L225) | AC-001-2 | repeated Google login reuses the existing user |
| [L242](../../backend/tests/auth/googleAuthIntegration.test.ts#L242) | AC-001-3 | changed Google email preserves account identity |
| [L266](../../backend/tests/auth/googleAuthIntegration.test.ts#L266) | AC-001-4 | unverified Google email creates no account or session |

### `backend/tests/auth/passwordIntegration.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L15](../../backend/tests/auth/passwordIntegration.test.ts#L15) | SUITE | password auth, session, provider conflicts and single-use reset via email |
| [L150](../../backend/tests/auth/passwordIntegration.test.ts#L150) | AC-028-2, AC-028-3 | Assertion block: Registration validation |
| [L210](../../backend/tests/auth/passwordIntegration.test.ts#L210) | AC-028-4 | Assertion block: Pending registration and verification |
| [L303](../../backend/tests/auth/passwordIntegration.test.ts#L303) | AC-028-4 | Assertion block: Expired verification and fresh registration |
| [L393](../../backend/tests/auth/passwordIntegration.test.ts#L393) | AC-028-4 | Assertion block: Verification mail delivery failure |
| [L419](../../backend/tests/auth/passwordIntegration.test.ts#L419) | AC-028-1, AC-003-1 | Assertion block: Login and session |
| [L448](../../backend/tests/auth/passwordIntegration.test.ts#L448) | AC-028-2 | Assertion block: Provider conflicts |
| [L481](../../backend/tests/auth/passwordIntegration.test.ts#L481) | AC-029-2, AC-029-4 | Assertion block: Reset request and asynchronous email delivery |
| [L556](../../backend/tests/auth/passwordIntegration.test.ts#L556) | AC-029-2 | Assertion block: Google-account recovery |
| [L579](../../backend/tests/auth/passwordIntegration.test.ts#L579) | AC-029-1 | Assertion block: Reset link generation |
| [L597](../../backend/tests/auth/passwordIntegration.test.ts#L597) | AC-029-1 | expired reset link is rejected without changing password |
| [L665](../../backend/tests/auth/passwordIntegration.test.ts#L665) | AC-029-1, AC-029-3 | Assertion block: Single-use token and invalid password |
| [L715](../../backend/tests/auth/passwordIntegration.test.ts#L715) | AC-029-1 | Assertion block: Login after password reset |

### `backend/tests/auth/usernameConcurrency.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L13](../../backend/tests/auth/usernameConcurrency.test.ts#L13) | SUITE | Username: Acceptance Criteria with real PostgreSQL |
| [L65](../../backend/tests/auth/usernameConcurrency.test.ts#L65) | AC-002-3 | invalid username is rejected without database changes |
| [L93](../../backend/tests/auth/usernameConcurrency.test.ts#L93) | AC-004-3 | concurrent username selection allows exactly one winner |
| [L162](../../backend/tests/auth/usernameConcurrency.test.ts#L162) | AC-004-1 | previous username becomes available after change |
| [L179](../../backend/tests/auth/usernameConcurrency.test.ts#L179) | AC-004-2 | changing to current username is rejected |

### `backend/tests/common/apiResponse.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L22](../../backend/tests/common/apiResponse.test.ts#L22) | TECH | API errors and no-content logout follow the response contract |

### `backend/tests/common/backendHttpIntegration.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L9](../../backend/tests/common/backendHttpIntegration.test.ts#L9) | TECH | backend HTTP integration: health, auth, malformed JSON and not found |

### `backend/tests/common/backendUnit.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L7](../../backend/tests/common/backendUnit.test.ts#L7) | TECH | AppError factory methods preserve status and data |
| [L20](../../backend/tests/common/backendUnit.test.ts#L20) | TECH | sendSuccess returns the standard response envelope |

### `backend/tests/groups/commentIntegration.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L12](../../backend/tests/groups/commentIntegration.test.ts#L12) | SUITE | group comments, assigned tasks and AI confirmation with group and assignee SSE |
| [L68](../../backend/tests/groups/commentIntegration.test.ts#L68) | AC-026-1, AC-026-2, AC-026-6 | Assertion block: Assigned task list and date filter |
| [L76](../../backend/tests/groups/commentIntegration.test.ts#L76) | AC-020-21, AC-023-7 | Assertion block: Group stream access |
| [L93](../../backend/tests/groups/commentIntegration.test.ts#L93) | AC-023-1, AC-023-2, AC-023-3, AC-023-5 | Assertion block: Comment permissions, validation, and content |
| [L107](../../backend/tests/groups/commentIntegration.test.ts#L107) | AC-020-21 | Assertion block: Group status/subtask events |
| [L133](../../backend/tests/groups/commentIntegration.test.ts#L133) | AC-026-7, AC-026-8 | Assertion block: Assigned-task stream and subtask changes |
| [L169](../../backend/tests/groups/commentIntegration.test.ts#L169) | AC-027-19, AC-027-28, AC-027-15, AC-027-16 | Assertion block: AI confirmation |
| [L179](../../backend/tests/groups/commentIntegration.test.ts#L179) | AC-023-4 | Assertion block: Comment ordering |
| [L205](../../backend/tests/groups/commentIntegration.test.ts#L205) | AC-020-21, AC-023-7 | group events only reach subscribers of the correct group |

### `backend/tests/groups/groupIntegration.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L12](../../backend/tests/groups/groupIntegration.test.ts#L12) | AC-014-1 | group creation assigns the session user as host and member atomically |

### `backend/tests/groups/groupTask.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L29](../../backend/tests/groups/groupTask.test.ts#L29) | AC-017-1 | Group Task: create accepts valid input |
| [L42](../../backend/tests/groups/groupTask.test.ts#L42) | AC-017-1, AC-017-6 | Group Task: create rejects invalid input |
| [L60](../../backend/tests/groups/groupTask.test.ts#L60) | AC-018-1, AC-018-2 | Group Task: update allows only editable fields |
| [L83](../../backend/tests/groups/groupTask.test.ts#L83) | AC-021-1 | Group Task: status accepts only valid values |
| [L103](../../backend/tests/groups/groupTask.test.ts#L103) | AC-020-3, AC-020-5, AC-020-9 | Group Task: list filters and pagination |
| [L137](../../backend/tests/groups/groupTask.test.ts#L137) | TECH | Group Task: route IDs must be UUIDs |
| [L170](../../backend/tests/groups/groupTask.test.ts#L170) | SUITE | Group Task: CRUD, permissions, filters and PostgreSQL |
| [L316](../../backend/tests/groups/groupTask.test.ts#L316) | AC-027-29 | Assertion block: Daily group quota, concurrent reservations and next-day reset |
| [L379](../../backend/tests/groups/groupTask.test.ts#L379) | AC-004-4 | changing username preserves group task assignment |
| [L431](../../backend/tests/groups/groupTask.test.ts#L431) | AC-017-1, AC-017-2 | Assertion block: Create task and persist assignee |
| [L467](../../backend/tests/groups/groupTask.test.ts#L467) | AC-017-3 | Assertion block: Member list |
| [L475](../../backend/tests/groups/groupTask.test.ts#L475) | AC-020-5 | Assertion block: Assignee filter |
| [L480](../../backend/tests/groups/groupTask.test.ts#L480) | AC-022-1 | Assertion block: Subtask CRUD |
| [L492](../../backend/tests/groups/groupTask.test.ts#L492) | AC-022-5 | Assertion block: Concurrent title versions |
| [L502](../../backend/tests/groups/groupTask.test.ts#L502) | AC-022-2, AC-022-3, AC-022-6 | Assertion block: Subtask deletion and missing-resource response |
| [L525](../../backend/tests/groups/groupTask.test.ts#L525) | AC-018-1, AC-018-2, AC-018-3 | Assertion block: Reassign and unassign |
| [L535](../../backend/tests/groups/groupTask.test.ts#L535) | AC-020-1, AC-020-2, AC-020-3, AC-020-5, AC-020-8, AC-020-9 | Assertion block: List, filters and pagination |
| [L586](../../backend/tests/groups/groupTask.test.ts#L586) | AC-017-7, AC-018-4, AC-019-2 | Assertion block: Worker permissions |
| [L636](../../backend/tests/groups/groupTask.test.ts#L636) | AC-021-1, AC-021-6 | Assertion block: Status and overdue |
| [L675](../../backend/tests/groups/groupTask.test.ts#L675) | AC-020-7, AC-021-5 | Assertion block: Outsider and authentication |
| [L707](../../backend/tests/groups/groupTask.test.ts#L707) | AC-017-6, AC-022-3 | Assertion block: Validation and missing resources |
| [L780](../../backend/tests/groups/groupTask.test.ts#L780) | AC-017-5, AC-018-1, AC-018-2 | Assertion block: Host updates |
| [L825](../../backend/tests/groups/groupTask.test.ts#L825) | AC-011-4 | Assertion block: Personal task isolation |
| [L884](../../backend/tests/groups/groupTask.test.ts#L884) | AC-019-1 | Assertion block: Delete and subtask cascade |

### `backend/tests/groups/groupTaskAcceptance.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L11](../../backend/tests/groups/groupTaskAcceptance.test.ts#L11) | SUITE | Group Task: Backend Acceptance Criteria |
| [L183](../../backend/tests/groups/groupTaskAcceptance.test.ts#L183) | AC-021-1 | Worker completes an assigned task |
| [L216](../../backend/tests/groups/groupTaskAcceptance.test.ts#L216) | AC-021-2 | Worker changes status of another member's task |
| [L246](../../backend/tests/groups/groupTaskAcceptance.test.ts#L246) | AC-021-3 | Host changes status of any group task |
| [L264](../../backend/tests/groups/groupTaskAcceptance.test.ts#L264) | AC-021-4 | Worker changes status of unassigned task |
| [L291](../../backend/tests/groups/groupTaskAcceptance.test.ts#L291) | AC-021-5 | outsider cannot change task status |
| [L315](../../backend/tests/groups/groupTaskAcceptance.test.ts#L315) | AC-022-1, AC-022-5 | Worker creates and updates subtask of unassigned task |
| [L372](../../backend/tests/groups/groupTaskAcceptance.test.ts#L372) | AC-022-2 | outsider cannot access or create subtasks |
| [L421](../../backend/tests/groups/groupTaskAcceptance.test.ts#L421) | AC-022-4 | blank subtask titles are rejected without changes |

### `backend/tests/invitations/invitationIntegration.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L12](../../backend/tests/invitations/invitationIntegration.test.ts#L12) | SUITE | group invitations enforce host, expiry, recipient and atomic email failures |
| [L95](../../backend/tests/invitations/invitationIntegration.test.ts#L95) | AC-015-8, AC-015-2, AC-015-1 | Assertion block: Host invitation and username validation |
| [L102](../../backend/tests/invitations/invitationIntegration.test.ts#L102) | AC-016-7 | Assertion block: Pending invitation count |
| [L126](../../backend/tests/invitations/invitationIntegration.test.ts#L126) | AC-015-3 | Assertion block: Duplicate active invitation |
| [L133](../../backend/tests/invitations/invitationIntegration.test.ts#L133) | AC-016-3 | Assertion block: Wrong recipient |
| [L151](../../backend/tests/invitations/invitationIntegration.test.ts#L151) | AC-016-1, AC-016-7 | Assertion block: Accept and update pending count |
| [L181](../../backend/tests/invitations/invitationIntegration.test.ts#L181) | AC-015-10 | Assertion block: Existing member cannot be invited |
| [L184](../../backend/tests/invitations/invitationIntegration.test.ts#L184) | AC-015-5 | Assertion block: Failed invitation email rolls back |
| [L196](../../backend/tests/invitations/invitationIntegration.test.ts#L196) | AC-015-4, AC-016-3, AC-016-7 | Assertion block: Expiry and renewed invitation |
| [L224](../../backend/tests/invitations/invitationIntegration.test.ts#L224) | AC-016-4 | Assertion block: Decline invitation |

### `backend/tests/personal/personalIntegration.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L12](../../backend/tests/personal/personalIntegration.test.ts#L12) | SUITE | personal task CRUD, isolation, subtasks, deadline and preference in PostgreSQL |
| [L121](../../backend/tests/personal/personalIntegration.test.ts#L121) | AC-002-1 | Assertion block: Username guard |
| [L128](../../backend/tests/personal/personalIntegration.test.ts#L128) | AC-002-2, AC-002-3 | Assertion block: Username availability and selection |
| [L168](../../backend/tests/personal/personalIntegration.test.ts#L168) | AC-004-1, AC-004-2, AC-003-1 | Assertion block: Username change and profile |
| [L177](../../backend/tests/personal/personalIntegration.test.ts#L177) | AC-006-1, AC-006-4, AC-009-1 | Assertion block: Create task with subtask |
| [L190](../../backend/tests/personal/personalIntegration.test.ts#L190) | AC-007-2 | Assertion block: Other-user update denied |
| [L195](../../backend/tests/personal/personalIntegration.test.ts#L195) | AC-009-1, AC-011-4 | Assertion block: Update personal task and subtask |
| [L206](../../backend/tests/personal/personalIntegration.test.ts#L206) | AC-010-4 | Assertion block: Persist personal view |
| [L213](../../backend/tests/personal/personalIntegration.test.ts#L213) | AC-008-1 | Assertion block: Delete parent and cascade to subtasks |

### `backend/tests/personal/personalTaskAcceptance.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L25](../../backend/tests/personal/personalTaskAcceptance.test.ts#L25) | SUITE | Personal Task: Backend Acceptance Criteria |
| [L164](../../backend/tests/personal/personalTaskAcceptance.test.ts#L164) | AC-006-3 | past deadline creates an overdue task |
| [L195](../../backend/tests/personal/personalTaskAcceptance.test.ts#L195) | AC-007-1 | owner can change task importance |
| [L228](../../backend/tests/personal/personalTaskAcceptance.test.ts#L228) | AC-007-2, AC-008-2 | another user cannot modify or delete a task |
| [L278](../../backend/tests/personal/personalTaskAcceptance.test.ts#L278) | AC-008-1, AC-009-1 | deleting parent removes its two subtasks |
| [L342](../../backend/tests/personal/personalTaskAcceptance.test.ts#L342) | AC-011-1, AC-011-2, AC-011-3, AC-011-4 | Done clears overdue and reopening restores overdue |
| [L386](../../backend/tests/personal/personalTaskAcceptance.test.ts#L386) | AC-010-1, AC-010-6 | sort by deadline, creation time and null last |

### `backend/tests/personal/taskValidation.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L10](../../backend/tests/personal/taskValidation.test.ts#L10) | AC-006-1 | task defaults to NORMAL and valid subtasks |
| [L19](../../backend/tests/personal/taskValidation.test.ts#L19) | AC-006-2 | empty titles and unknown fields are rejected |
| [L28](../../backend/tests/personal/taskValidation.test.ts#L28) | TECH | deadline requires a valid date and an explicit timezone |
| [L42](../../backend/tests/personal/taskValidation.test.ts#L42) | AC-006-2 | PATCH rejects empty, system fields and invalid subtasks |
| [L55](../../backend/tests/personal/taskValidation.test.ts#L55) | AC-010-4 | personal view accepts only configured modes |

## Frontend

### `frontend/tests/e2e/ai-suggestion.spec.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L274](../../frontend/tests/e2e/ai-suggestion.spec.ts#L274) | AC-027-6 | Host sees pf-ai-fab and opens AiTaskSuggestionModal; Worker does not get the control |
| [L311](../../frontend/tests/e2e/ai-suggestion.spec.ts#L311) | AC-027-1, AC-027-5, AC-027-21 | Paste text generates an unsaved task preview; empty text is rejected |
| [L356](../../frontend/tests/e2e/ai-suggestion.spec.ts#L356) | AC-027-2 | Host uploads a PDF from memory and sees the draft preview |
| [L384](../../frontend/tests/e2e/ai-suggestion.spec.ts#L384) | AC-027-2 | Host uploads a DOCX from memory and sees the draft preview |
| [L413](../../frontend/tests/e2e/ai-suggestion.spec.ts#L413) | AC-027-3 | Unsupported and over-limit files are rejected by current FE validation |
| [L459](../../frontend/tests/e2e/ai-suggestion.spec.ts#L459) | AC-027-14, AC-027-15, AC-027-16 | Edited preview payload is confirmed and appears in group tasks |
| [L531](../../frontend/tests/e2e/ai-suggestion.spec.ts#L531) | AC-027-25, AC-027-26 | Empty AI results and server errors keep the modal on input with feedback |
| [L586](../../frontend/tests/e2e/ai-suggestion.spec.ts#L586) | AC-027-29 | Mocked daily quota error shows the FE quota message and keeps input |
| [L623](../../frontend/tests/e2e/ai-suggestion.spec.ts#L623) | UC-027 | A confirm API error keeps the edited preview available for retry |

### `frontend/tests/e2e/auth.spec.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L5](../../frontend/tests/e2e/auth.spec.ts#L5) | TECH | LandingPage navigates cleanly to LoginPage via Get started without runtime errors |
| [L20](../../frontend/tests/e2e/auth.spec.ts#L20) | AC-002-1, AC-016-2 | ProtectedRoute guards unauthenticated, missing-username, and pending-invitation users |
| [L53](../../frontend/tests/e2e/auth.spec.ts#L53) | AC-028-1, AC-005-1 | LoginPage validates inputs, handles wrong password, toggles password, signs in & out |
| [L88](../../frontend/tests/e2e/auth.spec.ts#L88) | AC-028-2, AC-028-3, AC-028-4 | RegisterPage validates form, prevents duplicate email, and shows Check your email |
| [L141](../../frontend/tests/e2e/auth.spec.ts#L141) | AC-029-0, AC-029-1, AC-029-2 | ForgotPasswordPage handles server error & retry; ResetPasswordPage guards missing/expired tokens & Cancel |
| [L179](../../frontend/tests/e2e/auth.spec.ts#L179) | AC-002-2, AC-002-3, AC-005-1 | ChooseUsernamePage checks availability, supports suggestions, uppercase normalization & Sign out |
| [L234](../../frontend/tests/e2e/auth.spec.ts#L234) | TECH | Responsive Mobile (390x844): LoginPage renders cleanly with no runtime error or horizontal overflow |

### `frontend/tests/e2e/browser-integration.spec.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L599](../../frontend/tests/e2e/browser-integration.spec.ts#L599) | AC-020-3, AC-020-5, AC-020-9 | combined member/status filters and Previous/Next send exact page queries |
| [L659](../../frontend/tests/e2e/browser-integration.spec.ts#L659) | AC-017-1, AC-017-2, UC-018, AC-021-3, AC-019-1, AC-022-1 | task and subtask actions use service payloads and refresh page state |
| [L783](../../frontend/tests/e2e/browser-integration.spec.ts#L783) | AC-022-5, AC-022-6 | conflict refreshes the current subtask and concurrent delete reports semantic status |
| [L883](../../frontend/tests/e2e/browser-integration.spec.ts#L883) | AC-020-21 | task.changed SSE refreshes the open chat task from the server |
| [L935](../../frontend/tests/e2e/browser-integration.spec.ts#L935) | AC-027-14, AC-027-15, AC-027-16 | edited AI text preview is confirmed and appears in GroupTasksPage |
| [L1005](../../frontend/tests/e2e/browser-integration.spec.ts#L1005) | AC-027-2 | ${kind} draft upload uses multipart and renders the returned task |
| [L1032](../../frontend/tests/e2e/browser-integration.spec.ts#L1032) | AC-027-3 | rejects a file above the current 20 MiB FE limit before calling the AI endpoint |
| [L1057](../../frontend/tests/e2e/browser-integration.spec.ts#L1057) | AC-027-29 | quota response retains AI input and displays the FE quota state only |
| [L1091](../../frontend/tests/e2e/browser-integration.spec.ts#L1091) | AC-027-26 | server error leaves the AI dialog open with its text available for retry |
| [L1120](../../frontend/tests/e2e/browser-integration.spec.ts#L1120) | AC-004-1 | username change payload updates both profile sections |
| [L1145](../../frontend/tests/e2e/browser-integration.spec.ts#L1145) | AC-004-3 | username conflict rolls back account state and keeps the dialog retryable |
| [L1173](../../frontend/tests/e2e/browser-integration.spec.ts#L1173) | AC-030-1, AC-030-2 | theme UI, DOM, storage, and reload stay consistent |
| [L1203](../../frontend/tests/e2e/browser-integration.spec.ts#L1203) | AC-030-3 | theme storage exception reports fallback while updating the document |
| [L1231](../../frontend/tests/e2e/browser-integration.spec.ts#L1231) | AC-016-1 (accept), AC-016-4 (decline) | invitation ${action} posts the exact path/action and shows returned state |
| [L1266](../../frontend/tests/e2e/browser-integration.spec.ts#L1266) | AC-016-3 | expired invitation response displays the service error without backend assertions |

### `frontend/tests/e2e/calendar.spec.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L5](../../frontend/tests/e2e/calendar.spec.ts#L5) | AC-012-1, AC-012-2, AC-012-3, AC-012-5 | excludes undated items, navigates controls & MiniMonth, inspects details & syncs My Tasks -> Calendar |
| [L149](../../frontend/tests/e2e/calendar.spec.ts#L149) | AC-012-4 | opens CalendarDayTasks via View all in Week & Month views and navigates into Task details |
| [L206](../../frontend/tests/e2e/calendar.spec.ts#L206) | TECH | Responsive Mobile (390x844): CalendarPage loads cleanly without runtime errors or horizontal overflow |

### `frontend/tests/e2e/email-verification.spec.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L3](../../frontend/tests/e2e/email-verification.spec.ts#L3) | AC-028-4 | registration shows check email without a resend action |
| [L19](../../frontend/tests/e2e/email-verification.spec.ts#L19) | AC-028-4 | valid verification link activates once and offers login |
| [L33](../../frontend/tests/e2e/email-verification.spec.ts#L33) | AC-028-4 | expired link only offers a fresh registration |

### `frontend/tests/e2e/group-tasks-chat.spec.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L470](../../frontend/tests/e2e/group-tasks-chat.spec.ts#L470) | AC-020-3, AC-020-5, AC-020-6, AC-020-9 | Member and status filters combine and reset to page one |
| [L570](../../frontend/tests/e2e/group-tasks-chat.spec.ts#L570) | AC-020-9 | Task pagination moves forward and backward with the selected page data |
| [L614](../../frontend/tests/e2e/group-tasks-chat.spec.ts#L614) | AC-017-1, AC-017-2, AC-017-3, AC-017-4 | Host creates a validated task and assigns a current member |
| [L660](../../frontend/tests/e2e/group-tasks-chat.spec.ts#L660) | AC-018-1, AC-018-2, AC-021-3, AC-019-1 | Host edits, reassigns, changes status, unassigns, and deletes a task |
| [L729](../../frontend/tests/e2e/group-tasks-chat.spec.ts#L729) | AC-017-7, AC-018-4, AC-019-2, AC-021-2 | Worker cannot create, edit, or delete tasks but can update status |
| [L768](../../frontend/tests/e2e/group-tasks-chat.spec.ts#L768) | AC-022-1, AC-022-4 | Members add, complete, rename, and validate subtasks |
| [L866](../../frontend/tests/e2e/group-tasks-chat.spec.ts#L866) | AC-022-5 | Conflict keeps local text and Use latest title saves the current version |
| [L922](../../frontend/tests/e2e/group-tasks-chat.spec.ts#L922) | AC-022-5 | Conflict Save mine sends the latest titleVersion |
| [L975](../../frontend/tests/e2e/group-tasks-chat.spec.ts#L975) | AC-022-5 | A subtask deleted while editing disappears and shows the semantic toast |
| [L1018](../../frontend/tests/e2e/group-tasks-chat.spec.ts#L1018) | AC-022-6 | Cancel, Escape, and outside click dismiss inline delete confirmation without DELETE |
| [L1076](../../frontend/tests/e2e/group-tasks-chat.spec.ts#L1076) | AC-022-6 | Confirmed subtask deletion sends one request and locks the action while pending |
| [L1146](../../frontend/tests/e2e/group-tasks-chat.spec.ts#L1146) | AC-022-6 | If another member deletes before confirmation, remove the row and show the semantic toast |
| [L1183](../../frontend/tests/e2e/group-tasks-chat.spec.ts#L1183) | AC-023-1, AC-023-4, AC-023-5 | Chat blocks blank messages and sends trimmed content once with the author |
| [L1227](../../frontend/tests/e2e/group-tasks-chat.spec.ts#L1227) | AC-023-6, AC-023-7 | A comment.created SSE event refreshes the open chat with another member's message |
| [L1287](../../frontend/tests/e2e/group-tasks-chat.spec.ts#L1287) | AC-020-21 | task.changed SSE refreshes the current group task list |

### `frontend/tests/e2e/groups.spec.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L138](../../frontend/tests/e2e/groups.spec.ts#L138) | AC-032-1, AC-032-2 | My Teams filters by role and team name |
| [L178](../../frontend/tests/e2e/groups.spec.ts#L178) | AC-014-1 | Host creates a team and the request is trimmed |
| [L224](../../frontend/tests/e2e/groups.spec.ts#L224) | AC-014-1 | Failed team creation reports an error without showing a new team |
| [L259](../../frontend/tests/e2e/groups.spec.ts#L259) | AC-020-4 | Team workspace route renders the current group task page |
| [L311](../../frontend/tests/e2e/groups.spec.ts#L311) | AC-026-1, AC-026-3 | Assigned group tasks show subtasks and link to their source team |
| [L377](../../frontend/tests/e2e/groups.spec.ts#L377) | AC-026-6 | Assigned task date filter and pagination use the frontend API query |
| [L462](../../frontend/tests/e2e/groups.spec.ts#L462) | AC-026-5 | Assigned group tasks show an empty state when there are no results |

### `frontend/tests/e2e/invitations-profile.spec.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L99](../../frontend/tests/e2e/invitations-profile.spec.ts#L99) | AC-016-1 | Accept invitation submits the action and displays the accepted group |
| [L130](../../frontend/tests/e2e/invitations-profile.spec.ts#L130) | AC-016-4 | Decline invitation submits the action and displays the declined state |
| [L159](../../frontend/tests/e2e/invitations-profile.spec.ts#L159) | AC-016-3 | Invalid invitation links show an error and do not call the response API |
| [L180](../../frontend/tests/e2e/invitations-profile.spec.ts#L180) | AC-016-3 | Expired invitation API response is shown without backend-side assertions |
| [L207](../../frontend/tests/e2e/invitations-profile.spec.ts#L207) | AC-003-1, AC-004-2 | Profile shows the signed-in user and validates username changes |
| [L271](../../frontend/tests/e2e/invitations-profile.spec.ts#L271) | AC-004-1 | A valid username is normalized, saved, and shown after the dialog closes |
| [L300](../../frontend/tests/e2e/invitations-profile.spec.ts#L300) | AC-004-3 | A mocked username conflict during save keeps the current profile unchanged |
| [L327](../../frontend/tests/e2e/invitations-profile.spec.ts#L327) | AC-030-1, AC-030-2 | Settings defaults to Light, switches to Dark, and persists after reload |
| [L360](../../frontend/tests/e2e/invitations-profile.spec.ts#L360) | AC-030-3 | Settings reports localStorage write failure but applies the selected theme |
| [L384](../../frontend/tests/e2e/invitations-profile.spec.ts#L384) | AC-031-1, AC-031-2, AC-031-3 | HelpDocsPage renders guides and topic/search/FAQ interactions |
| [L440](../../frontend/tests/e2e/invitations-profile.spec.ts#L440) | TECH | NotFoundPage shows 404 content and its Open Workspace link navigates to the app |

### `frontend/tests/e2e/personal-tasks.spec.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L5](../../frontend/tests/e2e/personal-tasks.spec.ts#L5) | AC-006-1, AC-006-2, AC-006-4, AC-007-1, AC-008-1, AC-009-1, AC-010-4, AC-011-1, AC-011-2, AC-011-3 | CRUD, DeadlineFields clock, subtasks, reopen Completed, Importance toggle & View: Time persistence |
| [L155](../../frontend/tests/e2e/personal-tasks.spec.ts#L155) | UC-010 | recovers from initial load Error via Retry, shows Empty state, and passes Tablet (768x1024) layout |
| [L185](../../frontend/tests/e2e/personal-tasks.spec.ts#L185) | TECH | Mobile (390x844): detects pre-existing horizontal overflow defect in PersonalPage CSS |

### `frontend/tests/integration/authFlows.test.tsx`

| Source | References | Test / assertion block |
|---|---|---|
| [L46](../../frontend/tests/integration/authFlows.test.tsx#L46) | TECH | renders LandingPage navigation links to sign in |
| [L58](../../frontend/tests/integration/authFlows.test.tsx#L58) | AC-028-1 | handles auth retry, passwordUpdated notice, validation, invalid credentials, and login success |
| [L108](../../frontend/tests/integration/authFlows.test.tsx#L108) | AC-028-2, AC-028-3, AC-028-4 | validates RegisterPage, renders Check your email, and handles VerifyEmailPage states |
| [L210](../../frontend/tests/integration/authFlows.test.tsx#L210) | AC-029-0, AC-029-1, AC-029-2 | covers ForgotPasswordPage server errors, ResetPasswordPage expired-token & cancel, and valid reset |
| [L296](../../frontend/tests/integration/authFlows.test.tsx#L296) | AC-002-1, AC-002-2, AC-002-3, AC-005-1 | checks ChooseUsernamePage suggestions, uppercase normalization, sign out, and ProtectedRoute guards |

### `frontend/tests/integration/calendarFlow.test.tsx`

| Source | References | Test / assertion block |
|---|---|---|
| [L32](../../frontend/tests/integration/calendarFlow.test.tsx#L32) | AC-012-2, AC-012-3, AC-012-3-G, AC-012-5, AC-012-6 | integrates CalendarPage, CalendarControlsBar, TimeBlockGrid, MiniMonthCalendar, and CalendarTaskDialogs |
| [L166](../../frontend/tests/integration/calendarFlow.test.tsx#L166) | AC-012-6 | Assertion block: Selected day summary |
| [L172](../../frontend/tests/integration/calendarFlow.test.tsx#L172) | AC-012-5 | Assertion block: Calendar view switch |
| [L178](../../frontend/tests/integration/calendarFlow.test.tsx#L178) | AC-012-3 | Assertion block: Read-only personal details |
| [L187](../../frontend/tests/integration/calendarFlow.test.tsx#L187) | AC-012-3-G | Assertion block: Group task details and team link |
| [L197](../../frontend/tests/integration/calendarFlow.test.tsx#L197) | AC-012-2 | Assertion block: Task creation and calendar refresh |
| [L211](../../frontend/tests/integration/calendarFlow.test.tsx#L211) | AC-012-5 | Assertion block: Calendar navigation |
| [L222](../../frontend/tests/integration/calendarFlow.test.tsx#L222) | AC-012-6 | Assertion block: Empty selected day |
| [L232](../../frontend/tests/integration/calendarFlow.test.tsx#L232) | AC-012-1, AC-012-4, AC-012-5 | excludes undated tasks, opens CalendarDayTasks (View all), handles overdue pill & load retry |
| [L320](../../frontend/tests/integration/calendarFlow.test.tsx#L320) | TECH | isolates TimeBlockModal, UnscheduledTasksCard states, and TimeBlockGrid schedule task toggle |

### `frontend/tests/integration/personalTasksFlow.test.tsx`

| Source | References | Test / assertion block |
|---|---|---|
| [L41](../../frontend/tests/integration/personalTasksFlow.test.tsx#L41) | AC-006-1, AC-006-5, AC-006-6, AC-007-1, AC-008-1, AC-009-1, AC-010-4, AC-010-8, AC-010-10, AC-011-1, AC-011-2, AC-011-3 | completes task CRUD, subtask toggle, view switching, importance toggle, and stats updates |
| [L175](../../frontend/tests/integration/personalTasksFlow.test.tsx#L175) | AC-006-5 | Assertion block: Quick Add |
| [L182](../../frontend/tests/integration/personalTasksFlow.test.tsx#L182) | AC-006-1, AC-006-6 | Assertion block: Task dialog and date selection |
| [L215](../../frontend/tests/integration/personalTasksFlow.test.tsx#L215) | AC-009-1 | Assertion block: Subtask creation |
| [L224](../../frontend/tests/integration/personalTasksFlow.test.tsx#L224) | AC-009-1 | Assertion block: Subtask toggle |
| [L232](../../frontend/tests/integration/personalTasksFlow.test.tsx#L232) | AC-011-1, AC-011-2, AC-011-3, AC-010-10 | Assertion block: Complete and reopen |
| [L248](../../frontend/tests/integration/personalTasksFlow.test.tsx#L248) | AC-007-1, AC-010-8 | Assertion block: Importance changes |
| [L268](../../frontend/tests/integration/personalTasksFlow.test.tsx#L268) | AC-010-4 | Assertion block: Switch personal view |
| [L275](../../frontend/tests/integration/personalTasksFlow.test.tsx#L275) | AC-008-1 | Assertion block: Delete task |
| [L284](../../frontend/tests/integration/personalTasksFlow.test.tsx#L284) | AC-010-1, AC-010-2, AC-010-6, AC-010-7, AC-010-11 | sorts Importance vs Time lists accurately without search/filter controls |
| [L460](../../frontend/tests/integration/personalTasksFlow.test.tsx#L460) | UC-006, UC-007, UC-008, UC-010 | recovers from initial Error via Retry, renders Empty state, and alerts cleanly on CRUD API failures |

### `frontend/tests/unit/accountApi.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L18](../../frontend/tests/unit/accountApi.test.ts#L18) | AC-004-1, AC-004-2 | username availability query and change request preserve their API contracts |
| [L51](../../frontend/tests/unit/accountApi.test.ts#L51) | TECH | current-user API treats 401 as signed out and surfaces server failures |
| [L71](../../frontend/tests/unit/accountApi.test.ts#L71) | AC-028-3 | account validation helpers reject malformed email and weak passwords |

### `frontend/tests/unit/authValidation.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L44](../../frontend/tests/unit/authValidation.test.ts#L44) | TECH | validates email addresses across empty, malformed, oversized, and valid inputs |
| [L53](../../frontend/tests/unit/authValidation.test.ts#L53) | TECH | validates password length bounds for sign-in |
| [L61](../../frontend/tests/unit/authValidation.test.ts#L61) | AC-028-3 | enforces uppercase letter and special character rules for new passwords |
| [L71](../../frontend/tests/unit/authValidation.test.ts#L71) | TECH | stores only strictly formatted invitation token paths in sessionStorage |
| [L94](../../frontend/tests/unit/authValidation.test.ts#L94) | AC-028-1 | returns AuthUser on successful loginWithPassword and throws backend message on 401 |
| [L117](../../frontend/tests/unit/authValidation.test.ts#L117) | AC-028-4 | handles register response both with and without immediate session |
| [L153](../../frontend/tests/unit/authValidation.test.ts#L153) | AC-029-1, AC-029-2, AC-028-4, AC-005-1 | enforces expected 202/200 envelopes on forgot-password, reset-password, verify-email, me, username & logout |

### `frontend/tests/unit/calendarUtils.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L41](../../frontend/tests/unit/calendarUtils.test.ts#L41) | TECH | shifts days and months safely including leap-year/month-end clamping |
| [L49](../../frontend/tests/unit/calendarUtils.test.ts#L49) | TECH | computes Monday-anchored 7-day weeks and 42-cell month grids |
| [L67](../../frontend/tests/unit/calendarUtils.test.ts#L67) | TECH | formats 12-hour times, compact ranges, durations, and range headings |
| [L93](../../frontend/tests/unit/calendarUtils.test.ts#L93) | TECH | assigns side-by-side columns for overlapping blocks and finds free slots |

### `frontend/tests/unit/groupsApi.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L22](../../frontend/tests/unit/groupsApi.test.ts#L22) | AC-020-3, AC-020-5, AC-020-9 | group-task filters and pagination build the expected query |
| [L55](../../frontend/tests/unit/groupsApi.test.ts#L55) | AC-020-3 | all-filters query omits optional status and assignee parameters |
| [L73](../../frontend/tests/unit/groupsApi.test.ts#L73) | TECH | group API preserves HTTP ${status} and server error message |
| [L98](../../frontend/tests/unit/groupsApi.test.ts#L98) | AC-017-1 | task creation sends the JSON contract and includes session credentials |
| [L126](../../frontend/tests/unit/groupsApi.test.ts#L126) | AC-022-1 | subtask deletion accepts a 204 response without parsing JSON |
| [L141](../../frontend/tests/unit/groupsApi.test.ts#L141) | AC-027-1 | AI text drafting sends the text JSON to the encoded group endpoint |
| [L159](../../frontend/tests/unit/groupsApi.test.ts#L159) | AC-027-2 | AI file drafting uses multipart FormData without forcing a JSON content type |
| [L182](../../frontend/tests/unit/groupsApi.test.ts#L182) | AC-027-14, AC-027-15 | AI confirmation sends the final tasks payload |
| [L204](../../frontend/tests/unit/groupsApi.test.ts#L204) | AC-027-27, AC-027-29 | AI draft quota errors expose retry seconds and daily classification |
| [L231](../../frontend/tests/unit/groupsApi.test.ts#L231) | AC-015-1 | invitation creation uses the encoded group endpoint and username JSON |

### `frontend/tests/unit/personalTasksUtils.test.ts`

| Source | References | Test / assertion block |
|---|---|---|
| [L32](../../frontend/tests/unit/personalTasksUtils.test.ts#L32) | BR-TASK-07 | evaluates overdue timing using UTC+7 deadline and excludes completed or undated tasks |
| [L57](../../frontend/tests/unit/personalTasksUtils.test.ts#L57) | BR-TASK-01 | converts task statuses and maps backend UTC deadlines into Asia/Ho_Chi_Minh fields |
| [L98](../../frontend/tests/unit/personalTasksUtils.test.ts#L98) | AC-010-4, AC-006-1 | serializes +07:00 deadlines, strips temporary subtask IDs, and sends view preference |
| [L161](../../frontend/tests/unit/personalTasksUtils.test.ts#L161) | AC-010-5 | useTaskDeadlineClock marks tasks overdue on deadline timer and tab focus |
| [L210](../../frontend/tests/unit/personalTasksUtils.test.ts#L210) | BR-TASK-01 | task status mapping covers all frontend statuses |
| [L225](../../frontend/tests/unit/personalTasksUtils.test.ts#L225) | BR-TASK-07 | deadline helper distinguishes overdue, completed, and missing deadlines |

