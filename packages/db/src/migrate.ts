/**
 * Applies pending SQL migrations. Runs on every deploy before the app starts.
 * A Postgres advisory lock makes it safe when several app containers start at once.
 */
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { fileURLToPath } from "node:url";
import path from "node:path";

const LOCK_KEY = 4_206_942; // any constant, shared by all instances

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");
const sql = postgres(url, { max: 1, onnotice: () => {} });
const folder = process.env.MIGRATIONS_DIR ?? path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "drizzle");

try {
  await sql`select pg_advisory_lock(${LOCK_KEY})`;
  await migrate(drizzle(sql), { migrationsFolder: folder });
  console.log("migrations applied from", folder);
} finally {
  await sql`select pg_advisory_unlock(${LOCK_KEY})`.catch(() => {});
  await sql.end();
}
