# To-do App with AI

A web to-do app with a Personal Mode and a Group Mode (Host / Worker), with AI-assisted task creation from pasted text, PDF or DOCX for group Hosts.

**Stack:** React (Vite) · Node.js + Express (TypeScript) · PostgreSQL

## Repository layout

```
todo-ai/
├── backend/     # Express API (TypeScript)
├── frontend/    # React app (Vite)
└── README.md
```

## Backend structure

All backend code lives in `backend/src`. A request flows through the layers in this order:

**route → (middleware) → controller → service → repo → database**

| Folder | Responsibility | Should NOT |
|---|---|---|
| `config/` | Environment variables (`env.ts`) and the Postgres connection pool (`db.ts`) | Contain business logic |
| `routes/` | Map URL + HTTP method to a controller and attach middlewares | Contain logic |
| `middlewares/` | Code that runs before controllers: JWT auth, input validation, error handler | Contain business rules |
| `controllers/` | Read the request (`req`), call a service, send the response (`res`) | Write SQL or check permissions |
| `services/` | Business rules and permissions grouped by feature | Touch `req`/`res` or write SQL |
| `repo/` | All SQL queries (the only layer that talks to the database) | Make business decisions |

Other files:
- `app.ts`: creates the Express app and registers middlewares and routes
- `server.ts`: starts the server (listens on the port)

`backend/db/migrations/`: numbered SQL files that define the database schema.

> Folders are created as features need them, so some may not exist yet.

## Getting started 

### 1. Install the tools

- Node.js 22 LTS (22.22.2+ in the 22.x release line) or Node.js 24 LTS (24.15.0+ in the 24.x release line; check with `node -v`). The frontend test dependencies require a supported Node.js version.
- Git
- PostgreSQL 15+ (remember the password of the `postgres` user and keep port `5432`)

### 2. Clone the repo

```bash
git clone https://github.com/202417166-NguyenTranNhatMinh/Intro-to-SE-Todo-App.git
```

### 3. Create your local database

Open pgAdmin (Query Tool) or `psql` and run:

```sql
CREATE DATABASE todo_ai;
```

Each member uses their own local database. The shared part is the schema (migration files in git), not the data.

### 4. Set up the backend

```bash
cd backend
npm install
```

Create your `.env`:

```bash
# Windows PowerShell
Copy-Item .env.example .env
```

Open `.env` and configure your PostgreSQL password, frontend URL, Google OAuth credentials and a long random JWT secret. Register the callback URL shown in `.env.example` in your Google OAuth configuration:

```
PORT=4000
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/todo_ai
```

Never commit `.env`.

Apply database migrations, then start the backend:

```bash
npm run db:migrate
```


```bash
npm run dev
```

You should see `Backend running on http://localhost:4000`.

### 5. Set up the frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the URL it prints (usually `http://localhost:5173`). Requests to `/api` are proxied to the backend on port 4000 (see `frontend/vite.config.ts`), so the backend must be running.

## Backend scripts

Backend tests are grouped by feature under `backend/tests/`:

- `ai/` — AI suggestions, document extraction, validation and confirmation (including fixtures).
- `auth/` — email/password, Google sign-in, sessions and username concurrency.
- `personal/` — personal tasks, subtasks and validation.
- `groups/` — teams, group tasks, comments and SSE.
- `invitations/` — group invitation flows.
- `common/` — shared API contracts, HTTP and utility tests.

The test commands still select tests by testing level, independently of the feature folders.

| Command | What it does |
|---|---|
| `npm run dev` | Run the server with auto-restart (tsx watch) |
| `npm run db:migrate` | Apply pending SQL migrations to the database in `DATABASE_URL` |
| `npm test` | Run all `.test.ts` files recursively; database tests are opt-in |
| `npm run test:unit` | Run the configured unit tests |
| `npm run test:integration` | Run the configured integration tests |
| `npm run test:e2e` | Run the configured backend E2E tests |
| `npm run test:all` | Run all `.test.ts` files and the AI PostgreSQL integration suite |
| `npm run typecheck` | Check types without building |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run the compiled build from `dist/` |

## Frontend testing

All frontend tests live under `frontend/tests/`:

- `unit/` — Vitest unit tests for API clients, validation, utilities and hooks.
- `integration/` — Vitest + React Testing Library tests for component/page flows.
- `e2e/` — Playwright browser tests, including browser-level integration scenarios with mocked API responses.

Run these commands from `frontend/`:

| Command | What it does |
| --- | --- |
| `npm test` | Run unit and integration tests with Vitest |
| `npm run test:unit` | Run only unit tests |
| `npm run test:integration` | Run only React integration tests |
| `npm run test:e2e` | Run all Playwright browser tests on Chromium |
| `npm run test:e2e:ui` | Open Playwright's interactive test runner |

