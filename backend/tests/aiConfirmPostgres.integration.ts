/// <reference types="node" />

import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";

import { pool } from "../src/config/db";
import { AppError } from "../src/utils/AppError";
import { confirmAiDraftForUser } from "../src/services/ai/aiConfirmService";
import { insertConfirmedAiDraft } from "../src/repo/aiConfirmRepo";

// 1. TEST DATA

const EXPECTED_DATABASE = "todo_ai_ai_test";

const hostId = randomUUID();
const memberId = randomUUID();
const outsiderId = randomUUID();
const groupId = randomUUID();

const suffix = randomUUID().replace(/-/g, "");

const validDraft = {
  tasks: [
    {
      title: "AI Test - Báo cáo",
      description: "Báo cáo cuối kỳ",
      deadline: "2026-12-15T23:59:00+07:00",
      assigneeId: memberId,
      subtasks: [
        { title: "Tổng hợp số liệu" },
        { title: "Viết nội dung" },
      ],
    },
    {
      title: "AI Test - Slide",
      description: null,
      deadline: null,
      assigneeId: null,
      subtasks: [
        { title: "Thiết kế slide" },
      ],
    },
  ],
};

// 2. HELPERS

async function countGroupTasks(): Promise<number> {
  const result = await pool.query<{ count: number }>(
    `
    SELECT COUNT(*)::int AS count
    FROM tasks
    WHERE group_id = $1
    `,
    [groupId],
  );

  return result.rows[0].count;
}

async function createFixtures(): Promise<void> {
  await pool.query(
    `
    INSERT INTO users (
      id, google_id, email, display_name, username
    )
    VALUES ($1, $2, $3, $4, $5)
    `,
    [
      hostId,
      `ai-test-host-${suffix}`,
      `ai-host-${suffix}@example.invalid`,
      "AI Test Host",
      `aih${suffix.slice(0, 12)}`,
    ],
  );

  await pool.query(
    `
    INSERT INTO users (
      id, google_id, email, display_name, username
    )
    VALUES ($1, $2, $3, $4, $5)
    `,
    [
      memberId,
      `ai-test-member-${suffix}`,
      `ai-member-${suffix}@example.invalid`,
      "AI Test Member",
      `aim${suffix.slice(0, 12)}`,
    ],
  );

  await pool.query(
    `
    INSERT INTO groups (id, name, host_id)
    VALUES ($1, $2, $3)
    `,
    [groupId, "AI Integration Test", hostId],
  );

  await pool.query(
    `
    INSERT INTO group_members (group_id, user_id)
    VALUES ($1, $2), ($1, $3)
    `,
    [groupId, hostId, memberId],
  );
}

async function cleanupFixtures(): Promise<void> {
  await pool.query(
    "DELETE FROM groups WHERE id = $1",
    [groupId],
  );

  await pool.query(
    "DELETE FROM users WHERE id = ANY($1::uuid[])",
    [[hostId, memberId]],
  );
}

// 3. REAL POSTGRESQL TEST

