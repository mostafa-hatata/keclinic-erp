"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { WEBHOOK_EVENTS } from "@/lib/webhook-url";
import { audit } from "@/server/audit";
import { createApiKey } from "@/server/integrations/api";
import { connectionById, updateConnection } from "@/server/integrations/connections";
import { decrypt } from "@/server/integrations/crypto";
import { retryFailed } from "@/server/integrations/stats";
import { clinicApiKeys, createWebhookEndpoint, pingWebhook, revokeApiKey, WebhookError } from "@/server/integrations/webhooks";
import { requirePermission } from "@/server/tenant";

/** Webhooks & API settings. Owners and admins only (settings:update). */

const PAGE = "/integrations/developers";

export type OnceState = { secret?: string; error?: string } | null;

export async function addWebhook(_: OnceState, form: FormData): Promise<OnceState> {
  const ctx = await requirePermission("settings", "update");
  const events = form.getAll("events").map(String).filter((e) => (WEBHOOK_EVENTS as readonly string[]).includes(e));
  try {
    const r = await createWebhookEndpoint({ orgId: ctx.orgId, userId: ctx.user.id, url: String(form.get("url") ?? ""), events, description: String(form.get("description") ?? "").trim() || null });
    await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "integration.connected", entity: "integration_connection", entityId: r.id, data: { provider: "webhooks", events: events.length } });
    revalidatePath(PAGE);
    revalidatePath("/integrations");
    return { secret: r.secret };
  } catch (e) {
    return { error: e instanceof WebhookError ? e.code : "default" };
  }
}

export async function addApiKey(_: OnceState, form: FormData): Promise<OnceState> {
  const ctx = await requirePermission("settings", "update");
  const name = z.string().trim().min(1).max(60).safeParse(form.get("name"));
  if (!name.success) return { error: "name" };
  if ((await clinicApiKeys(ctx.orgId)).length >= 10) return { error: "too_many" };
  const k = await createApiKey({ orgId: ctx.orgId, connectionId: null, name: name.data });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "integration.api_key_created", entity: "integration_api_key", entityId: k.id, data: { name: name.data } });
  revalidatePath(PAGE);
  return { secret: k.key };
}

export async function revokeKey(form: FormData) {
  const ctx = await requirePermission("settings", "update");
  const id = String(form.get("id") ?? "");
  await revokeApiKey(ctx.orgId, id);
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "integration.api_key_revoked", entity: "integration_api_key", entityId: id });
  revalidatePath(PAGE);
  redirect(`${PAGE}?revoked=1`);
}

async function endpoint(form: FormData) {
  const ctx = await requirePermission("settings", "update");
  const c = await connectionById(ctx.orgId, String(form.get("id") ?? ""));
  if (!c || c.provider !== "webhooks" || c.status === "disconnected") redirect(`${PAGE}?e=default`);
  return { ctx, c };
}

export async function testWebhook(form: FormData) {
  const { c } = await endpoint(form);
  const secret = decrypt(c.outboundSecretEnc);
  let ok = false;
  let code = "ping_failed";
  try {
    if (secret) ok = (await pingWebhook(c, secret)).ok;
  } catch (e) {
    if (e instanceof WebhookError) code = e.code;
  }
  await updateConnection(c.id, { lastError: ok ? null : code, lastSyncAt: new Date(), status: "active" });
  redirect(ok ? `${PAGE}?pinged=1` : `${PAGE}?e=${code}`);
}

export async function removeWebhook(form: FormData) {
  const { ctx, c } = await endpoint(form);
  await updateConnection(c.id, { status: "disconnected", outboundSecretEnc: null });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "integration.disconnected", entity: "integration_connection", entityId: c.id, data: { provider: "webhooks" } });
  revalidatePath(PAGE);
  revalidatePath("/integrations");
  redirect(`${PAGE}?removed=1`);
}

/** Resend failed events of any connection of this clinic (KeChat, KePixel or a webhook). */
export async function retryDeliveries(form: FormData) {
  const ctx = await requirePermission("settings", "update");
  const c = await connectionById(ctx.orgId, String(form.get("id") ?? ""));
  const back = c && ["kechat", "kepixel"].includes(c.provider) ? `/integrations/${c.provider}` : PAGE;
  if (!c) redirect(`${back}?e=default`);
  await retryFailed(ctx.orgId, c.id);
  redirect(`${back}?retried=1`);
}
