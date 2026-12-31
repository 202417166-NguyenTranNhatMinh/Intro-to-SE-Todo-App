
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { Client } from "pg";

import {
  createGroupTaskSchema,
  updateGroupTaskSchema,
  updateGroupTaskStatusSchema,
  listGroupTasksQuerySchema,
  groupIdParamsSchema,
  groupTaskParamsSchema,
  groupTaskResponseSchema,
} from "../../src/contracts/groupTask";

import { validate } from "../../src/utils/validate";
import { pool } from "../../src/config/db";
import { env } from "../../src/config/env";
import app from "../../src/app";

// ==================================================
// 1. VALIDATION TESTS
// ==================================================

test("[AC-017-1] Group Task: create accepts valid input", () => {
  const result = validate(createGroupTaskSchema, {
    title: "  Prepare report  ",
    description: null,
    deadline: "2026-12-20T18:00:00+07:00",
    assigneeId: null,
  });

  assert.equal(result.title, "Prepare report");
  assert.equal(result.description, null);
  assert.equal(result.assigneeId, null);
});

test("[AC-017-1][AC-017-6] Group Task: create rejects invalid input", () => {
  for (const body of [
    {},
    { title: "" },
    { title: "   " },
    { title: "Task", status: "DONE" },
    { title: "Task", groupId: crypto.randomUUID() },
    { title: "Task", assigneeId: "invalid" },
    { title: "Task", deadline: "2026-12-20" },
    { title: "Task", deadline: "2026-12-20T18:00:00" },
  ]) {
    assert.equal(
      createGroupTaskSchema.safeParse(body).success,
      false,
    );
  }
});

test("[AC-018-1][AC-018-2] Group Task: update allows only editable fields", () => {
  assert.equal(
    updateGroupTaskSchema.safeParse({
      title: "Updated",
      assigneeId: null,
    }).success,
    true,
  );

  for (const body of [
    {},
    { title: "" },
    { status: "DONE" },
    { importance: "IMPORTANT" },
    { groupId: crypto.randomUUID() },
  ]) {
    assert.equal(
      updateGroupTaskSchema.safeParse(body).success,
      false,
    );
  }
});

test("[AC-021-1] Group Task: status accepts only valid values", () => {
  for (const status of ["TODO", "IN_PROGRESS", "DONE"]) {
    assert.equal(
      updateGroupTaskStatusSchema.safeParse({ status }).success,
      true,
    );
  }

  for (const body of [
    {},
    { status: "INVALID" },
    { status: "DONE", title: "Not allowed" },
  ]) {
    assert.equal(
      updateGroupTaskStatusSchema.safeParse(body).success,
      false,
    );
  }
});

test("[AC-020-3][AC-020-5][AC-020-9] Group Task: list filters and pagination", () => {
  const defaults = validate(listGroupTasksQuerySchema, {});

  assert.equal(defaults.page, 1);
  assert.equal(defaults.limit, 20);

  const filters = validate(listGroupTasksQuerySchema, {
    status: "TODO",
    assigneeId: "unassigned",
    page: "2",
    limit: "5",
  });

  assert.equal(filters.page, 2);
  assert.equal(filters.limit, 5);

  for (const query of [
    { page: "0" },
    { limit: "-1" },
    { page: "abc" },
    { status: "INVALID" },
    { assigneeId: "invalid" },
    {
      deadlineFrom: "2026-12-20T18:00:00+07:00",
      deadlineTo: "2026-12-19T18:00:00+07:00",
    },
  ]) {
    assert.equal(
      listGroupTasksQuerySchema.safeParse(query).success,
      false,
    );
  }
});

test("[TECH] Group Task: route IDs must be UUIDs", () => {
  const groupId = crypto.randomUUID();
  const taskId = crypto.randomUUID();

  assert.equal(
    groupIdParamsSchema.safeParse({ groupId }).success,
    true,
  );

  assert.equal(
    groupTaskParamsSchema.safeParse({
      groupId,
      taskId,
    }).success,
    true,
  );

  assert.equal(
    groupTaskParamsSchema.safeParse({
      groupId: "invalid",
      taskId,
    }).success,
    false,
  );
});

