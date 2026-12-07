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
      `INSERT INTO groups (name, host_id)
       VALUES ($1, $2)
       RETURNING id, name, host_id AS "hostId",
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      [input.name, hostId],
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
