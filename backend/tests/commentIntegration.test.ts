import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import jwt from "jsonwebtoken";
import { Client } from "pg";
import app from "../src/app";
import { pool } from "../src/config/db";
import { env } from "../src/config/env";

test("group comments enforce membership and persist in chronological order", {
  skip: process.env.RUN_DB_INTEGRATION !== "1",
}, async () => {
  const schema = `test_comments_${crypto.randomBytes(8).toString("hex")}`;
  const client = new Client({ connectionString: env.databaseUrl });
  await client.connect();
  const originalQuery = pool.query;
  let server: ReturnType<typeof app.listen> | undefined;
  try {
    await client.query(`CREATE SCHEMA "${schema}"`);
    await client.query(`SET search_path TO "${schema}"`);
    const directory = path.join(__dirname, "../db/migrations");
    for (const file of fs.readdirSync(directory).filter((name) => /^\d+.*\.sql$/.test(name)).sort()) {
      await client.query(fs.readFileSync(path.join(directory, file), "utf8"));
    }
    const users = await client.query<{ id: string }>(
      `INSERT INTO users (google_id, email, display_name, username)
       VALUES ('host', 'host@example.test', 'Host', 'host'),
              ('worker', 'worker@example.test', 'Worker', 'worker'),
              ('outsider', 'outsider@example.test', 'Outsider', 'outsider') RETURNING id`,
    );
    const [host, worker, outsider] = users.rows.map((row) => row.id);
    const group = (await client.query<{ id: string }>(
      "INSERT INTO groups (name, host_id) VALUES ('Team', $1) RETURNING id", [host],
    )).rows[0].id;
    await client.query("INSERT INTO group_members (group_id, user_id) VALUES ($1, $2), ($1, $3)", [group, host, worker]);
    const task = (await client.query<{ id: string }>(
      "INSERT INTO tasks (group_id, title, importance) VALUES ($1, 'Task', NULL) RETURNING id", [group],
    )).rows[0].id;
    (pool as any).query = client.query.bind(client);
    server = await new Promise((resolve) => {
      const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
    });
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("No server address");
    const url = `http://127.0.0.1:${address.port}/api/groups/${group}/tasks/${task}/comments`;
    const request = (userId?: string, content?: unknown) => fetch(url, {
      method: content === undefined ? "GET" : "POST",
      headers: {
        ...(userId ? { Cookie: `session=${jwt.sign({}, env.jwtSecret, { subject: userId })}` } : {}),
        "Content-Type": "application/json",
      },
      ...(content === undefined ? {} : { body: JSON.stringify(content) }),
    });
    assert.equal((await request()).status, 401);
    assert.equal((await request(outsider)).status, 404);
    assert.equal((await request(outsider, { content: "not allowed" })).status, 404);
    assert.equal((await request(host, { content: "   " })).status, 400);
    assert.equal((await request(host, { content: "hello", authorId: worker })).status, 400);
    const first = await request(host, { content: "  Hello  " });
    assert.equal(first.status, 201);
    const created = (await first.json()) as any;
    assert.equal(created.data.author.id, host);
    assert.equal(created.data.content, "Hello");
    assert.equal((await request(worker, { content: "Hi" })).status, 201);
    const listed = await request(worker);
    assert.equal(listed.status, 200);
    const body = (await listed.json()) as any;
    assert.deepEqual(body.data.map((item: any) => item.content), ["Hello", "Hi"]);
    assert.equal(body.data[1].author.username, "worker");
    assert.equal("email" in body.data[1].author, false);
    await client.query("DELETE FROM tasks WHERE id = $1", [task]);
    assert.equal((await client.query("SELECT id FROM comments")).rowCount, 0);
    assert.equal((await request(worker)).status, 404);
  } finally {
    (pool as any).query = originalQuery;
    if (server) await new Promise<void>((resolve, reject) => server!.close((error) => error ? reject(error) : resolve()));
    await client.query("SET search_path TO public");
    await client.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await client.end();
    await pool.end();
  }
});
