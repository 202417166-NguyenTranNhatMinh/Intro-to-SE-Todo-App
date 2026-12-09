import { PoolClient } from "pg";
import { pool } from "../config/db";

export async function withInvitationTransaction<T>(
  operation: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await operation(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function lockGroup(client: PoolClient, groupId: string) {
  const result = await client.query<{
    id: string;
    name: string;
    hostId: string;
    hostUsername: string;
  }>(
    `SELECT g.id, g.name, g.host_id AS "hostId", u.username AS "hostUsername"
     FROM groups g JOIN users u ON u.id = g.host_id WHERE g.id = $1 FOR NO KEY UPDATE OF g`,
    [groupId],
  );
  return result.rows[0] ?? null;
}

export async function findInvitee(client: PoolClient, username: string) {
  const result = await client.query<{ id: string; email: string }>(
    "SELECT id, email FROM users WHERE username = $1",
    [username],
  );
  return result.rows[0] ?? null;
}

export async function isMember(
  client: PoolClient,
  groupId: string,
  userId: string,
) {
  const result = await client.query(
    "SELECT 1 FROM group_members WHERE group_id = $1 AND user_id = $2",
    [groupId, userId],
  );
  return (result.rowCount ?? 0) > 0;
}

export async function expirePending(
  client: PoolClient,
  groupId: string,
  userId: string,
) {
  await client.query(
    "UPDATE group_invitations SET status = 'EXPIRED' WHERE group_id = $1 AND invited_user_id = $2 AND status = 'PENDING' AND expires_at <= NOW()",
    [groupId, userId],
  );
}

export async function hasPending(
  client: PoolClient,
  groupId: string,
  userId: string,
) {
  const result = await client.query(
    "SELECT 1 FROM group_invitations WHERE group_id = $1 AND invited_user_id = $2 AND status = 'PENDING'",
    [groupId, userId],
  );
  return (result.rowCount ?? 0) > 0;
}

export async function insertInvitation(
  client: PoolClient,
  groupId: string,
  userId: string,
  tokenHash: string,
) {
  const result = await client.query<{ id: string; expiresAt: Date }>(
    `INSERT INTO group_invitations (group_id, invited_user_id, token_hash) VALUES ($1, $2, $3)
     RETURNING id, expires_at AS "expiresAt"`,
    [groupId, userId, tokenHash],
  );
  return result.rows[0];
}

export async function countMembers(client: PoolClient, groupId: string) {
  const result = await client.query<{ count: number }>(
    "SELECT COUNT(*)::int AS count FROM group_members WHERE group_id = $1",
    [groupId],
  );
  return result.rows[0].count;
}

export async function countPendingInvitationsForUser(userId: string): Promise<number> {
  const result = await pool.query<{ count: number }>(
    "SELECT COUNT(*)::int AS count FROM group_invitations WHERE invited_user_id = $1 AND status = 'PENDING' AND expires_at > NOW()",
    [userId],
  );
  return result.rows[0].count;
}

export async function lockInvitation(client: PoolClient, tokenHash: string) {
  const result = await client.query<{
    id: string;
    groupId: string;
    groupName: string;
    invitedUserId: string;
    status: "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED";
    expired: boolean;
  }>(
    `SELECT i.id, i.group_id AS "groupId", g.name AS "groupName", i.invited_user_id AS "invitedUserId", i.status, (i.expires_at <= NOW()) AS expired
     FROM group_invitations i JOIN groups g ON g.id = i.group_id WHERE i.token_hash = $1 FOR UPDATE OF i`,
    [tokenHash],
  );
  return result.rows[0] ?? null;
}

export async function respondToInvitation(
  client: PoolClient,
  invitationId: string,
  status: "ACCEPTED" | "REJECTED",
) {
  await client.query(
    "UPDATE group_invitations SET status = $2, responded_at = NOW() WHERE id = $1",
    [invitationId, status],
  );
}

export async function addMember(
  client: PoolClient,
  groupId: string,
  userId: string,
) {
  await client.query(
    "INSERT INTO group_members (group_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
    [groupId, userId],
  );
}
