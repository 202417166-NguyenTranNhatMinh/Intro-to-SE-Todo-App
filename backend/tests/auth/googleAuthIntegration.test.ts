
import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";

import app from "../../src/app";
import { pool } from "../../src/config/db";
import { env } from "../../src/config/env";

test(
  "[SUITE] Google Authentication: real PostgreSQL and mocked OAuth",
  { skip: process.env.RUN_DB_INTEGRATION !== "1" },
  async (t) => {
    const suffix = randomUUID().replace(/-/g, "");
    const googleId = `google-test-${suffix}`;
    const unverifiedId = `google-unverified-${suffix}`;

    const firstEmail = `first-${suffix}@example.invalid`;
    const changedEmail = `changed-${suffix}@example.invalid`;
    const unverifiedEmail = `unverified-${suffix}@example.invalid`;

    const profiles: Record<string, {
      sub: string;
      email: string;
      email_verified: boolean;
      name: string;
      picture: string | null;
    }> = {
      first: {
        sub: googleId,
        email: firstEmail,
        email_verified: true,
        name: "Google Test User",
        picture: null,
      },
      again: {
        sub: googleId,
        email: firstEmail,
        email_verified: true,
        name: "Google Test User",
        picture: null,
      },
      changed: {
        sub: googleId,
        email: changedEmail,
        email_verified: true,
        name: "Google Test User",
        picture: null,
      },
      unverified: {
        sub: unverifiedId,
        email: unverifiedEmail,
        email_verified: false,
        name: "Unverified User",
        picture: null,
      },
    };

    const originalGetToken = OAuth2Client.prototype.getToken;
    const originalVerify = OAuth2Client.prototype.verifyIdToken;

    let server: ReturnType<typeof app.listen> | undefined;
    let safeDatabase = false;
    let createdUserId = "";

    // 1. DATABASE SAFETY

    try {
      const database = await pool.query<{ name: string }>(
        "SELECT current_database() AS name",
      );

      assert.equal(
        database.rows[0].name,
        "todo_ai_ai_test",
        "Refusing to modify a non-test database",
      );

      safeDatabase = true;

      // 2. MOCK GOOGLE OAUTH

      (OAuth2Client.prototype as any).getToken = async (
        code: string,
      ) => ({
        tokens: {
          id_token: code,
        },
      });

      (OAuth2Client.prototype as any).verifyIdToken = async (
        options: { idToken: string },
      ) => ({
        getPayload: () => profiles[options.idToken] ?? null,
      });

      // 3. START SERVER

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

      const base = `http://127.0.0.1:${address.port}/api/auth`;

      async function googleLogin(code: string) {
        const start = await fetch(`${base}/google`, {
          redirect: "manual",
        });

        assert.equal(start.status, 302);

        const stateCookie = start.headers.get("set-cookie");
        assert.ok(stateCookie);

        const match = stateCookie.match(
          /oauth_state=([^;]+)/,
        );

        assert.ok(match);

        const state = match[1];

        const callbackUrl = new URL(
          `${base}/google/callback`,
        );

        callbackUrl.searchParams.set("code", code);
        callbackUrl.searchParams.set("state", state);

        return fetch(callbackUrl, {
          redirect: "manual",
          headers: {
            Cookie: `oauth_state=${state}`,
          },
        });
      }

      async function findGoogleUsers(id: string) {
        const result = await pool.query<{
          id: string;
          email: string;
          username: string | null;
        }>(
          `
          SELECT id, email, username
          FROM users
          WHERE google_id = $1
          `,
          [id],
        );

        return result.rows;
      }

      // 4. FIRST GOOGLE LOGIN

      await t.test(
        "[AC-001-1] first verified Google login creates user and seven-day session",
        async () => {
          const before = await findGoogleUsers(googleId);
          assert.equal(before.length, 0);

          const response = await googleLogin("first");

          assert.equal(response.status, 302);

          const cookie = response.headers.get(
            "set-cookie",
          );

          assert.ok(cookie);
          assert.match(
            cookie,
            /session=[^;]+;\s*Max-Age=604800/i,
          );
          assert.match(cookie, /HttpOnly/i);

          const tokenMatch = cookie.match(
            /(?:^|[\s,])session=([^;]+)/i,
          );

          assert.ok(tokenMatch);

          const claims = jwt.verify(
            tokenMatch[1],
            env.jwtSecret,
          ) as jwt.JwtPayload;

          const users = await findGoogleUsers(googleId);

          assert.equal(users.length, 1);
          assert.equal(users[0].email, firstEmail);
          assert.equal(users[0].username, null);

          createdUserId = users[0].id;

          assert.equal(claims.sub, createdUserId);
          assert.equal(
            Number(claims.exp) - Number(claims.iat),
            7 * 24 * 60 * 60,
          );
        },
      );

      // 5. REPEATED LOGIN

      await t.test(
        "[AC-001-2] repeated Google login reuses the existing user",
        async () => {
          const response = await googleLogin("again");

          assert.equal(response.status, 302);

          const users = await findGoogleUsers(googleId);

          assert.equal(users.length, 1);
          assert.equal(users[0].id, createdUserId);
          assert.equal(users[0].email, firstEmail);
        },
      );

      // 6. EMAIL CHANGE

      await t.test(
        "[AC-001-3] changed Google email preserves account identity",
        async () => {
          const response = await googleLogin("changed");

          assert.equal(response.status, 302);

          const users = await findGoogleUsers(googleId);

          assert.equal(users.length, 1);
          assert.equal(users[0].id, createdUserId);
          assert.equal(users[0].email, changedEmail);

          const oldEmail = await pool.query(
            "SELECT id FROM users WHERE email = $1",
            [firstEmail],
          );

          assert.equal(oldEmail.rowCount, 0);
        },
      );

      // 7. UNVERIFIED EMAIL

      await t.test(
        "[AC-001-4] unverified Google email creates no account or session",
        async () => {
          const response = await googleLogin("unverified");

          assert.ok(response.status >= 400);

          const cookie = response.headers.get(
            "set-cookie",
          );

          assert.doesNotMatch(
            cookie ?? "",
            /(?:^|[\s,])session=/i,
          );

          const users = await findGoogleUsers(
            unverifiedId,
          );

          assert.equal(users.length, 0);
        },
      );
    } finally {
      // 8. CLEANUP

      OAuth2Client.prototype.getToken = originalGetToken;
      OAuth2Client.prototype.verifyIdToken = originalVerify;

      if (server) {
        const listener = server;

        await new Promise<void>((resolve, reject) => {
          listener.close((error) => {
            if (error) reject(error);
            else resolve();
          });
        });
      }

      try {
        if (safeDatabase) {
          await pool.query(
            `
            DELETE FROM users
            WHERE google_id = ANY($1::text[])
            `,
            [[googleId, unverifiedId]],
          );
        }
      } finally {
        await pool.end();
      }
    }
  },
);
