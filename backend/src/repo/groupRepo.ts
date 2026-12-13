import { pool } from "../config/db";
import type { CreateGroupRequest, GroupResponse } from "../contracts/group";

type GroupRow = Omit<GroupResponse, "createdAt" | "updatedAt"> & {
  createdAt: Date;
  updatedAt: Date;
};

export async function insertGroupWithHost(
  hostId: string,
  input: CreateGroupRequest,
): Promise<GroupResponse> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query<GroupRow>(
      `INSERT INTO groups (name, host_id, description)
       VALUES ($1, $2, $3)
       RETURNING id, name, description, host_id AS "hostId",
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      [input.name, hostId, input.description],
    );
    const group = result.rows[0];

    await client.query(
      "INSERT INTO group_members (group_id, user_id) VALUES ($1, $2)",
      [group.id, hostId],
    );
    await client.query("COMMIT");

    return {
      ...group,
      createdAt: group.createdAt.toISOString(),
      updatedAt: group.updatedAt.toISOString(),
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function listGroupsForUser(userId: string) {
  const result = await pool.query(`
    SELECT g.id, g.name, g.description, g.host_id AS "hostId", g.created_at AS "createdAt",
      g.updated_at AS "updatedAt", mine.joined_at AS "joinedAt",
      CASE WHEN g.host_id = $1 THEN 'HOST' ELSE 'WORKER' END AS role,
      (SELECT COUNT(*)::int FROM group_members gm WHERE gm.group_id = g.id) AS "memberCount",
      (SELECT COUNT(*)::int FROM tasks t WHERE t.group_id = g.id AND t.status <> 'DONE') AS "openTaskCount",
      (SELECT json_build_object(
          'total', COUNT(*)::int,
          'done', COUNT(*) FILTER (WHERE t.status = 'DONE')::int,
          'inProgress', COUNT(*) FILTER (WHERE t.status = 'IN_PROGRESS')::int,
          'overdue', COUNT(*) FILTER (WHERE t.status <> 'DONE' AND t.due_at < NOW())::int,
          'nextOverdueDeadline', MIN(t.due_at) FILTER (WHERE t.status <> 'DONE' AND t.due_at > NOW()),
          'dueToday', COUNT(*) FILTER (WHERE (t.due_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date)::int,
          'doneToday', COUNT(*) FILTER (WHERE t.status = 'DONE' AND (t.due_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date)::int
        ) FROM tasks t WHERE t.group_id = g.id) AS stats,
      COALESCE((SELECT json_agg(json_build_object('id', m.id, 'username', m.username,
          'displayName', m.display_name, 'avatarUrl', m.avatar_url) ORDER BY m.joined_at, m.id)
        FROM (SELECT u.id, u.username, u.display_name, u.avatar_url, gm.joined_at
          FROM group_members gm JOIN users u ON u.id = gm.user_id
          WHERE gm.group_id = g.id ORDER BY gm.joined_at, gm.user_id LIMIT 3) m), '[]'::json) AS members
    FROM groups g JOIN group_members mine ON mine.group_id = g.id AND mine.user_id = $1
    ORDER BY mine.joined_at DESC, g.id`, [userId]);
  return result.rows.map((row) => ({
    ...row, createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString(), joinedAt: row.joinedAt.toISOString(),
  }));
}
