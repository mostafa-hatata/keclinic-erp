import { json, withApi } from "@/server/integrations/api";
import { cancelAppointment } from "@/server/integrations/booking-api";

export const dynamic = "force-dynamic";

/** The patient cancelled. Body (optional): { reason }. Safe to repeat. */
export const POST = withApi<{ id: string }>(async (req, ctx, { id }) => {
  const b = (await req.json().catch(() => ({}))) as { reason?: unknown } | null;
  return json(await cancelAppointment(ctx, id, b?.reason));
});
