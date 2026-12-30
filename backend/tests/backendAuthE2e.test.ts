import assert from "node:assert/strict";
import test from "node:test";
import crypto from "node:crypto";

import app from "../src/app";
import { pool } from "../src/config/db";

test("backend E2E: password registration, login, session and logout", async () => {
  const originalQuery = pool.query;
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

    if (sql.startsWith("insert into users")) {
      account = {
        id: userId,
        passwordHash: String(values[2]),
      };
      return { rows: [{ id: userId }], rowCount: 1 };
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
    server = await new Promise((resolve) => {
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
    if (server) {
      await new Promise<void>((resolve, reject) =>
        server!.close((error) => (error ? reject(error) : resolve())),
      );
    }
  }
});
