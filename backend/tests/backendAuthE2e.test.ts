import assert from "node:assert/strict";
import test from "node:test";
import crypto from "node:crypto";

import app from "../src/app";
import { pool } from "../src/config/db";
import { env } from "../src/config/env";

test("backend E2E: password registration, login, session and logout", async () => {
  const originalQuery = pool.query;
  const originalFetch = globalThis.fetch;
  const savedMail = { resendApiKey: env.resendApiKey, resendFrom: env.resendFrom };
  let pending: { passwordHash: string; digest: string } | null = null;
  let verificationToken = "";
  let server: ReturnType<typeof app.listen> | undefined;
  const userId = crypto.randomUUID();
  let account: {
    id: string;
    passwordHash: string;
  } | null = null;

  (pool as unknown as { query: unknown }).query = async (
    query: unknown,
    values: unknown[] = [],
  ) => {
    const sql = String(query).replace(/\s+/g, " ").toLowerCase();

    if (sql.startsWith("insert into pending_registrations")) {
      if (pending || account) return { rows: [], rowCount: 0 };
      pending = { passwordHash: String(values[2]), digest: String(values[3]) };
      return { rows: [{ email: values[0] }], rowCount: 1 };
    }

    if (sql.startsWith("with pending as")) {
      if (!pending || values[0] !== pending.digest) return { rows: [], rowCount: 0 };
      account = { id: userId, passwordHash: pending.passwordHash };
      pending = null;
      return { rows: [{ id: userId }], rowCount: 1 };
    }

    if (sql.includes("select password_hash from pending_registrations")) {
      return { rows: pending ? [{ password_hash: pending.passwordHash }] : [] };
    }

    if (sql.includes("select id, password_hash from users")) {
      return {
        rows: account
          ? [{ id: account.id, password_hash: account.passwordHash }]
          : [],
        rowCount: account ? 1 : 0,
      };
    }

    if (sql.includes("from users") && sql.includes("where id = $1")) {
      if (!account) return { rows: [], rowCount: 0 };
      return {
        rows: [{
          id: userId,
          email: "e2e@example.test",
          displayName: "E2E User",
          avatarUrl: null,
          username: null,
          personalView: "TIME",
        }],
        rowCount: 1,
      };
    }

    throw new Error(`Unexpected database query: ${sql}`);
  };

  try {
    env.resendApiKey = "test";
    env.resendFrom = "test@example.test";
    globalThis.fetch = async (url, options) => {
      if (String(url) !== "https://api.resend.com/emails") return originalFetch(url, options);
      const mail = JSON.parse(String(options?.body));
      const link = new URL(mail.html.match(/href="([^"]+)"/)[1]);
      assert.equal(link.pathname, "/verify-email");
      verificationToken = new URLSearchParams(link.hash.slice(1)).get("token")!;
      return new Response("{}");
    };
    server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
      const listener = app.listen(0, "127.0.0.1", () =>
        resolve(listener),
      );
    });
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("No server address");
    }
    const base = `http://127.0.0.1:${address.port}/api/auth`;

    const register = await fetch(`${base}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "e2e@example.test",
        fullName: "E2E User",
        password: "Strong!123",
      }),
    });
    assert.equal(register.status, 201);
    assert.equal(((await register.json()) as { data: { registered: boolean } }).data.registered, true);

    const post = (route: string, body: object) => fetch(`${base}/${route}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    assert.match(verificationToken, /^[a-f0-9]{64}$/);
    assert.equal((await post("login", { email: "e2e@example.test", password: "Strong!123" })).status, 403);
    assert.equal((await post("verify-email", { token: "a".repeat(64) })).status, 400);
    const verify = await post("verify-email", { token: verificationToken });
    assert.equal(verify.status, 200);
    assert.equal(verify.headers.get("set-cookie"), null);
    assert.deepEqual((await verify.json()).data, { verified: true });
    assert.equal((await post("verify-email", { token: verificationToken })).status, 400);

    const login = await fetch(`${base}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "e2e@example.test",
        password: "Strong!123",
      }),
    });
    assert.equal(login.status, 200);
    const setCookie = login.headers.get("set-cookie");
    assert.ok(setCookie);
    assert.match(setCookie, /HttpOnly/);
    const sessionCookie = setCookie.split(";")[0];

    const me = await fetch(`${base}/me`, {
      headers: { Cookie: sessionCookie },
    });
    assert.equal(me.status, 200);
    assert.equal(((await me.json()) as { data: { user: { email: string } } }).data.user.email, "e2e@example.test");

    const logout = await fetch(`${base}/logout`, {
      method: "POST",
      headers: { Cookie: sessionCookie },
    });
    assert.equal(logout.status, 204);
  } finally {
    (pool as unknown as { query: unknown }).query = originalQuery;
    globalThis.fetch = originalFetch;
    Object.assign(env, savedMail);
    if (server) {
      await new Promise<void>((resolve, reject) =>
        server!.close((error) => (error ? reject(error) : resolve())),
      );
    }
  }
});
