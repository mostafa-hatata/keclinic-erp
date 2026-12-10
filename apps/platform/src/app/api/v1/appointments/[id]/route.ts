import { ApiError, json, withApi } from "@/server/integrations/api";
import { appointmentJson } from "@/server/integrations/booking-api";

export const dynamic = "force-dynamic";

export const GET = withApi<{ id: string }>(async (_req, ctx, { id }) => {
  const a = await appointmentJson(ctx.orgId, id);
  if (!a) throw new ApiError("appointment_not_found", "Unknown appointment id.", 404);
  return json(a);
});
