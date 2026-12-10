import { pool } from "../config/db";
import type { CommentResponse } from "../contracts/comment";

type CommentRow = Omit<CommentResponse, "createdAt"> & { createdAt: Date };

const selectComment = `
  SELECT c.id, c.task_id AS "taskId", c.content, c.created_at AS "createdAt",
         json_build_object(
           'id', u.id,
           'username', u.username,
           'displayName', u.display_name,
           'avatarUrl', u.avatar_url
         ) AS author
  FROM comments c
  JOIN users u ON u.id = c.author_id
`;

function mapComment(row: CommentRow): CommentResponse {
  return { ...row, createdAt: row.createdAt.toISOString() };
}

export async function listComments(groupId: string, taskId: string) {
  const result = await pool.query<CommentRow>(
    `${selectComment}
     JOIN tasks t ON t.id = c.task_id
     WHERE t.group_id = $1 AND t.id = $2
     ORDER BY c.created_at ASC, c.id ASC`,
    [groupId, taskId],
  );
  return result.rows.map(mapComment);
}

export async function insertComment(
  groupId: string,
  taskId: string,
  authorId: string,
  content: string,
) {
  const result = await pool.query<CommentRow>(
    `WITH inserted AS (
       INSERT INTO comments (task_id, author_id, content)
       SELECT id, $3, $4 FROM tasks WHERE group_id = $1 AND id = $2
       RETURNING *
     )
     SELECT c.id, c.task_id AS "taskId", c.content, c.created_at AS "createdAt",
            json_build_object(
              'id', u.id,
              'username', u.username,
              'displayName', u.display_name,
              'avatarUrl', u.avatar_url
            ) AS author
     FROM inserted c JOIN users u ON u.id = c.author_id`,
    [groupId, taskId, authorId, content],
  );
  return result.rows[0] ? mapComment(result.rows[0]) : null;
}
