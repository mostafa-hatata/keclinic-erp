import { ApiError, body, json, withApi } from "@/server/integrations/api";
import { linkJson, submitInstapayProof } from "@/server/payments/links";

export const dynamic = "force-dynamic";

/**
 * The patient says they paid by InstaPay (e.g. sent the screenshot on WhatsApp).
 * { sender_handle, image_url?, image_base64?, image_type?, amount? } -> { id, status: pending_review | confirmed, issues, link }
 */
export const POST = withApi<{ id: string }>(async (req, ctx, { id }) => {
  const b = await body<Record<string, unknown>>(req);
  const sender = typeof b.sender_handle === "string" ? b.sender_handle : "";
  let image: { bytes: Buffer; contentType: string } | undefined;
  if (typeof b.image_base64 === "string" && b.image_base64) {
    const type = String(b.image_type ?? "image/jpeg");
    if (!["image/jpeg", "image/png", "image/webp"].includes(type)) throw new ApiError("invalid_image", "image_type is image/jpeg, image/png or image/webp.");
    image = { bytes: Buffer.from(b.image_base64, "base64"), contentType: type };
  }
  const r = await submitInstapayProof({
    orgId: ctx.orgId,
    linkId: id,
    senderHandle: sender,
    image,
    imageUrl: typeof b.image_url === "string" ? b.image_url : undefined,
    amount: b.amount === undefined ? undefined : Number(b.amount),
  });
  return json({ id: r.id, status: r.status, issues: r.issues, link: await linkJson(ctx.orgId, r.linkId) }, 201);
});
