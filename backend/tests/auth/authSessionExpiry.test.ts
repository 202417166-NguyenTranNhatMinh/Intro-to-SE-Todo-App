
import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";

import app from "../../src/app";
import { pool } from "../../src/config/db";
import { env } from "../../src/config/env";

test("[SUITE] seven-day session expiry (HTTP integration)", async (t) => {
  const originalQuery = pool.query;
  const userId = randomUUID();
  const now = Math.floor(Date.now() / 1000);
  const sevenDays = 7 * 24 * 60 * 60;

  let dbReads = 0;
  let server: ReturnType<typeof app.listen> | undefined;

  const createToken = (ageSeconds: number) =>
    jwt.sign(
      { iat: now - ageSeconds },
      env.jwtSecret,
      {
        subject: userId,
        expiresIn: "7d",
      },
    );

  (pool as unknown as { query: unknown }).query = async (
    query: unknown,
    values: unknown[] = [],
  ) => {
    dbReads++;

    assert.match(String(query), /FROM users/i);
    assert.deepEqual(values, [userId]);

    return {
      rows: [
        {
          id: userId,
          email: "expiry@example.test",
          displayName: "Expiry Test",
          avatarUrl: null,
          username: null,
          personalView: "TIME",
        },
      ],
      rowCount: 1,
    };
  };

  try {
    const listener = await new Promise<
      ReturnType<typeof app.listen>
    >((resolve, reject) => {
      const instance = app.listen(
        0,
        "127.0.0.1",
        () => resolve(instance),
      );

      instance.once("error", reject);
    });

    server = listener;

    const address = listener.address();

    if (!address || typeof address === "string") {
      throw new Error("No server address");
    }

    const url = `http://127.0.0.1:${address.port}/api/auth/me`;

    await t.test(
      "[AC-001-5] expired token is rejected without database access",
      async () => {
        const token = createToken(sevenDays + 60);
        const before = dbReads;

        const response = await fetch(url, {
          headers: {
            Cookie: `session=${token}`,
          },
        });

        assert.equal(response.status, 401);
        assert.equal(dbReads, before);
      },
    );

    await t.test(
      "[AC-001-5] token within seven days remains valid",
      async () => {
        const token = createToken(sevenDays - 60);
        const before = dbReads;

        const response = await fetch(url, {
          headers: {
            Cookie: `session=${token}`,
          },
        });

        assert.equal(response.status, 200);
        assert.equal(dbReads, before + 1);

        const body = (await response.json()) as {
          data: {
            user: {
              id: string;
            };
          };
        };

        assert.equal(body.data.user.id, userId);
      },
    );

    await t.test(
      "[AC-001-5] modified session token is rejected",
      async () => {
        const token = createToken(60);
        const modified =
          token.slice(0, -1) +
          (token.endsWith("a") ? "b" : "a");

        const before = dbReads;

        const response = await fetch(url, {
          headers: {
            Cookie: `session=${modified}`,
          },
        });

        assert.equal(response.status, 401);
        assert.equal(dbReads, before);
      },
    );
  } finally {
    (pool as unknown as { query: unknown }).query =
      originalQuery;

    if (server) {
      const listener = server;

      await new Promise<void>((resolve, reject) => {
        listener.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });
    }
  }
});
