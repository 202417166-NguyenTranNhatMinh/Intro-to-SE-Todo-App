# Business Rules (updated for Group AI: create tasks from text)

Changes from the previous version are marked (changed) or (new). Rules moved out of v1 scope are listed under Deferred.

## Authentication

- BR-AUTH-01: Users sign in with Google only (v1). A user is identified by `google_id`, not by email.
- BR-AUTH-02: A session lasts 7 days and is stored in an HttpOnly cookie. After it expires, the user must log in again.
- BR-AUTH-03: Only Google accounts with a verified email can sign in.
- BR-AUTH-04: Logging out clears the session cookie.
- BR-AUTH-05 (new): After Google authentication, users without a username must select a unique username before accessing the application, including existing accounts. Users may change their username in Profile. The new username must be different and unique; the frontend checks availability after 500 ms, and the backend checks again on confirmation.
- BR-AUTH-06 (new): Usernames contain 3–30 ASCII letters, digits or underscores. They are normalized to lowercase and are unique case-insensitively. The client checks availability after 500 ms without typing; the backend and database check again when the user confirms.

## Tasks (both modes)

- BR-TASK-01: A task has a status: Todo, In progress, Done.
- BR-TASK-02: Each task in a personal list has an importance level: Normal (default) or Important. Group tasks have no importance level.
- BR-TASK-03: A subtask belongs to exactly one parent task.
- BR-TASK-04: Deleting a parent task also deletes all its subtasks.
- BR-TASK-05: Done tasks stay visible in the list, displayed with a strikethrough.
- BR-TASK-06: A deadline may be in the past.
- BR-TASK-07 (changed): A task is overdue if it is not Done, has a deadline, and that deadline has passed. A deadline includes a date, hour and minute; a task becomes overdue once that time has passed. A task without a deadline is never overdue. An overdue task's date is shown in a different color. Done tasks are never shown as overdue.
- BR-TASK-08 (changed): Whoever may change a task's status can set it to any status, in any direction, including Done back to In progress or Todo. For a personal task that is its owner; for a group task it is any member of the group (the Host or a Worker), whether or not the task is assigned to them.
- BR-TASK-09: Tasks are ordered automatically. A personal list has two views the user can switch between: importance-based (the default) and time-based. A group list always uses the time-based order. The view is a display choice of each user and is remembered per account.
- BR-TASK-10: Importance-based order (personal list only): tasks that are not Done are shown in four groups, in this order: Important and overdue, Important and not overdue, Normal and overdue, Normal and not overdue. Within each group the time-based order (BR-TASK-11) applies. A task moves to another group as soon as its status, deadline or importance changes, or when its deadline passes.
- BR-TASK-11: Time-based order (group lists, and the time-based view of a personal list): group tasks that are not Done are shown in deadline groups ordered Overdue, Today, Tomorrow, Upcoming (after tomorrow), then No Due Date. Within each deadline group, tasks are ordered by deadline, earliest first, then by creation time, earliest first. No Due Date tasks are ordered by creation time, earliest first. The time-based view of a personal list remains one list ordered by deadline, earliest first, with tasks without a deadline last. In a personal list, the importance level is shown on each task but does not affect this order.
- BR-TASK-12: In every view, Done tasks are shown in a separate section after the tasks that are not Done, most recently updated first.
- BR-TASK-13 (new): When a Done task is changed back to Todo or In progress, it leaves the Done section and is placed among the tasks that are not Done like any other, according to the view the user currently has (BR-TASK-10 or BR-TASK-11). It does not keep its old position. If its deadline has passed it is overdue again.
- BR-TASK-14 (new): A personal list has no filter and no search. Its two views (BR-TASK-09) are the only way to organize it. Filtering and searching exist only in a group list (BR-GRP-11).

## Group mode

