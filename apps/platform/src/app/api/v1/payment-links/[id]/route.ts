import { apiError, json, withApi } from "@/server/integrations/api";
import { linkJson } from "@/server/payments/links";

export const dynamic = "force-dynamic";

/** A payment link and its status: pending, pending_review, paid, expired or cancelled. */
export const GET = withApi<{ id: string }>(async (_req, ctx, { id }) => {
  const l = await linkJson(ctx.orgId, id);
  return l ? json(l) : apiError("not_found", "Payment link not found.", 404);
});
