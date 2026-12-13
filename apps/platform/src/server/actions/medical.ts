"use server";
import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, newId, nextNumber, schema } from "@keclinic/db";
import { aiConfigured, env } from "@/lib/env";
import { costMicroUsd, doctorSpendKey, usd } from "@/lib/ai-cost";
import { getLocale } from "@/lib/i18n";
import { AI_USD_CAP } from "@/lib/pricing";
import { ALL_TEETH, AESTHETIC_AREAS, ENTRY_KINDS, TOOTH_CONDITIONS, addDaysIso, recallDays, splitList } from "@/lib/medical/chart";
import { todayIn, zonedToUtc } from "@/lib/time";
import { AiError, summarizeHistory } from "@/server/ai";
import { stripJpegMetadata } from "@/lib/photos/strip";
import { audit } from "@/server/audit";
import { aiPayload, loadMedicalRecord } from "@/server/medical";
import { requirePermission } from "@/server/tenant";
import type { ActionResult } from "./clinic";

const fail = (error: string): ActionResult => ({ ok: false, error });
const id = z.string().min(1).max(64);
const opt = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));
const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
  .or(z.literal("").transform(() => undefined));

async function ownPatient(orgId: string, patientId: string) {
  const [p] = await db
    .select({ id: schema.patient.id })
    .from(schema.patient)
    .where(and(eq(schema.patient.id, patientId), eq(schema.patient.organizationId, orgId)))
    .limit(1);
  return !!p;
}

const done = (patientId: string): ActionResult => {
  revalidatePath(`/patients/${patientId}`);
  return { ok: true };
};

/* ------------------------------------------------------------ profile */

const ProfileInput = z.object({
  patientId: id,
  allergies: opt(1000),
  conditions: opt(1000),
  medications: opt(1000),
  bloodType: z.enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]).optional().or(z.literal("").transform(() => undefined)),
  skinType: z.enum(["I", "II", "III", "IV", "V", "VI"]).optional().or(z.literal("").transform(() => undefined)),
  notes: opt(2000),
});

export async function saveMedicalProfile(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("medical", "write");
  const parsed = ProfileInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("invalid");
  const d = parsed.data;
  if (!(await ownPatient(ctx.orgId, d.patientId))) return fail("invalid");
  const values = {
    allergies: splitList(d.allergies),
    conditions: splitList(d.conditions),
    medications: splitList(d.medications),
    bloodType: d.bloodType ?? null,
    skinType: d.skinType ?? null,
    notes: d.notes ?? null,
    updatedByUserId: ctx.user.id,
  };
  await db
    .insert(schema.medicalProfile)
    .values({ patientId: d.patientId, organizationId: ctx.orgId, ...values })
    .onConflictDoUpdate({ target: schema.medicalProfile.patientId, set: values });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "medical.profile", entity: "patient", entityId: d.patientId });
  return done(d.patientId);
}

/* ------------------------------------------------------------ entries */

const num = (max: number) =>
  z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? Number(v) : undefined))
    .refine((v) => v === undefined || (Number.isFinite(v) && v >= 0 && v <= max));

const EntryInput = z.object({
  patientId: id,
  specialty: z.enum(["general", "dental", "aesthetics"]),
  kind: z.enum(ENTRY_KINDS),
  title: z.string().trim().min(1).max(160),
  notes: opt(4000),
  occurredOn: isoDate,
  nextDueOn: isoDate,
  // tooth
  teeth: opt(200),
  condition: z.enum(TOOTH_CONDITIONS).optional().or(z.literal("").transform(() => undefined)),
  status: z.enum(["planned", "done"]).optional(),
  surfaces: opt(20),
  // aesthetic
  product: opt(120),
  units: num(10000),
  lot: opt(60),
  device: opt(80),
  fluence: opt(30),
  spot: opt(30),
  session: num(200),
  // vitals
  bp: z.string().trim().regex(/^\d{2,3}\/\d{2,3}$/).optional().or(z.literal("").transform(() => undefined)),
  pulse: num(300),
  temp: num(45),
  weight: num(500),
  height: num(260),
  spo2: num(100),
  sugar: num(1000),
  // prescription
  dose: opt(80),
  frequency: opt(80),
  duration: opt(80),
});

function compact(o: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== "" && !(Array.isArray(v) && v.length === 0)));
}

