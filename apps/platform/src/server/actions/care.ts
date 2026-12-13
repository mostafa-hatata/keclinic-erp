"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { db, issuePrescription, newId, nextNumber, schema } from "@keclinic/db";
import type { RxLine } from "@keclinic/db/schema";
import { allergyClashes, mergeItems, splitItems } from "@/lib/care";
import { can } from "@/lib/permissions";
import { audit } from "@/server/audit";
import { prescriptionFor, sendRxOnWhatsApp, startRxReminders } from "@/server/rx";
import { requirePermission } from "@/server/tenant";
import type { ActionResult } from "./clinic";

const fail = (error: string): ActionResult => ({ ok: false, error });
const id = z.string().min(1).max(64);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const opt = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

async function ownPatient(orgId: string, patientId: string) {
  const [p] = await db
    .select({ id: schema.patient.id })
    .from(schema.patient)
    .where(and(eq(schema.patient.id, patientId), eq(schema.patient.organizationId, orgId)))
    .limit(1);
  return !!p;
}

/* ------------------------------------------------------------ time off */

/** Owners/admins add time off for any doctor; a doctor adds their own. Returns how many bookings clash. */
export async function saveTimeOff(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("appointment", "read");
  const parsed = z.object({ userId: id, startsOn: isoDate, endsOn: isoDate, reason: opt(200) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("invalid");
  const d = parsed.data;
  if (d.endsOn < d.startsOn) return fail("bad_range");
  const manager = can(ctx.role, "team", "manage");
  if (!manager && d.userId !== ctx.user.id) return fail("forbidden");
  const [m] = await db
    .select({ id: schema.member.id })
    .from(schema.member)
    .where(and(eq(schema.member.organizationId, ctx.orgId), eq(schema.member.userId, d.userId)))
    .limit(1);
  if (!m) return fail("invalid");
  const rowId = newId("off");
  await db.insert(schema.doctorTimeOff).values({ id: rowId, organizationId: ctx.orgId, userId: d.userId, startsOn: d.startsOn, endsOn: d.endsOn, reason: d.reason ?? null, createdByUserId: ctx.user.id });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "doctor.time_off", entity: "user", entityId: d.userId, data: { from: d.startsOn, to: d.endsOn } });
  revalidatePath("/time-off");
  return { ok: true };
}

export async function deleteTimeOff(form: FormData): Promise<void> {
  const ctx = await requirePermission("appointment", "read");
  const rowId = id.parse(form.get("id"));
  const [row] = await db.select().from(schema.doctorTimeOff).where(and(eq(schema.doctorTimeOff.id, rowId), eq(schema.doctorTimeOff.organizationId, ctx.orgId))).limit(1);
  if (!row) return;
  if (!can(ctx.role, "team", "manage") && row.userId !== ctx.user.id) return;
  await db.delete(schema.doctorTimeOff).where(eq(schema.doctorTimeOff.id, rowId));
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "doctor.time_off.removed", entity: "user", entityId: row.userId, data: { from: row.startsOn, to: row.endsOn } });
  revalidatePath("/time-off");
}

/* ------------------------------------------------------ patient flags */

export async function savePatientFlags(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("patient", "update");
  const parsed = z.object({ patientId: id, alert: opt(200), tags: opt(400) }).safeParse(Object.fromEntries([...form.keys()].filter((k) => k !== "preset").map((k) => [k, form.get(k)])));
  if (!parsed.success) return fail("invalid");
  const d = parsed.data;
  const tags = mergeItems(splitItems(d.tags, 12), form.getAll("preset").map(String).filter(Boolean).slice(0, 12)).slice(0, 12);
  const [row] = await db
    .update(schema.patient)
    .set({ alert: d.alert ?? null, tags })
    .where(and(eq(schema.patient.id, d.patientId), eq(schema.patient.organizationId, ctx.orgId)))
    .returning({ id: schema.patient.id });
  if (!row) return fail("invalid");
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "patient.flags", entity: "patient", entityId: d.patientId, data: { tags } });
  revalidatePath(`/patients/${d.patientId}`);
  revalidatePath("/reception");
  return { ok: true };
}

/* ------------------------------------------------------------- vitals */

const num = (max: number) =>
  z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? Number(v) : undefined))
    .refine((v) => v === undefined || (Number.isFinite(v) && v >= 0 && v <= max));

