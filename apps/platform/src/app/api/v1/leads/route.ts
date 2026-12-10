import { body, json, withApi } from "@/server/integrations/api";
import { apiLead } from "@/server/integrations/booking-api";

export const dynamic = "force-dynamic";

/**
 * A new person wrote to the clinic. Body: { phone, name?, message?, source? ("whatsapp"),
 * ctwa_clid?, kp_ref?, utm? }. Deduped by phone: an open lead with the same phone is reused.
 */
export const POST = withApi(async (req, ctx) => {
  const r = await apiLead(ctx, await body(req));
  return json(r, r.created ? 201 : 200);
});
