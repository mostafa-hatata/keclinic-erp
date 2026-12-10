import { ApiError, json, withApi } from "@/server/integrations/api";
import { availableDays, dateOk } from "@/server/integrations/booking-api";

export const dynamic = "force-dynamic";

/** Days that still have free slots: ?service_id=&doctor_id=(id|any)&from=YYYY-MM-DD&days=7 (max 14) */
export const GET = withApi(async (req, ctx) => {
  const q = new URL(req.url).searchParams;
  if (!q.get("service_id")) throw new ApiError("invalid_query", "service_id is required.", 400);
  const days = Math.min(14, Math.max(1, Number(q.get("days") ?? 7) || 7));
  const from = q.get("from");
  return json(await availableDays(ctx, { serviceId: q.get("service_id")!, doctorId: q.get("doctor_id"), from: dateOk(from) ? from : null, days }));
});