/** Nurse or doctor records vitals for a visit, from the front desk queue. Lands in the medical record. */
export async function recordVitals(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("medical", "write");
  const parsed = z
    .object({
      appointmentId: id,
      bp: z.string().trim().regex(/^\d{2,3}\/\d{2,3}$/).optional().or(z.literal("").transform(() => undefined)),
      pulse: num(300),
      temp: num(45),
      weight: num(500),
      height: num(260),
      spo2: num(100),
      sugar: num(1000),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("invalid");
  const { appointmentId, ...v } = parsed.data;
  const data = Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined));
  if (Object.keys(data).length === 0) return fail("invalid");
  const [a] = await db
    .select({ patientId: schema.appointment.patientId })
    .from(schema.appointment)
    .where(and(eq(schema.appointment.id, appointmentId), eq(schema.appointment.organizationId, ctx.orgId)))
    .limit(1);
  if (!a) return fail("invalid");
  const locale = ctx.settings.defaultLocale === "en" ? "Pre-visit vitals" : "علامات حيوية قبل الكشف";
  const entryId = newId("med");
  await db.insert(schema.medicalEntry).values({
    id: entryId,
    organizationId: ctx.orgId,
    patientId: a.patientId,
    appointmentId,
    specialty: "general",
    kind: "vitals",
    title: locale,
    data,
    providerUserId: ctx.user.id,
    createdByUserId: ctx.user.id,
  });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "medical.vitals", entity: "medical_entry", entityId: entryId, data: { patientId: a.patientId } });
  revalidatePath("/reception");
  revalidatePath(`/patients/${a.patientId}`);
  return { ok: true };
}

/* ------------------------------------------------------------- intake */

/** The doctor reviewed the patient's form: new items join the standing medical info. */
export async function reviewIntake(form: FormData): Promise<void> {
  const ctx = await requirePermission("medical", "write");
  const formId = id.parse(form.get("id"));
  const [f] = await db.select().from(schema.intakeForm).where(and(eq(schema.intakeForm.id, formId), eq(schema.intakeForm.organizationId, ctx.orgId))).limit(1);
  if (!f || f.reviewedAt) return;
  const [p] = await db.select().from(schema.medicalProfile).where(and(eq(schema.medicalProfile.patientId, f.patientId), eq(schema.medicalProfile.organizationId, ctx.orgId))).limit(1);
  const values = {
    allergies: mergeItems(p?.allergies ?? [], f.allergies),
    conditions: mergeItems(p?.conditions ?? [], f.conditions),
    medications: mergeItems(p?.medications ?? [], f.medications),
    updatedByUserId: ctx.user.id,
  };
  await db.insert(schema.medicalProfile).values({ patientId: f.patientId, organizationId: ctx.orgId, ...values }).onConflictDoUpdate({ target: schema.medicalProfile.patientId, set: values });
  if (f.complaint || f.notes || f.pregnant || f.smoker) {
    const extra = [f.pregnant ? (ctx.settings.defaultLocale === "en" ? "Pregnant" : "حامل") : "", f.smoker ? (ctx.settings.defaultLocale === "en" ? "Smoker" : "مدخن") : ""].filter(Boolean).join(" · ");
    await db.insert(schema.medicalEntry).values({
      id: newId("med"),
      organizationId: ctx.orgId,
      patientId: f.patientId,
      specialty: "general",
      kind: "note",
      title: f.complaint?.slice(0, 160) || (ctx.settings.defaultLocale === "en" ? "Pre-visit form" : "استمارة ما قبل الزيارة"),
      notes: [extra, f.notes].filter(Boolean).join("\n") || null,
      occurredAt: f.submittedAt,
      providerUserId: ctx.user.id,
      createdByUserId: ctx.user.id,
    });
  }
  await db.update(schema.intakeForm).set({ reviewedAt: new Date(), reviewedByUserId: ctx.user.id }).where(eq(schema.intakeForm.id, formId));
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "medical.intake.reviewed", entity: "patient", entityId: f.patientId });
  revalidatePath(`/patients/${f.patientId}`);
  revalidatePath("/reception");
}

/* ------------------------------------------------------- prescriptions */

export async function createPrescription(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("medical", "write");
  const parsed = z
    .object({ patientId: id, notes: opt(1000), saveAs: opt(80), confirmAllergy: z.string().optional(), followUp: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("").transform(() => undefined)) })
    .safeParse({ patientId: form.get("patientId"), notes: form.get("notes") ?? undefined, saveAs: form.get("saveAs") ?? undefined, confirmAllergy: form.get("confirmAllergy") ?? undefined, followUp: form.get("followUp") ?? undefined });
  if (!parsed.success) return fail("invalid");
  const d = parsed.data;
  if (!(await ownPatient(ctx.orgId, d.patientId))) return fail("invalid");
  const s = (k: string, i: number, max: number) => String(form.getAll(k)[i] ?? "").trim().slice(0, max) || undefined;
  const lines: RxLine[] = [];
  for (let i = 0; i < 12; i++) {
    const drug = s("drug", i, 120);
    if (!drug) continue;
    lines.push(Object.fromEntries(Object.entries({ drug, dose: s("dose", i, 80), frequency: s("frequency", i, 80), duration: s("duration", i, 80) }).filter(([, v]) => v)) as RxLine);
  }
  if (lines.length === 0) return fail("empty_rx");
  const [profile] = await db.select({ allergies: schema.medicalProfile.allergies }).from(schema.medicalProfile).where(and(eq(schema.medicalProfile.patientId, d.patientId), eq(schema.medicalProfile.organizationId, ctx.orgId))).limit(1);
  if (!d.confirmAllergy && allergyClashes(lines.map((l) => l.drug), profile?.allergies ?? []).length > 0) return fail("allergy");

  const rx = await issuePrescription(db, { organizationId: ctx.orgId, patientId: d.patientId, userId: ctx.user.id, lines, notes: d.notes, followUp: d.followUp, source: "manual" });
  const rxId = rx.rxId;
  if (d.saveAs) await db.insert(schema.rxFavorite).values({ id: newId("rxf"), organizationId: ctx.orgId, userId: ctx.user.id, name: d.saveAs, items: lines });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "medical.rx", entity: "patient", entityId: d.patientId, data: { rxId, drugs: lines.length } });
  // Optional: send it on WhatsApp and remind the patient of the medicine times (both through KeChat).
  let sent = "";
  if (form.get("sendWhatsApp") || form.get("reminders")) {
    const clinic = { orgId: ctx.orgId, clinicName: ctx.clinicName, timezone: ctx.settings.timezone, locale: ctx.settings.defaultLocale };
    const record = await prescriptionFor(ctx.orgId, d.patientId, rxId);
    if (record && form.get("sendWhatsApp")) sent = (await sendRxOnWhatsApp(clinic, record, ctx.user.id)) ? "?sent=1" : "";
    if (record && form.get("reminders")) await startRxReminders(clinic, record);
  }
  revalidatePath(`/patients/${d.patientId}`);
  redirect(`/patients/${d.patientId}/rx/${rxId}${sent}`);
}

