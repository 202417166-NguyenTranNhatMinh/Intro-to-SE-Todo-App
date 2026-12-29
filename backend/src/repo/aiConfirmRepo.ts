import type { z } from "zod";
import type { PoolClient } from "pg";

import { pool } from "../config/db";
import { confirmAiDraftSchema } from "../contracts/ai";
import { AppError } from "../utils/AppError";

// 1. TYPES

type ConfirmAiDraft = z.infer<typeof confirmAiDraftSchema>;

export interface AiConfirmResult {
  taskIds: string[];
  createdTasks: number;
  createdSubtasks: number;
}

// 2. HOST AUTHORIZATION

async function requireHost(
  client: PoolClient,
  groupId: string,
  userId: string,
): Promise<void> {
  const result = await client.query<{
    role: "HOST" | "WORKER";
  }>(
    `
    SELECT
      CASE
        WHEN g.host_id = $2 THEN 'HOST'
        ELSE 'WORKER'
      END AS role
    FROM groups g
    LEFT JOIN group_members gm
      ON gm.group_id = g.id
      AND gm.user_id = $2
    WHERE g.id = $1
      AND (
        g.host_id = $2
        OR gm.user_id IS NOT NULL
      )
    FOR SHARE OF g
    `,
    [groupId, userId],
  );

  const role = result.rows[0]?.role;

  if (!role) {
    throw AppError.notFound("Group not found");
  }

  if (role !== "HOST") {
    throw AppError.forbidden(
      "Only the group host can perform this action",
    );
  }
}

// 3. ASSIGNEE VALIDATION

async function validateAssignees(
  client: PoolClient,
  groupId: string,
  draft: ConfirmAiDraft,
): Promise<void> {
  const assigneeIds = [
    ...new Set(
      draft.tasks
        .map((task) => task.assigneeId)
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  if (assigneeIds.length === 0) {
    return;
  }

  const result = await client.query<{
    id: string;
  }>(
    `
    SELECT gm.user_id AS id
    FROM group_members gm
    WHERE gm.group_id = $1
      AND gm.user_id = ANY($2::uuid[])

    UNION

    SELECT g.host_id AS id
    FROM groups g
    WHERE g.id = $1
      AND g.host_id = ANY($2::uuid[])
    `,
    [groupId, assigneeIds],
  );

  const validIds = new Set(
    result.rows.map((row) => row.id),
  );

  for (const assigneeId of assigneeIds) {
    if (!validIds.has(assigneeId)) {
      throw AppError.badRequest(
        "Assignee must be the host or an accepted group member",
      );
    }
  }
}

// 4. INSERT TASKS AND SUBTASKS

async function insertTasks(
  client: PoolClient,
  groupId: string,
  draft: ConfirmAiDraft,
): Promise<AiConfirmResult> {
  const taskIds: string[] = [];
  let createdSubtasks = 0;

  for (const task of draft.tasks) {
    const taskResult = await client.query<{
      id: string;
    }>(
      `
      INSERT INTO tasks (
        owner_user_id,
        group_id,
        assignee_id,
        title,
        description,
        due_at,
        status,
        importance
      )
      VALUES (
        NULL, $1, $2, $3, $4, $5, 'TODO', NULL
      )
      RETURNING id
      `,
      [
        groupId,
        task.assigneeId ?? null,
        task.title,
        task.description ?? null,
        task.deadline ?? null,
      ],
    );

    const taskId = taskResult.rows[0].id;

    taskIds.push(taskId);

    for (const subtask of task.subtasks ?? []) {
      await client.query(
        `
        INSERT INTO subtasks (
          task_id,
          title,
          status
        )
        VALUES ($1, $2, 'TODO')
        `,
        [taskId, subtask.title],
      );

      createdSubtasks++;
    }
  }

  return {
    taskIds,
    createdTasks: taskIds.length,
    createdSubtasks,
  };
}

// 5. CONFIRM TRANSACTION

export async function insertConfirmedAiDraft(
  userId: string,
  groupId: string,
  draft: ConfirmAiDraft,
): Promise<AiConfirmResult> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await requireHost(client, groupId, userId);

    await validateAssignees(
      client,
      groupId,
      draft,
    );

    const result = await insertTasks(
      client,
      groupId,
      draft,
    );

    await client.query("COMMIT");

    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
