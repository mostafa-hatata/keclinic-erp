"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { db, newId, schema } from "@keclinic/db";
import { splitItems } from "@/lib/care";
import { hhmm } from "@/lib/slots";
import { zonedToUtc } from "@/lib/time";
import { audit } from "@/server/audit";
import { daySlots } from "@/server/booking";
import { resolveFeatures, type Plan } from "@/server/plans";

export type PortalResult = { ok: false; error: string } | null;
const fail = (error: string): PortalResult => ({ ok: false, error });

/** The patient behind a portal secret, with their clinic's settings; null for a bad or suspended link. */
async function portalPatient(token: unknown) {
  const t = String(token ?? "");
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(t)) return null;
  const [row] = await db
    .select({ p: schema.patient, settings: schema.clinicSettings })
    .from(schema.patient)
    .innerJoin(schema.clinicSettings, eq(schema.clinicSettings.organizationId, schema.patient.organizationId))
    .where(eq(schema.patient.portalToken, t))
    .limit(1);
  if (!row || row.settings.plan === "suspended") return null;
  return { ...row, token: t };
}

/** Pre-visit form, sent by the patient from their portal. */
export async function submitIntake(_: PortalResult, form: FormData): Promise<PortalResult> {
  const pp = await portalPatient(form.get("token"));
  if (!pp) return fail("invalid");
  const parsed = z
    .object({
      complaint: z.string().trim().max(500).optional(),
      allergies: z.string().max(600).optional(),
      conditions: z.string().max(600).optional(),
      medications: z.string().max(600).optional(),
      notes: z.string().trim().max(1500).optional(),
      website: z.string().max(0).optional(), // honeypot
    })
    .safeParse(Object.fromEntries([...form.keys()].filter((k) => k !== "token" && k !== "pregnant" && k !== "smoker").map((k) => [k, form.get(k)])));
  if (!parsed.success) return fail("invalid");
  const d = parsed.data;
  // At most 3 unreviewed forms at a time, so a leaked link cannot flood the clinic.
  const open = await db
    .select({ id: schema.intakeForm.id })
    .from(schema.intakeForm)
    .where(and(eq(schema.intakeForm.patientId, pp.p.id), eq(schema.intakeForm.organizationId, pp.p.organizationId), isNull(schema.intakeForm.reviewedAt)))
    .limit(3);
  if (open.length >= 3) return fail("already");
  const formId = newId("itk");
  await db.insert(schema.intakeForm).values({
    id: formId,
    organizationId: pp.p.organizationId,
    patientId: pp.p.id,
    complaint: d.complaint || null,
    allergies: splitItems(d.allergies),
    conditions: splitItems(d.conditions),
    medications: splitItems(d.medications),
    pregnant: form.get("pregnant") === "on" ? true : null,
    smoker: form.get("smoker") === "on" ? true : null,
    notes: d.notes || null,
  });
  await audit({ organizationId: pp.p.organizationId, userId: null, action: "patient.intake", entity: "patient", entityId: pp.p.id });
  revalidatePath("/reception");
  redirect(`/p/${pp.token}?intake=1`);
}

