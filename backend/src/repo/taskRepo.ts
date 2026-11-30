import { pool } from "../config/db";
import { PoolClient } from "pg";
import { AppError } from "../utils/AppError";
import type {
  CreateTaskRequest,
  UpdateTaskRequest,
  TaskResponse,
  PersonalView,
} from "../contracts/task";

type DbTask = Omit<TaskResponse, "deadline" | "createdAt" | "updatedAt"> & {
  deadline: Date | null;
  createdAt: Date;
  updatedAt: Date;
};
const selection = `SELECT t.id, t.title, t.description, t.status, t.importance, t.due_at AS deadline,
  (t.status <> 'DONE' AND t.due_at IS NOT NULL AND t.due_at < NOW()) AS "isOverdue",
  t.created_at AS "createdAt", t.updated_at AS "updatedAt",
  COALESCE((SELECT json_agg(json_build_object('id', s.id, 'title', s.title, 'status', s.status) ORDER BY s.created_at, s.id) FROM subtasks s WHERE s.task_id=t.id), '[]'::json) AS subtasks
  FROM tasks t`;
function map(row: DbTask): TaskResponse {
  return {
    ...row,
    deadline: row.deadline?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
async function get(client: PoolClient, id: string, userId: string) {
  const result = await client.query<DbTask>(
    `${selection} WHERE t.id=$1 AND t.owner_user_id=$2`,
    [id, userId],
  );
  return result.rows[0] ? map(result.rows[0]) : null;
}
async function replaceSubtasks(
  client: PoolClient,
  taskId: string,
  items: NonNullable<UpdateTaskRequest["subtasks"]>,
) {
  const ids = items.flatMap((item) => (item.id ? [item.id] : []));
  if (new Set(ids).size !== ids.length)
    throw AppError.badRequest("Duplicate subtask ID");
  if (ids.length) {
    const found = await client.query(
      "SELECT id FROM subtasks WHERE task_id=$1 AND id = ANY($2::uuid[])",
      [taskId, ids],
    );
    if (found.rowCount !== ids.length)
      throw AppError.badRequest("Invalid subtask ID");
  }
  await client.query(
    "DELETE FROM subtasks WHERE task_id=$1 AND NOT (id = ANY($2::uuid[]))",
    [taskId, ids],
  );
  for (const item of items) {
    if (item.id)
      await client.query(
        "UPDATE subtasks SET title=$1, status=$2, updated_at=NOW() WHERE id=$3 AND task_id=$4",
        [item.title, item.status, item.id, taskId],
      );
    else
      await client.query(
        "INSERT INTO subtasks (task_id,title,status) VALUES ($1,$2,$3)",
        [taskId, item.title, item.status],
      );
  }
}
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
export async function listTasks(userId: string): Promise<TaskResponse[]> {
  const result = await pool.query<DbTask>(
    `${selection} WHERE t.owner_user_id=$1 ORDER BY CASE WHEN t.status='DONE' THEN 1 ELSE 0 END, CASE WHEN t.status='DONE' THEN t.updated_at END DESC, CASE WHEN t.status<>'DONE' THEN t.due_at END ASC NULLS LAST, t.created_at ASC, t.id ASC`,
    [userId],
  );
  return result.rows.map(map);
}
export async function findTask(id: string, userId: string) {
  const client = await pool.connect();
  try {
    return await get(client, id, userId);
  } finally {
    client.release();
  }
}
export async function insertTask(userId: string, data: CreateTaskRequest) {
  return transaction(async (client) => {
    if (data.subtasks.some((item) => item.id))
      throw AppError.badRequest("New subtasks must not have an ID");
    const result = await client.query<{ id: string }>(
      "INSERT INTO tasks (owner_user_id,title,description,due_at,importance) VALUES ($1,$2,$3,$4,$5) RETURNING id",
      [
        userId,
        data.title,
        data.description ?? null,
        data.deadline ?? null,
        data.importance,
      ],
    );
    const id = result.rows[0].id;
    await replaceSubtasks(client, id, data.subtasks);
    return (await get(client, id, userId))!;
  });
}
export async function updateTask(
  id: string,
  userId: string,
  data: UpdateTaskRequest,
) {
  return transaction(async (client) => {
    const locked = await client.query(
      "SELECT id FROM tasks WHERE id=$1 AND owner_user_id=$2 FOR UPDATE",
      [id, userId],
    );
    if (!locked.rowCount) return null;
    const values: unknown[] = [];
    const fields: string[] = [];
    for (const [key, column] of [
      ["title", "title"],
      ["description", "description"],
      ["status", "status"],
      ["importance", "importance"],
      ["deadline", "due_at"],
    ] as const) {
      if (data[key] !== undefined) {
        values.push(data[key]);
        fields.push(`${column}=$${values.length}`);
      }
    }
    if (data.subtasks !== undefined)
      await replaceSubtasks(client, id, data.subtasks);
    values.push(id, userId);
    await client.query(
      `UPDATE tasks SET ${fields.length ? fields.join(",") + "," : ""} updated_at=NOW() WHERE id=$${values.length - 1} AND owner_user_id=$${values.length}`,
      values,
    );
    return get(client, id, userId);
  });
}
export async function deleteTask(id: string, userId: string) {
  const result = await pool.query(
    "DELETE FROM tasks WHERE id=$1 AND owner_user_id=$2",
    [id, userId],
  );
  return !!result.rowCount;
}
export async function updateView(userId: string, view: PersonalView) {
  const result = await pool.query(
    "UPDATE users SET personal_view=$1, updated_at=NOW() WHERE id=$2 RETURNING personal_view",
    [view, userId],
  );
  return result.rowCount ? view : null;
}
