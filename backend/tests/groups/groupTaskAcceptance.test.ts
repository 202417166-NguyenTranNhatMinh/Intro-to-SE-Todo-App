
import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";

import app from "../../src/app";
import { pool } from "../../src/config/db";
import { env } from "../../src/config/env";

test(
  "[SUITE] Group Task: Backend Acceptance Criteria",
  { skip: process.env.RUN_DB_INTEGRATION !== "1" },
  async (t) => {
    const hostId = randomUUID();
    const workerId = randomUUID();
    const outsiderId = randomUUID();
    const groupId = randomUUID();
    const suffix = randomUUID().replace(/-/g, "");

    let server: ReturnType<typeof app.listen> | undefined;
    let databaseVerified = false;

    // 1. DATABASE SAFETY

    try {
      const database = await pool.query<{ name: string }>(
        "SELECT current_database() AS name",
      );

      assert.equal(
        database.rows[0].name,
        "todo_ai_ai_test",
        "Refusing to modify a non-test database",
      );

      databaseVerified = true;

      // 2. FIXTURES

      await pool.query(
        `
        INSERT INTO users (
          id, google_id, email, display_name, username
        )
        VALUES
          ($1, $2, $3, 'Host', $4),
          ($5, $6, $7, 'Worker', $8),
          ($9, $10, $11, 'Outsider', $12)
        `,
        [
          hostId,
          `group-host-${suffix}`,
          `host-${suffix}@example.invalid`,
          `gh${suffix.slice(0, 12)}`,
          workerId,
          `group-worker-${suffix}`,
          `worker-${suffix}@example.invalid`,
          `gw${suffix.slice(0, 12)}`,
          outsiderId,
          `group-outsider-${suffix}`,
          `outsider-${suffix}@example.invalid`,
          `go${suffix.slice(0, 12)}`,
        ],
      );

      await pool.query(
        `
        INSERT INTO groups (id, name, host_id)
        VALUES ($1, 'AC Group Test', $2)
        `,
        [groupId, hostId],
      );

      await pool.query(
        `
        INSERT INTO group_members (group_id, user_id)
        VALUES ($1, $2), ($1, $3)
        `,
        [groupId, hostId, workerId],
      );

      // 3. HTTP HELPERS

      const listener = await new Promise<
        ReturnType<typeof app.listen>
      >((resolve, reject) => {
        const instance = app.listen(
          0,
          "127.0.0.1",
          () => resolve(instance),
        );
        instance.once("error", reject);
      });

      server = listener;

      const address = listener.address();

      if (!address || typeof address === "string") {
        throw new Error("No server address");
      }

      const base =
        `http://127.0.0.1:${address.port}/api/groups/${groupId}/tasks`;

      const request = (
        userId: string,
        method: string,
        route = "",
        body?: unknown,
      ) =>
        fetch(`${base}${route}`, {
          method,
          headers: {
            Cookie: `session=${jwt.sign(
              { userId },
              env.jwtSecret,
              { expiresIn: "1h" },
            )}`,
            ...(body === undefined
              ? {}
              : { "Content-Type": "application/json" }),
          },
          ...(body === undefined
            ? {}
            : { body: JSON.stringify(body) }),
        });

      const createTask = async (
        title: string,
        assigneeId: string | null,
      ): Promise<string> => {
        const response = await request(
          hostId,
          "POST",
          "",
          { title, assigneeId },
        );

        assert.equal(response.status, 201);

        const result = (await response.json()) as {
          data: { id: string };
        };

        return result.data.id;
      };

      const readStatus = async (
        taskId: string,
      ): Promise<string> => {
        const result = await pool.query<{
          status: string;
        }>(
          "SELECT status FROM tasks WHERE id = $1",
          [taskId],
        );

        assert.equal(result.rows.length, 1);
        return result.rows[0].status;
      };

      // 4. TEST DATA

      const assignedToWorker = await createTask(
        "Assigned to Worker",
        workerId,
      );

      const assignedToHost = await createTask(
        "Assigned to Host",
        hostId,
      );

      const unassigned = await createTask(
        "Unassigned Group Task",
        null,
      );

      // 5. GROUP TASK STATUS

      await t.test(
        "[AC-021-1] Worker completes an assigned task",
        async () => {
          const route = `/${assignedToWorker}/status`;

          const progress = await request(
            workerId,
            "PATCH",
            route,
            { status: "IN_PROGRESS" },
          );

          assert.equal(progress.status, 200);
          assert.equal(
            await readStatus(assignedToWorker),
            "IN_PROGRESS",
          );

          const done = await request(
            workerId,
            "PATCH",
            route,
            { status: "DONE" },
          );

          assert.equal(done.status, 200);
          assert.equal(
            await readStatus(assignedToWorker),
            "DONE",
          );
        },
      );

      await t.test(
        "[AC-021-2] Worker changes status of another member's task",
        async () => {
          const response = await request(
            workerId,
            "PATCH",
            `/${assignedToHost}/status`,
            { status: "DONE" },
          );

          assert.equal(response.status, 200);
          assert.equal(
            await readStatus(assignedToHost),
            "DONE",
          );

          const stored = await pool.query<{
            assignee_id: string;
          }>(
            "SELECT assignee_id FROM tasks WHERE id = $1",
            [assignedToHost],
          );

          assert.equal(
            stored.rows[0].assignee_id,
            hostId,
          );
        },
      );

      await t.test(
        "[AC-021-3] Host changes status of any group task",
        async () => {
          const response = await request(
            hostId,
            "PATCH",
            `/${assignedToWorker}/status`,
            { status: "TODO" },
          );

          assert.equal(response.status, 200);
          assert.equal(
            await readStatus(assignedToWorker),
            "TODO",
          );
        },
      );

      await t.test(
        "[AC-021-4] Worker changes status of unassigned task",
        async () => {
          const response = await request(
            workerId,
            "PATCH",
            `/${unassigned}/status`,
            { status: "IN_PROGRESS" },
          );

          assert.equal(response.status, 200);
          assert.equal(
            await readStatus(unassigned),
            "IN_PROGRESS",
          );

          const stored = await pool.query<{
            assignee_id: string | null;
          }>(
            "SELECT assignee_id FROM tasks WHERE id = $1",
            [unassigned],
          );

          assert.equal(stored.rows[0].assignee_id, null);
        },
      );

      await t.test(
        "[AC-021-5] outsider cannot change task status",
        async () => {
          const before = await readStatus(assignedToHost);

          const response = await request(
            outsiderId,
            "PATCH",
            `/${assignedToHost}/status`,
            { status: "TODO" },
          );

          assert.equal(response.status, 404);
          assert.equal(
            await readStatus(assignedToHost),
            before,
          );
        },
      );

      // 6. GROUP SUBTASK

      const subtaskRoute = `/${unassigned}/subtasks`;

      await t.test(
        "[AC-022-1][AC-022-5] Worker creates and updates subtask of unassigned task",
        async () => {
          const created = await request(
            workerId,
            "POST",
            subtaskRoute,
            { title: "Worker subtask" },
          );

          assert.equal(created.status, 201);

          const body = (await created.json()) as {
            data: {
              id: string;
              title: string;
              titleVersion: number;
              status: string;
            };
          };

          const subtask = body.data;

          assert.equal(subtask.title, "Worker subtask");

          const updated = await request(
            workerId,
            "PATCH",
            `${subtaskRoute}/${subtask.id}`,
            {
              title: "Updated subtask",
              titleVersion: subtask.titleVersion,
              status: "DONE",
            },
          );

          assert.equal(updated.status, 200);

          const stored = await pool.query<{
            task_id: string;
            title: string;
            status: string;
          }>(
            `
            SELECT task_id, title, status
            FROM subtasks
            WHERE id = $1
            `,
            [subtask.id],
          );

          assert.equal(stored.rows[0].task_id, unassigned);
          assert.equal(stored.rows[0].title, "Updated subtask");
          assert.equal(stored.rows[0].status, "DONE");
        },
      );

      await t.test(
        "[AC-022-2] outsider cannot access or create subtasks",
        async () => {
          const before = await pool.query<{
            count: number;
          }>(
            `
            SELECT COUNT(*)::int AS count
            FROM subtasks
            WHERE task_id = $1
            `,
            [unassigned],
          );

          const list = await request(
            outsiderId,
            "GET",
            subtaskRoute,
          );

          assert.equal(list.status, 404);

          const create = await request(
            outsiderId,
            "POST",
            subtaskRoute,
            { title: "Unauthorized" },
          );

          assert.equal(create.status, 404);

          const after = await pool.query<{
            count: number;
          }>(
            `
            SELECT COUNT(*)::int AS count
            FROM subtasks
            WHERE task_id = $1
            `,
            [unassigned],
          );

          assert.equal(
            after.rows[0].count,
            before.rows[0].count,
          );
        },
      );

      await t.test(
        "[AC-022-4] blank subtask titles are rejected without changes",
        async () => {
          for (const title of ["", "   "]) {
            const response = await request(
              workerId,
              "POST",
              subtaskRoute,
              { title },
            );

            assert.equal(response.status, 400);
          }

          const existing = await pool.query<{
            id: string;
            title: string;
            title_version: number;
          }>(
            `
            SELECT id, title, title_version
            FROM subtasks
            WHERE task_id = $1
            `,
            [unassigned],
          );

          assert.equal(existing.rows.length, 1);

          const before = existing.rows[0];

          for (const title of ["", "   "]) {
            const response = await request(
              workerId,
              "PATCH",
              `${subtaskRoute}/${before.id}`,
              {
                title,
                titleVersion: before.title_version,
              },
            );

            assert.equal(response.status, 400);
          }

          const after = await pool.query<{
            title: string;
            title_version: number;
          }>(
            `
            SELECT title, title_version
            FROM subtasks
            WHERE id = $1
            `,
            [before.id],
          );

          assert.equal(after.rows[0].title, before.title);
          assert.equal(
            after.rows[0].title_version,
            before.title_version,
          );
        },
      );
    } finally {
      // 7. CLEANUP

      if (server) {
        const listener = server;

        await new Promise<void>((resolve, reject) => {
          listener.close((error) => {
            if (error) reject(error);
            else resolve();
          });
        });
      }

      if (databaseVerified) {
        await pool.query(
          "DELETE FROM groups WHERE id = $1",
          [groupId],
        );

        await pool.query(
          "DELETE FROM users WHERE id = ANY($1::uuid[])",
          [[hostId, workerId, outsiderId]],
        );
      }

      await pool.end();
    }
  },
);
