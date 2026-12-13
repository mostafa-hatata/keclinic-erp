import { and, eq } from "drizzle-orm";
import { db, schema } from "@keclinic/db";
import { can } from "@/lib/permissions";
import { requireClinic } from "@/server/tenant";

export const dynamic = "force-dynamic";

/** InstaPay screenshot a patient sent, for staff of the same clinic who collect payments. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const [ctx, { id }] = await Promise.all([requireClinic(), params]);
  if (!can(ctx.role, "billing", "collect")) return new Response("Forbidden", { status: 403 });
  const [a] = await db
    .select({ bytes: schema.paymentAttempt.proofBytes, type: schema.paymentAttempt.proofType })
    .from(schema.paymentAttempt)
    .where(and(eq(schema.paymentAttempt.id, id), eq(schema.paymentAttempt.organizationId, ctx.orgId)))
    .limit(1);
  if (!a?.bytes || !a.type) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(a.bytes), {
    headers: { "Content-Type": a.type, "Cache-Control": "private, max-age=86400", "Content-Disposition": "inline", "X-Content-Type-Options": "nosniff" },
  });
}