Install Chromium once with `npx playwright install chromium` if needed. Playwright starts the Vite dev server (or reuses it locally). Because the browser tests mock API responses, they do not verify the real backend/database; run backend tests separately.

## Team workflow

- Never push directly to `main`. Create a branch (`feature/auth`, `fix/task-order`), open a pull request, and get at least one review.
- Pull `main` often to avoid big merge conflicts.
- Commit `package.json` and `package-lock.json`. Never commit `node_modules/`, `dist/` or `.env`.
- Database changes will go through numbered migration files in `backend/db/migrations/`. Never edit a migration that has already been merged; add a new one instead.
- If you add a new environment variable, add it to `.env.example` too (with a dummy value) so everyone knows it exists.

### Requirements traceability

Follow the root [AGENTS.md](AGENTS.md) workflow when adding, changing or removing requirements, implementation or related tests.

The [Requirements Index](specs/requirements-index.md) is the single source of truth for US–UC–BR relationships and UC scope. Edit only its **UC, Scope, US and BR** columns when changing relationships; the generated Feature / Use Case and AC columns are derived from the definitions in the [specs](specs/REQ-001-pulseflow-v1.md).

The two indexes centralize traceability:

- US, UC, BR and AC definitions live in their respective feature/shared files, without duplicated mapping lists. Look up their IDs in the Requirements Index.
- The [Test AC Index](docs/testing/test-ac-index.md) maps requirements to tests and tests back to requirements. Look up an AC ID there to find its tests.
- The forward index is grouped by feature, use case and acceptance criterion, with separate Backend and Frontend source links.
- The reverse index lists declarations and annotated assertion blocks with links back to their AC, UC or BR. An empty AC entry does not establish a test failure or a coverage percentage.

From the repository root, after installing the existing frontend dependencies:

```powershell
node scripts/traceability.mjs --write
node scripts/traceability.mjs --check
node scripts/traceability.test.mjs
```

- `--write` validates the authoritative index against the requirement definitions, regenerates only the Requirements Index (derived columns and links) and the Test AC Index. It never rewrites the requirement definitions. Commit the indexes along with the specs and tests that changed.
- `--check` makes no changes and exits nonzero if requirement IDs, duplicate/orphan central relationships, AC parent sections, test labels, local Markdown links, or generated files are invalid or stale.
- The self-tests exercise generation, changing a relationship through the central index alone, idempotence and validation failures using temporary fixtures. The script uses TypeScript from the frontend's existing devDependencies; no additional package or running application/database is required.

Use explicit leading labels such as `[AC-027-3]`, `[UC-027]`, `[BR-AI-03]`, `[TECH]` or `[SUITE]` for named tests; use full AC IDs in assertion annotations, for example `// [AC-027-3] Validate file size`. The script recognizes conventional Node test, Vitest and Playwright declarations in Backend and Frontend test files, including parameterized titles, and AC comments. TODO/FIXME notes are not mapped as evidence. Local inline Markdown file, heading and source-line links are checked; external URL availability is not checked.

Before submitting a PR, update the relevant specs, implementation and test cases, regenerate traceability, run the check, then run the appropriate actual test suites. A successful traceability check is **not** a passing application test report.


## Database migrations

From `backend/`, run `npm run db:migrate` after setting `DATABASE_URL` in `.env`. The runner reads numbered `.sql` files in `backend/db/migrations/` in filename order. It records each applied filename and SHA-256 checksum in `schema_migrations`; rerunning skips applied files and stops if an applied file has changed. The runner also recognizes the exact old and reformatted checksums for migrations 002–004, so databases created before the formatting update remain compatible. Each migration runs in a transaction, and a PostgreSQL advisory lock prevents concurrent runners. Add a new numbered file for each schema change; do not edit applied migrations. SQL files must be compatible with running in a transaction.

For an existing local database where SQL was applied manually, first compare the actual schema against each migration file. Only after verifying that a file was fully applied, record it without executing its SQL, for example:

```bash
npm run db:migrate -- --baseline 001_create_users.sql 002_create_tasks.sql
npm run db:migrate
```

List only files already fully applied; baselining does not inspect or change the existing schema. If a migration was only partially applied, reconcile the schema manually before baselining. Back up data before making schema changes.

## API contracts and errors

Group services by feature under `backend/src/services/`. Controllers and tests import the module directly from its feature folder.

| Folder | Responsibility |
| --- | --- |
| `auth/` | Sign-in, registration, password recovery and usernames |
| `personal/` | Personal tasks and subtasks |
| `groups/` | Teams, group tasks, comments and SSE |
| `invitations/` | Invitations, email templates and icons |
| `ai/` | Document extraction, validation, redaction, draft limits, generation and confirmation |

AI confirmation uses the group task and event services. See the [AI design](docs/api/ai.md) for the flow.

