import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { Client } from "pg";
import dotenv from "dotenv";

dotenv.config({ path: path.join(__dirname, "../.env"), quiet: true });

// Exact checksum pairs for the formatting-only update of existing migrations.
// Any other content change is still rejected.
const formattingOnlyChecksums: Record<
  string,
  { previous: string; current: string }
> = {
  "002_create_tasks.sql": {
    previous:
      "28a76b862f299c3d47f19c6b6f280b4312e9d5594e1119998e35c1e85dffb182",
    current: "9df5bb90dd7d90109b073b254f25ae8dc1b808e7cde1c35645ef32bde9ccc1fc",
  },
  "003_personal_tasks.sql": {
    previous:
      "a3723b2d0066cb5d900230f1b93af8127315723f953215c0ed0915a8f8052d49",
    current: "e37ae307cd3c898cab140a8509517a874e6ced1e7ec5f287df75b07cc3be1303",
  },
  "004_remove_legacy_task_fields.sql": {
    previous:
      "1eca2617f0de1fdd2bc81036e00a77f051ae71a32cf6419ef9519f479ab63013",
    current: "0cb4949dbdfe8aebf570b3b04ec0d02148aede8556a5cdee3e845603fe2ea095",
  },
};

function checksumMatches(
  file: string,
  recorded: string,
  actual: string,
): boolean {
  const formattingChange = formattingOnlyChecksums[file];
  return (
    recorded === actual ||
    (formattingChange?.previous === recorded &&
      formattingChange.current === actual)
  );
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
  const args = process.argv.slice(2);
  const baseline = args[0] === "--baseline";
  if (args.length && (!baseline || args.length < 2))
    throw new Error("Usage: npm run db:migrate [-- --baseline <filename> ...]");
  const directory = path.join(__dirname, "../db/migrations");
  const files = fs
    .readdirSync(directory)
    .filter((f) => /^\d+.*\.sql$/.test(f))
    .sort();
  if (baseline && args.slice(1).some((f) => !files.includes(f)))
    throw new Error("Unknown migration filename");
  const selected = new Set(args.slice(1));
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query("SELECT pg_advisory_lock($1)", [71482036]);
    await client.query(
      "CREATE TABLE IF NOT EXISTS schema_migrations (filename TEXT PRIMARY KEY, checksum TEXT NOT NULL, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())",
    );
    const existing = await client.query<{ filename: string; checksum: string }>(
      "SELECT filename, checksum FROM schema_migrations",
    );
    const applied = new Map(
      existing.rows.map((row) => [row.filename, row.checksum]),
    );
    // Validate the complete history before applying anything new.
    for (const [file, checksum] of applied) {
      if (!files.includes(file))
        throw new Error(`Applied migration is missing: ${file}`);
      const sql = fs
        .readFileSync(path.join(directory, file), "utf8")
        .replace(/\r\n/g, "\n");
      const actual = crypto.createHash("sha256").update(sql).digest("hex");
      if (!checksumMatches(file, checksum, actual))
        throw new Error(`Applied migration has changed: ${file}`);
    }
    for (const file of files) {
      const sql = fs
        .readFileSync(path.join(directory, file), "utf8")
        .replace(/\r\n/g, "\n");
      const checksum = crypto.createHash("sha256").update(sql).digest("hex");
      if (applied.has(file)) {
        if (!checksumMatches(file, applied.get(file)!, checksum))
          throw new Error(`Applied migration has changed: ${file}`);
        continue;
      }
      if (baseline && !selected.has(file)) continue;
      await client.query("BEGIN");
      try {
        if (!baseline) await client.query(sql);
        await client.query(
          "INSERT INTO schema_migrations (filename, checksum) VALUES ($1, $2)",
          [file, checksum],
        );
        await client.query("COMMIT");
        console.log(`${baseline ? "Baselined" : "Applied"}: ${file}`);
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }
    console.log("Migration finished.");
  } finally {
    await client.end();
  }
}
main().catch((error: unknown) => {
  console.error(
    "Migration failed:",
    error instanceof Error ? error.message : String(error),
  );
  process.exitCode = 1;
});
