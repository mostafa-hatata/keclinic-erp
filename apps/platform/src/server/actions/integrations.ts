"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { audit } from "@/server/audit";
import { connectionById, updateConnection, type KeChatSettings, type KePixelSettings } from "@/server/integrations/connections";
import { disconnectKeChat, keChatSetupLink, refreshKeChat, sendKeChatMessage } from "@/server/integrations/kechat";
import { disconnectKePixel } from "@/server/integrations/kepixel";
import { e164 } from "@/lib/integration-sign";
import { requirePermission } from "@/server/tenant";

/** Settings of partner connections. Owners and admins only (settings:update). */

async function load(form: FormData, provider: "kechat" | "kepixel") {
  const ctx = await requirePermission("settings", "update");
  const c = await connectionById(ctx.orgId, String(form.get("id") ?? ""));
  if (!c || c.provider !== provider || c.status === "disconnected") redirect(`/integrations/${provider}?e=not_found`);
  return { ctx, c };
}

export async function saveKeChatSettings(form: FormData) {
  const { ctx, c } = await load(form, "kechat");
  const doctorIds = form.getAll("doctorIds").map(String).filter((x) => /^[\w-]{3,64}$/.test(x));
  const on = (k: string) => form.get(k) === "on";
  const s: KeChatSettings = { ...(c.settings as KeChatSettings), doctorIds, messages: { confirmation: on("confirmation"), reminder24h: on("reminder24h"), reminder2h: on("reminder2h"), followUp: on("followUp") } };
  await updateConnection(c.id, { settings: s });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "integration.updated", entity: "integration_connection", entityId: c.id, data: { doctors: doctorIds.length } });
  revalidatePath("/integrations/kechat");
  redirect("/integrations/kechat?saved=1");
}

export async function checkKeChat(form: FormData) {
  const { c } = await load(form, "kechat");
  let status = c.status;
  try {
    status = await refreshKeChat(c);
  } catch {
    redirect("/integrations/kechat?e=partner");
  }
  revalidatePath("/integrations");
  redirect(`/integrations/kechat?${status === "active" ? "live=1" : "e=no_number"}`);
}

export async function openKeChatSetup(form: FormData) {
  const { c } = await load(form, "kechat");
  let url: string | null = null;
  try {
    url = await keChatSetupLink(c);
  } catch {
    url = (c.settings as KeChatSettings).setupUrl ?? null;
  }
  redirect(url && /^https:\/\//.test(url) ? url : "/integrations/kechat?e=partner");
}

export async function testKeChat(form: FormData) {
  const { ctx, c } = await load(form, "kechat");
  const phone = z.string().trim().regex(/^\+?[\d\s-]{8,20}$/).safeParse(form.get("phone"));
  if (!phone.success) redirect("/integrations/kechat?e=phone");
  try {
    await sendKeChatMessage(c, { to: e164(phone.data, ctx.settings.country), text: `KeClinic × KeChat ✓ ${ctx.clinicName}`, reference: `test_${Date.now()}` });
  } catch (e) {
    redirect(`/integrations/kechat?e=${encodeURIComponent(((e as { code?: string }).code ?? "partner").slice(0, 40))}`);
  }
  redirect("/integrations/kechat?tested=1");
}

export async function disconnectIntegration(form: FormData) {
  const provider = form.get("provider") === "kepixel" ? "kepixel" : "kechat";
  const { ctx, c } = await load(form, provider);
  if (provider === "kechat") await disconnectKeChat(c);
  else await disconnectKePixel(c);
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "integration.disconnected", entity: "integration_connection", entityId: c.id, data: { provider } });
  revalidatePath("/integrations");
  redirect(`/integrations/${provider}?disconnected=1`);
}

export async function setKePixelConsent(form: FormData) {
  const { ctx, c } = await load(form, "kepixel");
  const adConsent = form.get("adConsent") === "on";
  await updateConnection(c.id, { settings: { ...(c.settings as KePixelSettings), adConsent } });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "integration.consent", entity: "integration_connection", entityId: c.id, data: { adConsent } });
  revalidatePath("/integrations/kepixel");
  redirect("/integrations/kepixel?saved=1");
}
