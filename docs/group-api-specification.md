# Group Mode API Specification

**Status:** Implemented endpoints are documented below. Endpoints explicitly marked as not implemented are proposals only.

**Base path:** `/api`

**Authentication:** the `session` HttpOnly cookie, issued by Google or password sign-in. Group routes also require the signed-in user to have selected a username.

**Canonical contract:** [OpenAPI specification](openapi/openapi.yaml)

This document summarizes the Group Mode API currently implemented by the backend. The source of truth for request and response schemas is the backend contract code and the OpenAPI document linked above.

## Common behavior

- The backend derives the acting user from the verified session cookie. Clients cannot choose their own user ID or role.
- Group access is limited to the Host and accepted Workers. A caller who is not a member receives `404` for group resources.
- Host-only operations return `403` to a known Worker. Host and Worker can read group tasks, change task status, and manage group task subtasks and comments.
- Group tasks have no `importance` field. Status values are `TODO`, `IN_PROGRESS`, and `DONE`.
- Deadlines are ISO 8601 date-times with an explicit offset, or `null`. The API does not accept date-only strings.
- Success and error JSON responses use `{ "status": number, "message": string, "data": ... }`. Successful deletes and logout return `204` without a response body.
- Validation errors return `400` and may include `data.errors`. Missing/invalid authentication returns `401`; inaccessible resources return `404`; state conflicts return `409`; unexpected errors return a generic `500` response.

## Groups and members

| Method | Endpoint | Access | Behavior |
| --- | --- | --- | --- |
| `GET` | `/api/groups` | Authenticated user with username | Lists groups the user belongs to, including role, member/task counts, summary statistics, and up to three members. |
| `POST` | `/api/groups` | Authenticated user with username | Creates a group; the caller becomes Host and is inserted as a member in the same transaction. |
| `GET` | `/api/groups/{groupId}/members` | Group member | Lists group members with role and public profile fields. |

Create request:

```json
{
  "name": "Project Alpha",
  "description": "Optional group description"
}
```

`description` is optional and defaults to an empty string. Group creation returns the created group. The backend stores Host membership as a separate `group_members` row.

There is currently no endpoint to fetch one group by ID, leave a group, delete a group, or transfer Host ownership.

## Invitations

| Method | Endpoint | Access | Behavior |
| --- | --- | --- | --- |
| `POST` | `/api/groups/{groupId}/invitations` | Host | Invites an existing account by username and sends an email. |
| `GET` | `/api/invitations/pending/count` | Authenticated user with username | Returns the count of the caller's pending, unexpired invitations. |
| `POST` | `/api/invitations/{token}/respond` | Invited user | Accepts or rejects an invitation using its emailed token. |

Create invitation request:

```json
{
  "username": "worker_name"
}
```

The API resolves the username to an existing account. It does not return the invitee's email to the Host. An invitation expires six days after creation. A second pending invitation to the same user and group is rejected. The token is stored as a hash in the database.

Respond request:

```json
{
  "action": "accept"
}
```

`action` is `accept` or `reject`; the path token is 64 lowercase hexadecimal characters. Only the invited account can respond. Accepting adds the user to the group. Repeating the same response is idempotent; trying the opposite action after the invitation has been answered returns `409`.

There are currently no endpoints to list invitations, revoke an invitation, or resend an unexpired pending invitation.

## Group tasks

| Method | Endpoint | Access | Behavior |
| --- | --- | --- | --- |
| `GET` | `/api/groups/{groupId}/tasks` | Group member | Lists and filters tasks with pagination. |
| `POST` | `/api/groups/{groupId}/tasks` | Host | Creates a task. |
| `GET` | `/api/groups/{groupId}/tasks/{taskId}` | Group member | Gets one task. |
| `PATCH` | `/api/groups/{groupId}/tasks/{taskId}` | Host | Updates task details or assignment. |
| `PATCH` | `/api/groups/{groupId}/tasks/{taskId}/status` | Group member | Changes task status. |
| `DELETE` | `/api/groups/{groupId}/tasks/{taskId}` | Host | Deletes a task and its dependent rows. |

Create request example:

```json
{
  "title": "Prepare the demo",
  "description": "Review the release checklist",
  "deadline": "2026-12-10T17:00:00+07:00",
  "assigneeUsername": "worker_name"
}
```

`title` is required. `description` and `deadline` are optional; both can be set to `null`. An assignee can be selected with `assigneeId` or `assigneeUsername`, but not both. The selected user must be a member of this group. Omit the assignee to leave the task unassigned; use `null` to clear an assignment when updating.

Task status is set through the status endpoint:

