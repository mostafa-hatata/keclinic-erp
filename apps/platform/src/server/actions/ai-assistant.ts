"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db, issuePrescription, newId, schema } from "@keclinic/db";
import type { AiReportContent, RxLine } from "@keclinic/db/schema";
import { allergyClashes } from "@/lib/care";
import { aiConfigured } from "@/lib/env";
import { getLocale } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { isDateString, todayIn } from "@/lib/time";
import { AiError } from "@/server/ai";
import { askClinic, structureDictation, writeWeeklyReport, type ChatTurn, type Dictation } from "@/server/ai-assistant";
import { lastFinishedWeek, weekMetrics } from "@/server/ai-finance";
import { aiBudgetLeft, recordAiUsage } from "@/server/ai-usage";
import { toolsFor } from "@/server/assistant-tools";
import { audit } from "@/server/audit";
import { requireClinic, requirePermission, type ClinicContext } from "@/server/tenant";

type Fail = { ok: false; error: string };
const fail = (error: string): Fail => ({ ok: false, error });

/** Common gate for every AI action: add-on on, key set, allowance left. */
async function gate(ctx: ClinicContext): Promise<Fail | null> {
  if (!ctx.features.has("ai_assistant")) return fail("ai_off");
  if (!aiConfigured) return fail("ai_not_configured");
  if (!(await aiBudgetLeft(ctx))) return fail("ai_limit_doctor");
  return null;
}

const aiFail = (err: unknown) => fail(err instanceof AiError ? `ai_${err.code}` : "ai_failed");

/* --------------------------------------------------------- voice notes */

export type DictateResult = { ok: true; draft: Dictation; clashes: { drug: string; allergy: string }[] } | Fail;

/** What the doctor said → a draft visit note for them to check. Nothing is saved yet. */
export async function dictateVisit(patientId: string, transcript: string): Promise<DictateResult> {
  const ctx = await requirePermission("medical", "write");
  const blocked = await gate(ctx);
  if (blocked) return blocked;
  const text = transcript.trim().slice(0, 6000);
  if (text.length < 5) return fail("ai_empty_dictation");
  const [[p], [profile]] = await Promise.all([
    db.select({ id: schema.patient.id }).from(schema.patient).where(and(eq(schema.patient.id, patientId), eq(schema.patient.organizationId, ctx.orgId))).limit(1),
    db.select({ allergies: schema.medicalProfile.allergies }).from(schema.medicalProfile).where(and(eq(schema.medicalProfile.patientId, patientId), eq(schema.medicalProfile.organizationId, ctx.orgId))).limit(1),
  ]);
  if (!p) return fail("invalid");
  const allergies = profile?.allergies ?? [];
  try {
    const out = await structureDictation(text, { locale: await getLocale(), specialties: ctx.settings.specialties, allergies });
    await recordAiUsage(ctx, "dictation", out.model, out.inputTokens, out.outputTokens);
    return { ok: true, draft: out.draft, clashes: allergyClashes(out.draft.prescriptions.map((x) => x.drug), allergies) };
  } catch (err) {
    return aiFail(err);
  }
}

const line = (max: number) => z.string().trim().max(max);
const SaveInput = z.object({
  patientId: z.string().min(1).max(64),
  complaint: line(1000),
  findings: line(2000),
  diagnoses: z.array(line(160)).max(8),
  plan: line(2000),
  prescriptions: z.array(z.object({ drug: line(120), dose: line(80), frequency: line(80), duration: line(80) })).max(12),
  followUpOn: z.string().refine((v) => v === "" || isDateString(v)),
  vitals: z.object({ bp: line(10), pulse: line(5), temp: line(5), weight: line(6), spo2: line(5), sugar: line(5) }),
  confirmAllergy: z.boolean(),
});
export type SaveDictationInput = z.infer<typeof SaveInput>;

