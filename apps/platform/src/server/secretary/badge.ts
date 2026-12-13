import "server-only";
import { and, eq, gt, inArray, isNull, or, sql } from "drizzle-orm";
import { db, schema } from "@keclinic/db";

/** Sidebar badge: chats waiting for a person (front desk) plus follow-up answers that need the doctor. */
export async function secretaryBadge(orgId: string, userId: string, frontDesk: boolean) {
  const [chats] = frontDesk
    ? await db
        .select({ n: sql<number>`count(*)::int` })
        .from(schema.waConversation)
        .where(and(eq(schema.waConversation.organizationId, orgId), eq(schema.waConversation.mode, "human"), gt(schema.waConversation.unread, 0)))
    : [{ n: 0 }];
  const F = schema.followupSend;
  const [flags] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(F)
    .where(and(eq(F.organizationId, orgId), inArray(F.replyFlag, ["concern", "urgent"]), isNull(F.reviewedAt), frontDesk ? undefined : or(eq(F.doctorUserId, userId), isNull(F.doctorUserId))));
  return (chats?.n ?? 0) + (flags?.n ?? 0) || undefined;
}
