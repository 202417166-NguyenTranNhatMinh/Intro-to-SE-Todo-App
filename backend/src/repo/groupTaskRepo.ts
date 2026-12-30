
import { pool } from "../config/db";
import type { PoolClient } from "pg";

import type {
  CreateGroupTaskRequest,
  UpdateGroupTaskRequest,
  ListGroupTasksQuery,
  GroupTaskResponse,
  GroupTaskListResponse,
} from "../contracts/groupTask";

import type { TaskStatus } from "../contracts/task";

// ==================================================
// 1. DATABASE TYPES
// ==================================================

type DbGroupTask = Omit<
  GroupTaskResponse,
  "deadline" | "createdAt" | "updatedAt"
> & {
  deadline: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

type GroupRole = "HOST" | "WORKER";

// ==================================================
// 2. COMMON TASK SELECTION
// ==================================================

const selection = `
  SELECT
    t.id,
    t.group_id AS "groupId",
    t.title,
    t.description,
    t.status,
    t.due_at AS deadline,

    (
      t.status <> 'DONE'
      AND t.due_at IS NOT NULL
      AND t.due_at < NOW()
    ) AS "isOverdue",

    CASE
      WHEN t.assignee_id IS NULL THEN NULL
      ELSE json_build_object(
        'id', a.id,
        'username', a.username,
        'displayName',
          COALESCE(a.display_name, a.username, a.email),
        'avatarUrl', a.avatar_url
      )
    END AS assignee,

    COALESCE((SELECT json_agg(json_build_object('id', s.id, 'title', s.title, 'titleVersion', s.title_version, 'status', s.status) ORDER BY s.created_at, s.id)
      FROM subtasks s WHERE s.task_id = t.id), '[]'::json) AS subtasks,

    t.created_at AS "createdAt",
    t.updated_at AS "updatedAt"

  FROM tasks t
  LEFT JOIN users a
    ON a.id = t.assignee_id
`;

// Convert PostgreSQL dates to ISO strings.
function mapTask(row: DbGroupTask): GroupTaskResponse {
  return {
    ...row,
    deadline: row.deadline?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

// ==================================================
// 3. DATABASE TRANSACTION
// ==================================================

async function transaction<T>(
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await fn(client);

    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

// ==================================================
// 4. GET GROUP ROLE
// ==================================================

export async function getUserGroupRole(
  groupId: string,
  userId: string,
): Promise<GroupRole | null> {
  const result = await pool.query<{
    role: GroupRole;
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
    `,
    [groupId, userId],
  );

  return result.rows[0]?.role ?? null;
}

// ==================================================
// 5. VALIDATE GROUP ASSIGNEE
// ==================================================

export async function isGroupAssignee(
  groupId: string,
  assigneeId: string,
): Promise<boolean> {
  const result = await pool.query(
    `
    SELECT 1
    FROM group_members
    WHERE group_id = $1
      AND user_id = $2
    LIMIT 1
    `,
    [groupId, assigneeId],
  );

  return !!result.rowCount;
}

export async function findGroupMemberByUsername(groupId: string, username: string): Promise<string | null> {
  const result = await pool.query<{ id: string }>(
    `SELECT u.id FROM group_members gm JOIN users u ON u.id = gm.user_id
     WHERE gm.group_id = $1 AND u.username = $2`,
    [groupId, username],
  );
  return result.rows[0]?.id ?? null;
}

export async function listGroupMembers(groupId: string) {
  const result = await pool.query(
    `SELECT u.id, u.username, u.display_name AS "displayName", u.avatar_url AS "avatarUrl",
       CASE WHEN g.host_id = u.id THEN 'HOST' ELSE 'WORKER' END AS role
     FROM group_members gm JOIN users u ON u.id = gm.user_id JOIN groups g ON g.id = gm.group_id
     WHERE gm.group_id = $1 AND u.username IS NOT NULL
     ORDER BY u.username`,
    [groupId],
  );
  return result.rows;
}

// ==================================================
// 6. GET ONE TASK (INTERNAL)
// ==================================================

async function getTask(
  client: PoolClient,
  groupId: string,
  taskId: string,
): Promise<GroupTaskResponse | null> {
  const result = await client.query<DbGroupTask>(
    `
    ${selection}
    WHERE t.group_id = $1
      AND t.id = $2
    `,
    [groupId, taskId],
  );

  return result.rows[0]
    ? mapTask(result.rows[0])
    : null;
}

// ==================================================
// 7. LIST GROUP TASKS
// GET /api/groups/:groupId/tasks
// ==================================================

export async function selectGroupTasks(
  groupId: string,
  query: ListGroupTasksQuery,
): Promise<GroupTaskListResponse> {
  const conditions: string[] = [
    "t.group_id = $1",
  ];

  const values: unknown[] = [groupId];

  // Filter by status
  if (query.status !== undefined) {
    values.push(query.status);
    conditions.push(
      `t.status = $${values.length}`,
    );
  }

  // Filter by assignee
  if (query.assigneeId === "unassigned") {
    conditions.push("t.assignee_id IS NULL");
  } else if (query.assigneeId !== undefined) {
    values.push(query.assigneeId);
    conditions.push(
      `t.assignee_id = $${values.length}`,
    );
  }

  if (query.assigneeUsername !== undefined) {
    values.push(query.assigneeUsername);
    conditions.push(`EXISTS (SELECT 1 FROM users au WHERE au.id = t.assignee_id AND au.username = $${values.length})`);
  }

  const whereClause = conditions.join(" AND ");

  // Count matching tasks for pagination
  const countResult = await pool.query<{
    total: string;
  }>(
    `
    SELECT COUNT(*) AS total
    FROM tasks t
    WHERE ${whereClause}
    `,
    values,
  );

  const total = Number(countResult.rows[0].total);

  const offset = (query.page - 1) * query.limit;

  const listValues = [
    ...values,
    query.limit,
    offset,
  ];

  const limitParam = values.length + 1;
  const offsetParam = values.length + 2;

  const result = await pool.query<DbGroupTask>(
    `
    ${selection}
    WHERE ${whereClause}

    ORDER BY
      t.due_at ASC NULLS LAST,
      t.created_at ASC,
      t.id ASC

    LIMIT $${limitParam}
    OFFSET $${offsetParam}
    `,
    listValues,
  );

  return {
    items: result.rows.map(mapTask),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
    },
  };
}

// ==================================================
// 8. CREATE GROUP TASK
// POST /api/groups/:groupId/tasks
// ==================================================

export async function insertGroupTask(
  groupId: string,
  data: CreateGroupTaskRequest,
): Promise<GroupTaskResponse> {
  return transaction(async (client) => {
    const result = await client.query<{
      id: string;
    }>(
      `
      INSERT INTO tasks (
        owner_user_id,
        group_id,
        assignee_id,
        title,
        description,
        due_at
      )
      VALUES (
        NULL, $1, $2, $3, $4, $5
      )
      RETURNING id
      `,
      [
        groupId,
        data.assigneeId ?? null,
        data.title,
        data.description ?? null,
        data.deadline ?? null,
      ],
    );

    const taskId = result.rows[0].id;

    return (await getTask(client, groupId, taskId))!;
  });
}

// ==================================================
// 9. GET GROUP TASK BY ID
// GET /api/groups/:groupId/tasks/:taskId
// ==================================================

export async function selectGroupTaskById(
  groupId: string,
  taskId: string,
): Promise<GroupTaskResponse | null> {
  const result = await pool.query<DbGroupTask>(
    `
    ${selection}
    WHERE t.group_id = $1
      AND t.id = $2
    `,
    [groupId, taskId],
  );

  return result.rows[0]
    ? mapTask(result.rows[0])
    : null;
}

// ==================================================
// 10. UPDATE GROUP TASK INFORMATION
// PATCH /api/groups/:groupId/tasks/:taskId
// ==================================================

export async function updateGroupTaskFields(
  groupId: string,
  taskId: string,
  data: UpdateGroupTaskRequest,
) {
  return transaction(async (client) => {
    const before = await client.query<{ assignee_id: string | null }>(
      "SELECT assignee_id FROM tasks WHERE id = $1 AND group_id = $2 FOR UPDATE", [taskId, groupId]);
    if (!before.rowCount) return null;
    const fields: string[] = [];
    const values: unknown[] = [];

    const mappings = [
      ["title", "title"],
      ["description", "description"],
      ["deadline", "due_at"],
      ["assigneeId", "assignee_id"],
    ] as const;

    for (const [key, column] of mappings) {
      if (data[key] !== undefined) {
        values.push(data[key]);
        fields.push(
          `${column} = $${values.length}`,
        );
      }
    }

    values.push(taskId, groupId);

    const taskIdParam = values.length - 1;
    const groupIdParam = values.length;

    const result = await client.query(
      `
      UPDATE tasks
      SET
        ${fields.join(",\n        ")},
        updated_at = NOW()
      WHERE id = $${taskIdParam}
        AND group_id = $${groupIdParam}
      RETURNING id
      `,
      values,
    );

    if (!result.rowCount) {
      return null;
    }

    return { task: await getTask(client, groupId, taskId), previousAssignee: before.rows[0].assignee_id };
  });
}

// ==================================================
// 11. UPDATE GROUP TASK STATUS
// PATCH /api/groups/:groupId/tasks/:taskId/status
// ==================================================

export async function updateGroupTaskStatus(
  groupId: string,
  taskId: string,
  status: TaskStatus,
): Promise<GroupTaskResponse | null> {
  return transaction(async (client) => {
    const result = await client.query(
      `
      UPDATE tasks
      SET
        status = $1,
        updated_at = NOW()
      WHERE id = $2
        AND group_id = $3
      RETURNING id
      `,
      [status, taskId, groupId],
    );

    if (!result.rowCount) {
      return null;
    }

    return getTask(client, groupId, taskId);
  });
}

// ==================================================
// 12. DELETE GROUP TASK
// DELETE /api/groups/:groupId/tasks/:taskId
// ==================================================

export async function removeGroupTask(
  groupId: string,
  taskId: string,
) {
  const result = await pool.query<{ assignee_id: string | null }>(
    `
    DELETE FROM tasks
    WHERE id = $1
      AND group_id = $2 RETURNING assignee_id
    `,
    [taskId, groupId],
  );

  return result.rows[0];
}

export async function selectAssignedTasks(userId: string, query: import("../contracts/groupTask").AssignedQuery) {
  const filter = `JOIN groups g ON g.id = t.group_id
    WHERE t.assignee_id = $1 AND (g.host_id = $1 OR EXISTS (
      SELECT 1 FROM group_members m WHERE m.group_id = g.id AND m.user_id = $1))
    AND ($2::date IS NULL OR t.due_at >= ($2::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh'))
    AND ($3::date IS NULL OR t.due_at < (($3::date + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh'))`;
  const args = [userId, query.startDate ?? null, query.endDate ?? null];
  const count = await pool.query(`SELECT count(*)::int AS total FROM tasks t ${filter}`, args);
  const rows = await pool.query<DbGroupTask & { groupName: string }>(
    `SELECT assigned.*, g.name AS "groupName" FROM (
       ${selection} ${filter}
       ORDER BY t.due_at NULLS LAST, t.created_at, t.id LIMIT 20 OFFSET $4
     ) assigned JOIN groups g ON g.id = assigned."groupId"
     ORDER BY assigned.deadline NULLS LAST, assigned."createdAt", assigned.id`,
    [...args, (query.page - 1) * 20]);
  return { items: rows.rows.map(row => ({ ...mapTask(row), groupName: row.groupName })),
    pagination: { page: query.page, limit: 20, total: count.rows[0].total as number } };
}