export async function addMedicalEntry(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("medical", "write");
  const raw = Object.fromEntries([...form.keys()].filter((k) => k !== "areas").map((k) => [k, form.get(k)]));
  const parsed = EntryInput.safeParse(raw);
  if (!parsed.success) return fail("invalid");
  const d = parsed.data;
  if (!(await ownPatient(ctx.orgId, d.patientId))) return fail("invalid");

  let data: Record<string, unknown> = {};
  if (d.kind === "tooth") {
    const teeth = [...new Set(splitList(d.teeth?.replace(/\s+/g, ","), 32).map(Number))].filter((n) => ALL_TEETH.has(n));
    if (teeth.length === 0) return fail("teeth_required");
    data = compact({ teeth, condition: d.condition ?? "watch", status: d.status ?? "done", surfaces: d.surfaces?.toUpperCase() });
  } else if (d.kind === "aesthetic") {
    const areas = form.getAll("areas").map(String).filter((a) => (AESTHETIC_AREAS as readonly string[]).includes(a));
    data = compact({ areas, product: d.product, units: d.units, lot: d.lot, device: d.device, fluence: d.fluence, spot: d.spot, session: d.session });
  } else if (d.kind === "vitals") {
    data = compact({ bp: d.bp, pulse: d.pulse, temp: d.temp, weight: d.weight, height: d.height, spo2: d.spo2, sugar: d.sugar });
    if (Object.keys(data).length === 0) return fail("invalid");
  } else if (d.kind === "prescription") {
    data = compact({ dose: d.dose, frequency: d.frequency, duration: d.duration });
  }

  const tz = ctx.settings.timezone;
  const today = todayIn(tz);
  const occurredAt = !d.occurredOn || d.occurredOn === today ? new Date() : zonedToUtc(`${d.occurredOn}T12:00`, tz);
  if (occurredAt.getTime() > Date.now() + 60_000) return fail("future_date");

  // Suggest the next visit from typical intervals when the doctor left it empty.
  let nextDueOn = d.nextDueOn ?? null;
  const finished = d.kind === "aesthetic" || d.kind === "procedure" || (d.kind === "tooth" && data.status === "done");
  if (!nextDueOn && finished) {
    const days = recallDays(d.title);
    if (days) nextDueOn = addDaysIso(occurredAt, days);
  }

  const entryId = newId("med");
  await db.insert(schema.medicalEntry).values({
    id: entryId,
    organizationId: ctx.orgId,
    patientId: d.patientId,
    specialty: d.specialty,
    kind: d.kind,
    title: d.title,
    notes: d.notes ?? null,
    data,
    occurredAt,
    nextDueOn,
    providerUserId: ctx.user.id,
    createdByUserId: ctx.user.id,
  });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "medical.entry", entity: "medical_entry", entityId: entryId, data: { patientId: d.patientId, kind: d.kind } });
  return done(d.patientId);
}

/** Strikes a line out of the record. It stays in the database and the audit trail. */
export async function voidMedicalEntry(form: FormData): Promise<void> {
  const ctx = await requirePermission("medical", "write");
  const entryId = id.parse(form.get("entryId"));
  const [row] = await db
    .update(schema.medicalEntry)
    .set({ voidedAt: new Date() })
    .where(and(eq(schema.medicalEntry.id, entryId), eq(schema.medicalEntry.organizationId, ctx.orgId)))
    .returning({ patientId: schema.medicalEntry.patientId, title: schema.medicalEntry.title });
  if (!row) return;
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "medical.entry.voided", entity: "medical_entry", entityId: entryId, data: { title: row.title } });
  revalidatePath(`/patients/${row.patientId}`);
}

/* ------------------------------------------------------------- photos */

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTO_BYTES = 2_500_000;

const PhotoInput = z.object({
  patientId: id,
  phase: z.enum(["before", "after", "progress", "xray"]),
  area: opt(40),
  caption: opt(200),
  takenOn: isoDate,
});

export async function uploadPatientPhoto(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("medical", "write");
  const parsed = PhotoInput.safeParse(Object.fromEntries([...form.keys()].filter((k) => k !== "file").map((k) => [k, form.get(k)])));
  if (!parsed.success) return fail("invalid");
  const d = parsed.data;
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return fail("photo_required");
  if (!PHOTO_TYPES.includes(file.type)) return fail("photo_type");
  if (file.size > MAX_PHOTO_BYTES) return fail("photo_size");
  if (!(await ownPatient(ctx.orgId, d.patientId))) return fail("invalid");
  // drop hidden metadata (GPS location, camera serials): photos can later be published as before/after cases
  const raw = new Uint8Array(await file.arrayBuffer());
  const bytes = Buffer.from(file.type === "image/jpeg" ? stripJpegMetadata(raw) : raw);
  const photoId = newId("pho");
  const tz = ctx.settings.timezone;
  await db.insert(schema.patientPhoto).values({
    id: photoId,
    organizationId: ctx.orgId,
    patientId: d.patientId,
    phase: d.phase,
    area: d.area ?? null,
    caption: d.caption ?? null,
    contentType: file.type,
    bytes,
    size: bytes.length,
    takenAt: d.takenOn && d.takenOn !== todayIn(tz) ? zonedToUtc(`${d.takenOn}T12:00`, tz) : new Date(),
    createdByUserId: ctx.user.id,
  });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "medical.photo", entity: "patient_photo", entityId: photoId, data: { patientId: d.patientId, phase: d.phase } });
  return done(d.patientId);
}

