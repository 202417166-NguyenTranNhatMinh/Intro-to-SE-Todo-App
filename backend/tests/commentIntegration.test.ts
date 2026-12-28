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
  const originalConnect = pool.connect;
  let server: ReturnType<typeof app.listen> | undefined;
  const abort = new AbortController();
  const timeout = setTimeout(() => abort.abort(), 15000);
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
    (pool as any).connect = async () => ({ query: client.query.bind(client), release() {} });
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
    const eventsUrl = `http://127.0.0.1:${address.port}/api/groups/${group}/events`;
    const cookie = (id: string) => `session=${jwt.sign({}, env.jwtSecret, { subject: id, expiresIn: "1h" })}`;
    assert.equal((await fetch(eventsUrl)).status, 401);
    assert.equal((await fetch(eventsUrl, { headers: { Cookie: cookie(outsider) } })).status, 404);
    const events = await fetch(eventsUrl, { headers: { Cookie: cookie(worker) }, signal: abort.signal });
    assert.equal(events.status, 200);
    assert.match(events.headers.get("content-type") ?? "", /text\/event-stream/);
    const reader = events.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    async function nextEvent(name: string) {
      while (!buffer.includes(`event: ${name}\n`)) {
        const chunk = await reader.read();
        if (chunk.done) throw new Error("Event stream closed unexpectedly");
        buffer += decoder.decode(chunk.value, { stream: true });
      }
      buffer = buffer.slice(buffer.indexOf(`event: ${name}\n`) + name.length + 7);
    }
    assert.equal((await request()).status, 401);
    assert.equal((await request(outsider)).status, 404);
    assert.equal((await request(outsider, { content: "not allowed" })).status, 404);
    assert.equal((await request(host, { content: "   " })).status, 400);
    assert.equal((await request(host, { content: "hello", authorId: worker })).status, 400);
    const first = await request(host, { content: "  Hello  " });
    assert.equal(first.status, 201);
    await nextEvent("comment.created");
    const created = (await first.json()) as any;
    assert.equal(created.data.author.id, host);
    assert.equal(created.data.content, "Hello");
    assert.equal((await request(worker, { content: "Hi" })).status, 201);
    await nextEvent("comment.created");
    const statusResponse = await fetch(`http://127.0.0.1:${address.port}/api/groups/${group}/tasks/${task}/status`, {
      method: "PATCH", headers: { Cookie: cookie(worker), "Content-Type": "application/json" }, body: JSON.stringify({ status: "DONE" }),
    });
    assert.equal(statusResponse.status, 200);
    await nextEvent("task.changed");
    const subtaskResponse = await fetch(`http://127.0.0.1:${address.port}/api/groups/${group}/tasks/${task}/subtasks`, {
      method: "POST", headers: { Cookie: cookie(worker), "Content-Type": "application/json" }, body: JSON.stringify({ title: "Subtask" }),
    });
    assert.equal(subtaskResponse.status, 201);
    await nextEvent("task.changed");
    abort.abort();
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
    clearTimeout(timeout);
    abort.abort();
    (pool as any).query = originalQuery;
    (pool as any).connect = originalConnect;
    if (server) await new Promise<void>((resolve, reject) => server!.close((error) => error ? reject(error) : resolve()));
    await client.query("SET search_path TO public");
    await client.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await client.end();
    await pool.end();
  }
});

import { Response } from "express";
import { publishGroupEvent, subscribeToGroup } from "../src/services/groupEventService";

test("group events only reach subscribers of the correct group", () => {
  const received: string[] = [];
  const other: string[] = [];
  const response = (messages: string[]) => ({ destroyed: false, writableEnded: false, write: (value: string) => messages.push(value) }) as unknown as Response;
  const unsubscribe = subscribeToGroup("group-a", response(received));
  const unsubscribeOther = subscribeToGroup("group-b", response(other));
  publishGroupEvent({ type: "comment.created", groupId: "group-a", taskId: "task-1" });
  assert.equal(received.length, 1);
  assert.match(received[0], /event: comment\.created/);
  assert.deepEqual(JSON.parse(received[0].split("data: ")[1]), { type: "comment.created", groupId: "group-a", taskId: "task-1" });
  assert.equal(other.length, 0);
  unsubscribe();
  publishGroupEvent({ type: "task.changed", groupId: "group-a", taskId: "task-1" });
  assert.equal(received.length, 1);
  unsubscribeOther();
});