// ==================================================
// 2. POSTGRESQL INTEGRATION TEST
// ==================================================

// Enable with RUN_DB_INTEGRATION=1.
// Create an isolated schema so existing data is safe.

test(
  "[SUITE] Group Task: CRUD, permissions, filters and PostgreSQL",
  { skip: process.env.RUN_DB_INTEGRATION !== "1" },
  async (t) => {
    const schema =
      `test_group_${crypto.randomBytes(8).toString("hex")}`;

    const client = new Client({
      connectionString: env.databaseUrl,
    });

    const originalQuery = pool.query;
    const originalConnect = pool.connect;

    let server: ReturnType<typeof app.listen> | undefined;
    let schemaCreated = false;

    try {
      await client.connect();

      // Create an isolated PostgreSQL schema.
      await client.query(`CREATE SCHEMA "${schema}"`);
      schemaCreated = true;

      await client.query(
        `SET search_path TO "${schema}"`,
      );

      // Apply all migrations in the test schema.
      const migrations = [
        "001_create_users.sql",
        "002_create_tasks.sql",
        "003_personal_tasks.sql",
        "004_remove_legacy_task_fields.sql",
        "005_usernames.sql",
        "006_create_groups.sql",
        "007_group_invitations.sql",
        "008_group_tasks.sql",
        "009_group_task_importance.sql",
        "013_subtask_title_version.sql",
        "014_group_ai_usage.sql",
      ];


      for (const filename of migrations) {
        if (filename === "009_group_task_importance.sql") {
          await client.query(`
            INSERT INTO users (google_id, email, display_name, username)
            VALUES ('migration-test', 'migration@example.test', 'Migration', 'migration_test');
            INSERT INTO groups (name, host_id)
            SELECT 'Migration group', id FROM users WHERE google_id = 'migration-test';
            INSERT INTO tasks (group_id, title) SELECT id, 'Existing group task' FROM groups WHERE name = 'Migration group';
            INSERT INTO tasks (owner_user_id, title, importance)
            SELECT id, 'Existing personal task', 'IMPORTANT' FROM users WHERE google_id = 'migration-test';
          `);
        }
        const sql = fs.readFileSync(
          path.join(
            __dirname,
            "../../db/migrations",
            filename,
          ),
          "utf8",
        );

        await client.query(sql);
        if (filename === "009_group_task_importance.sql") {
          const migrated = await client.query("SELECT title, importance FROM tasks WHERE title LIKE 'Existing %' ORDER BY title");
          assert.deepEqual(migrated.rows.map((row) => row.importance), [null, "IMPORTANT"]);
          await client.query("DELETE FROM tasks WHERE title LIKE 'Existing %'");
          await client.query("DELETE FROM groups WHERE name = 'Migration group'");
          await client.query("DELETE FROM users WHERE google_id = 'migration-test'");
        }
      }

      // Create Host, Worker and Outsider.
      const users = await client.query<{
        id: string;
        google_id: string;
      }>(
        `
        INSERT INTO users (
          google_id,
          email,
          display_name,
          username
        )
        VALUES
          ('gt-host', 'host@example.test', 'Host', 'gt_host'),
          ('gt-worker', 'worker@example.test', 'Worker', 'gt_worker'),
          ('gt-outsider', 'outsider@example.test', 'Outsider', 'gt_outsider')
        RETURNING id, google_id
        `,
      );

      const ids = new Map(
        users.rows.map((user) => [
          user.google_id,
          user.id,
        ]),
      );

      const hostId = ids.get("gt-host")!;
      const workerId = ids.get("gt-worker")!;
      const outsiderId = ids.get("gt-outsider")!;

      // Create group and accepted members.
      const group = await client.query<{ id: string }>(
        `
        INSERT INTO groups (name, host_id)
        VALUES ('Automated Group Test', $1)
        RETURNING id
        `,
        [hostId],
      );

      const groupId = group.rows[0].id;

      await client.query(
        `
        INSERT INTO group_members (group_id, user_id)
        VALUES ($1, $2), ($1, $3)
        `,
        [groupId, hostId, workerId],
      );

      // Route all pool calls to our test schema.
      (pool as any).query = client.query.bind(client);

      (pool as any).connect = async () =>
        new Proxy(client, {
          get(target, key) {
            if (key === "release") return () => { };

            const value = Reflect.get(
              target,
              key,
              target,
            );

            return typeof value === "function"
              ? value.bind(target)
              : value;
          },
        });

      // [AC-027-29][AC-027-33][AC-027-34] Daily group quota, concurrent reservations and next-day reset
      const { reserveGroupDraft } = await import("../../src/repo/aiUsageRepo");
      const results = await Promise.all(Array.from({ length: 4 }, () => reserveGroupDraft(groupId)));
      assert.equal(results.filter(Boolean).length, 3);
      await t.test("[AC-027-35] a different group has its own daily quota", async () => {
        const other = await client.query<{ id: string }>(
          "INSERT INTO groups (name, host_id) VALUES ('Quota isolation group', $1) RETURNING id", [hostId],
        );
        const otherGroupId = other.rows[0].id;
        try {
          assert.equal(await reserveGroupDraft(groupId), false);
          assert.equal(await reserveGroupDraft(otherGroupId), true);
          const counts = await client.query("SELECT calls FROM group_ai_usage WHERE group_id = $1", [otherGroupId]);
          assert.equal(counts.rows[0].calls, 1);
        } finally {
          await client.query("DELETE FROM groups WHERE id = $1", [otherGroupId]);
        }
      });
      await client.query("UPDATE group_ai_usage SET usage_day = usage_day - 1 WHERE group_id = $1", [groupId]);
      assert.equal(await reserveGroupDraft(groupId), true);
      const usage = await client.query("SELECT calls FROM group_ai_usage WHERE group_id = $1", [groupId]);
      assert.equal(usage.rows[0].calls, 1);

      // Start Express on a random available port.
      server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
        const listener = app.listen(
          0,
          "127.0.0.1",
          () => resolve(listener),
        );
      });

      const address = server?.address();

      if (!address || typeof address === "string") {
        throw new Error("No server address");
      }

      const base = `http://127.0.0.1:${address.port}`;

      const cookie = (userId: string) =>
        `session=${jwt.sign(
          { userId },
          env.jwtSecret,
          { expiresIn: "1h" },
        )}`;

      const request = (
        url: string,
        userId: string | null,
        method = "GET",
        data?: unknown,
      ) =>
        fetch(base + url, {
          method,
          headers: {
            ...(userId === null
              ? {}
              : { cookie: cookie(userId) }),
            ...(data === undefined
              ? {}
              : { "Content-Type": "application/json" }),
          },
          ...(data === undefined
            ? {}
            : { body: JSON.stringify(data) }),
        });

      const groupUrl =
        `/api/groups/${groupId}/tasks`;

      const createWithUsername = await request(groupUrl, hostId, "POST", {
        title: "Assigned by username", assigneeUsername: "GT_WORKER",
      });
      assert.equal(createWithUsername.status, 201);
      const usernameTask = ((await createWithUsername.json()) as any).data;
      assert.equal(usernameTask.assignee.username, "gt_worker");
      await t.test(
        "[AC-004-4] changing username preserves group task assignment",
        async () => {
          const changed = await request(
            "/api/users/me/username/change",
            workerId,
            "PATCH",
            { username: "gt_worker_new" },
          );

          assert.equal(changed.status, 200);

          const response = await request(
            `${groupUrl}/${usernameTask.id}`,
            hostId,
          );

          assert.equal(response.status, 200);

          const task = ((await response.json()) as any).data;

          assert.equal(task.assignee.id, workerId);
          assert.equal(task.assignee.username, "gt_worker_new");

          const stored = await client.query<{
            assignee_id: string;
          }>(
            "SELECT assignee_id FROM tasks WHERE id = $1",
            [usernameTask.id],
          );

          assert.equal(stored.rows[0].assignee_id, workerId);

          const restored = await request(
            "/api/users/me/username/change",
            workerId,
            "PATCH",
            { username: "gt_worker" },
          );

          assert.equal(restored.status, 200);
        },
      );
      assert.equal((await request(`${groupUrl}/${usernameTask.id}`, hostId, "DELETE")).status, 204);
      assert.equal((await request(groupUrl, hostId, "POST", {
        title: "Invalid assignee", assigneeUsername: "gt_outsider",
      })).status, 400);

      // ------------------------------------------
      // A. Create Group Tasks
      // ------------------------------------------

      // [AC-017-1][AC-017-2] Create task and persist assignee
      const createdResponse = await request(
        groupUrl,
        hostId,
        "POST",
        {
          title: "Overdue Group Task",
          description: "Integration test",
          deadline: "2020-01-01T07:00:00+07:00",
          assigneeId: workerId,
        },
      );

      assert.equal(createdResponse.status, 201);

      const created = (
        (await createdResponse.json()) as any
      ).data;

      groupTaskResponseSchema.parse(created);

      assert.equal(created.groupId, groupId);
      assert.equal(created.status, "TODO");
      assert.equal(created.isOverdue, true);
      assert.equal(created.assignee.id, workerId);
      assert.equal(created.assignee.username, "gt_worker");
      assert.deepEqual(created.subtasks, []);
      assert.equal((await client.query("SELECT importance FROM tasks WHERE id = $1", [created.id])).rows[0].importance, null);
      assert.equal(
        created.deadline,
        "2020-01-01T00:00:00.000Z",
      );

      const taskUrl =
        `${groupUrl}/${created.id}`;

      // [AC-017-3] Member list
      const membersResponse = await request(`/api/groups/${groupId}/members`, hostId);
      assert.equal(membersResponse.status, 200);
      const members = ((await membersResponse.json()) as any).data;
      assert.deepEqual(members.map((member: any) => member.username), ["gt_host", "gt_worker"]);
      assert.equal((await request(`/api/groups/${groupId}/members?search=worker`, hostId)).status, 400);
      assert.equal((await request(`/api/groups/${groupId}/members`, outsiderId)).status, 404);

      // [AC-020-5] Assignee filter
      const usernameFilter = await request(`${groupUrl}?assigneeUsername=GT_WORKER`, workerId);
      assert.equal(usernameFilter.status, 200);
      assert.equal(((await usernameFilter.json()) as any).data.pagination.total, 1);

      // [AC-022-1][AC-022-7][AC-022-8][AC-022-9] Subtask CRUD
      const subtaskUrl = `${taskUrl}/subtasks`;
      const subtaskCreated = await request(subtaskUrl, workerId, "POST", { title: "Worker subtask" });
      assert.equal(subtaskCreated.status, 201);
      const subtask = ((await subtaskCreated.json()) as any).data;
      assert.equal(subtask.status, "TODO");
      assert.equal((await request(`${subtaskUrl}/${subtask.id}`, hostId)).status, 200);
      const subtaskUpdated = await request(`${subtaskUrl}/${subtask.id}`, workerId, "PATCH", { title: "Updated", titleVersion: subtask.titleVersion, status: "DONE" });
      assert.equal(subtaskUpdated.status, 200);
      const renamed = ((await subtaskUpdated.json()) as any).data;
      assert.equal(renamed.status, "DONE");
      assert.equal(renamed.titleVersion, 2);
      // [AC-022-5] Concurrent title versions
      const url = subtaskUrl + "/" + subtask.id;
      const patch = (title: string, titleVersion: number) => request(url, workerId, "PATCH", { title, titleVersion });
      assert.equal((await patch("Updated", 1)).status, 200);
      assert.equal((await patch("Stale", 1)).status, 409);
      assert.equal((await request(url, hostId, "PATCH", { status: "TODO" })).status, 200);
      const saves = await Promise.all([patch("First", 2), patch("Second", 2)]);
      assert.deepEqual(saves.map(r => r.status).sort(), [200, 409]);
      assert.equal((await patch("Reviewed", 3)).status, 200);
      assert.equal(((await (await request(taskUrl, workerId)).json()) as any).data.subtasks.length, 1);
      // [AC-022-2][AC-022-3][AC-022-10] Subtask deletion and missing-resource response
      assert.equal((await request(`${subtaskUrl}/${subtask.id}`, outsiderId, "DELETE")).status, 404);
      assert.equal((await request(`${subtaskUrl}/${subtask.id}`, workerId, "DELETE")).status, 204);
      assert.equal((await patch("Deleted", 4)).status, 404);
      assert.equal((await request(`${subtaskUrl}/${subtask.id}`, workerId, "DELETE")).status, 404);

      const futureResponse = await request(
        groupUrl,
        hostId,
        "POST",
        {
          title: "Future Group Task",
          deadline: "2099-01-01T14:00:00+07:00",
        },
      );

      assert.equal(futureResponse.status, 201);

      const future = (
        (await futureResponse.json()) as any
      ).data;

      assert.equal(future.assignee, null);
      // [AC-018-1][AC-018-2][AC-018-3] Reassign and unassign
      const assignedByUsername = await request(`${groupUrl}/${future.id}`, hostId, "PATCH", { assigneeUsername: "GT_WORKER" });
      assert.equal(assignedByUsername.status, 200);
      assert.equal(((await assignedByUsername.json()) as any).data.assignee.username, "gt_worker");
      assert.equal((await request(`${groupUrl}/${future.id}`, hostId, "PATCH", { assigneeUsername: "gt_outsider" })).status, 400);
      assert.equal((await request(`${groupUrl}/${future.id}`, hostId, "PATCH", { assigneeUsername: null })).status, 200);
      const unassigned = await request(`${groupUrl}?assigneeId=unassigned`, workerId);
      assert.equal(((await unassigned.json()) as any).data.pagination.total, 1);

      // ------------------------------------------
      // [AC-020-1][AC-020-2][AC-020-3][AC-020-5][AC-020-8][AC-020-9] List, filters and pagination
      // B. List, Filters and Pagination
      // ------------------------------------------

      const listResponse = await request(
        groupUrl,
        hostId,
      );

      assert.equal(listResponse.status, 200);

      const list = (
        (await listResponse.json()) as any
      ).data;

      assert.equal(list.pagination.total, 2);

      assert.deepEqual(
        list.items.map((item: any) => item.id),
        [created.id, future.id],
      );

      const filteredResponse = await request(
        groupUrl +
        `?status=TODO&assigneeId=${workerId}` +
        "&page=1&limit=1",
        hostId,
      );

      assert.equal(filteredResponse.status, 200);

      const filtered = (
        (await filteredResponse.json()) as any
      ).data;

      assert.equal(filtered.pagination.total, 1);
      assert.equal(filtered.items[0].id, created.id);

      const page2Response = await request(
        `${groupUrl}?page=2&limit=1`,
        hostId,
      );

      const page2 = (
        (await page2Response.json()) as any
      ).data;

      assert.equal(page2Response.status, 200);
      assert.equal(page2.items[0].id, future.id);

      // ------------------------------------------
      // [AC-017-7][AC-018-4][AC-019-2] Worker permissions
      // C. Worker Permissions
      // ------------------------------------------

      assert.equal(
        (await request(groupUrl, workerId)).status,
        200,
      );

      assert.equal(
        (await request(taskUrl, workerId)).status,
        200,
      );

      assert.equal(
        (
          await request(
            groupUrl,
            workerId,
            "POST",
            { title: "Not allowed" },
          )
        ).status,
        403,
      );

      assert.equal(
        (
          await request(
            taskUrl,
            workerId,
            "PATCH",
            { title: "Not allowed" },
          )
        ).status,
        403,
      );

      assert.equal(
        (
          await request(
            taskUrl,
            workerId,
            "DELETE",
          )
        ).status,
        403,
      );

      // ------------------------------------------
      // [AC-021-1][AC-021-6] Status and overdue
      // D. Status and isOverdue
      // ------------------------------------------

      const doneResponse = await request(
        `${taskUrl}/status`,
        workerId,
        "PATCH",
        { status: "DONE" },
      );

      assert.equal(doneResponse.status, 200);

      const done = (
        (await doneResponse.json()) as any
      ).data;

      assert.equal(done.status, "DONE");
      assert.equal(done.isOverdue, false);
      const afterDone = ((await (await request(groupUrl, workerId)).json()) as any).data;
      assert.deepEqual(afterDone.items.map((item: any) => item.id), [created.id, future.id]);

      const reopenedResponse = await request(
        `${taskUrl}/status`,
        workerId,
        "PATCH",
        { status: "TODO" },
      );

      assert.equal(reopenedResponse.status, 200);

      const reopened = (
        (await reopenedResponse.json()) as any
      ).data;

      assert.equal(reopened.status, "TODO");
      assert.equal(reopened.isOverdue, true);

      // ------------------------------------------
      // [AC-020-7][AC-021-5] Outsider and authentication
      // E. Outsider and Authentication
      // ------------------------------------------

      assert.equal(
        (await request(groupUrl, outsiderId)).status,
        404,
      );

      assert.equal(
        (await request(taskUrl, outsiderId)).status,
        404,
      );

      assert.equal(
        (
          await request(
            groupUrl,
            outsiderId,
            "POST",
            { title: "Not allowed" },
          )
        ).status,
        404,
      );

      assert.equal(
        (await request(groupUrl, null)).status,
        401,
      );

      // ------------------------------------------
      // [AC-017-6][AC-022-3] Validation and missing resources
      // F. Validation and Missing Resources
      // ------------------------------------------

      assert.equal(
        (
          await request(
            groupUrl,
            hostId,
            "POST",
            { title: "" },
          )
        ).status,
        400,
      );

      assert.equal(
        (
          await request(
            taskUrl,
            hostId,
            "PATCH",
            {},
          )
        ).status,
        400,
      );

      assert.equal(
        (
          await request(
            `${taskUrl}/status`,
            hostId,
            "PATCH",
            { status: "INVALID" },
          )
        ).status,
        400,
      );

      assert.equal(
        (
          await request(
            taskUrl,
            hostId,
            "PATCH",
            { assigneeId: outsiderId },
          )
        ).status,
        400,
      );

      assert.equal(
        (
          await request(
            "/api/groups/invalid/tasks",
            hostId,
          )
        ).status,
        400,
      );

      assert.equal(
        (
          await request(
            `${groupUrl}/${crypto.randomUUID()}`,
            hostId,
          )
        ).status,
        404,
      );

      // ------------------------------------------
      // [AC-017-5][AC-018-1][AC-018-2] Host updates
      // G. Host Updates
      // ------------------------------------------

      const updatedResponse = await request(
        taskUrl,
        hostId,
        "PATCH",
        {
          title: "Updated Group Task",
          description: null,
          deadline: null,
          assigneeId: null,
        },
      );

      assert.equal(updatedResponse.status, 200);

      const updated = (
        (await updatedResponse.json()) as any
      ).data;

      assert.equal(updated.title, "Updated Group Task");
      assert.equal(updated.description, null);
      assert.equal(updated.deadline, null);
      assert.equal(updated.assignee, null);
      assert.equal(updated.isOverdue, false);

      const assignedToHost = await request(
        taskUrl,
        hostId,
        "PATCH",
        { assigneeId: hostId },
      );

      assert.equal(assignedToHost.status, 200);

      assert.equal(
        (
          (await assignedToHost.json()) as any
        ).data.assignee.id,
        hostId,
      );

      // ------------------------------------------
      // [AC-011-4] Personal task isolation
      // H. Personal Task Isolation
      // ------------------------------------------

      const personalResponse = await request(
        "/api/tasks",
        hostId,
        "POST",
        { title: "Personal Isolation Test" },
      );

      assert.equal(personalResponse.status, 201);

      const personalTask = (
        (await personalResponse.json()) as any
      ).data;

      const groupListResponse = await request(
        groupUrl,
        hostId,
      );

      const groupList = (
        (await groupListResponse.json()) as any
      ).data;

      assert.equal(
        groupList.items.some(
          (item: any) => item.id === personalTask.id,
        ),
        false,
      );

      const personalListResponse = await request(
        "/api/tasks",
        hostId,
      );

      assert.equal(personalListResponse.status, 200);

      const personalList = (
        (await personalListResponse.json()) as any
      ).data;

      assert.equal(
        personalList.some(
          (item: any) => item.id === personalTask.id,
        ),
        true,
      );

      assert.equal(
        personalList.some(
          (item: any) => item.id === created.id,
        ),
        false,
      );

      // ------------------------------------------
      // [AC-019-1] Delete and subtask cascade
      // I. DELETE and Subtask Cascade
      // ------------------------------------------

      await client.query(
        `
        INSERT INTO subtasks (task_id, title)
        VALUES ($1, 'Cascade test')
        `,
        [created.id],
      );

      const deletedResponse = await request(
        taskUrl,
        hostId,
        "DELETE",
      );

      assert.equal(deletedResponse.status, 204);
      assert.equal(await deletedResponse.text(), "");

      assert.equal(
        (await request(taskUrl, hostId)).status,
        404,
      );

      const remainingSubtasks = await client.query<{
        count: number;
      }>(
        `
        SELECT COUNT(*)::int AS count
        FROM subtasks
        WHERE task_id = $1
        `,
        [created.id],
      );

      assert.equal(
        remainingSubtasks.rows[0].count,
        0,
      );

      // Other tasks must remain intact.
      assert.equal(
        (
          await request(
            `${groupUrl}/${future.id}`,
            hostId,
          )
        ).status,
        200,
      );

      assert.equal(
        (
          await request(
            `/api/tasks/${personalTask.id}`,
            hostId,
          )
        ).status,
        200,
      );

      await client.query(`INSERT INTO tasks (group_id, title, assignee_id, status, due_at)
        SELECT $1, 'Page task ' || n, $2,
          CASE WHEN n = 1 THEN 'DONE'::task_status ELSE 'IN_PROGRESS'::task_status END,
          '2030-01-01 00:00:00+00'::timestamptz + (n * interval '1 minute')
        FROM generate_series(1, 21) n`, [groupId, workerId]);
      const firstPage = ((await (await request(`${groupUrl}?assigneeId=${workerId}&page=1`, hostId)).json()) as any).data;
      const secondPage = ((await (await request(`${groupUrl}?assigneeId=${workerId}&page=2`, hostId)).json()) as any).data;
      assert.equal(firstPage.pagination.total, 21);
      assert.equal(firstPage.items.length, 20);
      assert.equal(firstPage.items[0].status, "DONE");
      assert.equal(secondPage.items.length, 1);
      const filteredPages = ((await (await request(`${groupUrl}?assigneeId=${workerId}&status=IN_PROGRESS`, hostId)).json()) as any).data;
      assert.equal(filteredPages.pagination.total, 20);

    } finally {
      // Restore the real PostgreSQL connection pool.
      (pool as any).query = originalQuery;
      (pool as any).connect = originalConnect;

      if (server) {
        await new Promise<void>((resolve, reject) =>
          server!.close((err) =>
            err ? reject(err) : resolve(),
          ),
        );
      }

      if (schemaCreated) {
        await client.query(
          "SET search_path TO public",
        );

        await client.query(
          `DROP SCHEMA IF EXISTS "${schema}" CASCADE`,
        );
      }

      await client.end();
      await pool.end();
    }
  },
);
