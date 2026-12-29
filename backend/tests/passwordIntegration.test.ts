import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { upsertGoogleUser } from "../src/repo/userRepo";
import { Client } from "pg";
import app from "../src/app";
import { pool } from "../src/config/db";
import { env } from "../src/config/env";

test("password auth, session, provider conflicts and single-use reset via email", {
  skip: process.env.RUN_DB_INTEGRATION !== "1",
}, async () => {
  const schema = `test_auth_${crypto.randomBytes(8).toString("hex")}`;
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
    (pool as any).query = client.query.bind(client);
    (pool as any).connect = async () => ({ query: client.query.bind(client), release() {} });
    server = await new Promise((resolve) => {
      const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
    });
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("No server address");
    const base = "http://127.0.0.1:" + address.port + "/api/auth/";
    const post = (route: string, data: object) => fetch(base + route, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
    });
    const credentials = { email: "Example@gmail.com", password: "Abcde!" };
    const registration = { ...credentials, fullName: "Test User" };
    for (const password of ["Abc!1", "abcdef!", "Abc123", "Abc12 ", "A!" + "a".repeat(127)]) {
      assert.equal((await post("register", { ...registration, password })).status, 400);
    }
    assert.equal((await post("register", registration)).status, 201);
    assert.equal((await post("register", { ...registration, email: "example@gmail.com" })).status, 409);
    assert.equal((await post("login", { ...credentials, password: "incorrect" })).status, 401);
    const login = await post("login", credentials);
    assert.equal(login.status, 200);
    const cookie = login.headers.get("set-cookie")!;
    assert.match(cookie, /HttpOnly/);
    const me = await fetch(base + "me", { headers: { Cookie: cookie.split(";")[0] } });
    assert.equal(me.status, 200);
    const account = (await me.json()).data.user;
    assert.equal(account.username, null);
    assert.equal(account.email, "example@gmail.com");
    assert.equal("password_hash" in account, false);
    const google = { googleId: "subject1", email: credentials.email, displayName: "Google", avatarUrl: null };
    await assert.rejects(upsertGoogleUser(google), { code: "23505" });
    await upsertGoogleUser({ ...google, email: "other@example.com" });
    assert.equal((await post("register", { ...registration, email: "other@example.com" })).status, 409);
    const originalFetch = globalThis.fetch;
    const saved = { resendApiKey: env.resendApiKey, resendFrom: env.resendFrom };
    const links: string[] = [];
    let releaseMail!: () => void;
    const mailGate = new Promise<void>(resolve => { releaseMail = resolve; });
    async function waitForMail(count: number) {
      const timeout = AbortSignal.timeout(3000);
      while (links.length < count) {
        timeout.throwIfAborted();
        await new Promise(resolve => setTimeout(resolve, 10));
      }
    }
    try {
      env.resendApiKey = "test";
      env.resendFrom = "test@example.com";
      globalThis.fetch = async (url, options) => {
        if (String(url) !== "https://api.resend.com/emails") return originalFetch(url, options);
        const mail = JSON.parse(String(options?.body));
        if (mail.to[0] === "other@example.com") {
          assert.match(mail.html, /You signed up with Google/);
          assert.ok(!mail.html.includes("token="));
          await mailGate;
          links.push("google");
          return new Response("{}");
        }
        links.push(new URL(mail.html.match(/href="([^"]+)"/)[1]).searchParams.get("token")!);
        return new Response("{}");
      };
      const accepted = await post("forgot-password", { email: "other@example.com" });
      assert.equal(accepted.status, 202);
      assert.deepEqual((await accepted.json()).data, { accepted: true });
      releaseMail();
      await waitForMail(1);
      for (const count of [2, 3]) {
        assert.equal((await post("forgot-password", { email: account.email })).status, 202);
        await waitForMail(count);
      }
      assert.equal(links.shift(), "google");
      assert.equal(links.length, 2);
      const password = "Changed!";
      assert.equal((await post("reset-password", { token: links[0], password })).status, 400);
      const token = links[1];
      assert.equal((await post("reset-password", { token, password: "abcdef!" })).status, 400);
      assert.equal((await post("reset-password", { token, password })).status, 200);
      assert.equal((await post("reset-password", { token, password })).status, 400);
      assert.equal((await post("login", credentials)).status, 401);
      assert.equal((await post("login", { ...credentials, password })).status, 200);
    } finally {
      releaseMail();
      globalThis.fetch = originalFetch;
      Object.assign(env, saved);
    }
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
