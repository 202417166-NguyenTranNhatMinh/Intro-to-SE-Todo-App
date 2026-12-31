import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { Client } from "pg";
import { pool } from "../../src/config/db";
import { env } from "../../src/config/env";
import app from "../../src/app";

test(
  "[SUITE] personal task CRUD, isolation, subtasks, deadline and preference in PostgreSQL",
  { skip: process.env.RUN_DB_INTEGRATION !== "1" },
  async () => {
    const schema = `test_personal_${crypto.randomBytes(8).toString("hex")}`;
    const client = new Client({ connectionString: env.databaseUrl });
    await client.connect();
    let server: ReturnType<typeof app.listen> | undefined;
    const originalQuery = pool.query;
    const originalConnect = pool.connect;
    try {
      await client.query(`CREATE SCHEMA "${schema}"`);
      await client.query(`SET search_path TO "${schema}"`);
      for (const file of ["001_create_users.sql", "002_create_tasks.sql"])
        await client.query(
          fs.readFileSync(
            path.join(__dirname, "../../db/migrations", file),
            "utf8",
          ),
        );
      const legacyUser = await client.query<{ id: string }>(
        "INSERT INTO users (google_id,email,display_name) VALUES ('legacy','legacy@example.test','Legacy') RETURNING id",
      );
      const legacyTask = await client.query<{ id: string }>(
        "INSERT INTO tasks (owner_user_id,title,due_at,position) VALUES ($1,'Legacy','2026-12-05T00:00:00+07:00',1) RETURNING id",
        [legacyUser.rows[0].id],
      );
      await client.query(
        "INSERT INTO subtasks (task_id,title,is_completed,position) VALUES ($1,'Old subtask',true,1)",
        [legacyTask.rows[0].id],
      );
      await client.query(
        fs.readFileSync(
          path.join(__dirname, "../../db/migrations/003_personal_tasks.sql"),
          "utf8",
        ),
      );
      const migrated = await client.query(
        "SELECT t.importance, t.due_at, s.status FROM tasks t JOIN subtasks s ON s.task_id=t.id WHERE t.id=$1",
        [legacyTask.rows[0].id],
      );
      assert.equal(migrated.rows[0].importance, "NORMAL");
      assert.equal(
        migrated.rows[0].due_at.toISOString(),
        "2026-12-05T16:59:00.000Z",
      );
      assert.equal(migrated.rows[0].status, "DONE");
      await client.query(
        fs.readFileSync(
          path.join(
            __dirname,
            "../../db/migrations/004_remove_legacy_task_fields.sql",
          ),
          "utf8",
        ),
      );
      const legacyColumns = await client.query(
        "SELECT column_name FROM information_schema.columns WHERE table_schema=$1 AND ((table_name='tasks' AND column_name IN ('priority_tag_id','position','llm_note')) OR (table_name='subtasks' AND column_name IN ('position','is_completed')))",
        [schema],
      );
      assert.equal(legacyColumns.rowCount, 0);
      assert.equal(
        (
          await client.query("SELECT status FROM subtasks WHERE task_id=$1", [
            legacyTask.rows[0].id,
          ])
        ).rows[0].status,
        "DONE",
      );
      await client.query(
        fs.readFileSync(
          path.join(__dirname, "../../db/migrations/005_usernames.sql"),
          "utf8",
        ),
      );
      const users = await client.query<{ id: string }>(
        `INSERT INTO users (google_id,email,display_name) VALUES ('test1','one@example.test','One'),('test2','two@example.test','Two') RETURNING id`,
      );
      // Route all repository calls through the isolated connection; release is a no-op.
      (pool as any).query = client.query.bind(client);
      (pool as any).connect = async () =>
        new Proxy(client, {
          get(target, key) {
            if (key === "release") return () => {};
            const value = Reflect.get(target, key, target);
            return typeof value === "function" ? value.bind(target) : value;
          },
        });
      server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
        const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
      });
      const address = server?.address();
      if (!address || typeof address === "string")
        throw new Error("No server address");
      const base = `http://127.0.0.1:${address.port}`;
      const cookie = (id: string) =>
        `session=${jwt.sign({ userId: id }, env.jwtSecret, { expiresIn: "1h" })}`;
      const call = async (
        url: string,
        id: string,
        method = "GET",
        body?: unknown,
      ) =>
        fetch(base + url, {
          method,
          headers: { cookie: cookie(id), "Content-Type": "application/json" },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        });
      const [a, b] = users.rows.map((row) => row.id);
      // [AC-002-1] Username guard
      assert.equal((await fetch(`${base}/api/users/me/username/change`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "new_name" }),
      })).status, 401);
      assert.equal((await call("/api/tasks", a)).status, 403);
      assert.equal((await call("/api/users/me/username/change", b, "PATCH", { username: "new_bob" })).status, 403);
      // [AC-002-2][AC-002-3] Username availability and selection
      const available = await call(
        "/api/users/username-availability?username=Alice",
        a,
      );
      assert.deepEqual(((await available.json()) as any).data, {
        username: "alice",
        available: true,
      });
      const select = await call("/api/users/me/username", a, "PATCH", {
        username: "Alice",
      });
      assert.equal(select.status, 200);
      assert.equal(((await select.json()) as any).data.user.username, "alice");
      assert.equal(
        (
          await call("/api/users/me/username", b, "PATCH", {
            username: "ALICE",
          })
        ).status,
        409,
      );
      assert.equal(
        (
          await call("/api/users/me/username", a, "PATCH", {
            username: "alice_two",
          })
        ).status,
        409,
      );
      assert.equal(
        (await call("/api/users/me/username", b, "PATCH", { username: "b" }))
          .status,
        400,
      );
      assert.equal(
        (await call("/api/users/me/username", b, "PATCH", { username: "bob" }))
          .status,
        200,
      );
      // [AC-004-1][AC-004-2][AC-003-1] Username change and profile
      assert.equal((await call("/api/users/me/username/change", a, "PATCH", { username: " ALICE " })).status, 409);
      assert.equal((await call("/api/users/me/username/change", a, "PATCH", { username: "BOB" })).status, 409);
      assert.equal((await call("/api/users/me/username/change", a, "PATCH", { username: "x" })).status, 400);
      const changed = await call("/api/users/me/username/change", a, "PATCH", { username: " Alice_New " });
      assert.equal(changed.status, 200);
      assert.equal(((await changed.json()) as any).data.user.username, "alice_new");
      assert.equal(((await (await call("/api/auth/me", a)).json()) as any).data.user.username, "alice_new");
      assert.equal(((await (await call("/api/users/username-availability?username=alice", b)).json()) as any).data.available, true);
      // [AC-006-1][AC-006-4][AC-009-1] Create task with subtask
      const create = await call("/api/tasks", a, "POST", {
        title: "Report",
        importance: "IMPORTANT",
        deadline: "2026-12-05T14:30:00+07:00",
        subtasks: [{ title: "Research" }],
      });
      assert.equal(create.status, 201);
      const created = ((await create.json()) as any).data;
      assert.equal(created.status, "TODO");
      assert.equal(created.importance, "IMPORTANT");
      assert.equal(created.deadline, "2026-12-05T07:30:00.000Z");
      assert.equal(created.subtasks.length, 1);
      // [AC-007-2] Other-user update denied
      const forbidden = await call(`/api/tasks/${created.id}`, b, "PATCH", {
        status: "DONE",
      });
      assert.equal(forbidden.status, 404);
      // [AC-009-1][AC-011-4] Update personal task and subtask
      const patch = await call(`/api/tasks/${created.id}`, a, "PATCH", {
        status: "DONE",
        subtasks: [
          { id: created.subtasks[0].id, title: "Research", status: "DONE" },
        ],
      });
      assert.equal(patch.status, 200);
      const updated = ((await patch.json()) as any).data;
      assert.equal(updated.subtasks[0].status, "DONE");
      assert.equal(updated.isOverdue, false);
      // [AC-010-4] Persist personal view
      const view = await call("/api/tasks/personal-view", a, "PATCH", {
        personalView: "TIME",
      });
      assert.equal(view.status, 200);
      const me = await call("/api/auth/me", a);
      assert.equal(((await me.json()) as any).data.user.personalView, "TIME");
      // [AC-008-1] Delete parent and cascade to subtasks
      assert.equal(
        (await call(`/api/tasks/${created.id}`, a, "DELETE")).status,
        204,
      );
      assert.equal(
        (
          await client.query(
            "SELECT count(*)::int AS n FROM subtasks WHERE task_id=$1",
            [created.id],
          )
        ).rows[0].n,
        0,
      );
    } finally {
      (pool as any).query = originalQuery;
      (pool as any).connect = originalConnect;
      if (server)
        await new Promise<void>((resolve, reject) =>
          server!.close((err) => (err ? reject(err) : resolve())),
        );
      await client.query("SET search_path TO public");
      await client.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
      await client.end();
      await pool.end();
    }
  },
);
