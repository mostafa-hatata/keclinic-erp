import "server-only";
import { db, newId, schema } from "@keclinic/db";

export async function audit(entry: {
  organizationId: string | null;
  userId: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  data?: unknown;
}) {
  await db.insert(schema.auditLog).values({
    id: newId("aud"),
    organizationId: entry.organizationId,
    userId: entry.userId,
    action: entry.action,
    entity: entry.entity,
    entityId: entry.entityId ?? null,
    data: entry.data ?? null,
  });
}
