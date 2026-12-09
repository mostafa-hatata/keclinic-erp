import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

declare global {
  // Reuse one pool across hot reloads in development.
  var __keclinicSql: ReturnType<typeof postgres> | undefined;
}

function createSql() {
  // postgres-js connects lazily, so a missing URL only matters when a query runs.
  // This lets `next build` (no database) succeed; at runtime queries fail loudly.
  const url = process.env.DATABASE_URL;
  if (!url && process.env.NEXT_PHASE !== "phase-production-build") {
    console.error("[db] DATABASE_URL is not set");
  }
  return postgres(url || "postgres://unset@127.0.0.1:1/unset", {
    max: Number(process.env.DATABASE_POOL_MAX ?? 10),
    idle_timeout: 30,
    prepare: true,
  });
}

export const sql = globalThis.__keclinicSql ?? createSql();
if (process.env.NODE_ENV !== "production") globalThis.__keclinicSql = sql;

export const db = drizzle(sql, { schema, casing: "snake_case" });
export type DB = typeof db;
