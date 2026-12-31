
import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Client } from "pg";

import { upsertGoogleUser } from "../../src/repo/userRepo";
import app from "../../src/app";
import { pool } from "../../src/config/db";
import { env } from "../../src/config/env";
import { registerRequest } from "../../src/contracts/auth";

test(
  "[SUITE] password auth, session, provider conflicts and single-use reset via email",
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
    const originalFetch = globalThis.fetch;

    const savedMail = {
      resendApiKey: env.resendApiKey,
      resendFrom: env.resendFrom,
    };

    const verificationTokens = new Map<string, string>();
    let failVerificationEmail = false;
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
        "../../db/migrations",
      );

      const files = fs
        .readdirSync(directory)
        .filter((name) => /^\d+.*\.sql$/.test(name))
        .sort();

      for (const file of files) {
        await client.query(
          fs.readFileSync(path.join(directory, file), "utf8"),
        );
      }

      (pool as any).query = client.query.bind(client);

      (pool as any).connect = async () => ({
        query: client.query.bind(client),
        release() {},
      });

      // 3. HTTP SERVER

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

      const base = `http://127.0.0.1:${address.port}/api/auth/`;

      const post = (route: string, data: object) =>
        fetch(base + route, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(data),
        });

      // 4. REGISTRATION EMAIL MOCK

      env.resendApiKey = "test";
      env.resendFrom = "test@example.com";

      globalThis.fetch = async (url, options) => {
        if (String(url) !== "https://api.resend.com/emails") {
          return originalFetch(url, options);
        }

        if (failVerificationEmail) {
          return new Response("{}", { status: 503 });
        }

        const mail = JSON.parse(String(options?.body));

        const href = mail.html.match(/href="([^"]+)"/);
        assert.ok(href);

        const link = new URL(href[1]);
        assert.equal(link.pathname, "/verify-email");

        const token = new URLSearchParams(
          link.hash.slice(1),
        ).get("token");

        assert.ok(token);

        verificationTokens.set(mail.to[0], token);

        return new Response("{}", { status: 200 });
      };

      // [AC-028-1][AC-028-2][AC-028-3] Registration validation
      // 5. REGISTRATION VALIDATION

      const credentials = {
        email: "Example@gmail.com",
        password: "Abcde!",
      };

      const registration = {
        ...credentials,
        fullName: "Test User",
      };

      for (const password of [
        "Abc12 ",
        "A!" + "a".repeat(127),
      ]) {
        assert.equal(
          registerRequest.safeParse({
            ...registration,
            password,
          }).success,
          false,
        );
      }

      for (const password of [
        "Abc!1",
        "abcdef!",
        "Abc123",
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
      assert.equal(
        registerResponse.headers.get("set-cookie"),
        null,
      );

      const duplicateRegistration = await post(
        "register",
        {
          ...registration,
          email: "example@gmail.com",
        },
      );

      assert.equal(duplicateRegistration.status, 409);

      // [AC-035-1][AC-035-2][AC-036-2][AC-036-3] Pending registration and verification
      // 6. EMAIL VERIFICATION

      const invalidLogin = await post("login", {
        ...credentials,
        password: "incorrect",
      });

      assert.equal(invalidLogin.status, 401);

      const unverifiedLogin = await post(
        "login",
        credentials,
      );

      assert.equal(unverifiedLogin.status, 403);
      assert.equal(
        unverifiedLogin.headers.get("set-cookie"),
        null,
      );

      const token = verificationTokens.get(
        "example@gmail.com",
      );

      assert.ok(token);
      assert.match(token, /^[a-f0-9]{64}$/);

      const pending = await client.query<{
        verification_digest: string;
      }>(
        `SELECT verification_digest
         FROM pending_registrations
         WHERE email = $1`,
        ["example@gmail.com"],
      );

      assert.equal(pending.rows.length, 1);

      assert.equal(
        pending.rows[0].verification_digest,
        crypto
          .createHash("sha256")
          .update(token)
          .digest("hex"),
      );

      const beforeVerification = await client.query(
        "SELECT 1 FROM users WHERE email = $1",
        ["example@gmail.com"],
      );

      assert.equal(beforeVerification.rowCount, 0);

      const invalidVerification = await post(
        "verify-email",
        {
          token: "a".repeat(64),
        },
      );

      assert.equal(invalidVerification.status, 400);

      const verify = await post("verify-email", {
        token,
      });

      assert.equal(verify.status, 200);
      assert.equal(verify.headers.get("set-cookie"), null);

      const verifyBody = await verify.json();

      assert.deepEqual(
        verifyBody.data,
        { verified: true },
      );

      const reusedVerification = await post(
        "verify-email",
        { token },
      );

      assert.equal(reusedVerification.status, 400);

      const verifiedUser = await client.query(
        `SELECT 1 FROM users
         WHERE email = $1
           AND email_verified_at IS NOT NULL`,
        ["example@gmail.com"],
      );

      assert.equal(verifiedUser.rowCount, 1);

      // [AC-028-4][AC-035-2] Expired verification and fresh registration
      // 7. EXPIRED EMAIL VERIFICATION

      const expiredRegistration = {
        ...registration,
        email: "expired@example.com",
      };

      assert.equal(
        (await post("register", expiredRegistration)).status,
        201,
      );

      const expiredToken = verificationTokens.get(
        expiredRegistration.email,
      );

      assert.ok(expiredToken);

      await client.query(
        `UPDATE pending_registrations
         SET expires_at = NOW() - INTERVAL '1 second'
         WHERE email = $1`,
        [expiredRegistration.email],
      );

      assert.equal(
        (
          await post("verify-email", {
            token: expiredToken,
          })
        ).status,
        400,
      );

      assert.equal(
        (
          await post("register", {
            ...expiredRegistration,
            password: "Newpass!",
          })
        ).status,
        201,
      );

      const replacementToken = verificationTokens.get(
        expiredRegistration.email,
      );

      assert.ok(replacementToken);
      assert.notEqual(replacementToken, expiredToken);

      assert.equal(
        (
          await post("verify-email", {
            token: expiredToken,
          })
        ).status,
        400,
      );

      assert.equal(
        (
          await post("verify-email", {
            token: replacementToken,
          })
        ).status,
        200,
      );

      assert.equal(
        (
          await post("login", {
            email: expiredRegistration.email,
            password: expiredRegistration.password,
          })
        ).status,
        401,
      );

      assert.equal(
        (
          await post("login", {
            email: expiredRegistration.email,
            password: "Newpass!",
          })
        ).status,
        200,
      );

      // [AC-028-4] Verification mail delivery failure
      // 8. VERIFICATION EMAIL FAILURE

      const failedRegistration = {
        ...registration,
        email: "failed@example.com",
      };

      failVerificationEmail = true;

      assert.equal(
        (
          await post("register", failedRegistration)
        ).status,
        503,
      );

      failVerificationEmail = false;

      assert.equal(
        (
          await post("register", failedRegistration)
        ).status,
        201,
      );

      // [AC-036-1][AC-003-1] Login and session
      // 9. LOGIN AND SESSION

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
      assert.equal(account.email, "example@gmail.com");
      assert.equal("password_hash" in account, false);

      // [AC-036-4] Provider conflicts
      // 10. GOOGLE PROVIDER CONFLICTS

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

      // [AC-029-2][AC-029-4] Reset request and asynchronous email delivery
      // 11. MOCK PASSWORD RESET EMAIL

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

      globalThis.fetch = originalFetch;

      try {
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

          if (mail.to[0] === "other@example.com") {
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

            return new Response("{}", { status: 200 });
          }

          const href = mail.html.match(
            /href="([^"]+)"/,
          );

          assert.ok(href);

          const resetToken = new URL(
            href[1],
          ).searchParams.get("token");

          assert.ok(resetToken);

          links.push(resetToken);

          return new Response("{}", { status: 200 });
        };

        // [AC-029-2] Google-account recovery
        // 12. GOOGLE PASSWORD RECOVERY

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

        // [AC-037-1] Reset link generation
        // 13. PASSWORD RESET LINK GENERATION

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
            // 14. AC-037-1

            await t.test(
              "[AC-037-1] expired reset link is rejected without changing password",
              async () => {
                const expiredResetToken = links[1];

                assert.ok(expiredResetToken);

                const before = await client.query<{
                  password_hash: string;
                  reset_digest: string;
                }>(
                  `SELECT password_hash, reset_digest
                   FROM users
                   WHERE lower(trim(email)) = $1`,
                  [account.email],
                );

                assert.equal(before.rows.length, 1);
                assert.ok(before.rows[0].reset_digest);

                const expired = await client.query(
                  `UPDATE users
                   SET reset_expires_at =
                     NOW() - INTERVAL '1 second'
                   WHERE lower(trim(email)) = $1
                     AND reset_digest IS NOT NULL
                   RETURNING id`,
                  [account.email],
                );

                assert.equal(expired.rowCount, 1);

                const reset = await post(
                  "reset-password",
                  {
                    token: expiredResetToken,
                    password: "Changed!",
                  },
                );

                assert.equal(reset.status, 400);

                const after = await client.query<{
                  password_hash: string;
                  reset_digest: string;
                }>(
                  `SELECT password_hash, reset_digest
                   FROM users
                   WHERE lower(trim(email)) = $1`,
                  [account.email],
                );

                assert.equal(after.rows.length, 1);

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

        // [AC-037-1][AC-037-4] Single-use token and invalid password
        // 15. SINGLE-USE RESET LINK

        assert.equal(links.shift(), "google");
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

        const resetToken = links[1];

        const invalidPassword = await post(
          "reset-password",
          {
            token: resetToken,
            password: "abcdef!",
          },
        );

        assert.equal(invalidPassword.status, 400);

        const validReset = await post(
          "reset-password",
          {
            token: resetToken,
            password,
          },
        );

        assert.equal(validReset.status, 200);

        const reusedLink = await post(
          "reset-password",
          {
            token: resetToken,
            password,
          },
        );

        assert.equal(reusedLink.status, 400);

        // [AC-037-3] Login after password reset
        // 16. LOGIN AFTER PASSWORD RESET

        const oldPasswordLogin = await post(
          "login",
          credentials,
        );

        assert.equal(oldPasswordLogin.status, 401);

        const newPasswordLogin = await post(
          "login",
          {
            ...credentials,
            password,
          },
        );

        assert.equal(newPasswordLogin.status, 200);
      } finally {
        // 17. RESTORE PASSWORD EMAIL MOCK

        releaseMail();

        globalThis.fetch = originalFetch;
      }
    } finally {
      // 18. CLEANUP

      globalThis.fetch = originalFetch;
      Object.assign(env, savedMail);

      (pool as any).query = originalQuery;
      (pool as any).connect = originalConnect;

      if (server) {
        const listenerToClose = server;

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
