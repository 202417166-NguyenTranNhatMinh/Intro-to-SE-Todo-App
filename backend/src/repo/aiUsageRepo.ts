import { pool } from "../config/db";

export async function groupLimitReached(groupId: string) {
  const result = await pool.query(
    `SELECT 1 FROM group_ai_usage WHERE group_id = $1
     AND usage_day = (statement_timestamp() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AND calls >= 3`,
    [groupId],
  );
  return result.rows.length > 0;
}

// One row per group. Concurrent requests recheck the cap after waiting for the row lock.
export async function reserveGroupDraft(groupId: string) {
  const result = await pool.query(
    `INSERT INTO group_ai_usage AS usage (group_id, usage_day, calls)
     VALUES ($1, (statement_timestamp() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date, 1)
     ON CONFLICT (group_id) DO UPDATE
     SET usage_day = EXCLUDED.usage_day,
         calls = CASE WHEN usage.usage_day < EXCLUDED.usage_day THEN 1 ELSE usage.calls + 1 END
     WHERE usage.usage_day < EXCLUDED.usage_day
        OR (usage.usage_day = EXCLUDED.usage_day AND usage.calls < 3)
     RETURNING calls`,
    [groupId],
  );
  return result.rows.length > 0;
}
