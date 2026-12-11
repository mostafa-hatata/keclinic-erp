import { and, eq } from "drizzle-orm";
import { db, schema } from "@keclinic/db";
import { can } from "@/lib/permissions";
import { requireClinic } from "@/server/tenant";

export const dynamic = "force-dynamic";

const MEDICAL = ["lab", "imaging", "report", "referral"];

/** Serves a patient file to staff of the same clinic. Clinical files need medical access. Never cached by shared caches. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string; docId: string }> }) {
  const [ctx, { id, docId }] = await Promise.all([requireClinic(), params]);
  if (!can(ctx.role, "patient", "read")) return new Response("Forbidden", { status: 403 });
  const [d] = await db
    .select({ bytes: schema.patientDocument.bytes, type: schema.patientDocument.contentType, name: schema.patientDocument.fileName, category: schema.patientDocument.category })
    .from(schema.patientDocument)
    .where(and(eq(schema.patientDocument.id, docId), eq(schema.patientDocument.patientId, id), eq(schema.patientDocument.organizationId, ctx.orgId)))
    .limit(1);
  if (!d) return new Response("Not found", { status: 404 });
  if (MEDICAL.includes(d.category) && !can(ctx.role, "medical", "read")) return new Response("Forbidden", { status: 403 });
  return new Response(new Uint8Array(d.bytes), {
    headers: {
      "Content-Type": d.type,
      "Cache-Control": "private, no-store",
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(d.name)}`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