export async function deletePatientPhoto(form: FormData): Promise<void> {
  const ctx = await requirePermission("medical", "write");
  const photoId = id.parse(form.get("photoId"));
  const [row] = await db
    .delete(schema.patientPhoto)
    .where(and(eq(schema.patientPhoto.id, photoId), eq(schema.patientPhoto.organizationId, ctx.orgId)))
    .returning({ patientId: schema.patientPhoto.patientId });
  if (!row) return;
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "medical.photo.deleted", entity: "patient_photo", entityId: photoId });
  revalidatePath(`/patients/${row.patientId}`);
}

/* ---------------------------------------------------------------- AI */

export async function generateAiSummary(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("medical", "read");
  if (!ctx.features.has("ai_assistant")) return fail("ai_off");
  if (!aiConfigured) return fail("ai_not_configured");
  const patientId = id.safeParse(form.get("patientId"));
  if (!patientId.success) return fail("invalid");
  const rec = await loadMedicalRecord(ctx, patientId.data);
  if (!rec) return fail("invalid");
  if (rec.entries.length === 0 && rec.visits.length === 0 && !rec.profile) return fail("ai_empty");

  const locale = await getLocale();
  const { input, hash } = aiPayload(rec, locale);
  const cached = rec.summaries.find((s) => s.locale === locale);
  if (cached?.inputHash === hash) return { ok: true }; // nothing changed: no new call, no cost

  const month = todayIn(ctx.settings.timezone).slice(0, 7);
  const key = `ai:${month}`;
  const [used] = await db
    .select({ value: schema.counter.value })
    .from(schema.counter)
    .where(and(eq(schema.counter.organizationId, ctx.orgId), eq(schema.counter.key, key)));
  if ((used?.value ?? 0) >= env.aiMonthlyLimit) return fail("ai_limit");
  // Per-doctor spend cap: keeps the AI add-on above 95% margin (see lib/pricing.ts).
  const spendKey = doctorSpendKey(ctx.user.id, month);
  const [spent] = await db
    .select({ value: schema.counter.value })
    .from(schema.counter)
    .where(and(eq(schema.counter.organizationId, ctx.orgId), eq(schema.counter.key, spendKey)));
  const capUsd = env.aiUsdCapPerDoctor ?? AI_USD_CAP[ctx.settings.country];
  if (usd(spent?.value ?? 0) >= capUsd) return fail("ai_limit_doctor");

  let out;
  try {
    out = await summarizeHistory(input, rec.modes, locale);
  } catch (err) {
    return fail(err instanceof AiError ? `ai_${err.code}` : "ai_failed");
  }
  await nextNumber(db, ctx.orgId, key);
  const micro = costMicroUsd(out.inputTokens, out.outputTokens, env.aiPriceInPerMTok, env.aiPriceOutPerMTok);
  await db
    .insert(schema.counter)
    .values({ organizationId: ctx.orgId, key: spendKey, value: micro })
    .onConflictDoUpdate({ target: [schema.counter.organizationId, schema.counter.key], set: { value: sql`${schema.counter.value} + ${micro}` } });
  const values = {
    content: out.summary,
    inputHash: hash,
    model: out.model,
    inputTokens: out.inputTokens,
    outputTokens: out.outputTokens,
    createdByUserId: ctx.user.id,
    createdAt: new Date(),
  };
  await db
    .insert(schema.aiSummary)
    .values({ id: newId("ais"), organizationId: ctx.orgId, patientId: rec.patient.id, locale, ...values })
    .onConflictDoUpdate({ target: [schema.aiSummary.patientId, schema.aiSummary.locale], set: values });
  await audit({
    organizationId: ctx.orgId,
    userId: ctx.user.id,
    action: "ai.summary",
    entity: "patient",
    entityId: rec.patient.id,
    data: { model: out.model, inputTokens: out.inputTokens, outputTokens: out.outputTokens, usd: usd(micro) },
  });
  return done(rec.patient.id);
}

/** Owner/admin switch for the AI assistant module. */
export async function setAiAssistant(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("settings", "update");
  const enabled = form.get("enabled") === "1";
  await db
    .insert(schema.clinicFeature)
    .values({ organizationId: ctx.orgId, feature: "ai_assistant", enabled })
    .onConflictDoUpdate({ target: [schema.clinicFeature.organizationId, schema.clinicFeature.feature], set: { enabled } });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "ai.toggle", entity: "organization", entityId: ctx.orgId, data: { enabled } });
  revalidatePath("/", "layout");
  return { ok: true };
}
