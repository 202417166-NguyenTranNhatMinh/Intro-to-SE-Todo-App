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
  "[SUITE] group invitations enforce host, expiry, recipient and atomic email failures",
  { skip: process.env.RUN_DB_INTEGRATION !== "1" },
  async () => {
    const schema = `test_invite_${crypto.randomBytes(8).toString("hex")}`;
    const client = new Client({ connectionString: env.databaseUrl });
    await client.connect();
    let server: ReturnType<typeof app.listen> | undefined;
    const originalQuery = pool.query;
    const originalConnect = pool.connect;
    const originalFetch = globalThis.fetch;
    const oldKey = env.resendApiKey;
    const oldFrom = env.resendFrom;
    const sent: { html: string; to: string[] }[] = [];
    let failEmail = false;
    try {
      await client.query(`CREATE SCHEMA "${schema}"`);
      await client.query(`SET search_path TO "${schema}"`);
      const migrations = path.join(__dirname, "../../db/migrations");
      for (const file of fs
        .readdirSync(migrations)
        .filter((file) => /^\d+.*\.sql$/.test(file))
        .sort()) {
        await client.query(
          fs.readFileSync(path.join(migrations, file), "utf8"),
        );
      }
      const users = await client.query<{
        id: string;
      }>(`INSERT INTO users (google_id,email,display_name,username)
      VALUES ('h','h@example.test','Host <Admin>','host'),('w','w@example.test','Worker','worker'),('o','o@example.test','Other','other') RETURNING id`);
      const [host, worker, other] = users.rows.map((row) => row.id);
      const group = (
        await client.query<{ id: string }>(
          "INSERT INTO groups (name,host_id) VALUES ($1,$2) RETURNING id",
          ["Team <One>", host],
        )
      ).rows[0].id;
      await client.query(
        "INSERT INTO group_members (group_id,user_id) VALUES ($1,$2)",
        [group, host],
      );
      (pool as any).query = client.query.bind(client);
      (pool as any).connect = async () =>
        new Proxy(client, {
          get(target, key) {
            if (key === "release") return () => {};
            const value = Reflect.get(target, key, target);
            return typeof value === "function" ? value.bind(target) : value;
          },
        });
      env.resendApiKey = "test-key";
      env.resendFrom = "PulseFlow <test@example.test>";
      globalThis.fetch = async (input, init) => {
        if (String(input) !== "https://api.resend.com/emails")
          return originalFetch(input, init);
        if (failEmail) return new Response("failure", { status: 500 });
        sent.push(
          JSON.parse(String(init?.body)) as { html: string; to: string[] },
        );
        return new Response(JSON.stringify({ id: "test" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      };
      server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
        const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
      });
      const address = server.address();
      if (!address || typeof address === "string")
        throw new Error("No server address");
      const base = `http://127.0.0.1:${address.port}`;
      const request = (url: string, user: string, body: unknown) =>
        originalFetch(base + url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Cookie: `session=${jwt.sign({}, env.jwtSecret, { subject: user })}`,
          },
          body: JSON.stringify(body),
        });
      const invite = (user: string, username: string) =>
        request(`/api/groups/${group}/invitations`, user, { username });
      // [AC-015-8][AC-015-2][AC-015-1] Host invitation and username validation
      assert.equal((await invite(other, "worker")).status, 403);
      assert.equal((await invite(host, "missing")).status, 404);
      const first = await invite(host, "WORKER");
      assert.equal(first.status, 201);
      const firstBody = (await first.json()) as any;
      assert.equal(firstBody.data.status, "PENDING");
      // [AC-016-5] Pending invite does not grant membership/assignee eligibility.
      assert.equal((await client.query(
        "SELECT 1 FROM group_members WHERE group_id=$1 AND user_id=$2", [group, worker]
      )).rowCount, 0);
      // [AC-016-7] Pending invitation count
      const countResponse = await originalFetch(`${base}/api/invitations/pending/count`, {
        headers: { Cookie: `session=${jwt.sign({}, env.jwtSecret, { subject: worker })}` },
      });
      assert.equal(countResponse.status, 200);
      assert.equal(((await countResponse.json()) as any).data.count, 1);
      const otherCount = await originalFetch(`${base}/api/invitations/pending/count`, {
        headers: { Cookie: `session=${jwt.sign({}, env.jwtSecret, { subject: other })}` },
      });
      assert.equal(((await otherCount.json()) as any).data.count, 0);
      assert.equal((await originalFetch(`${base}/api/invitations/pending/count`)).status, 401);
      assert.equal(JSON.stringify(firstBody).includes("w@example.test"), false);
      const lifetime = (
        await client.query(
          "SELECT EXTRACT(EPOCH FROM (expires_at - created_at))::int AS seconds FROM group_invitations WHERE id=$1",
          [firstBody.data.id],
        )
      ).rows[0].seconds;
      assert.equal(lifetime, 6 * 24 * 60 * 60);
      assert.deepEqual(sent[0].to, ["w@example.test"]);
      assert.match(sent[0].html, /Team &lt;One&gt;/);
      assert.match(sent[0].html, />host<\/strong> invited you to join this team/);
      assert.match(sent[0].html, /Accept &amp; Join/);
      assert.match(sent[0].html, />Decline<\/a>/);
      // [AC-015-3] Duplicate active invitation
      assert.equal((await invite(host, "worker")).status, 409);
      assert.equal(sent.length, 1);
      const token = sent[0].html.match(
        /\/invitations\/([a-f0-9]{64})\?action=accept/,
      )?.[1];
      assert.ok(token);
      // [AC-016-3] Wrong recipient
      assert.equal(
        (
          await request(`/api/invitations/${token}/respond`, other, {
            action: "accept",
          })
        ).status,
        403,
      );
      assert.equal(
        (
          await client.query(
            "SELECT 1 FROM group_members WHERE group_id=$1 AND user_id=$2",
            [group, other],
          )
        ).rowCount,
        0,
      );
      // [AC-016-1][AC-016-7] Accept and update pending count
      assert.equal(
        (
          await request(`/api/invitations/${token}/respond`, worker, {
            action: "accept",
          })
        ).status,
        200,
      );
      const acceptedCount = await originalFetch(`${base}/api/invitations/pending/count`, {
        headers: { Cookie: `session=${jwt.sign({}, env.jwtSecret, { subject: worker })}` },
      });
      assert.equal(((await acceptedCount.json()) as any).data.count, 0);
      assert.equal(
        (
          await request(`/api/invitations/${token}/respond`, worker, {
            action: "accept",
          })
        ).status,
        200,
      );
      assert.equal(
        (
          await client.query(
            "SELECT 1 FROM group_members WHERE group_id=$1 AND user_id=$2",
            [group, worker],
          )
        ).rowCount,
        1,
      );
      // [AC-015-10] Existing member cannot be invited
      assert.equal((await invite(host, "worker")).status, 409);
      failEmail = true;
      // [AC-015-5] Failed invitation email rolls back
      assert.equal((await invite(host, "other")).status, 503);
      assert.equal(
        (
          await client.query(
            "SELECT 1 FROM group_invitations WHERE group_id=$1 AND invited_user_id=$2",
            [group, other],
          )
        ).rowCount,
        0,
      );
      failEmail = false;
      // [AC-015-4][AC-016-3][AC-016-7] Expiry and renewed invitation
      assert.equal((await invite(host, "other")).status, 201);
      const oldToken = sent[1].html.match(
        /\/invitations\/([a-f0-9]{64})\?action=accept/,
      )?.[1];
      assert.ok(oldToken);
      await client.query(
        "UPDATE group_invitations SET expires_at = NOW() - interval '1 second' WHERE invited_user_id=$1",
        [other],
      );
      const expiredCount = await originalFetch(`${base}/api/invitations/pending/count`, {
        headers: { Cookie: `session=${jwt.sign({}, env.jwtSecret, { subject: other })}` },
      });
      assert.equal(((await expiredCount.json()) as any).data.count, 0);
      assert.equal(
        (
          await request(`/api/invitations/${oldToken}/respond`, other, {
            action: "accept",
          })
        ).status,
        409,
      );
      assert.equal((await invite(host, "other")).status, 201);
      assert.equal(sent.length, 3);
      const newToken = sent[2].html.match(
        /\/invitations\/([a-f0-9]{64})\?action=reject/,
      )?.[1];
      assert.ok(newToken);
      // [AC-016-4] Decline invitation
      assert.equal(
        (
          await request(`/api/invitations/${newToken}/respond`, other, {
            action: "reject",
          })
        ).status,
        200,
      );
      assert.equal(
        (
          await client.query(
            "SELECT 1 FROM group_members WHERE group_id=$1 AND user_id=$2",
            [group, other],
          )
        ).rowCount,
        0,
      );
    } finally {
      globalThis.fetch = originalFetch;
      env.resendApiKey = oldKey;
      env.resendFrom = oldFrom;
      (pool as any).query = originalQuery;
      (pool as any).connect = originalConnect;
      if (server)
        await new Promise<void>((resolve, reject) =>
          server!.close((error) => (error ? reject(error) : resolve())),
        );
      await client.query("SET search_path TO public");
      await client.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
      await client.end();
      await pool.end();
    }
  },
);