/** Saves the checked note to the patient's file: one visit note, the diagnoses, vitals, and the prescription. */
export async function saveDictation(input: SaveDictationInput): Promise<Fail | { ok: true; href: string }> {
  const ctx = await requirePermission("medical", "write");
  const parsed = SaveInput.safeParse(input);
  if (!parsed.success) return fail("invalid");
  const d = parsed.data;
  const [[p], [profile]] = await Promise.all([
    db.select({ id: schema.patient.id }).from(schema.patient).where(and(eq(schema.patient.id, d.patientId), eq(schema.patient.organizationId, ctx.orgId))).limit(1),
    db.select({ allergies: schema.medicalProfile.allergies }).from(schema.medicalProfile).where(and(eq(schema.medicalProfile.patientId, d.patientId), eq(schema.medicalProfile.organizationId, ctx.orgId))).limit(1),
  ]);
  if (!p) return fail("invalid");
  const rx = d.prescriptions.filter((x) => x.drug);
  if (!d.confirmAllergy && allergyClashes(rx.map((x) => x.drug), profile?.allergies ?? []).length > 0) return fail("allergy");

  const now = new Date();
  const today = todayIn(ctx.settings.timezone);
  const followUp = d.followUpOn && d.followUpOn > today ? d.followUpOn : null;
  const base = { organizationId: ctx.orgId, patientId: d.patientId, occurredAt: now, providerUserId: ctx.user.id, createdByUserId: ctx.user.id };
  const noteText = [d.complaint && `${"▸"} ${d.complaint}`, d.findings && `${"▸"} ${d.findings}`, d.plan && `${"▸"} ${d.plan}`].filter(Boolean).join("\n");
  const title = (d.complaint || d.diagnoses[0] || d.plan || "Visit").split(/[.\n]/)[0]!.slice(0, 160);
  const rows: (typeof schema.medicalEntry.$inferInsert)[] = [];
  if (noteText) rows.push({ id: newId("med"), ...base, specialty: "general", kind: "note", title, notes: noteText.slice(0, 4000), data: { source: "voice" }, nextDueOn: rx.length ? null : followUp });
  for (const dx of d.diagnoses.filter(Boolean)) rows.push({ id: newId("med"), ...base, specialty: "general", kind: "diagnosis", title: dx, notes: null, data: { source: "voice" } });
  const v = Object.fromEntries(
    Object.entries(d.vitals)
      .filter(([, x]) => x)
      .map(([k, x]) => [k, k === "bp" ? x : Number(x)])
      .filter(([k, x]) => (k === "bp" ? /^\d{2,3}\/\d{2,3}$/.test(String(x)) : Number.isFinite(x))),
  );
  if (Object.keys(v).length) rows.push({ id: newId("med"), ...base, specialty: "general", kind: "vitals", title: "Vitals", notes: null, data: v });
  if (rows.length === 0 && rx.length === 0) return fail("ai_empty_dictation");
  if (rows.length) await db.insert(schema.medicalEntry).values(rows);
  // The prescription goes through issuePrescription, like the prescription page: numbered, with its QR code.
  const rxId = rx.length
    ? (
        await issuePrescription(db, {
          organizationId: ctx.orgId,
          patientId: d.patientId,
          userId: ctx.user.id,
          lines: rx.map((l) => Object.fromEntries(Object.entries({ drug: l.drug, dose: l.dose, frequency: l.frequency, duration: l.duration }).filter(([, x]) => x)) as RxLine),
          followUp,
          source: "voice",
        })
      ).rxId
    : null;
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "ai.dictation.saved", entity: "patient", entityId: d.patientId, data: { entries: rows.length + rx.length, rxId } });
  revalidatePath(`/patients/${d.patientId}`);
  return { ok: true, href: rxId ? `/patients/${d.patientId}/rx/${rxId}` : `/patients/${d.patientId}` };
}

/* --------------------------------------------------- ask your clinic */

const History = z
  .array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().trim().min(1).max(4000) }))
  .min(1)
  .max(20)
  .refine((h) => h[0]!.role === "user" && h[h.length - 1]!.role === "user");

export type AskResult = { ok: true; answer: string; names: Record<string, string> } | Fail;

