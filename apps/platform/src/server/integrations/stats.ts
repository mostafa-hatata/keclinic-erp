import "server-only";
import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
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

/** The latest outbox events of a connection, for the delivery log. */
export async function recentEvents(connectionId: string, limit = 15) {
  return db
    .select({ id: schema.integrationEvent.id, type: schema.integrationEvent.type, status: schema.integrationEvent.status, attempts: schema.integrationEvent.attempts, lastError: schema.integrationEvent.lastError, createdAt: schema.integrationEvent.createdAt, sentAt: schema.integrationEvent.sentAt, nextAttemptAt: schema.integrationEvent.nextAttemptAt })
    .from(schema.integrationEvent)
    .where(eq(schema.integrationEvent.connectionId, connectionId))
    .orderBy(desc(schema.integrationEvent.createdAt))
    .limit(limit);
}

/** Puts failed events (retrying or given up) back in the queue to send on the next tick. */
export async function retryFailed(orgId: string, connectionId: string) {
  const rows = await db
    .update(schema.integrationEvent)
    .set({ status: "pending", attempts: 0, nextAttemptAt: new Date(), lastError: null })
    .where(and(eq(schema.integrationEvent.organizationId, orgId), eq(schema.integrationEvent.connectionId, connectionId), inArray(schema.integrationEvent.status, ["failed", "dead"])))
    .returning({ id: schema.integrationEvent.id });
  return rows.length;
}