```json
{
  "status": "IN_PROGRESS"
}
```

Task responses include `id`, `groupId`, `title`, `description`, `status`, `deadline`, `isOverdue`, `assignee`, `subtasks`, `createdAt`, and `updatedAt`. Each subtask includes `id`, `title`, `titleVersion`, and `status`. `isOverdue` is true only when a non-Done task's deadline has passed.

### List query parameters

`GET /api/groups/{groupId}/tasks` accepts:

- `status`: `TODO`, `IN_PROGRESS`, or `DONE`;
- `assigneeId`: a member UUID or `unassigned`;
- `assigneeUsername`: a username. Use `assigneeId=unassigned` to select unassigned tasks;
- `page`: positive integer, default `1`;
- `limit`: integer from `1` to `100`, default `20`.

Provided filters are combined with AND. The response data contains `items` and `pagination` (`page`, `limit`, `total`). Tasks are ordered by deadline ascending, with tasks that have no deadline last; creation time and ID break ties.

The list API does not currently support date-range or text-search filters.

## Group task subtasks

| Method | Endpoint | Access | Behavior |
| --- | --- | --- | --- |
| `GET` | `/api/groups/{groupId}/tasks/{taskId}/subtasks` | Group member | Lists subtasks. |
| `POST` | `/api/groups/{groupId}/tasks/{taskId}/subtasks` | Group member | Creates a subtask. |
| `GET` | `/api/groups/{groupId}/tasks/{taskId}/subtasks/{subtaskId}` | Group member | Gets one subtask. |
| `PATCH` | `/api/groups/{groupId}/tasks/{taskId}/subtasks/{subtaskId}` | Group member | Updates its title or status. |
| `DELETE` | `/api/groups/{groupId}/tasks/{taskId}/subtasks/{subtaskId}` | Group member | Deletes a subtask. |

Create request:

```json
{
  "title": "Confirm the test data"
}
```

Updating a title requires the current `titleVersion` so concurrent title edits can be detected:

```json
{
  "title": "Confirm test data",
  "titleVersion": 1
}
```

Status-only updates accept `{ "status": "DONE" }`. A stale title version returns `409`. Both Host and Worker can use these endpoints.

## Comments

| Method | Endpoint | Access | Behavior |
| --- | --- | --- | --- |
| `GET` | `/api/groups/{groupId}/tasks/{taskId}/comments` | Group member | Lists comments in chronological order. |
| `POST` | `/api/groups/{groupId}/tasks/{taskId}/comments` | Group member | Adds a comment to a task. |

Create request:

```json
{
  "content": "I updated the checklist."
}
```

Comment content is trimmed and cannot be empty. The response includes the comment, creation time, and author profile. Creating a comment publishes a `comment.created` group event. Editing, deleting, and threaded replies are not implemented.

## Server-sent events

| Method | Endpoint | Access | Events |
| --- | --- | --- | --- |
| `GET` | `/api/groups/{groupId}/events` | Group member | `task.changed`, `comment.created` |

The endpoint uses the authenticated session cookie and returns an SSE stream with heartbeat comments. The stream closes when the session expires or the client disconnects. Events are scoped to the group.

## AI task drafts

| Method | Endpoint | Access | Behavior |
| --- | --- | --- | --- |
| `POST` | `/api/groups/{groupId}/ai/draft/text` | Host | Generates an in-memory draft from text. |
| `POST` | `/api/groups/{groupId}/ai/draft/file` | Host | Extracts and drafts from one PDF or DOCX file. |
| `POST` | `/api/groups/{groupId}/ai/confirm` | Host | Persists the Host-edited tasks and subtasks atomically. |

Text draft request:

```json
{
  "text": "Meeting notes and action items..."
}
```

File draft requests use multipart form data with one file field named `file`. PDF and DOCX are supported; the upload limit is 20 MiB. The backend extracts text before calling the LLM. Draft generation does not persist anything. Draft requests share a per-Host token bucket: capacity three, refilling one request every 20 seconds. A throttled request returns `429` and `Retry-After`.

Confirmation accepts the edited draft task list. The backend validates task titles, deadlines, subtasks, and assignee membership, then creates all records in one transaction. AI draft and confirmation API contracts are also described in the canonical OpenAPI document.

## Not implemented

The following proposals from earlier Group Mode planning documents are not current API endpoints:

- leaving or deleting a group, or transferring Host ownership;
- listing, revoking, or manually resending invitations;
- email task reminders and reminder logs;
- saved AI progress reports;
- task-list search and deadline-range filters.

Do not use these proposals as client contracts until the backend and OpenAPI specification are updated.
