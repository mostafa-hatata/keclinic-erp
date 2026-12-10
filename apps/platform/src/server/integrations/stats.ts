import "server-only";
import { and, eq, gte, sql } from "drizzle-orm";
import { db, schema } from "@keclinic/db";

/** Delivered vs failed events of a connection in the last 7 days. */
export async function eventStats(connectionId: string) {
  const since = new Date(Date.now() - 7 * 86_400_000);
  const [r] = await db
    .select({
      sent: sql<number>`count(*) filter (where ${schema.integrationEvent.status} = 'sent')::int`,
      failed: sql<number>`count(*) filter (where ${schema.integrationEvent.status} in ('failed','dead'))::int`,
    })
    .from(schema.integrationEvent)
    .where(and(eq(schema.integrationEvent.connectionId, connectionId), gte(schema.integrationEvent.createdAt, since)));
  return r ?? { sent: 0, failed: 0 };
}
