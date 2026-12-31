
/// <reference types="node" />

import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";

import { pool } from "../../src/config/db";
import { AppError } from "../../src/utils/AppError";
import { confirmAiDraftForUser } from "../../src/services/ai/aiConfirmService";
import { insertConfirmedAiDraft } from "../../src/repo/aiConfirmRepo";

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
      subtasks: [{ title: "Thiết kế slide" }],
    },
    {
      title: "Soạn slide",
      description: null,
      deadline: null,
      assigneeId: null,
      subtasks: [],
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

async function countGroupSubtasks(): Promise<number> {
  const result = await pool.query<{ count: number }>(
    `
    SELECT COUNT(*)::int AS count
    FROM subtasks s
    JOIN tasks t ON t.id = s.task_id
    WHERE t.group_id = $1
    `,
    [groupId],
  );

  return result.rows[0].count;
}

async function assertGroupCountsUnchanged(
  tasksBefore: number,
  subtasksBefore: number,
): Promise<void> {
  assert.equal(await countGroupTasks(), tasksBefore);
  assert.equal(await countGroupSubtasks(), subtasksBefore);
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

test("[SUITE] AI Confirm: real PostgreSQL transaction", { skip: process.env.RUN_DB_INTEGRATION !== "1" }, async (t) => {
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
        "[AC-027-15][AC-027-16] save three tasks, three subtasks and edited titles",
        async () => {
          const result = await confirmAiDraftForUser(
            hostId,
            groupId,
            validDraft,
          );

          assert.equal(result.createdTasks, 3);
          assert.equal(result.createdSubtasks, 3);
          assert.equal(result.taskIds.length, 3);
          assert.equal(new Set(result.taskIds).size, 3);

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

          assert.equal(tasks.rows.length, 3);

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

          const editedSlide = tasks.rows.find(
            (task) => task.title === "Soạn slide",
          );

          assert.ok(report);
          assert.ok(slide);
          assert.ok(editedSlide);

          assert.equal(
            tasks.rows.some(
              (task) => task.title === "Soan slide",
            ),
            false,
          );

          assert.equal(report.assignee_id, memberId);
          assert.equal(slide.assignee_id, null);
          assert.equal(editedSlide.assignee_id, null);

          assert.equal(
            report.due_at?.toISOString(),
            "2026-12-15T16:59:00.000Z",
          );

          assert.equal(slide.due_at, null);
          assert.equal(editedSlide.due_at, null);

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

          assert.deepEqual(
            subtasks.rows.map((subtask) => subtask.title),
            [
              "Thiết kế slide",
              "Tổng hợp số liệu",
              "Viết nội dung",
            ].sort((a, b) => a.localeCompare(b, "en")),
          );

          for (const subtask of subtasks.rows) {
            assert.equal(subtask.status, "TODO");
          }
        },
      );

      // 5. AUTHORIZATION

      await t.test(
        "[AC-027-19] Worker cannot confirm or create tasks",
        async () => {
          const tasksBefore = await countGroupTasks();
          const subtasksBefore = await countGroupSubtasks();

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

          await assertGroupCountsUnchanged(
            tasksBefore,
            subtasksBefore,
          );
        },
      );

      await t.test(
        "[AC-027-19] outsider cannot confirm or create tasks",
        async () => {
          const tasksBefore = await countGroupTasks();
          const subtasksBefore = await countGroupSubtasks();

          await assert.rejects(
            () =>
              confirmAiDraftForUser(
                outsiderId,
                groupId,
                validDraft,
              ),
            (error: unknown) =>
              error instanceof AppError &&
              error.status === 404,
          );

          await assertGroupCountsUnchanged(
            tasksBefore,
            subtasksBefore,
          );
        },
      );

      // 6. VALIDATION

      await t.test(
        "[AC-027-18] reject non-member assignee",
        async () => {
          const tasksBefore = await countGroupTasks();
          const subtasksBefore = await countGroupSubtasks();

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

          await assertGroupCountsUnchanged(
            tasksBefore,
            subtasksBefore,
          );
        },
      );

      await t.test(
        "[AC-027-17] reject invalid task title",
        async () => {
          const tasksBefore = await countGroupTasks();
          const subtasksBefore = await countGroupSubtasks();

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

          await assertGroupCountsUnchanged(
            tasksBefore,
            subtasksBefore,
          );
        },
      );

      await t.test(
        "[AC-027-17] mixed valid and invalid tasks create nothing",
        async () => {
          const tasksBefore = await countGroupTasks();
          const subtasksBefore = await countGroupSubtasks();

          await assert.rejects(
            () =>
              confirmAiDraftForUser(
                hostId,
                groupId,
                {
                  tasks: [
                    validDraft.tasks[0],
                    {
                      ...validDraft.tasks[1],
                      title: "   ",
                    },
                    validDraft.tasks[2],
                  ],
                },
              ),
            (error: unknown) =>
              error instanceof AppError &&
              error.status === 400,
          );

          await assertGroupCountsUnchanged(
            tasksBefore,
            subtasksBefore,
          );
        },
      );

      await t.test(
        "[AC-027-28] empty confirm draft creates nothing",
        async () => {
          const tasksBefore = await countGroupTasks();
          const subtasksBefore = await countGroupSubtasks();

          await assert.rejects(
            () =>
              confirmAiDraftForUser(
                hostId,
                groupId,
                { tasks: [] },
              ),
            (error: unknown) =>
              error instanceof AppError &&
              error.status === 400,
          );

          await assertGroupCountsUnchanged(
            tasksBefore,
            subtasksBefore,
          );
        },
      );

      // 7. REAL TRANSACTION ROLLBACK

      await t.test(
        "[AC-027-20] fourth task INSERT failure rolls back all five tasks",
        async () => {
          const tasksBefore = await countGroupTasks();
          const subtasksBefore = await countGroupSubtasks();

          const invalidDraft = {
            tasks: [
              ...Array.from({ length: 3 }, (_, index) => ({
                title: `AI_ROLLBACK_PROBE_${index + 1}`,
                description: null,
                deadline: null,
                assigneeId: memberId,
                subtasks: [
                  { title: `Valid subtask ${index + 1}` },
                ],
              })),
              {
                title: null,
                description: null,
                deadline: null,
                assigneeId: memberId,
                subtasks: [],
              },
              {
                title: "AI_ROLLBACK_PROBE_5",
                description: null,
                deadline: null,
                assigneeId: null,
                subtasks: [],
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

          await assertGroupCountsUnchanged(
            tasksBefore,
            subtasksBefore,
          );

          const remainingTasks = await pool.query<{
            count: number;
          }>(
            `
            SELECT COUNT(*)::int AS count
            FROM tasks
            WHERE group_id = $1
              AND title LIKE 'AI_ROLLBACK_PROBE_%'
            `,
            [groupId],
          );

          assert.equal(remainingTasks.rows[0].count, 0);

          const remainingSubtasks = await pool.query<{
            count: number;
          }>(
            `
            SELECT COUNT(*)::int AS count
            FROM subtasks s
            JOIN tasks t ON t.id = s.task_id
            WHERE t.group_id = $1
              AND s.title LIKE 'Valid subtask %'
            `,
            [groupId],
          );

          assert.equal(remainingSubtasks.rows[0].count, 0);
        },
      );
    } finally {
      await cleanupFixtures();
    }
  } finally {
    await pool.end();
  }
});
