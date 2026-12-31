import assert from "node:assert/strict";
import test from "node:test";
import crypto from "node:crypto";

import app from "../../src/app";
import { pool } from "../../src/config/db";
import { env } from "../../src/config/env";

test("[SUITE] Auth: HTTP integration with mocked PostgreSQL", async (t) => {
  const originalQuery = pool.query;
  const originalFetch = globalThis.fetch;

  const savedMail = {
    resendApiKey: env.resendApiKey,
    resendFrom: env.resendFrom,
  };

  const userId = crypto.randomUUID();
  const email = "e2e@example.test";

  let pending: {
    passwordHash: string;
    digest: string;
  } | null = null;

  let account: {
    id: string;
    passwordHash: string;
  } | null = null;

  let verificationToken = "";
  let sessionCookie = "";
  let server: ReturnType<typeof app.listen> | undefined;

  // 1. DATABASE MOCK

  (pool as unknown as { query: unknown }).query = async (
    query: unknown,
    values: unknown[] = [],
  ) => {
    const sql = String(query)
      .replace(/\s+/g, " ")
      .toLowerCase();

    if (sql.startsWith("insert into pending_registrations")) {
      if (pending || account) {
        return { rows: [], rowCount: 0 };
      }

      pending = {
        passwordHash: String(values[2]),
        digest: String(values[3]),
      };

      return {
        rows: [{ email: values[0] }],
        rowCount: 1,
      };
    }

    if (sql.startsWith("with pending as")) {
      if (!pending || values[0] !== pending.digest) {
        return { rows: [], rowCount: 0 };
      }

      account = {
        id: userId,
        passwordHash: pending.passwordHash,
      };

      pending = null;

      return {
        rows: [{ id: userId }],
        rowCount: 1,
      };
    }

    if (sql.includes("select password_hash from pending_registrations")) {
      return {
        rows: pending
          ? [{ password_hash: pending.passwordHash }]
          : [],
        rowCount: pending ? 1 : 0,
      };
    }

    if (sql.includes("select id, password_hash from users")) {
      return {
        rows: account
          ? [
              {
                id: account.id,
                password_hash: account.passwordHash,
              },
            ]
          : [],
        rowCount: account ? 1 : 0,
      };
    }

    if (
      sql.includes("from users") &&
      sql.includes("where id = $1")
    ) {
      if (!account) {
        return {
          rows: [],
          rowCount: 0,
        };
      }

      return {
        rows: [
          {
            id: userId,
            email,
            displayName: "E2E User",
            avatarUrl: null,
            username: null,
            personalView: "TIME",
          },
        ],
        rowCount: 1,
      };
    }

    throw new Error(`Unexpected database query: ${sql}`);
  };

  try {
    // 2. EMAIL AND HTTP SERVER MOCK

    env.resendApiKey = "test";
    env.resendFrom = "test@example.test";

    globalThis.fetch = async (url, options) => {
      if (String(url) !== "https://api.resend.com/emails") {
        return originalFetch(url, options);
      }

      const mail = JSON.parse(String(options?.body));
      const match = mail.html.match(/href="([^"]+)"/);

      assert.ok(match);

      const link = new URL(match[1]);

      assert.equal(link.pathname, "/verify-email");

      verificationToken =
        new URLSearchParams(link.hash.slice(1)).get("token") ?? "";

      return new Response("{}", { status: 200 });
    };

    server = await new Promise<ReturnType<typeof app.listen>>(
      (resolve, reject) => {
        const listener = app.listen(
          0,
          "127.0.0.1",
          () => resolve(listener),
        );

        listener.once("error", reject);
      },
    );

    const address = server.address();

    if (!address || typeof address === "string") {
      throw new Error("No server address");
    }

    const base = `http://127.0.0.1:${address.port}/api/auth`;

    const post = (route: string, body: object) =>
      fetch(`${base}/${route}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

    // 3. AC-028-1

    await t.test(
      "[AC-028-1][AC-035-1][AC-035-2][AC-036-1][AC-036-2][AC-036-3][AC-002-1] register, verify email, login, reject wrong password and issue 7-day session",
      async () => {
        const register = await post("register", {
          email,
          fullName: "E2E User",
          password: "Strong!123",
        });

        assert.equal(register.status, 201);

        const registerBody = (await register.json()) as {
          data: {
            registered: boolean;
            authenticated: boolean;
          };
        };

        assert.equal(registerBody.data.registered, true);
        assert.equal(registerBody.data.authenticated, false);
        assert.equal(register.headers.get("set-cookie"), null);

        assert.match(verificationToken, /^[a-f0-9]{64}$/);

        const unverifiedLogin = await post("login", {
          email,
          password: "Strong!123",
        });

        assert.equal(unverifiedLogin.status, 403);
        assert.equal(
          unverifiedLogin.headers.get("set-cookie"),
          null,
        );

        const invalidVerification = await post("verify-email", {
          token: "a".repeat(64),
        });

        assert.equal(invalidVerification.status, 400);

        const verify = await post("verify-email", {
          token: verificationToken,
        });

        assert.equal(verify.status, 200);
        assert.equal(verify.headers.get("set-cookie"), null);

        const verifyBody = (await verify.json()) as {
          data: {
            verified: boolean;
          };
        };

        assert.equal(verifyBody.data.verified, true);

        const reusedVerification = await post("verify-email", {
          token: verificationToken,
        });

        assert.equal(reusedVerification.status, 400);

        const wrongPassword = await post("login", {
          email,
          password: "WrongPassword!123",
        });

        assert.equal(wrongPassword.status, 401);
        assert.equal(
          wrongPassword.headers.get("set-cookie"),
          null,
        );

        const login = await post("login", {
          email,
          password: "Strong!123",
        });

        assert.equal(login.status, 200);

        const setCookie = login.headers.get("set-cookie");

        assert.ok(setCookie);
        assert.match(setCookie, /^session=/i);
        assert.match(setCookie, /HttpOnly/i);
        assert.match(setCookie, /Max-Age=604800/i);
        assert.match(setCookie, /SameSite=Lax/i);

        sessionCookie = setCookie.split(";")[0];

        assert.ok(sessionCookie.startsWith("session="));

        const me = await fetch(`${base}/me`, {
          headers: {
            Cookie: sessionCookie,
          },
        });

        assert.equal(me.status, 200);

        const meBody = (await me.json()) as {
          data: {
            user: {
              id: string;
              email: string;
              username: string | null;
            };
          };
        };

        assert.equal(meBody.data.user.id, userId);
        assert.equal(meBody.data.user.email, email);
        assert.equal(meBody.data.user.username, null);
      },
    );

    // 4. AC-005-1

    await t.test(
      "[AC-005-1] logout clears cookie without revoking copied token",
      async () => {
        assert.ok(sessionCookie);

        const logout = await fetch(`${base}/logout`, {
          method: "POST",
          headers: {
            Cookie: sessionCookie,
          },
        });

        assert.equal(logout.status, 204);

        const clearedCookie = logout.headers.get("set-cookie");

        assert.ok(clearedCookie);
        assert.match(clearedCookie, /session=;/i);
        assert.match(
          clearedCookie,
          /Expires=[^;]*1970|Max-Age=0/i,
        );

        const withoutCookie = await fetch(`${base}/me`);

        assert.equal(withoutCookie.status, 401);

        const copiedToken = await fetch(`${base}/me`, {
          headers: {
            Cookie: sessionCookie,
          },
        });

        assert.equal(copiedToken.status, 200);

        const copiedTokenBody = (await copiedToken.json()) as {
          data: {
            user: {
              id: string;
              email: string;
            };
          };
        };

        assert.equal(copiedTokenBody.data.user.id, userId);
        assert.equal(copiedTokenBody.data.user.email, email);
      },
    );
  } finally {
    // 5. CLEANUP

    (pool as unknown as { query: unknown }).query =
      originalQuery;

    globalThis.fetch = originalFetch;

    Object.assign(env, savedMail);

    const listenerToClose = server;

    if (listenerToClose) {
      await new Promise<void>((resolve, reject) => {
        listenerToClose.close((error) => {
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        });
      });
    }
  }
});
