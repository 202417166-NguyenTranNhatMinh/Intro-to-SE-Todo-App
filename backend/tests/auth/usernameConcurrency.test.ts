
import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";

import { pool } from "../../src/config/db";
import { AppError } from "../../src/utils/AppError";
import {
  changeUsername,
  checkUsername,
} from "../../src/services/auth/usernameService";

test(
  "[SUITE] Username: Acceptance Criteria with real PostgreSQL",
  { skip: process.env.RUN_DB_INTEGRATION !== "1" },
  async (t) => {
    const userA = randomUUID();
    const userB = randomUUID();
    const suffix = randomUUID().replace(/-/g, "").slice(0, 12);

    const oldA = `old_a_${suffix}`;
    const oldB = `old_b_${suffix}`;
    const candidate = `race_${suffix}`;

    let winnerId = "";

    try {
      // 1. DATABASE SAFETY

      const database = await pool.query<{ name: string }>(
        "SELECT current_database() AS name",
      );

      assert.equal(
        database.rows[0].name,
        "todo_ai_ai_test",
        "Refusing to modify a non-test database",
      );

      // 2. FIXTURES

      await pool.query(
        `
        INSERT INTO users (
          id, google_id, email, display_name, username
        )
        VALUES
          ($1, $2, $3, 'Test User A', $4),
          ($5, $6, $7, 'Test User B', $8)
        `,
        [
          userA,
          `google-a-${suffix}`,
          `user-a-${suffix}@example.invalid`,
          oldA,
          userB,
          `google-b-${suffix}`,
          `user-b-${suffix}@example.invalid`,
          oldB,
        ],
      );

      // 3. INVALID USERNAME

      await t.test(
        "[AC-002-3] invalid username is rejected without database changes",
        async () => {
          for (const username of [
            "ab",
            "invalid-name",
            "invalid name",
            "a".repeat(31),
          ]) {
            await assert.rejects(
              () => changeUsername(userA, { username }),
              (error: unknown) =>
                error instanceof AppError &&
                error.status === 400,
            );
          }

          const result = await pool.query<{ username: string }>(
            "SELECT username FROM users WHERE id = $1",
            [userA],
          );

          assert.equal(result.rows[0].username, oldA);
        },
      );

      // 4. CONCURRENT USERNAME CHANGE

      await t.test(
        "[AC-004-3] concurrent username selection allows exactly one winner",
        async () => {
          const availability = await checkUsername({
            username: candidate,
          });

          assert.equal(availability.available, true);

          const results = await Promise.allSettled([
            changeUsername(userA, { username: candidate }),
            changeUsername(userB, { username: candidate }),
          ]);

          const successful = results.filter(
            (result) => result.status === "fulfilled",
          );

          const rejected = results.filter(
            (result) => result.status === "rejected",
          );

          assert.equal(successful.length, 1);
          assert.equal(rejected.length, 1);

          const failure = rejected[0];

          assert.equal(failure.status, "rejected");

          if (failure.status === "rejected") {
            assert.ok(failure.reason instanceof AppError);
            assert.equal(failure.reason.status, 409);
          }

          const users = await pool.query<{
            id: string;
            username: string;
          }>(
            `
            SELECT id, username
            FROM users
            WHERE id = ANY($1::uuid[])
            `,
            [[userA, userB]],
          );

          const winners = users.rows.filter(
            (user) => user.username === candidate,
          );

          assert.equal(winners.length, 1);

          winnerId = winners[0].id;

          const loser = users.rows.find(
            (user) => user.id !== winnerId,
          );

          assert.ok(loser);

          assert.equal(
            loser.username,
            loser.id === userA ? oldA : oldB,
          );
        },
      );

      // 5. OLD USERNAME AVAILABILITY

      await t.test(
        "[AC-004-1] previous username becomes available after change",
        async () => {
          assert.ok(winnerId);

          const previous = winnerId === userA ? oldA : oldB;

          const result = await checkUsername({
            username: previous,
          });

          assert.equal(result.available, true);
        },
      );

      // 6. SAME USERNAME CONFLICT

      await t.test(
        "[AC-004-2] changing to current username is rejected",
        async () => {
          assert.ok(winnerId);

          await assert.rejects(
            () =>
              changeUsername(winnerId, {
                username: candidate,
              }),
            (error: unknown) =>
              error instanceof AppError &&
              error.status === 409,
          );

          const result = await pool.query<{
            username: string;
          }>(
            "SELECT username FROM users WHERE id = $1",
            [winnerId],
          );

          assert.equal(result.rows[0].username, candidate);
        },
      );
    } finally {
      // 7. CLEANUP

      const database = await pool.query<{ name: string }>(
        "SELECT current_database() AS name",
      );

      if (database.rows[0].name === "todo_ai_ai_test") {
        await pool.query(
          "DELETE FROM users WHERE id = ANY($1::uuid[])",
          [[userA, userB]],
        );
      }

      await pool.end();
    }
  },
);
