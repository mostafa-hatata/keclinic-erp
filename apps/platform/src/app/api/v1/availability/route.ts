import { ApiError, json, withApi } from "@/server/integrations/api";
import { availability, dateOk } from "@/server/integrations/booking-api";

export const dynamic = "force-dynamic";

/** Free slots on one day: ?service_id=&date=YYYY-MM-DD&doctor_id=(id|any) */
export const GET = withApi(async (req, ctx) => {
  const q = new URL(req.url).searchParams;
  const date = q.get("date");
  if (!q.get("service_id") || !dateOk(date)) throw new ApiError("invalid_query", "service_id and date=YYYY-MM-DD are required.", 400);
  return json(await availability(ctx, { serviceId: q.get("service_id")!, date, doctorId: q.get("doctor_id") }));
});
