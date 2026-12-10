import { body, json, withApi } from "@/server/integrations/api";
import { rescheduleAppointment } from "@/server/integrations/booking-api";

export const dynamic = "force-dynamic";

/** Moves a booking to another free slot. Body: { starts_at, doctor_id? }. */
export const POST = withApi<{ id: string }>(async (req, ctx, { id }) => json(await rescheduleAppointment(ctx, id, await body(req))));
