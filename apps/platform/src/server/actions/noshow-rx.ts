"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { changeAppointmentStatus, db, queueMessage, schema } from "@keclinic/db";
import { waLink } from "@/lib/freelance";
import { audit } from "@/server/audit";
import { keChatReady, recordRiskAction, riskMessage, upcomingRisk } from "@/server/no-show";
import { markDispensed, prescriptionFor, rxMessage, sendRxOnWhatsApp, startRxReminders, stopRxReminders } from "@/server/rx";
import { requirePermission, type ClinicContext } from "@/server/tenant";
import type { ActionResult } from "./clinic";
import type { PublicResult } from "./public";

const id = z.string().min(1).max(64);
const clinicOf = (ctx: ClinicContext) => ({ orgId: ctx.orgId, clinicName: ctx.clinicName, timezone: ctx.settings.timezone, country: ctx.settings.country, locale: ctx.settings.defaultLocale });

/* -------------------------------------------------------------- no-show */

export async function saveNoShowSettings(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("settings", "update");
  const p = z
    .object({ highFrom: z.coerce.number().int().min(10).max(90), depositFrom: z.coerce.number().int().min(10).max(95) })
    .safeParse({ highFrom: form.get("highFrom"), depositFrom: form.get("depositFrom") });
  if (!p.success) return { ok: false, error: "invalid" };
  const values = { autoConfirm: form.get("autoConfirm") === "on", ...p.data, updatedAt: new Date() };
  await db.insert(schema.noShowSetting).values({ organizationId: ctx.orgId, ...values }).onConflictDoUpdate({ target: schema.noShowSetting.organizationId, set: values });
  revalidatePath("/no-show");
  return { ok: true };
}

/** Extra confirmation or deposit request for one visit: through KeChat when connected, else opens WhatsApp. */
export async function riskOutreach(form: FormData): Promise<void> {
  const ctx = await requirePermission("appointment", "update");
  const p = z.object({ id, kind: z.enum(["confirm", "deposit"]) }).parse({ id: form.get("id"), kind: form.get("kind") });
  const { rows } = await upcomingRisk(ctx.orgId, ctx.settings.timezone, { from: new Date(), to: new Date(Date.now() + 400 * 86_400_000), ids: [p.id] });
  const row = rows[0];
  if (!row || !row.phone) return;
  const c = clinicOf(ctx);
  const text = await riskMessage(c, row, p.kind, { source: "staff", userId: ctx.user.id });
  const viaKeChat = await keChatReady(ctx.orgId);
  if (viaKeChat) await queueMessage(db, { organizationId: ctx.orgId, toPhone: row.phone, body: text, patientId: row.a.patientId, userId: ctx.user.id });
  await recordRiskAction(ctx.orgId, row.a.id, p.kind === "confirm" ? "confirm_sent" : "deposit_requested", row.risk.score, ctx.user.id, viaKeChat ? "whatsapp_kechat" : "whatsapp_link");
  revalidatePath("/no-show");
  if (!viaKeChat) redirect(waLink(row.phone, text) ?? "/no-show");
}

/** Patient confirms from the portal link in the reminder. */
export async function confirmFromPortal(_: PublicResult, form: FormData): Promise<PublicResult> {
  const token = String(form.get("token") ?? "");
  const appointmentId = String(form.get("appointmentId") ?? "");
  if (token.length < 20 || token.length > 64 || !appointmentId) return { ok: false, error: "invalid" };
  const [p] = await db.select({ id: schema.patient.id, orgId: schema.patient.organizationId }).from(schema.patient).where(eq(schema.patient.portalToken, token)).limit(1);
  if (!p) return { ok: false, error: "invalid" };
  const [a] = await db
    .select({ status: schema.appointment.status, startsAt: schema.appointment.startsAt })
    .from(schema.appointment)
    .where(and(eq(schema.appointment.id, appointmentId), eq(schema.appointment.patientId, p.id), eq(schema.appointment.organizationId, p.orgId)))
    .limit(1);
  if (!a || a.status !== "booked" || a.startsAt < new Date()) return { ok: false, error: "invalid" };
  await changeAppointmentStatus(db, { organizationId: p.orgId, userId: null, appointmentId, status: "confirmed" });
  await audit({ organizationId: p.orgId, userId: null, action: "appointment.confirmed_by_patient", entity: "appointment", entityId: appointmentId });
  revalidatePath("/reception");
  redirect(`/p/${token}?confirmed=1`);
}