/** The patient rates a finished visit (once). Unhappy ratings open a follow-up task when the clinic uses the CRM. */
export async function rateVisit(_: PortalResult, form: FormData): Promise<PortalResult> {
  const pp = await portalPatient(form.get("token"));
  if (!pp) return fail("invalid");
  const parsed = z
    .object({ appointmentId: z.string().min(1).max(64), rating: z.coerce.number().int().min(1).max(5), comment: z.string().trim().max(1000).optional() })
    .safeParse({ appointmentId: form.get("appointmentId"), rating: form.get("rating"), comment: form.get("comment") ?? undefined });
  if (!parsed.success) return fail("invalid");
  const d = parsed.data;
  const [a] = await db
    .select()
    .from(schema.appointment)
    .where(and(eq(schema.appointment.id, d.appointmentId), eq(schema.appointment.patientId, pp.p.id), eq(schema.appointment.organizationId, pp.p.organizationId), eq(schema.appointment.status, "completed")))
    .limit(1);
  if (!a) return fail("invalid");
  const fid = newId("fbk");
  const inserted = await db
    .insert(schema.visitFeedback)
    .values({ id: fid, organizationId: pp.p.organizationId, appointmentId: a.id, patientId: pp.p.id, providerUserId: a.providerUserId, rating: d.rating, comment: d.comment || null })
    .onConflictDoNothing()
    .returning({ id: schema.visitFeedback.id });
  if (inserted.length === 0) return fail("already");
  await audit({ organizationId: pp.p.organizationId, userId: null, action: "feedback.created", entity: "appointment", entityId: a.id, data: { rating: d.rating } });

  if (d.rating <= 3) {
    const overrides = await db
      .select({ feature: schema.clinicFeature.feature, enabled: schema.clinicFeature.enabled })
      .from(schema.clinicFeature)
      .where(eq(schema.clinicFeature.organizationId, pp.p.organizationId));
    if (resolveFeatures(pp.settings.plan as Plan, overrides).has("crm")) {
      const en = pp.settings.defaultLocale === "en";
      await db.insert(schema.crmTask).values({
        id: newId("tsk"),
        organizationId: pp.p.organizationId,
        patientId: pp.p.id,
        title: en ? `Call ${pp.p.fullName}: rated the visit ${d.rating}/5` : `كلم ${pp.p.fullName}: قيّم الزيارة ${d.rating} من ٥`,
        type: "review",
        dueAt: new Date(Date.now() + 4 * 3_600_000),
      });
    }
  }
  revalidatePath("/feedback");
  redirect(`/p/${pp.token}?rated=1`);
}

/** The patient moves their own visit to another free time with the same doctor, at least 2 hours ahead. */
export async function rescheduleFromPortal(_: PortalResult, form: FormData): Promise<PortalResult> {
  const pp = await portalPatient(form.get("token"));
  if (!pp) return fail("invalid");
  const parsed = z
    .object({ appointmentId: z.string().min(1).max(64), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), minute: z.coerce.number().int().min(0).max(24 * 60) })
    .safeParse({ appointmentId: form.get("appointmentId"), date: form.get("date"), minute: form.get("minute") });
  if (!parsed.success) return fail("invalid");
  const d = parsed.data;
  const [a] = await db
    .select()
    .from(schema.appointment)
    .where(and(eq(schema.appointment.id, d.appointmentId), eq(schema.appointment.patientId, pp.p.id), eq(schema.appointment.organizationId, pp.p.organizationId), inArray(schema.appointment.status, ["booked", "confirmed"])))
    .limit(1);
  if (!a || !a.providerUserId) return fail("invalid");
  if (a.startsAt.getTime() - Date.now() < 2 * 3_600_000) return fail("too_late");
  const duration = Math.max(5, Math.round((a.endsAt.getTime() - a.startsAt.getTime()) / 60_000));
  const tz = pp.settings.timezone;
  const slots = await daySlots(pp.p.organizationId, tz, d.date, duration, [a.providerUserId], a.id, a.workplaceId ?? undefined);
  if (!slots.get(a.providerUserId)?.includes(d.minute)) return fail("slot_taken");
  const start = zonedToUtc(`${d.date}T${hhmm(d.minute)}`, tz);
  await db
    .update(schema.appointment)
    .set({ startsAt: start, endsAt: new Date(start.getTime() + duration * 60_000), status: "booked" })
    .where(eq(schema.appointment.id, a.id));
  await audit({ organizationId: pp.p.organizationId, userId: null, action: "appointment.rescheduled_by_patient", entity: "appointment", entityId: a.id, data: { from: a.startsAt.toISOString(), to: start.toISOString() } });
  revalidatePath("/reception");
  revalidatePath("/appointments");
  redirect(`/p/${pp.token}?moved=1`);
}