test("AI Confirm: real PostgreSQL transaction", async (t) => {
  try {
    const database = await pool.query<{ name: string }>(
      "SELECT current_database() AS name",
    );

    assert.equal(
      database.rows[0].name,
      EXPECTED_DATABASE,
      "Safety check failed: refusing to write to a non-test database",
    );

    console.log(
      `Connected to test database: ${EXPECTED_DATABASE}`,
    );

    try {
      await createFixtures();

      // 4. SUCCESSFUL TRANSACTION

      await t.test(
        "Commit all tasks and subtasks",
        async () => {
          const result = await confirmAiDraftForUser(
            hostId,
            groupId,
            validDraft,
          );

          assert.equal(result.createdTasks, 2);
          assert.equal(result.createdSubtasks, 3);
          assert.equal(result.taskIds.length, 2);

          const tasks = await pool.query<{
            id: string;
            title: string;
            status: string;
            importance: string | null;
            owner_user_id: string | null;
            assignee_id: string | null;
            due_at: Date | null;
          }>(
            `
            SELECT
              id, title, status, importance,
              owner_user_id, assignee_id, due_at
            FROM tasks
            WHERE id = ANY($1::uuid[])
            ORDER BY title
            `,
            [result.taskIds],
          );

          assert.equal(tasks.rows.length, 2);

          for (const task of tasks.rows) {
            assert.equal(task.status, "TODO");
            assert.equal(task.importance, null);
            assert.equal(task.owner_user_id, null);
          }

          const report = tasks.rows.find(
            (task) => task.title === "AI Test - Báo cáo",
          );

          const slide = tasks.rows.find(
            (task) => task.title === "AI Test - Slide",
          );

          assert.ok(report);
          assert.ok(slide);

          assert.equal(report.assignee_id, memberId);
          assert.equal(slide.assignee_id, null);

          assert.equal(
            report.due_at?.toISOString(),
            "2026-12-15T16:59:00.000Z",
          );

          const subtasks = await pool.query<{
            title: string;
            status: string;
          }>(
            `
            SELECT s.title, s.status
            FROM subtasks s
            WHERE s.task_id = ANY($1::uuid[])
            ORDER BY s.title
            `,
            [result.taskIds],
          );

          assert.equal(subtasks.rows.length, 3);

          for (const subtask of subtasks.rows) {
            assert.equal(subtask.status, "TODO");
          }
        },
      );

      // 5. AUTHORIZATION AND VALIDATION

      await t.test(
        "Worker cannot confirm",
        async () => {
          const before = await countGroupTasks();

          await assert.rejects(
            () =>
              confirmAiDraftForUser(
                memberId,
                groupId,
                validDraft,
              ),
            (error: unknown) =>
              error instanceof AppError &&
              error.status === 403,
          );

          assert.equal(
            await countGroupTasks(),
            before,
          );
        },
      );

      await t.test(
        "Reject non-member assignee",
        async () => {
          const before = await countGroupTasks();

          await assert.rejects(
            () =>
              confirmAiDraftForUser(
                hostId,
                groupId,
                {
                  tasks: [
                    {
                      ...validDraft.tasks[0],
                      assigneeId: outsiderId,
                    },
                  ],
                },
              ),
            (error: unknown) =>
              error instanceof AppError &&
              error.status === 400,
          );

          assert.equal(
            await countGroupTasks(),
            before,
          );
        },
      );

      await t.test(
        "Reject invalid task title",
        async () => {
          const before = await countGroupTasks();

          await assert.rejects(
            () =>
              confirmAiDraftForUser(
                hostId,
                groupId,
                {
                  tasks: [
                    {
                      ...validDraft.tasks[0],
                      title: "   ",
                    },
                  ],
                },
              ),
            (error: unknown) =>
              error instanceof AppError &&
              error.status === 400,
          );

          assert.equal(
            await countGroupTasks(),
            before,
          );
        },
      );

      // 6. REAL ROLLBACK

      await t.test(
        "Database constraint failure rolls back all inserts",
        async () => {
          const before = await countGroupTasks();

          const invalidDraft = {
            tasks: [
              {
                title: "AI_ROLLBACK_PROBE",
                description: null,
                deadline: null,
                assigneeId: memberId,
                subtasks: [
                  { title: "Valid subtask" },
                  { title: null },
                ],
              },
            ],
          } as unknown as Parameters<
            typeof insertConfirmedAiDraft
          >[2];

          await assert.rejects(
            () =>
              insertConfirmedAiDraft(
                hostId,
                groupId,
                invalidDraft,
              ),
            (error: unknown) =>
              typeof error === "object" &&
              error !== null &&
              "code" in error &&
              error.code === "23502",
          );

          assert.equal(
            await countGroupTasks(),
            before,
          );

          const remaining = await pool.query<{
            count: number;
          }>(
            `
            SELECT COUNT(*)::int AS count
            FROM tasks
            WHERE group_id = $1
              AND title = 'AI_ROLLBACK_PROBE'
            `,
            [groupId],
          );

          assert.equal(remaining.rows[0].count, 0);
        },
      );
    } finally {
      await cleanupFixtures();
    }
  } finally {
    await pool.end();
  }
});
