
import assert from "node:assert/strict";
import test from "node:test";
import crypto from "node:crypto";

import app from "../src/app";
import { pool } from "../src/config/db";

test("Auth: HTTP integration with mocked PostgreSQL", async (t) => {
  const originalQuery = pool.query;
  let server: ReturnType<typeof app.listen> | undefined;

  const userId = crypto.randomUUID();
  const email = "e2e@example.test";

  let account: {
    id: string;
    passwordHash: string;
  } | null = null;

  let sessionCookie = "";

  // 1. DATABASE MOCK

  (pool as unknown as { query: unknown }).query = async (
    query: unknown,
    values: unknown[] = [],
  ) => {
    const sql = String(query)
      .replace(/\s+/g, " ")
      .toLowerCase();

    if (sql.startsWith("insert into users")) {
      account = {
        id: userId,
        passwordHash: String(values[2]),
      };

      return {
        rows: [{ id: userId }],
        rowCount: 1,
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
    // 2. START HTTP SERVER

    const listeningServer = await new Promise<
      ReturnType<typeof app.listen>
    >((resolve, reject) => {
      const listener = app.listen(
        0,
        "127.0.0.1",
        () => resolve(listener),
      );

      listener.once("error", reject);
    });

    server = listeningServer;

    const address = listeningServer.address();

    if (!address || typeof address === "string") {
      throw new Error("No server address");
    }

    const base = `http://127.0.0.1:${address.port}/api/auth`;

    // 3. AC-028-1

    await t.test(
      "AC-028-1: register, login, reject wrong password and issue 7-day session",
      async () => {
        const register = await fetch(`${base}/register`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            fullName: "E2E User",
            password: "Strong!123",
          }),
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
        assert.equal(
          register.headers.get("set-cookie"),
          null,
        );

        const wrongPassword = await fetch(`${base}/login`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            password: "WrongPassword!123",
          }),
        });

        assert.equal(wrongPassword.status, 401);
        assert.equal(
          wrongPassword.headers.get("set-cookie"),
          null,
        );

        const login = await fetch(`${base}/login`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            password: "Strong!123",
          }),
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
      "AC-005-1: logout clears cookie without revoking copied token",
      async () => {
        assert.ok(sessionCookie);

        const logout = await fetch(`${base}/logout`, {
          method: "POST",
          headers: {
            Cookie: sessionCookie,
          },
        });

        assert.equal(logout.status, 204);

        const clearedCookie = logout.headers.get(
          "set-cookie",
        );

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
