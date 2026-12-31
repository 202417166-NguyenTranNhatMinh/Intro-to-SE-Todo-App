
import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";

import app from "../../src/app";
import { pool } from "../../src/config/db";
import { env } from "../../src/config/env";

type Task = {
  id: string;
  title: string;
  status: string;
  importance: string;
  deadline: string | null;
  isOverdue: boolean;
  subtasks: Array<{
    id: string;
    title: string;
    status: string;
  }>;
};

test("[SUITE] Personal Task: Backend Acceptance Criteria", { skip: process.env.RUN_DB_INTEGRATION !== "1" }, async (t) => {
  const userA = randomUUID();
  const userB = randomUUID();
  const suffix = randomUUID().replace(/-/g, "");

  let server: ReturnType<typeof app.listen> | undefined;
  let fixturesCreated = false;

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

    // 2. FIXTURES

    await pool.query(
      `
      INSERT INTO users (
        id, google_id, email, display_name, username
      )
      VALUES
        ($1, $2, $3, $4, $5),
        ($6, $7, $8, $9, $10)
      `,
      [
        userA,
        `personal-a-${suffix}`,
        `personal-a-${suffix}@example.invalid`,
        "Personal Test A",
        `pta${suffix.slice(0, 12)}`,
        userB,
        `personal-b-${suffix}`,
        `personal-b-${suffix}@example.invalid`,
        "Personal Test B",
        `ptb${suffix.slice(0, 12)}`,
      ],
    );

    fixturesCreated = true;

    // 3. HTTP SERVER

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

    const base = `http://127.0.0.1:${address.port}/api/tasks`;

    const cookie = (userId: string) =>
      `session=${jwt.sign(
        { userId },
        env.jwtSecret,
        { expiresIn: "1h" },
      )}`;

    const request = (
      userId: string,
      method: string,
      route = "",
      body?: unknown,
    ) =>
      fetch(`${base}${route}`, {
        method,
        headers: {
          Cookie: cookie(userId),
          "Content-Type": "application/json",
        },
        ...(body === undefined
          ? {}
          : { body: JSON.stringify(body) }),
      });

    const createTask = async (
      userId: string,
      body: unknown,
    ): Promise<Task> => {
      const response = await request(
        userId,
        "POST",
        "",
        body,
      );

      assert.equal(response.status, 201);

      const result = (await response.json()) as {
        data: Task;
      };

      return result.data;
    };

    const patchTask = async (
      userId: string,
      id: string,
      body: unknown,
    ): Promise<Task> => {
      const response = await request(
        userId,
        "PATCH",
        `/${id}`,
        body,
      );

      assert.equal(response.status, 200);

      const result = (await response.json()) as {
        data: Task;
      };

      return result.data;
    };

    // 4. PAST DEADLINE

    await t.test(
      "[AC-006-3] past deadline creates an overdue task",
      async () => {
        const task = await createTask(userA, {
          title: "Past deadline task",
          deadline: "2026-11-28T23:59:00+07:00",
        });

        assert.equal(task.status, "TODO");
        assert.equal(task.isOverdue, true);
        assert.equal(
          task.deadline,
          "2026-11-28T16:59:00.000Z",
        );

        const stored = await pool.query<{
          due_at: Date;
        }>(
          "SELECT due_at FROM tasks WHERE id = $1",
          [task.id],
        );

        assert.equal(
          stored.rows[0].due_at.toISOString(),
          "2026-11-28T16:59:00.000Z",
        );
      },
    );

    // 5. IMPORTANCE

    await t.test(
      "[AC-007-1] owner can change task importance",
      async () => {
        const task = await createTask(userA, {
          title: "Importance task",
        });

        assert.equal(task.importance, "NORMAL");

        const updated = await patchTask(
          userA,
          task.id,
          { importance: "IMPORTANT" },
        );

        assert.equal(updated.importance, "IMPORTANT");

        const stored = await pool.query<{
          importance: string;
        }>(
          "SELECT importance FROM tasks WHERE id = $1",
          [task.id],
        );

        assert.equal(
          stored.rows[0].importance,
          "IMPORTANT",
        );
      },
    );

    // 6. OWNERSHIP

    await t.test(
      "[AC-007-2][AC-008-2] another user cannot modify or delete a task",
      async () => {
        const task = await createTask(userB, {
          title: "Private task",
        });

        const update = await request(
          userA,
          "PATCH",
          `/${task.id}`,
          { title: "Unauthorized update" },
        );

        assert.equal(update.status, 404);

        const deletion = await request(
          userA,
          "DELETE",
          `/${task.id}`,
        );

        assert.equal(deletion.status, 404);

        const stored = await pool.query<{
          title: string;
          owner_user_id: string;
        }>(
          `
          SELECT title, owner_user_id
          FROM tasks
          WHERE id = $1
          `,
          [task.id],
        );

        assert.equal(stored.rows.length, 1);
        assert.equal(
          stored.rows[0].title,
          "Private task",
        );
        assert.equal(
          stored.rows[0].owner_user_id,
          userB,
        );
      },
    );

    // 7. SUBTASK OWNERSHIP AND CASCADE DELETE

    await t.test(
      "[AC-008-1][AC-009-1] deleting parent removes its two subtasks",
      async () => {
        const task = await createTask(userA, {
          title: "Parent task",
          subtasks: [
            { title: "First subtask" },
            { title: "Second subtask" },
          ],
        });

        assert.equal(task.subtasks.length, 2);

        const before = await pool.query<{
          task_id: string;
          status: string;
        }>(
          `
          SELECT task_id, status
          FROM subtasks
          WHERE task_id = $1
          `,
          [task.id],
        );

        assert.equal(before.rows.length, 2);

        for (const subtask of before.rows) {
          assert.equal(subtask.task_id, task.id);
          assert.equal(subtask.status, "TODO");
        }

        const response = await request(
          userA,
          "DELETE",
          `/${task.id}`,
        );

        assert.equal(response.status, 204);

        const remaining = await pool.query<{
          count: number;
        }>(
          `
          SELECT COUNT(*)::int AS count
          FROM subtasks
          WHERE task_id = $1
          `,
          [task.id],
        );

        assert.equal(remaining.rows[0].count, 0);

        const parent = await pool.query(
          "SELECT id FROM tasks WHERE id = $1",
          [task.id],
        );

        assert.equal(parent.rowCount, 0);
      },
    );

    await t.test("[AC-007-3][AC-007-4] edit task fields and reject invalid title without changing storage", async () => {
      const task = await createTask(userA, { title: "Before" });
      const updated = await patchTask(userA, task.id, {
        title: "After", description: "Edited description", deadline: "2029-01-01T12:00:00+07:00",
      });
      assert.equal(updated.title, "After");
      assert.equal(updated.deadline, "2029-01-01T05:00:00.000Z");
      const invalid = await request(userA, "PATCH", "/" + task.id, { title: "   " });
      assert.equal(invalid.status, 400);
      const persisted = await pool.query("SELECT title, description FROM tasks WHERE id = $1", [task.id]);
      assert.equal(persisted.rows[0].title, "After");
      assert.equal(persisted.rows[0].description, "Edited description");
    });

    await t.test("[AC-009-3][AC-009-4][AC-009-5] replace and toggle personal subtasks with owner isolation", async () => {
      const task = await createTask(userA, { title: "Subtask parent", subtasks: [{ title: "Keep" }, { title: "Remove" }] });
      const [keep, remove] = task.subtasks;
      const updated = await patchTask(userA, task.id, {
        subtasks: [{ id: keep.id, title: keep.title, status: "DONE" }, { title: "New" }],
      });
      assert.equal(updated.status, task.status);
      assert.equal(updated.subtasks.find(s => s.id === keep.id)?.status, "DONE");
      assert.ok(updated.subtasks.some(s => s.title === "New"));
      assert.ok(!updated.subtasks.some(s => s.id === remove.id));
      const forbidden = await request(userB, "PATCH", "/" + task.id, { subtasks: [] });
      assert.equal(forbidden.status, 404);
      const stored = await pool.query("SELECT id, status FROM subtasks WHERE task_id = $1", [task.id]);
      assert.equal(stored.rowCount, 2);
      assert.equal(stored.rows.find(row => row.id === keep.id)?.status, "DONE");
    });

    // 8. STATUS AND OVERDUE

    await t.test(
      "[AC-011-1][AC-011-2][AC-011-3][AC-011-4] Done clears overdue and reopening restores overdue",
      async () => {
        const task = await createTask(userA, {
          title: "Reopen overdue task",
          deadline: "2026-11-28T23:59:00+07:00",
        });

        assert.equal(task.isOverdue, true);

        const completed = await patchTask(
          userA,
          task.id,
          { status: "DONE" },
        );

        assert.equal(completed.status, "DONE");
        assert.equal(completed.isOverdue, false);

        const reopened = await patchTask(
          userA,
          task.id,
          { status: "IN_PROGRESS" },
        );

        assert.equal(reopened.status, "IN_PROGRESS");
        assert.equal(reopened.isOverdue, true);

        const stored = await pool.query<{
          status: string;
        }>(
          "SELECT status FROM tasks WHERE id = $1",
          [task.id],
        );

        assert.equal(
          stored.rows[0].status,
          "IN_PROGRESS",
        );
      },
    );

    // 9. TIME SORTING

    await t.test(
      "[AC-010-1][AC-010-6] sort by deadline, creation time and null last",
      async () => {
        const b = await createTask(userA, {
          title: "Sort B",
          deadline: "2026-11-28T23:59:00+07:00",
        });

        const a = await createTask(userA, {
          title: "Sort A",
          deadline: "2026-12-05T23:59:00+07:00",
        });

        const d = await createTask(userA, {
          title: "Sort D",
          deadline: "2026-12-05T23:59:00+07:00",
        });

        const c = await createTask(userA, {
          title: "Sort C",
          deadline: null,
        });

        await pool.query(
          `
          UPDATE tasks
          SET created_at = $2
          WHERE id = $1
          `,
          [
            a.id,
            "2026-12-01T09:00:00+07:00",
          ],
        );

        await pool.query(
          `
          UPDATE tasks
          SET created_at = $2
          WHERE id = $1
          `,
          [
            d.id,
            "2026-12-01T10:00:00+07:00",
          ],
        );

        const response = await request(
          userA,
          "GET",
        );

        assert.equal(response.status, 200);

        const result = (await response.json()) as {
          data: Task[];
        };

        const ids = new Set([
          a.id,
          b.id,
          c.id,
          d.id,
        ]);

        const sorted = result.data
          .filter((task) => ids.has(task.id))
          .map((task) => task.title);

        assert.deepEqual(sorted, [
          "Sort B",
          "Sort A",
          "Sort D",
          "Sort C",
        ]);

        const withoutDeadline = result.data.find(
          (task) => task.id === c.id,
        );

        assert.ok(withoutDeadline);
        assert.equal(withoutDeadline.deadline, null);
        assert.equal(withoutDeadline.isOverdue, false);
      },
    );
  } finally {
    // 10. CLEANUP

    if (server) {
      const listener = server;

      await new Promise<void>((resolve, reject) => {
        listener.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });
    }

    if (fixturesCreated) {
      await pool.query(
        `
        DELETE FROM tasks
        WHERE owner_user_id = ANY($1::uuid[])
        `,
        [[userA, userB]],
      );

      await pool.query(
        `
        DELETE FROM users
        WHERE id = ANY($1::uuid[])
        `,
        [[userA, userB]],
      );
    }

    await pool.end();
  }
});
