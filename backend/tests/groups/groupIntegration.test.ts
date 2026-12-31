import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import jwt from "jsonwebtoken";
import { Client } from "pg";
import app from "../../src/app";
import { pool } from "../../src/config/db";
import { env } from "../../src/config/env";

test(
  "[AC-014-1] group creation assigns the session user as host and member atomically",
  { skip: process.env.RUN_DB_INTEGRATION !== "1" },
  async () => {
    const schema = `test_group_${crypto.randomBytes(8).toString("hex")}`;
    const client = new Client({ connectionString: env.databaseUrl });
    await client.connect();
    let server: ReturnType<typeof app.listen> | undefined;
    const originalQuery = pool.query;
    const originalConnect = pool.connect;

    try {
      await client.query(`CREATE SCHEMA "${schema}"`);
      await client.query(`SET search_path TO "${schema}"`);

      const migrationDirectory = path.join(__dirname, "../../db/migrations");
      const migrations = fs
        .readdirSync(migrationDirectory)
        .filter((file) => /^\d+.*\.sql$/.test(file))
        .sort();
      for (const file of migrations) {
        await client.query(
          fs.readFileSync(path.join(migrationDirectory, file), "utf8"),
        );
      }

      const users = await client.query<{ id: string }>(
        `INSERT INTO users (google_id, email, display_name, username)
         VALUES ('host', 'host@example.test', 'Host', 'host'),
                ('pending', 'pending@example.test', 'Pending', NULL)
         RETURNING id`,
      );
      const [hostId, pendingId] = users.rows.map((row) => row.id);

      // Keep every API query inside the isolated test schema.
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
      const address = server.address();
      if (!address || typeof address === "string")
        throw new Error("No server address");
      const url = `http://127.0.0.1:${address.port}/api/groups`;
      const create = (body: unknown, userId?: string) =>
        fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(userId
              ? {
                  Cookie: `session=${jwt.sign({}, env.jwtSecret, { subject: userId })}`,
                }
              : {}),
          },
          body: JSON.stringify(body),
        });

      assert.equal((await create({ name: "Example" })).status, 401);
      assert.equal((await create({ name: "Example" }, pendingId)).status, 403);
      assert.equal((await create({ name: "   " }, hostId)).status, 400);
      assert.equal(
        (await create({ name: "Example", hostId: pendingId }, hostId)).status,
        400,
      );

      const response = await create({ name: "  Project team  ", description: "Group description" }, hostId);
      assert.equal(response.status, 201);
      const body = (await response.json()) as {
        status: number;
        message: string;
        data: {
          id: string;
          name: string;
          hostId: string;
          createdAt: string;
          updatedAt: string;
        };
      };
      assert.equal(body.status, 201);
      assert.equal(body.message, "Group created");
      assert.equal(body.data.name, "Project team");
      assert.equal(body.data.hostId, hostId);
      assert.ok(!Number.isNaN(Date.parse(body.data.createdAt)));
      assert.ok(!Number.isNaN(Date.parse(body.data.updatedAt)));

      const membership = await client.query(
        "SELECT user_id FROM group_members WHERE group_id = $1",
        [body.data.id],
      );
      assert.equal(membership.rowCount, 1);
      assert.equal(membership.rows[0].user_id, hostId);
      const groupList = await fetch(url, { headers: { Cookie: `session=${jwt.sign({}, env.jwtSecret, { subject: hostId })}` } });
      assert.equal(groupList.status, 200);
      const summary = ((await groupList.json()) as any).data[0];
      assert.equal(summary.description, "Group description");
      assert.equal(summary.memberCount, 1);
      assert.equal(summary.openTaskCount, 0);
      assert.equal(summary.members.length, 1);
      assert.equal(summary.members[0].id, hostId);
      assert.equal(summary.stats.nextOverdueDeadline, null);

      await client.query(
        `INSERT INTO tasks (group_id, title, due_at, status)
         VALUES ($1, 'Already overdue', NOW() - INTERVAL '1 hour', 'TODO'),
                ($1, 'Next deadline', NOW() + INTERVAL '1 hour', 'TODO'),
                ($1, 'Later deadline', NOW() + INTERVAL '2 hours', 'IN_PROGRESS'),
                ($1, 'Done sooner', NOW() + INTERVAL '30 minutes', 'DONE')`,
        [body.data.id],
      );
      const updatedList = await fetch(url, { headers: { Cookie: `session=${jwt.sign({}, env.jwtSecret, { subject: hostId })}` } });
      assert.equal(updatedList.status, 200);
      const updatedSummary = ((await updatedList.json()) as any).data[0];
      const expectedDeadline = await client.query<{ due_at: Date }>(
        "SELECT due_at FROM tasks WHERE group_id = $1 AND title = 'Next deadline'",
        [body.data.id],
      );
      assert.equal(new Date(updatedSummary.stats.nextOverdueDeadline).getTime(), expectedDeadline.rows[0].due_at.getTime());
      assert.equal(updatedSummary.stats.overdue, 1);

      // Simulate an error on the second insert and verify the group is rolled back.
      await client.query(`CREATE FUNCTION reject_test_membership() RETURNS trigger AS $$
        BEGIN RAISE EXCEPTION 'membership failure'; END; $$ LANGUAGE plpgsql`);
      await client.query(`CREATE TRIGGER reject_test_membership
        BEFORE INSERT ON group_members FOR EACH ROW EXECUTE FUNCTION reject_test_membership()`);
      assert.equal(
        (await create({ name: "Rollback test" }, hostId)).status,
        500,
      );
      const rolledBack = await client.query(
        "SELECT id FROM groups WHERE name = $1",
        ["Rollback test"],
      );
      assert.equal(rolledBack.rowCount, 0);
    } finally {
      (pool as any).query = originalQuery;
      (pool as any).connect = originalConnect;
      if (server) {
        await new Promise<void>((resolve, reject) =>
          server!.close((error) => (error ? reject(error) : resolve())),
        );
      }
      await client.query("SET search_path TO public");
      await client.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
      await client.end();
      await pool.end();
    }
  },
);