- BR-GRP-01: The user who creates a group is its Host. Each group has exactly one Host (v1).
- BR-GRP-02 (changed): Only the Host creates, edits, deletes and assigns tasks (and edits their content, deadline and assignee), including creating many tasks at once from an AI draft (BR-AI-13). A Worker cannot do any of these.
- BR-GRP-03: A group task has at most one assignee. The assignee must be a member of the group, and may be the Host. Being the assignee does not give extra permissions: every member has the same permissions on every task (BR-GRP-04).
- BR-GRP-04 (changed): Every member of the group, Host or Worker, can change the status of any task of the group (BR-TASK-08) and comment on any task of the group (BR-GRP-10), whether or not it is assigned to them. A Worker cannot create a task, edit a task's content, deadline or assignee, or delete a task.
- BR-GRP-05: The order of the group's tasks is automatic and time-based (BR-TASK-11).
- BR-GRP-06: Invitation statuses: Pending, Accepted, Rejected, Expired. The Host can revoke only Pending invitations. An invitation expires 6 days after it is created.
- BR-GRP-07: When a Worker leaves the group, their tasks become unassigned (the assignee field is blank). The tasks themselves are kept.
- BR-GRP-08: The Host invites a member by unique username. If the username does not exist, no invitation is created. Invitations reference the recipient by user ID. The system sends an email to the recipient through Resend without exposing the email to the Host. A valid pending invitation blocks another invitation to the same user and group; after expiry, the Host can invite them again. Only the invited account can accept or reject the link, including after signing in. Accepting adds the user to the group atomically.
- BR-GRP-09: The Host selects an assignee from a dropdown showing usernames of current group members, including the Host, or selects None to leave the task unassigned. The Host may choose at creation or reassign later. Pending and rejected invitees are excluded. The dropdown does not require typing.
- BR-GRP-10 (changed): Every member of the group (Host or Worker) can comment on every task of the group.
- BR-GRP-11 (new): The Host and the Workers of a group share the same screen: the list of all tasks of the group, and the chat (comments) window of the selected task. The task list is shown 20 tasks per page and keeps its automatic deadline order (BR-GRP-05) across pages. Every member can filter by assignee using a dropdown of current members, all tasks or unassigned tasks, and filter or search by status, deadline and keyword in the title. Only the buttons to add, edit, delete, assign, remind, create tasks from text and the progress report are shown to the Host alone.
- BR-GRP-12: Every group member, Host or Worker, can create, view, edit, change the status of, and delete subtasks of any task in the group.
- BR-GRP-13 (changed): Deleting a group task deletes all data tied to it: its subtasks, comments and reminder log. Snapshots of the task stored inside saved progress reports are kept, so that the next report can show the task as removed (proposed, to be confirmed).

## Reminders

- BR-REM-01: Only the Host can send a reminder email for a task.
- BR-REM-02: At most one reminder per task per hour.

## AI (group mode)

AI offers two features in group mode, both for the Host only: drafting tasks from a pasted text or an uploaded file (for example meeting minutes), and writing a group progress report. Personal mode has no AI feature. The comment summary of earlier versions was removed (BR-AI-DEF-08).

- BR-AI-01 (changed): AI features exist only in group mode and only the Host can use them: creating a task draft from text (BR-AI-03 to BR-AI-05, BR-AI-12, BR-AI-13) and requesting or seeing the progress report. A Worker cannot use either.
- BR-AI-02 (changed): AI only reads data and produces text for display. Anything AI produces for tasks is a draft; nothing is written to the database until the Host confirms it (BR-AI-13).
- BR-AI-03 (changed): Input of a task draft: the Host either pastes text or uploads one PDF or DOCX file, one source per request. For a file, the backend extracts the text; the LLM never receives the file. If no text can be extracted (a scanned PDF with only images, an empty, corrupted or password-protected file), the request is rejected with a clear error and the LLM is not called. Other file types are rejected. The same applies to an empty pasted text. Limits (proposed): a file up to 5 MB, a text up to about 5,000 words; above them the request is rejected and the LLM is not called.
- BR-AI-04 (changed): A task draft is a list of tasks built only from what the text says. Each draft task has a title (required), a description, an optional deadline and a list of subtasks (each with a title). The draft never contains an assignee: AI does not suggest who is in charge. Draft tasks have no importance level (BR-TASK-02) and are Todo when created. The LLM must answer in a fixed structure; the backend discards anything that does not match it, such as an item without a title. A draft has at most 30 tasks (proposed); if the LLM returns more, only the first 30 are kept and the Host is told. If the LLM fails, returns an unreadable answer or finds no task in the text, the Host sees a message, no editing screen opens and nothing is stored.
- BR-AI-05 (changed): Deadlines in a task draft are resolved by the backend, never by the LLM, which only reports the date and time as written in the text. A relative date is converted to a concrete date from the day of the request (Vietnam time): for example "thứ 6 tuần sau" becomes the Friday of the next week (a week runs Monday to Sunday). When the text gives a date and time, the deadline retains that time; when it gives a date but no time, the deadline is 23:59 of that day. A date that cannot be determined is left blank for the Host to fill in.
- BR-AI-06 (changed): A progress report covers the whole group and is built from its current data. All numbers (tasks by status, overdue tasks, open tasks, tasks due within the next 7 days, open tasks per member, unassigned open tasks) are computed by the backend, never by the LLM, which only writes text from them. The AI text contains an overview, notable points, risks, and a suggestion of a few tasks to do first, based on deadlines and status. Each notable point, risk and suggestion comes with a short explanation of the reasoning behind it, based on the data. Each suggested task names its assignee (or says it is unassigned). The screen shows the computed figures next to the AI text so the Host can check them. Reports are stored as described in BR-AI-11.
- BR-AI-08 (changed): The LLM never receives ids or email addresses. Pasted text, extracted file content, task titles, descriptions and members' display names are sent as plain data and are treated as data, never as instructions. In the progress report, the display name of a task's assignee is sent only so the AI can name who is in charge of a suggested task. For a task draft, the LLM receives no member names or member list at all.
- BR-AI-11 (changed): The two most recent progress reports of a group are stored (text, figures and time) together with a snapshot of the group's tasks (id, title, status, deadline, overdue state) taken when each was generated, and the screen shows when the latest was generated. Members and assignees are not part of the snapshot. If nothing in the snapshot data has changed since the latest report, the system shows that report with the message that nothing is new since that time, and does not call the LLM. Changing a task's assignee or the group's members is not a change in this check.
Otherwise it generates a new report that also compares with the latest one, on task progress only: tasks newly completed, started, reopened, added, removed, with a changed deadline, newly overdue or still overdue, and how many tasks remain open. The comparison has no information about members. It is computed by the backend from the stored snapshot, never by the LLM. The first report of a group has no comparison. Saving a new report deletes the older of the two stored reports.
- BR-AI-12 (new): The task draft opens in an editing screen (popup) and exists only there: it is not stored in the database. Closing the screen or reloading the page loses it. In the screen the Host can edit the title, description and deadline of any task, add or delete tasks and subtasks, and choose an assignee from the members who accepted their invitation (BR-GRP-09); an assignee is optional. The screen asks for confirmation before it closes with unsaved edits (proposed).
- BR-AI-13 (new): When the Host presses confirm, the backend checks again, exactly as for creating tasks by hand: the caller is the Host of the group, every task has a non-empty title, every assignee is a member of the group (BR-GRP-03). What is stored is the edited list sent at confirmation, not the original AI draft. All tasks and subtasks are created in one transaction: either all are created, or none is, and the Host keeps the editing screen open to fix the problem. Created tasks are Todo and appear in the group list in the usual automatic order (BR-TASK-11).