export async function deleteRxFavorite(form: FormData): Promise<void> {
  const ctx = await requirePermission("medical", "write");
  const favId = id.parse(form.get("id"));
  await db.delete(schema.rxFavorite).where(and(eq(schema.rxFavorite.id, favId), eq(schema.rxFavorite.organizationId, ctx.orgId), eq(schema.rxFavorite.userId, ctx.user.id)));
  revalidatePath("/patients");
}

/* ----------------------------------------------------------- documents */

export async function issueDocument(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("medical", "write");
  const parsed = z
    .object({
      patientId: id,
      kind: z.enum(["sick_leave", "report", "referral"]),
      diagnosis: opt(300),
      body: opt(4000),
      fromDate: isoDate.optional().or(z.literal("").transform(() => undefined)),
      toDate: isoDate.optional().or(z.literal("").transform(() => undefined)),
      referTo: opt(200),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("invalid");
  const d = parsed.data;
  if (!(await ownPatient(ctx.orgId, d.patientId))) return fail("invalid");
  if (d.kind === "sick_leave") {
    if (!d.fromDate || !d.toDate) return fail("invalid");
    if (d.toDate < d.fromDate) return fail("bad_range");
  }
  if (d.kind === "referral" && !d.referTo) return fail("invalid");
  if (d.kind === "report" && !d.body) return fail("invalid");
  const docId = newId("doc");
  await db.transaction(async (tx) => {
    const number = await nextNumber(tx, ctx.orgId, "medical_document");
    await tx.insert(schema.medicalDocument).values({
      id: docId,
      organizationId: ctx.orgId,
      patientId: d.patientId,
      kind: d.kind,
      number,
      diagnosis: d.diagnosis ?? null,
      body: d.body ?? null,
      fromDate: d.kind === "sick_leave" ? d.fromDate! : null,
      toDate: d.kind === "sick_leave" ? d.toDate! : null,
      referTo: d.kind === "referral" ? d.referTo! : null,
      issuedByUserId: ctx.user.id,
    });
  });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "medical.document", entity: "medical_document", entityId: docId, data: { patientId: d.patientId, kind: d.kind } });
  revalidatePath(`/patients/${d.patientId}`);
  redirect(`/patients/${d.patientId}/documents/${docId}`);
}

export async function voidDocument(form: FormData): Promise<void> {
  const ctx = await requirePermission("medical", "write");
  const docId = id.parse(form.get("id"));
  const [row] = await db
    .update(schema.medicalDocument)
    .set({ voidedAt: new Date() })
    .where(and(eq(schema.medicalDocument.id, docId), eq(schema.medicalDocument.organizationId, ctx.orgId), isNull(schema.medicalDocument.voidedAt)))
    .returning({ patientId: schema.medicalDocument.patientId });
  if (!row) return;
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "medical.document.voided", entity: "medical_document", entityId: docId });
  revalidatePath(`/patients/${row.patientId}/documents`);
  revalidatePath(`/patients/${row.patientId}/documents/${docId}`);
}

/* ------------------------------------------------------------ feedback */

export async function markFeedbackHandled(form: FormData): Promise<void> {
  const ctx = await requirePermission("report", "read");
  const fid = id.parse(form.get("id"));
  await db
    .update(schema.visitFeedback)
    .set({ handledAt: new Date(), handledByUserId: ctx.user.id })
    .where(and(eq(schema.visitFeedback.id, fid), eq(schema.visitFeedback.organizationId, ctx.orgId)));
  revalidatePath("/feedback");
}
