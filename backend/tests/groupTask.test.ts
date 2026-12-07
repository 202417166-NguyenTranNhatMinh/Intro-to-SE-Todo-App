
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
} from "../src/contracts/groupTask";

import { validate } from "../src/utils/validate";
import { pool } from "../src/config/db";
import { env } from "../src/config/env";
import app from "../src/app";

// ==================================================
// 1. VALIDATION TESTS
// ==================================================

test("Group Task: create accepts valid input", () => {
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

test("Group Task: create rejects invalid input", () => {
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

test("Group Task: update allows only editable fields", () => {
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

test("Group Task: status accepts only valid values", () => {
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

test("Group Task: list filters and pagination", () => {
  const defaults = validate(listGroupTasksQuerySchema, {});

  assert.equal(defaults.page, 1);
  assert.equal(defaults.limit, 20);

  const filters = validate(listGroupTasksQuerySchema, {
    status: "TODO",
    assigneeId: "unassigned",
    search: "  report  ",
    page: "2",
    limit: "5",
  });

  assert.equal(filters.search, "report");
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

test("Group Task: route IDs must be UUIDs", () => {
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
  "Group Task: CRUD, permissions, filters and PostgreSQL",
  { skip: process.env.RUN_DB_INTEGRATION !== "1" },
  async () => {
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
      ];


      for (const filename of migrations) {
        const sql = fs.readFileSync(
          path.join(
            __dirname,
            "../db/migrations",
            filename,
          ),
          "utf8",
        );

        await client.query(sql);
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
            if (key === "release") return () => {};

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

      // Start Express on a random available port.
      server = await new Promise((resolve) => {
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

      // ------------------------------------------
      // A. Create Group Tasks
      // ------------------------------------------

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
      assert.equal(
        created.deadline,
        "2020-01-01T00:00:00.000Z",
      );

      const taskUrl =
        `${groupUrl}/${created.id}`;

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

      // ------------------------------------------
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
          "&search=Overdue&page=1&limit=1",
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
