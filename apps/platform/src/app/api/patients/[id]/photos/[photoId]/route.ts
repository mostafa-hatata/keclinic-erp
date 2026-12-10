import { and, eq } from "drizzle-orm";
import { db, schema } from "@keclinic/db";
import { can } from "@/lib/permissions";
import { requireClinic } from "@/server/tenant";

export const dynamic = "force-dynamic";

/** Serves a patient photo to clinical staff of the same clinic only. Never cached by shared caches. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string; photoId: string }> }) {
  const [ctx, { id, photoId }] = await Promise.all([requireClinic(), params]);
  if (!can(ctx.role, "medical", "read")) return new Response("Forbidden", { status: 403 });
  const [ph] = await db
    .select({ bytes: schema.patientPhoto.bytes, type: schema.patientPhoto.contentType })
    .from(schema.patientPhoto)
    .where(and(eq(schema.patientPhoto.id, photoId), eq(schema.patientPhoto.patientId, id), eq(schema.patientPhoto.organizationId, ctx.orgId)))
    .limit(1);
  if (!ph) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(ph.bytes), {
    headers: {
      "Content-Type": ph.type,
      "Cache-Control": "private, max-age=86400, immutable",
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
