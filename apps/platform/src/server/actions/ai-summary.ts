"use server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, newId, nextNumber, schema } from "@keclinic/db";
import { deskInputEmpty } from "@/lib/ai/desk-input";
import { aiConfigured, env } from "@/lib/env";
import { getLocale } from "@/lib/i18n";
import { todayIn } from "@/lib/time";
import { AiError, summarizeForDesk, summarizeHistory } from "@/server/ai";
import { aiBudgetLeft, recordAiUsage } from "@/server/ai-usage";
import { audit } from "@/server/audit";
import { aiPayload, loadMedicalRecord } from "@/server/medical";
import { deskPayload, summaryAccess } from "@/server/patient-summary";
import { requirePermission } from "@/server/tenant";
import type { ActionResult } from "./clinic";

const fail = (error: string): ActionResult => ({ ok: false, error });
const Input = z.object({ patientId: z.string().min(1).max(64), audience: z.enum(["doctor", "reception"]) });

/**
 * "Summarize with AI" on the patient page: a doctor report from the medical record, or a short
 * reception brief from visits, bookings and money. Cached per patient, language and audience
 * until the data changes, so pressing again costs nothing.
 */
export async function generatePatientSummary(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("patient", "read");
  const parsed = Input.safeParse({ patientId: form.get("patientId"), audience: form.get("audience") });
  if (!parsed.success) return fail("invalid");
  const { patientId, audience } = parsed.data;
  if (!summaryAccess(ctx)[audience]) return fail("forbidden");
  if (!ctx.features.has("ai_assistant")) return fail("ai_off");
  if (!aiConfigured) return fail("ai_not_configured");
  const locale = await getLocale();

  // Build what the AI would see, and stop early (no cost) when nothing changed or there is nothing to read.
  let hash: string;
  let run: () => ReturnType<typeof summarizeHistory>;
  if (audience === "doctor") {
    const rec = await loadMedicalRecord(ctx, patientId);
    if (!rec) return fail("invalid");
    if (rec.entries.length === 0 && rec.visits.length === 0 && !rec.profile) return fail("ai_empty_doctor");
    const p = aiPayload(rec, locale);
    hash = p.hash;
    run = () => summarizeHistory(p.input, rec.modes, locale);
  } else {
    const p = await deskPayload(ctx, patientId, locale);
    if (!p) return fail("invalid");
    if (deskInputEmpty(p.input)) return fail("ai_empty_reception");
    hash = p.hash;
    run = () => summarizeForDesk(p.input, locale);
  }
  const [cached] = await db
    .select({ inputHash: schema.aiSummary.inputHash })
    .from(schema.aiSummary)
    .where(and(eq(schema.aiSummary.patientId, patientId), eq(schema.aiSummary.organizationId, ctx.orgId), eq(schema.aiSummary.locale, locale), eq(schema.aiSummary.audience, audience)));
  if (cached?.inputHash === hash) return { ok: true };

  const key = `ai:${todayIn(ctx.settings.timezone).slice(0, 7)}`;
  const [used] = await db
    .select({ value: schema.counter.value })
    .from(schema.counter)
    .where(and(eq(schema.counter.organizationId, ctx.orgId), eq(schema.counter.key, key)));
  if ((used?.value ?? 0) >= env.aiMonthlyLimit) return fail("ai_limit");
  // Per-person spend cap: keeps the AI add-on at a 90% margin (see lib/pricing.ts).
  if (!(await aiBudgetLeft(ctx))) return fail("ai_limit_doctor");

  let out;
  try {
    out = await run();
  } catch (err) {
    return fail(err instanceof AiError ? `ai_${err.code}` : "ai_failed");
  }
  await nextNumber(db, ctx.orgId, key);
  const cost = await recordAiUsage(ctx, "summary", out.model, out.inputTokens, out.outputTokens);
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
    .values({ id: newId("ais"), organizationId: ctx.orgId, patientId, locale, audience, ...values })
    .onConflictDoUpdate({ target: [schema.aiSummary.patientId, schema.aiSummary.locale, schema.aiSummary.audience], set: values });
  await audit({
    organizationId: ctx.orgId,
    userId: ctx.user.id,
    action: "ai.summary",
    entity: "patient",
    entityId: patientId,
    data: { audience, model: out.model, inputTokens: out.inputTokens, outputTokens: out.outputTokens, usd: cost },
  });
  revalidatePath(`/patients/${patientId}`);
  return { ok: true };
}