Backend request and response types are in `backend/src/contracts/`. The current API specification is [`docs/design/openapi.yaml`](docs/design/openapi.yaml), which can be opened in an OpenAPI viewer. It describes the endpoints implemented today, with proposals kept separately under x-personal-proposal.

JSON success and error responses use `{ "status": 200, "message": "Success", "data": ... }`; `status` matches the HTTP status. Errors use the same shape with an appropriate status and normally `data: null`. Unexpected errors return a generic 500 message. Google OAuth endpoints redirect, and successful task deletion and logout return HTTP 204 without a body. The task API remains authenticated and scoped to the current user.

This response envelope changes the previous task and health JSON response format; clients must read the payload from `data` (the frontend auth client has been updated).

## Personal tasks

After Google or password sign-in, users without a username choose one first. Pending invitations take precedence over the default `/personal` destination. The API stores personal task importance, deadlines, subtasks, and the account's selected view in PostgreSQL. Run `npm run db:migrate` in `backend` to apply migration 003 to existing databases; no reset is required. Legacy date-only deadlines are converted to 23:59 in Vietnam time and completed subtasks retain their state. Migration 004 removes legacy task priority tags, positions and AI notes, along with the obsolete subtask completion and position columns; any data in those removed fields is deleted. Subtask statuses are preserved by migration 003. Existing frontend-only localStorage data is not automatically imported.

To run the PostgreSQL integration test, configure `backend/.env` and run from `backend`:

```powershell
$env:RUN_DB_INTEGRATION = "1"
npm test
```

The integration test creates a randomly named temporary schema and removes it afterwards; it requires permission to create schemas. Normal `npm test` skips this database test.

## Username onboarding

After either sign-in method, new and existing users without a username must choose one before using task APIs. A username contains 3–30 ASCII letters, digits or underscores, is stored lowercase, is unique without regard to case, and can be changed later in Profile. The UI checks availability after 500 ms; confirmation is checked again against the database unique index. Apply migration 005 with `npm run db:migrate` from `backend/`. Existing accounts keep their data and select a username on their next visit.

`GET /api/users/username-availability?username=...` checks availability, and `PATCH /api/users/me/username` confirms it. Both require a session cookie from Google or password sign-in. See the group invitation section below for inviting by username.

## Account access and AI setup

Run `npm run db:migrate` in `backend` through migration 015. Registration with an email and password and Google sign-in share one account per normalized email. See [Auth API](docs/api/auth.md). Password registration requires a one-time verification link (30 minutes); no resend. Password recovery and verification use the same Resend credentials as invitations. Accounts created before migration 015 keep their login access.

For AI suggestions, run `npm ci` in `backend`, set `AI_API_KEY` and `AI_MODEL` in `backend/.env`, and restart the server. Gemini is the default. Set `AI_PROVIDER=openai` for OpenAI. Only a Host can generate and confirm drafts. Each upload accepts one PDF or DOCX up to 20 MiB. See [AI API](docs/api/ai.md) and [AI design](docs/api/ai.md).

## Group invitation emails

Apply migration 007 with `npm run db:migrate` in `backend/`. Configure `RESEND_API_KEY`, `RESEND_FROM` (a sender on a domain verified in Resend) and `FRONTEND_URL` in `backend/.env`. Invitation emails link back to that frontend URL; deployed environments must use a URL reachable by recipients. Without Resend settings the invitation endpoint returns 503. Keep the API key private.

A Host sends `POST /api/groups/:groupId/invitations` with `{ "username": "member_name" }`. The backend looks up the recipient email without returning it to the Host, sends the invitation and returns its expiration time. An unanswered invitation expires after 6 days; an unexpired pending invitation cannot be resent.

Email links open the frontend, which asks the recipient to sign in if necessary and then posts an acceptance or rejection. Only the invited account can respond. The invitation link is kept in the same browser tab while the user signs in. My Teams and group task pages are available; invitation responses remain email-based and invitation revocation is not yet implemented.

Feature guides list API operations first, followed by implementation details. Plan covers pending work within agreed scope. See [Auth](docs/api/auth.md), [Profile](docs/api/profile.md), [My Tasks](docs/api/personal-tasks.md), [Calendar](docs/api/calendar.md), [Teams](docs/api/group.md), [Group Tasks](docs/api/group-tasks.md), [Comments](docs/api/comments.md), [AI](docs/api/ai.md), [Settings](docs/api/settings.md), [Health](docs/api/health.md), [ERD](docs/design/erd.md) and [OpenAPI](docs/design/openapi.yaml).

Run `RUN_DB_INTEGRATION=1 npm test` (PowerShell: `$env:RUN_DB_INTEGRATION='1'; npm test`) from `backend/` to exercise the invitation flow with a mocked Resend endpoint; this does not send real email.