/* -------------------------------------------------------- prescriptions */

const rxInput = (form: FormData) => z.object({ patientId: id, rxId: z.string().regex(/^[A-Za-z0-9_-]{4,64}$/) }).parse({ patientId: form.get("patientId"), rxId: form.get("rxId") });

export async function sendRx(form: FormData): Promise<void> {
  const ctx = await requirePermission("medical", "read");
  const p = rxInput(form);
  const rx = await prescriptionFor(ctx.orgId, p.patientId, p.rxId);
  if (!rx) return;
  const c = clinicOf(ctx);
  const back = `/patients/${p.patientId}/rx/${p.rxId}`;
  if (await sendRxOnWhatsApp(c, rx, ctx.user.id)) {
    await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "medical.rx.sent", entity: "patient", entityId: p.patientId, data: { rxId: p.rxId } });
    revalidatePath(back);
    redirect(`${back}?sent=1`);
  }
  const m = await rxMessage(c, rx);
  if (!m?.phone) redirect(back);
  await db.update(schema.prescription).set({ sentAt: new Date() }).where(eq(schema.prescription.id, rx.id));
  redirect(waLink(m.phone, m.text) ?? back);
}

export async function setRxReminders(form: FormData): Promise<void> {
  const ctx = await requirePermission("medical", "write");
  const p = rxInput(form);
  const rx = await prescriptionFor(ctx.orgId, p.patientId, p.rxId);
  if (!rx) return;
  if (form.get("on") === "1") {
    if (await keChatReady(ctx.orgId)) await startRxReminders(clinicOf(ctx), rx);
  } else await stopRxReminders(rx.id);
  revalidatePath(`/patients/${p.patientId}/rx/${p.rxId}`);
}

/** The patient stops their medicine reminders from the link in the message. */
export async function stopRxRemindersFromPortal(form: FormData): Promise<void> {
  const token = String(form.get("token") ?? "");
  const rxId = String(form.get("rxId") ?? "");
  if (token.length < 20 || token.length > 64) return;
  const [p] = await db.select({ id: schema.patient.id, orgId: schema.patient.organizationId }).from(schema.patient).where(eq(schema.patient.portalToken, token)).limit(1);
  if (!p) return;
  const [rx] = await db
    .select({ id: schema.prescription.id })
    .from(schema.prescription)
    .where(and(eq(schema.prescription.organizationId, p.orgId), eq(schema.prescription.patientId, p.id), eq(schema.prescription.rxId, rxId)))
    .limit(1);
  if (rx) await stopRxReminders(rx.id);
  redirect(`/p/${token}/rx/${rxId}?stopped=1`);
}

/** The pharmacy marks the prescription as dispensed from the QR page. */
export async function dispenseRx(_: PublicResult, form: FormData): Promise<PublicResult> {
  const p = z
    .object({ code: z.string().regex(/^[a-z0-9]{8,24}$/), by: z.string().trim().min(2).max(120) })
    .safeParse({ code: form.get("code"), by: form.get("by") });
  if (!p.success) return { ok: false, error: "invalid" };
  const r = await markDispensed(p.data.code, p.data.by);
  if (r) await audit({ organizationId: r.orgId, userId: null, action: "medical.rx.dispensed", entity: "patient", entityId: r.patientId, data: { by: p.data.by } });
  redirect(`/v/${p.data.code}?done=1`);
}