/** One question to the assistant, with the last few turns for context. */
export async function askAssistant(history: ChatTurn[], page?: string): Promise<AskResult> {
  const ctx = await requireClinic();
  const blocked = await gate(ctx);
  if (blocked) return blocked;
  const parsed = History.safeParse(history.slice(-12));
  if (!parsed.success) return fail("invalid");
  const locale = await getLocale();
  const tz = ctx.settings.timezone;
  const today = todayIn(tz);
  const tools = toolsFor(ctx);
  try {
    const out = await askClinic(parsed.data, tools.defs, tools.run, {
      locale,
      today,
      weekday: new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "long" }).format(new Date()),
      timezone: tz,
      currency: ctx.settings.currency,
      clinicName: ctx.clinicName,
      role: ctx.role,
      specialties: ctx.settings.specialties,
      page: typeof page === "string" && /^\/[A-Za-z0-9/_-]{0,199}$/.test(page) ? page : undefined,
    });
    await recordAiUsage(ctx, "ask", out.model, out.inputTokens, out.outputTokens);
    // Swap patient ids for names, only for people this person may see.
    const ids = [...new Set([...out.answer.matchAll(/\[\[(pat_[A-Za-z0-9_-]{4,40})\]\]/g)].map((m) => m[1]!))].slice(0, 40);
    const names: Record<string, string> = {};
    if (ids.length && can(ctx.role, "patient", "read")) {
      const rows = await db
        .select({ id: schema.patient.id, name: schema.patient.fullName })
        .from(schema.patient)
        .where(and(eq(schema.patient.organizationId, ctx.orgId), inArray(schema.patient.id, ids)));
      for (const r of rows) names[r.id] = r.name;
    }
    return { ok: true, answer: out.answer, names };
  } catch (err) {
    return aiFail(err);
  }
}

/* ------------------------------------------- weekly financial report */

export type ReportResult = { ok: true; content: AiReportContent } | Fail;

/** Writes (or re-writes) the AI financial manager's report for a finished week. */
export async function generateWeeklyReport(weekStart: string, force = false): Promise<ReportResult> {
  const ctx = await requireClinic();
  if (!(can(ctx.role, "billing", "read") || can(ctx.role, "report", "read"))) return fail("forbidden");
  const locale = await getLocale();
  const tz = ctx.settings.timezone;
  const last = lastFinishedWeek(tz).from;
  if (!isDateString(weekStart) || weekStart > last) return fail("invalid");
  const [existing] = await db
    .select({ content: schema.aiReport.content })
    .from(schema.aiReport)
    .where(and(eq(schema.aiReport.organizationId, ctx.orgId), eq(schema.aiReport.weekStart, weekStart), eq(schema.aiReport.locale, locale)))
    .limit(1);
  if (existing && !force) return { ok: true, content: existing.content };
  const blocked = await gate(ctx);
  if (blocked) return blocked;
  const metrics = await weekMetrics(ctx.orgId, weekStart, tz);
  try {
    const out = await writeWeeklyReport(metrics, { locale, currency: ctx.settings.currency, clinicName: ctx.clinicName });
    await recordAiUsage(ctx, "report", out.model, out.inputTokens, out.outputTokens);
    const values = { metrics, content: out.content, model: out.model, inputTokens: out.inputTokens, outputTokens: out.outputTokens, createdByUserId: ctx.user.id, createdAt: new Date() };
    await db
      .insert(schema.aiReport)
      .values({ id: newId("air"), organizationId: ctx.orgId, weekStart, locale, ...values })
      .onConflictDoUpdate({ target: [schema.aiReport.organizationId, schema.aiReport.weekStart, schema.aiReport.locale], set: values });
    revalidatePath("/assistant");
    return { ok: true, content: out.content };
  } catch (err) {
    return aiFail(err);
  }
}

/** Owner/admin: turn the AI add-on on from the assistant page and land back on it. */
export async function turnOnAssistant(): Promise<void> {
  const ctx = await requirePermission("settings", "update");
  await db
    .insert(schema.clinicFeature)
    .values({ organizationId: ctx.orgId, feature: "ai_assistant", enabled: true })
    .onConflictDoUpdate({ target: [schema.clinicFeature.organizationId, schema.clinicFeature.feature], set: { enabled: true } });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "ai.toggle", entity: "organization", entityId: ctx.orgId, data: { enabled: true } });
  revalidatePath("/", "layout");
  redirect("/assistant");
}