## Deferred (not in the current scope)

- BR-PER-01: Adding a group task to a personal list as a reference (not a copy). Reason: needs a link table, permission handling for the linked view, and rules for deletion and status sync.
- BR-PER-02: A recurring task creates a new independent task (own status) at each occurrence, on a daily, weekly or monthly schedule. Reason: the generation flow is not designed yet, including how it interacts with positions.
- BR-PER-03: A recurring task creates its next occurrence on schedule even if the previous one is not Done. The new occurrence's deadline is its scheduled date (for example, a weekly task created every Monday has that Monday as its deadline). Reason: same as BR-PER-02.
- BR-AUTH-DEF-01: Email + password registration, login and password reset. Reason: Google login covers authentication for now.
- BR-DOC-DEF-01: Document attachments for tasks and groups. Not decided yet; the spec marks it as optional.
- BR-AI-DEF-01: Progress report for a fixed time period (for example "completed this week"). Reason: needs a `completedAt` field on tasks, set when a task becomes Done and cleared when it leaves Done. Until then, reports compare with the previous report instead (BR-AI-11).
- BR-AI-DEF-02: AI-drafted reminder emails for the Host to edit and send. Reason: reminders already work without AI.
- BR-AI-DEF-03: Keeping more than the 2 latest progress reports.
- BR-AI-DEF-05: OCR for scanned PDFs and images, the old .doc format, and uploading several files at once for a task draft. Reason: text extraction is limited to PDF and DOCX files that contain text.
- BR-AI-DEF-06: AI suggesting an assignee for each draft task. Reason: it needs member display names sent to the LLM and a name-matching step in the backend; for now the Host picks the assignee in the editing screen.
- BR-AI-DEF-07: Saving a task draft so it can be reopened after the editing screen is closed. Reason: needs a new entity and rules for how long a draft lives; for now only the confirmed result is stored.
- BR-AI-DEF-08 (moved from BR-AI-03 to BR-AI-05 of the previous version): Comment summary of one task. Reason: the comments of a task are usually short and reading them is faster than pressing a button; replaced by creating tasks from text.
- BR-AI-DEF-09: Creating tasks from text in personal mode. Reason: personal mode has no AI feature in this scope.
- BR-AI-DEF-04 (moved from BR-AI-10): Daily limits on AI use per group. The rule was incomplete in the previous version and REQ-001 puts usage limits out of scope.
