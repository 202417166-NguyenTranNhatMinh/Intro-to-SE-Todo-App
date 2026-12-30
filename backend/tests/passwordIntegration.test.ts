
import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Client } from "pg";

import { upsertGoogleUser } from "../src/repo/userRepo";
import app from "../src/app";
import { pool } from "../src/config/db";
import { env } from "../src/config/env";

test(
  "password auth, session, provider conflicts and single-use reset via email",
  {
    skip: process.env.RUN_DB_INTEGRATION !== "1",
  },
  async (t) => {
    const schema = `test_auth_${crypto.randomBytes(8).toString("hex")}`;

    const client = new Client({
      connectionString: env.databaseUrl,
    });

    await client.connect();

    const originalQuery = pool.query;
    const originalConnect = pool.connect;

    let server: ReturnType<typeof app.listen> | undefined;
    let schemaCreated = false;

    try {
      // 1. DATABASE SAFETY

      const database = await client.query<{ name: string }>(
        "SELECT current_database() AS name",
      );

      assert.equal(
        database.rows[0].name,
        "todo_ai_ai_test",
        "Refusing to modify a non-test database",
      );

      // 2. TEST SCHEMA

      await client.query(`CREATE SCHEMA "${schema}"`);
      schemaCreated = true;

      await client.query(`SET search_path TO "${schema}"`);

      const directory = path.join(
        __dirname,
        "../db/migrations",
      );

      const files = fs
        .readdirSync(directory)
        .filter((name) => /^\d+.*\.sql$/.test(name))
        .sort();

      for (const file of files) {
        await client.query(
          fs.readFileSync(
            path.join(directory, file),
            "utf8",
          ),
        );
      }

      (pool as any).query = client.query.bind(client);

      (pool as any).connect = async () => ({
        query: client.query.bind(client),
        release() {},
      });

      // 3. HTTP SERVER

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

      const base =
        `http://127.0.0.1:${address.port}/api/auth/`;

      const post = (route: string, data: object) =>
        fetch(base + route, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(data),
        });

      // 4. REGISTRATION VALIDATION

      const credentials = {
        email: "Example@gmail.com",
        password: "Abcde!",
      };

      const registration = {
        ...credentials,
        fullName: "Test User",
      };

      for (const password of [
        "Abc!1",
        "abcdef!",
        "Abc123",
        "Abc12 ",
        "A!" + "a".repeat(127),
      ]) {
        const response = await post("register", {
          ...registration,
          password,
        });

        assert.equal(response.status, 400);
      }

      const registerResponse = await post(
        "register",
        registration,
      );

      assert.equal(registerResponse.status, 201);

      const duplicateRegistration = await post(
        "register",
        {
          ...registration,
          email: "example@gmail.com",
        },
      );

      assert.equal(
        duplicateRegistration.status,
        409,
      );

      // 5. LOGIN AND SESSION

      const invalidLogin = await post("login", {
        ...credentials,
        password: "incorrect",
      });

      assert.equal(invalidLogin.status, 401);

      const login = await post(
        "login",
        credentials,
      );

      assert.equal(login.status, 200);

      const cookie = login.headers.get("set-cookie");

      assert.ok(cookie);
      assert.match(cookie, /HttpOnly/i);

      const me = await fetch(base + "me", {
        headers: {
          Cookie: cookie.split(";")[0],
        },
      });

      assert.equal(me.status, 200);

      const account = (await me.json()).data.user;

      assert.equal(account.username, null);
      assert.equal(
        account.email,
        "example@gmail.com",
      );

      assert.equal(
        "password_hash" in account,
        false,
      );

      // 6. GOOGLE PROVIDER CONFLICTS

      const google = {
        googleId: "subject1",
        email: credentials.email,
        displayName: "Google",
        avatarUrl: null,
      };

      await assert.rejects(
        upsertGoogleUser(google),
        { code: "23505" },
      );

      await upsertGoogleUser({
        ...google,
        email: "other@example.com",
      });

      const conflictingRegistration = await post(
        "register",
        {
          ...registration,
          email: "other@example.com",
        },
      );

      assert.equal(
        conflictingRegistration.status,
        409,
      );

      // 7. MOCK EMAIL SERVICE

      const originalFetch = globalThis.fetch;

      const saved = {
        resendApiKey: env.resendApiKey,
        resendFrom: env.resendFrom,
      };

      const links: string[] = [];

      let releaseMail!: () => void;

      const mailGate = new Promise<void>((resolve) => {
        releaseMail = resolve;
      });

      async function waitForMail(
        count: number,
      ): Promise<void> {
        const timeout = AbortSignal.timeout(3000);

        while (links.length < count) {
          timeout.throwIfAborted();

          await new Promise((resolve) =>
            setTimeout(resolve, 10),
          );
        }
      }

      try {
        env.resendApiKey = "test";
        env.resendFrom = "test@example.com";

        globalThis.fetch = async (url, options) => {
          if (
            String(url) !==
            "https://api.resend.com/emails"
          ) {
            return originalFetch(url, options);
          }

          const mail = JSON.parse(
            String(options?.body),
          );

          if (
            mail.to[0] === "other@example.com"
          ) {
            assert.match(
              mail.html,
              /You signed up with Google/,
            );

            assert.equal(
              mail.html.includes("token="),
              false,
            );

            await mailGate;

            links.push("google");

            return new Response("{}");
          }

          const href = mail.html.match(
            /href="([^"]+)"/,
          );

          assert.ok(href);

          const token = new URL(
            href[1],
          ).searchParams.get("token");

          assert.ok(token);

          links.push(token);

          return new Response("{}");
        };

        // 8. GOOGLE PASSWORD RECOVERY

        const accepted = await post(
          "forgot-password",
          {
            email: "other@example.com",
          },
        );

        assert.equal(accepted.status, 202);

        const acceptedBody = await accepted.json();

        assert.deepEqual(
          acceptedBody.data,
          { accepted: true },
        );

        releaseMail();

        await waitForMail(1);

        // 9. PASSWORD RESET LINK GENERATION

        for (const count of [2, 3]) {
          const response = await post(
            "forgot-password",
            {
              email: account.email,
            },
          );

          assert.equal(response.status, 202);

          await waitForMail(count);

          if (count === 2) {
            // 10. EXPIRED RESET LINK

            await t.test(
              "AC-029-1: expired reset link is rejected without changing password",
              async () => {
                const expiredToken = links[1];

                assert.ok(expiredToken);

                const before = await client.query<{
                  password_hash: string;
                  reset_digest: string;
                }>(
                  `
                  SELECT password_hash, reset_digest
                  FROM users
                  WHERE lower(trim(email)) = $1
                  `,
                  [account.email],
                );

                assert.equal(
                  before.rows.length,
                  1,
                );

                assert.ok(
                  before.rows[0].reset_digest,
                );

                const expired = await client.query(
                  `
                  UPDATE users
                  SET reset_expires_at =
                    NOW() - INTERVAL '1 second'
                  WHERE lower(trim(email)) = $1
                    AND reset_digest IS NOT NULL
                  RETURNING id
                  `,
                  [account.email],
                );

                assert.equal(
                  expired.rowCount,
                  1,
                );

                const reset = await post(
                  "reset-password",
                  {
                    token: expiredToken,
                    password: "Changed!",
                  },
                );

                assert.equal(reset.status, 400);

                const after = await client.query<{
                  password_hash: string;
                  reset_digest: string;
                }>(
                  `
                  SELECT password_hash, reset_digest
                  FROM users
                  WHERE lower(trim(email)) = $1
                  `,
                  [account.email],
                );

                assert.equal(
                  after.rows.length,
                  1,
                );

                assert.equal(
                  after.rows[0].password_hash,
                  before.rows[0].password_hash,
                );

                assert.equal(
                  after.rows[0].reset_digest,
                  before.rows[0].reset_digest,
                );
              },
            );
          }
        }

        // 11. SINGLE-USE RESET LINK

        assert.equal(
          links.shift(),
          "google",
        );

        assert.equal(links.length, 2);

        const password = "Changed!";

        const oldLink = await post(
          "reset-password",
          {
            token: links[0],
            password,
          },
        );

        assert.equal(oldLink.status, 400);

        const token = links[1];

        const invalidPassword = await post(
          "reset-password",
          {
            token,
            password: "abcdef!",
          },
        );

        assert.equal(
          invalidPassword.status,
          400,
        );

        const validReset = await post(
          "reset-password",
          {
            token,
            password,
          },
        );

        assert.equal(validReset.status, 200);

        const reusedLink = await post(
          "reset-password",
          {
            token,
            password,
          },
        );

        assert.equal(reusedLink.status, 400);

        // 12. LOGIN AFTER PASSWORD RESET

        const oldPasswordLogin = await post(
          "login",
          credentials,
        );

        assert.equal(
          oldPasswordLogin.status,
          401,
        );

        const newPasswordLogin = await post(
          "login",
          {
            ...credentials,
            password,
          },
        );

        assert.equal(
          newPasswordLogin.status,
          200,
        );
      } finally {
        // 13. RESTORE EMAIL MOCK

        releaseMail();

        globalThis.fetch = originalFetch;

        Object.assign(env, saved);
      }
    } finally {
      // 14. CLEANUP

      (pool as any).query = originalQuery;
      (pool as any).connect = originalConnect;

      if (server) {
        const listenerToClose = server;

        await new Promise<void>(
          (resolve, reject) => {
            listenerToClose.close((error) => {
              if (error) {
                reject(error);
              } else {
                resolve();
              }
            });
          },
        );
      }

      try {
        if (schemaCreated) {
          await client.query(
            "SET search_path TO public",
          );

          await client.query(
            `DROP SCHEMA IF EXISTS "${schema}" CASCADE`,
          );
        }
      } finally {
        await client.end();
        await pool.end();
      }
    }
  },
);
