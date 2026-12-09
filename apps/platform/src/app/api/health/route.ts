import { sql } from "drizzle-orm";
import { db } from "@keclinic/db";

export const dynamic = "force-dynamic";

/** Used by Coolify / Docker health checks and uptime monitors. */
export async function GET() {
  const started = Date.now();
  try {
    await db.execute(sql`select 1`);
    return Response.json({ ok: true, db: "up", ms: Date.now() - started, version: process.env.APP_VERSION ?? "dev" });
  } catch {
    return Response.json({ ok: false, db: "down" }, { status: 503 });
  }
}
