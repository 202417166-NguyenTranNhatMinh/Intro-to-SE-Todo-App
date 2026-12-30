import { pool } from "../config/db";
import type { z } from "zod";
import type { groupSubtaskUpdateSchema } from "../contracts/groupTask";

export async function groupTaskExists(groupId: string, taskId: string) {
  const result = await pool.query("SELECT 1 FROM tasks WHERE id = $1 AND group_id = $2", [taskId, groupId]);
  return !!result.rowCount;
}

export async function selectSubtasks(taskId: string) {
  const result = await pool.query(`SELECT id, title, title_version AS "titleVersion", status FROM subtasks WHERE task_id = $1 ORDER BY created_at, id`, [taskId]);
  return result.rows;
}

export async function selectSubtask(groupId: string, taskId: string, subtaskId: string) {
  const result = await pool.query(
    `SELECT s.id, s.title, s.title_version AS "titleVersion", s.status FROM subtasks s JOIN tasks t ON t.id = s.task_id
     WHERE s.id = $1 AND s.task_id = $2 AND t.group_id = $3`,
    [subtaskId, taskId, groupId],
  );
  return result.rows[0] ?? null;
}

export async function insertSubtask(groupId: string, taskId: string, title: string) {
  const result = await pool.query(
    `INSERT INTO subtasks (task_id, title) SELECT id, $3 FROM tasks WHERE id = $1 AND group_id = $2 RETURNING id, title, title_version AS "titleVersion", status, (SELECT assignee_id FROM tasks WHERE id = $1) AS "assigneeId"`,
    [taskId, groupId, title],
  );
  return result.rows[0] ?? null;
}

export async function updateSubtaskRecord(groupId: string, taskId: string, subtaskId: string, data: z.infer<typeof groupSubtaskUpdateSchema>) {
  const result = await pool.query(
    `UPDATE subtasks s SET title = COALESCE($4, s.title),
       title_version = s.title_version + CASE WHEN $4::text IS NOT NULL AND s.title <> $4 THEN 1 ELSE 0 END, status = COALESCE($5::task_status, s.status), updated_at = NOW()
     FROM tasks t WHERE s.id = $1 AND s.task_id = $2 AND t.id = s.task_id AND t.group_id = $3
       AND ($4::text IS NULL OR s.title_version = $6)
     RETURNING s.id, s.title, s.title_version AS "titleVersion", s.status, t.assignee_id AS "assigneeId"`,
    [subtaskId, taskId, groupId, data.title ?? null, data.status ?? null, data.titleVersion ?? null],
  );
  return result.rows[0] ?? null;
}

export async function deleteSubtaskRecord(groupId: string, taskId: string, subtaskId: string) {
  const result = await pool.query(
    `DELETE FROM subtasks s USING tasks t WHERE s.id = $1 AND s.task_id = $2 AND t.id = s.task_id AND t.group_id = $3 RETURNING t.assignee_id AS "assigneeId"`,
    [subtaskId, taskId, groupId],
  );
  return result.rows[0] ?? null;
}
