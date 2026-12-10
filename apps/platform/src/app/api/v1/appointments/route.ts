import { eq } from "drizzle-orm";
import { db, schema } from "@keclinic/db";
import { ApiError, body, json, withApi } from "@/server/integrations/api";
import { appointmentJson, createAppointment, upcomingForPhone } from "@/server/integrations/booking-api";

export const dynamic = "force-dynamic";

/** Upcoming bookings for a phone: ?phone=+2010... */
export const GET = withApi(async (req, ctx) => {
  const phone = new URL(req.url).searchParams.get("phone");
  if (!phone) throw new ApiError("invalid_query", "phone is required.", 400);
  return json({ appointments: await upcomingForPhone(ctx, phone) });
});

/**
 * Books a slot from /availability. Body: { phone, name?, service_id, doctor_id? ("any"), starts_at, source?, notes? }.
 * Send an Idempotency-Key header to make retries safe: the same key returns the same booking.
 */
export const POST = withApi(async (req, ctx) => {
  const idem = req.headers.get("idempotency-key");
  const idemId = idem && /^[\w:.-]{8,100}$/.test(idem) ? `idem:${ctx.keyId}:${idem}` : null;
  if (idemId) {
    const [seen] = await db.select().from(schema.integrationInbound).where(eq(schema.integrationInbound.id, idemId)).limit(1);
    if (seen?.type) {
      const a = await appointmentJson(ctx.orgId, seen.type);
      if (a) return json(a, 200, { "Idempotent-Replay": "true" });
    }
  }
  const a = await createAppointment(ctx, await body(req));
  if (idemId) await db.insert(schema.integrationInbound).values({ id: idemId, connectionId: ctx.connectionId, type: a.id }).onConflictDoNothing();
  return json(a, 201);
});
