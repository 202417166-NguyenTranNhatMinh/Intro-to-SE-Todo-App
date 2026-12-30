import { pool } from "../config/db";

export async function createPendingRegistration(email: string, name: string, hash: string, digest: string) {
  const result = await pool.query(
    `INSERT INTO pending_registrations (email, display_name, password_hash, verification_digest, expires_at)
     SELECT $1, $2, $3, $4, now() + interval '30 minutes'
     WHERE NOT EXISTS (SELECT 1 FROM users WHERE lower(trim(email)) = $1)
     ON CONFLICT (email) DO UPDATE SET
       display_name = EXCLUDED.display_name,
       password_hash = EXCLUDED.password_hash,
       verification_digest = EXCLUDED.verification_digest,
       expires_at = EXCLUDED.expires_at
     WHERE pending_registrations.expires_at <= now()
     RETURNING email`,
    [email, name, hash, digest],
  );
  return result.rowCount === 1;
}

export async function removePendingRegistration(digest: string) {
  await pool.query("DELETE FROM pending_registrations WHERE verification_digest = $1", [digest]);
}

export async function findPendingPassword(email: string) {
  const result = await pool.query<{ password_hash: string }>(
    "SELECT password_hash FROM pending_registrations WHERE email = $1 AND expires_at > now()",
    [email],
  );
  return result.rows[0]?.password_hash;
}

export async function confirmPendingRegistration(digest: string) {
  // One statement consumes the valid token and creates the account atomically.
  const result = await pool.query(
    `WITH pending AS (
       DELETE FROM pending_registrations
       WHERE verification_digest = $1 AND expires_at > now()
       RETURNING email, display_name, password_hash
     )
     INSERT INTO users (email, display_name, password_hash, email_verified_at)
     SELECT email, display_name, password_hash, now() FROM pending
     ON CONFLICT DO NOTHING RETURNING id`,
    [digest],
  );
  return result.rowCount === 1;
}
