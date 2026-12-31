import assert from "node:assert/strict";
import test from "node:test";
import jwt from "jsonwebtoken";

import app from "../../src/app";
import { pool } from "../../src/config/db";
import { env } from "../../src/config/env";

test("[TECH] backend HTTP integration: health, auth, malformed JSON and not found", async () => {
  const originalQuery = pool.query;
  let server: ReturnType<typeof app.listen> | undefined;

  (pool as unknown as { query: unknown }).query = async (
    query: unknown,
  ) => {
    const sql = String(query).replace(/\s+/g, " ").toLowerCase();
    if (sql.includes("select now()")) {
      return {
        rows: [{ now: new Date("2026-12-30T05:08:37.000Z") }],
        rowCount: 1,
      };
    }
    if (
      sql.includes("from users") &&
      sql.includes("where id = $1")
    ) {
      return { rows: [], rowCount: 0 };
    }
    throw new Error(`Unexpected database query: ${sql}`);
  };

  try {
    server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
      const listener = app.listen(0, "127.0.0.1", () =>
        resolve(listener),
      );
    });
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("No server address");
    }
    const base = `http://127.0.0.1:${address.port}`;

    const health = await fetch(`${base}/api/health`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), {
      status: 200,
      message: "Success",
      data: {
        status: "ok",
        dbTime: "2026-12-30T05:08:37.000Z",
      },
    });

    const missingAuth = await fetch(`${base}/api/auth/me`);
    assert.equal(missingAuth.status, 401);
    assert.deepEqual(await missingAuth.json(), {
      status: 401,
      message: "Authentication required",
      data: null,
    });

    const invalidSession = await fetch(`${base}/api/auth/me`, {
      headers: { Cookie: "session=invalid" },
    });
    assert.equal(invalidSession.status, 401);

    const validSessionUnknownUser = await fetch(`${base}/api/auth/me`, {
      headers: {
        Cookie: `session=${jwt.sign(
          {},
          env.jwtSecret,
          { subject: "00000000-0000-4000-8000-000000000001" },
        )}`,
      },
    });
    assert.equal(validSessionUnknownUser.status, 401);

    const malformed = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{",
    });
    assert.equal(malformed.status, 400);
    assert.equal(((await malformed.json()) as { message: string }).message, "Invalid JSON body");

    const notFound = await fetch(`${base}/api/does-not-exist`);
    assert.equal(notFound.status, 404);
    assert.equal(((await notFound.json()) as { message: string }).message, "Endpoint not found");
  } finally {
    (pool as unknown as { query: unknown }).query = originalQuery;
    if (server) {
      await new Promise<void>((resolve, reject) =>
        server!.close((error) => (error ? reject(error) : resolve())),
      );
    }
  }
});
