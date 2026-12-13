"use server";
import { revalidatePath } from "next/cache";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db, newId, schema } from "@keclinic/db";
import { can } from "@/lib/permissions";
import { audit } from "@/server/audit";
import { isTestPhone, processConversation, recordInbound, sendOut } from "@/server/secretary/inbox";
import { ensureFollowupRules } from "@/server/secretary/followups";
import { requireClinic, requirePermission } from "@/server/tenant";
import type { ActionResult } from "./clinic";

const ok: ActionResult = { ok: true };
const fail = (error: string): ActionResult => ({ ok: false, error });
const check = (v: FormDataEntryValue | null) => v === "on" || v === "true" || v === "1";
const str = (form: FormData, k: string, max: number) => {
  const v = form.get(k);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
};
const id = z.string().min(1).max(64);

/** Front desk (anyone who sees every appointment) runs the WhatsApp inbox. */
async function requireInbox() {
  const ctx = await requireClinic();
  if (!can(ctx.role, "appointment", "read_all")) throw new Error("forbidden");
  return ctx;
}

/** Turns the add-on on or off. Owner/admin only. */
export async function setSecretaryAddon(form: FormData) {
  const ctx = await requirePermission("settings", "update");
  const enabled = check(form.get("on"));
  await db
    .insert(schema.clinicFeature)
    .values({ organizationId: ctx.orgId, feature: "ai_secretary", enabled })
    .onConflictDoUpdate({ target: [schema.clinicFeature.organizationId, schema.clinicFeature.feature], set: { enabled } });
  if (enabled) await ensureFollowupRules(ctx.orgId);
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: enabled ? "secretary.addon_on" : "secretary.addon_off", entity: "organization", entityId: ctx.orgId });
  revalidatePath("/", "layout");
}

export async function saveSecretarySettings(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("settings", "update");
  const cap = Math.max(10, Math.min(100_000, Math.round(Number(form.get("monthlyCap")) || 1000)));
  const handoff = str(form, "handoffUserId", 64) || null;
  if (handoff) {
    const [m] = await db.select({ id: schema.member.userId }).from(schema.member).where(and(eq(schema.member.organizationId, ctx.orgId), eq(schema.member.userId, handoff))).limit(1);
    if (!m) return fail("forbidden");
  }
  const values = { replies: check(form.get("replies")), followUps: check(form.get("followUps")), notes: str(form, "notes", 3000) || null, monthlyCap: cap, handoffUserId: handoff };
  await db
    .insert(schema.secretarySettings)
    .values({ organizationId: ctx.orgId, ...values })
    .onConflictDoUpdate({ target: schema.secretarySettings.organizationId, set: values });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "secretary.settings", entity: "organization", entityId: ctx.orgId, data: { replies: values.replies, followUps: values.followUps, cap } });
  revalidatePath("/secretary");
  return ok;
}

async function ownConversation(orgId: string, convId: string) {
  const [c] = await db.select().from(schema.waConversation).where(and(eq(schema.waConversation.id, convId), eq(schema.waConversation.organizationId, orgId))).limit(1);
  return c ?? null;
}

/** A person at the clinic answers in the chat; the AI stays quiet until handed back. */
export async function staffReply(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requireInbox();
  const conv = await ownConversation(ctx.orgId, id.parse(form.get("conversationId")));
  if (!conv) return fail("not_found");
  const text = str(form, "text", 2000);
  if (!text) return fail("empty");
  if (conv.mode !== "human") await db.update(schema.waConversation).set({ mode: "human", handoffAt: new Date(), handoffReason: null }).where(eq(schema.waConversation.id, conv.id));
  const msgId = await sendOut(conv, text, "staff", ctx.user.id);
  revalidatePath(`/secretary/${conv.id}`);
  const [m] = await db.select({ status: schema.waMessage.status }).from(schema.waMessage).where(eq(schema.waMessage.id, msgId)).limit(1);
  return m?.status === "failed" ? fail("not_connected") : ok;
}

export async function setConversationMode(form: FormData) {
  const ctx = await requireInbox();
  const conv = await ownConversation(ctx.orgId, id.parse(form.get("id")));
  if (!conv) return;
  const mode = form.get("mode") === "ai" ? "ai" : "human";
  await db
    .update(schema.waConversation)
    .set(mode === "ai" ? { mode, handoffReason: null, handoffAt: null, urgent: false } : { mode, handoffAt: new Date() })
    .where(eq(schema.waConversation.id, conv.id));
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: `secretary.mode_${mode}`, entity: "wa_conversation", entityId: conv.id });
  revalidatePath(`/secretary/${conv.id}`);
  revalidatePath("/secretary");
}

export async function markConversationRead(convId: string) {
  const ctx = await requireInbox();
  await db.update(schema.waConversation).set({ unread: 0 }).where(and(eq(schema.waConversation.id, convId), eq(schema.waConversation.organizationId, ctx.orgId)));
}

/* ------------------------------------------------------------ follow-ups */

export async function reviewFollowup(form: FormData) {
  const ctx = await requirePermission("medical", "read");
  await db
    .update(schema.followupSend)
    .set({ reviewedAt: new Date(), reviewedByUserId: ctx.user.id })
    .where(and(eq(schema.followupSend.id, id.parse(form.get("id"))), eq(schema.followupSend.organizationId, ctx.orgId)));
  revalidatePath("/secretary/followups");
  revalidatePath("/", "layout");
}

export async function saveFollowupRule(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("settings", "update");
  const ruleId = str(form, "id", 64);
  const values = {
    afterDays: Math.max(1, Math.min(60, Math.round(Number(form.get("afterDays")) || 1))),
    specialty: str(form, "specialty", 40) || null,
    message: str(form, "message", 1000),
    active: check(form.get("active")),
  };
  if (!values.message) return fail("empty");
  if (ruleId) await db.update(schema.followupRule).set(values).where(and(eq(schema.followupRule.id, ruleId), eq(schema.followupRule.organizationId, ctx.orgId)));
  else await db.insert(schema.followupRule).values({ id: newId("fur"), organizationId: ctx.orgId, key: null, ...values });
  revalidatePath("/secretary/followups");
  return ok;
}

export async function deleteFollowupRule(form: FormData) {
  const ctx = await requirePermission("settings", "update");
  // a default rule (with a key) is only switched off, so it doesn't load again
  const ruleId = id.parse(form.get("id"));
  const [r] = await db.select({ key: schema.followupRule.key }).from(schema.followupRule).where(and(eq(schema.followupRule.id, ruleId), eq(schema.followupRule.organizationId, ctx.orgId))).limit(1);
  if (!r) return;
  if (r.key) await db.update(schema.followupRule).set({ active: false }).where(eq(schema.followupRule.id, ruleId));
  else await db.delete(schema.followupRule).where(eq(schema.followupRule.id, ruleId));
  revalidatePath("/secretary/followups");
}

/* ----------------------------------------------------------------- tester */

const testPhone = (userId: string) => `test:${userId}`;

/** In-app tester: the staff member writes as a patient; the AI answers right away (nothing is booked or sent). */
export async function testSecretary(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("settings", "update");
  if (!ctx.features.has("ai_secretary")) return fail("ai_off");
  const text = str(form, "text", 1000);
  if (!text) return fail("empty");
  const conv = await recordInbound({ orgId: ctx.orgId, connectionId: null, phone: testPhone(ctx.user.id), text, contactName: ctx.user.name, externalId: null });
  const outcome = await processConversation(conv.id, { force: true });
  revalidatePath("/secretary/settings");
  return outcome === "error" ? fail("default") : outcome === "skipped" ? fail("ai_off") : ok;
}

export async function resetTest() {
  const ctx = await requirePermission("settings", "update");
  const phone = testPhone(ctx.user.id);
  if (!isTestPhone(phone)) return;
  await db.delete(schema.waConversation).where(and(eq(schema.waConversation.organizationId, ctx.orgId), inArray(schema.waConversation.phone, [phone])));
  revalidatePath("/secretary/settings");
}

