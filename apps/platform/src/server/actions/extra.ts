"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import {
  DomainError,
  addExpense,
  addReferral,
  applyPromoCode,
  createClaim,
  createInvoice,
  db,
  newId,
  nextNumber,
  normalizeCode,
  payFromWallet,
  redeemPoints,
  schema,
  updateClaim,
  walletDeposit,
  walletRefund,
} from "@keclinic/db";
import { presetsFor } from "@/lib/consent-templates";
import { extraDictionaries } from "@/lib/dict-extra";
import { env } from "@/lib/env";
import { can } from "@/lib/permissions";
import { todayIn } from "@/lib/time";
import { formatDateTime } from "@/lib/utils";
import { audit } from "@/server/audit";
import { getSession, requirePermission } from "@/server/tenant";
import type { ActionResult } from "./clinic";

const ok: ActionResult = { ok: true };
const fail = (error: string): ActionResult => ({ ok: false, error });
const id = z.string().min(1).max(64);
const opt = (max: number) => z.string().trim().max(max).optional().transform((v) => (v ? v : null));
const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const optDate = z.union([dateStr, z.literal("")]).optional().transform((v) => (v ? v : null));
const money = z.coerce.number().min(0).max(100_000_000);
const optMoney = z.union([z.literal(""), money]).optional().transform((v) => (v === "" || v === undefined ? null : v));
const optInt = z.union([z.literal(""), z.coerce.number().int().min(0).max(1_000_000)]).optional().transform((v) => (v === "" || v === undefined ? null : v));
const METHODS = ["cash", "card", "transfer", "instapay", "wallet", "other"] as const;
const check = (v: FormDataEntryValue | null) => v === "on" || v === "true" || v === "1";
const fields = (form: FormData, skip: string[] = []) => Object.fromEntries([...form.entries()].filter(([k, v]) => !skip.includes(k) && typeof v === "string"));
const token = () => randomBytes(24).toString("base64url");

async function ownPatient(orgId: string, patientId: string) {
  const [p] = await db
    .select()
    .from(schema.patient)
    .where(and(eq(schema.patient.id, patientId), eq(schema.patient.organizationId, orgId)))
    .limit(1);
  return p ?? null;
}

async function ownMember(orgId: string, userId: string | null) {
  if (!userId) return true;
  const [m] = await db.select({ id: schema.member.id }).from(schema.member).where(and(eq(schema.member.organizationId, orgId), eq(schema.member.userId, userId))).limit(1);
  return !!m;
}

/** Postgres unique violation, also when the driver error is wrapped by drizzle (as `cause`). */
function isUniqueViolation(e: unknown): boolean {
  for (let c: unknown = e, i = 0; c && i < 3; c = (c as { cause?: unknown }).cause, i++) {
    const x = c as { code?: string; message?: string };
    if (x.code === "23505" || /unique|duplicate key/i.test(x.message ?? "")) return true;
  }
  return false;
}

async function run(fn: () => Promise<unknown>, paths: string[]): Promise<ActionResult> {
  try {
    await fn();
  } catch (e) {
    if (e instanceof DomainError) return fail(e.code);
    if (isUniqueViolation(e)) return fail("duplicate");
    throw e;
  }
  for (const p of paths) revalidatePath(p);
  return ok;
}

function waLink(phone: string, country: string, text: string) {
  const wa = phone.replace(/[^\d]/g, "").replace(/^0/, country === "SA" ? "966" : "20");
  return `https://wa.me/${wa}?text=${encodeURIComponent(text)}`;
}

/* =============================================================== waitlist */

export async function addWaitlistAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("appointment", "create");
  const p = z
    .object({
      patientId: id,
      serviceId: opt(64),
      providerUserId: opt(64),
      fromDate: dateStr,
      toDate: optDate,
      timeOfDay: z.enum(["any", "morning", "afternoon", "evening"]).default("any"),
      notes: opt(500),
    })
    .safeParse(fields(form));
  if (!p.success) return fail("invalid");
  const d = p.data;
  if (!(await ownPatient(ctx.orgId, d.patientId))) return fail("invalid");
  if (d.serviceId) {
    const [s] = await db.select({ id: schema.service.id }).from(schema.service).where(and(eq(schema.service.id, d.serviceId), eq(schema.service.organizationId, ctx.orgId)));
    if (!s) return fail("invalid");
  }
  if (!(await ownMember(ctx.orgId, d.providerUserId))) return fail("invalid");
  if (d.toDate && d.toDate < d.fromDate) return fail("invalid");
  await db.insert(schema.waitlistEntry).values({ id: newId("wtl"), organizationId: ctx.orgId, ...d, createdByUserId: ctx.user.id });
  revalidatePath("/waitlist");
  revalidatePath(`/patients/${d.patientId}`);
  return ok;
}

export async function setWaitlistStatus(form: FormData): Promise<void> {
  const ctx = await requirePermission("appointment", "update");
  const p = z.object({ id, status: z.enum(["waiting", "booked", "removed"]) }).parse(fields(form));
  await db
    .update(schema.waitlistEntry)
    .set({ status: p.status })
    .where(and(eq(schema.waitlistEntry.id, p.id), eq(schema.waitlistEntry.organizationId, ctx.orgId)));
  revalidatePath("/waitlist");
}

/** Opens WhatsApp offering a freed slot to a waitlist patient. */
export async function offerSlot(form: FormData): Promise<void> {
  const ctx = await requirePermission("appointment", "read");
  const p = z.object({ id, at: z.string().datetime() }).parse(fields(form));
  const [row] = await db
    .select({ name: schema.patient.fullName, phone: schema.patient.phone })
    .from(schema.waitlistEntry)
    .innerJoin(schema.patient, eq(schema.patient.id, schema.waitlistEntry.patientId))
    .where(and(eq(schema.waitlistEntry.id, p.id), eq(schema.waitlistEntry.organizationId, ctx.orgId)));
  if (!row) return;
  const loc = ctx.settings.defaultLocale === "en" ? "en" : "ar";
  const when = formatDateTime(new Date(p.at), ctx.settings.timezone, loc);
  redirect(waLink(row.phone, ctx.settings.country, extraDictionaries[loc].waitlist.offer(row.name.split(/\s+/)[0]!, ctx.clinicName, when)));
}

/* ========================================================== consent forms */

const SIGNATURE = z.string().startsWith("data:image/png;base64,").max(300_000);

export async function addConsentTemplate(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("settings", "update");
  const p = z.object({ title: z.string().trim().min(2).max(160), body: z.string().trim().min(20).max(20_000), specialty: opt(40) }).safeParse(fields(form));
  if (!p.success) return fail("invalid");
  await db.insert(schema.consentTemplate).values({ id: newId("cst"), organizationId: ctx.orgId, ...p.data });
  revalidatePath("/consents");
  return ok;
}

export async function addDefaultConsentTemplates(): Promise<void> {
  const ctx = await requirePermission("settings", "update");
  const loc = ctx.settings.defaultLocale === "en" ? "en" : "ar";
  const existing = await db.select({ title: schema.consentTemplate.title }).from(schema.consentTemplate).where(eq(schema.consentTemplate.organizationId, ctx.orgId));
  const have = new Set(existing.map((e) => e.title));
  const rows = presetsFor(ctx.settings.specialties)
    .filter((p) => !have.has(p[loc].title))
    .map((p) => ({ id: newId("cst"), organizationId: ctx.orgId, title: p[loc].title, body: p[loc].body, specialty: p.specialties[0] ?? null }));
  if (rows.length) await db.insert(schema.consentTemplate).values(rows);
  revalidatePath("/consents");
}

export async function updateConsentTemplate(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("settings", "update");
  const p = z.object({ id, title: z.string().trim().min(2).max(160), body: z.string().trim().min(20).max(20_000), active: z.string().optional() }).safeParse(fields(form));
  if (!p.success) return fail("invalid");
  await db
    .update(schema.consentTemplate)
    .set({ title: p.data.title, body: p.data.body, active: check(form.get("active")) })
    .where(and(eq(schema.consentTemplate.id, p.data.id), eq(schema.consentTemplate.organizationId, ctx.orgId)));
  revalidatePath("/consents");
  return ok;
}

export async function createConsentForm(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("patient", "update");
  const p = z.object({ patientId: id, templateId: id }).safeParse(fields(form));
  if (!p.success) return fail("invalid");
  const [tpl] = await db
    .select()
    .from(schema.consentTemplate)
    .where(and(eq(schema.consentTemplate.id, p.data.templateId), eq(schema.consentTemplate.organizationId, ctx.orgId)));
  if (!tpl || !(await ownPatient(ctx.orgId, p.data.patientId))) return fail("invalid");
  const fid = newId("cnf");
  await db.insert(schema.consentForm).values({
    id: fid,
    organizationId: ctx.orgId,
    patientId: p.data.patientId,
    templateId: tpl.id,
    title: tpl.title,
    body: tpl.body,
    token: token(),
    createdByUserId: ctx.user.id,
  });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "consent.created", entity: "consent_form", entityId: fid });
  revalidatePath(`/patients/${p.data.patientId}`);
  revalidatePath("/consents");
  return ok;
}

export async function sendConsent(form: FormData): Promise<void> {
  const ctx = await requirePermission("patient", "read");
  const fid = id.parse(form.get("id"));
  const [row] = await db
    .select({ f: schema.consentForm, name: schema.patient.fullName, phone: schema.patient.phone })
    .from(schema.consentForm)
    .innerJoin(schema.patient, eq(schema.patient.id, schema.consentForm.patientId))
    .where(and(eq(schema.consentForm.id, fid), eq(schema.consentForm.organizationId, ctx.orgId)));
  if (!row) return;
  const loc = ctx.settings.defaultLocale === "en" ? "en" : "ar";
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "consent.sent", entity: "consent_form", entityId: fid });
  redirect(waLink(row.phone, ctx.settings.country, extraDictionaries[loc].consents.sendMsg(row.name.split(/\s+/)[0]!, ctx.clinicName, row.f.title, `${env.appUrl}/s/${row.f.token}`)));
}

export async function voidConsent(form: FormData): Promise<void> {
  const ctx = await requirePermission("patient", "update");
  const fid = id.parse(form.get("id"));
  const [row] = await db
    .update(schema.consentForm)
    .set({ status: "void" })
    .where(and(eq(schema.consentForm.id, fid), eq(schema.consentForm.organizationId, ctx.orgId), eq(schema.consentForm.status, "pending")))
    .returning({ patientId: schema.consentForm.patientId });
  if (row) revalidatePath(`/patients/${row.patientId}`);
  revalidatePath("/consents");
}

/**
 * Public: the patient signs a consent form or answers a treatment plan from their link
 * (or on the clinic's tablet). The token is the only key, so it is long and random.
 */
export async function signDocument(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const p = z
    .object({
      token: z.string().regex(/^[A-Za-z0-9_-]{20,64}$/),
      name: z.string().trim().min(2).max(120),
      signature: z.string().optional(),
      decision: z.enum(["accept", "decline"]).default("accept"),
      reason: opt(500),
    })
    .safeParse(fields(form));
  if (!p.success) return fail("invalid");
  const d = p.data;
  if (d.decision === "accept" && !SIGNATURE.safeParse(d.signature).success) return fail("signature_required");
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0]!.trim() || null;
  const s = await getSession();

  const [cf] = await db.select().from(schema.consentForm).where(eq(schema.consentForm.token, d.token)).limit(1);
  if (cf) {
    if (cf.status !== "pending") return fail(cf.status === "signed" ? "already_signed" : "not_found");
    if (d.decision !== "accept") return fail("invalid");
    const via = s && (await isMember(cf.organizationId, s.user.id)) ? "clinic" : "link";
    const [done] = await db
      .update(schema.consentForm)
      .set({ status: "signed", signerName: d.name, signature: d.signature!, signedAt: new Date(), signedVia: via, signedIp: ip })
      .where(and(eq(schema.consentForm.id, cf.id), eq(schema.consentForm.status, "pending")))
      .returning({ id: schema.consentForm.id });
    if (!done) return fail("already_signed");
    await audit({ organizationId: cf.organizationId, userId: s?.user.id ?? null, action: "consent.signed", entity: "consent_form", entityId: cf.id, data: { via } });
    revalidatePath(`/patients/${cf.patientId}`);
    return ok;
  }
  const [plan] = await db.select().from(schema.treatmentPlan).where(eq(schema.treatmentPlan.token, d.token)).limit(1);
  if (!plan) return fail("not_found");
  if (plan.status !== "proposed" && plan.status !== "draft") return fail("already_signed");
  const [done] = await db
    .update(schema.treatmentPlan)
    .set(
      d.decision === "accept"
        ? { status: "accepted", signerName: d.name, signature: d.signature!, decidedAt: new Date() }
        : { status: "declined", signerName: d.name, declineReason: d.reason, decidedAt: new Date() },
    )
    .where(and(eq(schema.treatmentPlan.id, plan.id), inArray(schema.treatmentPlan.status, ["proposed", "draft"])))
    .returning({ id: schema.treatmentPlan.id });
  if (!done) return fail("already_signed");
  await audit({ organizationId: plan.organizationId, userId: s?.user.id ?? null, action: `plan.${d.decision}ed`, entity: "treatment_plan", entityId: plan.id, data: { ip } });
  revalidatePath(`/plans/${plan.id}`);
  return ok;
}

async function isMember(orgId: string, userId: string) {
  const [m] = await db.select({ id: schema.member.id }).from(schema.member).where(and(eq(schema.member.organizationId, orgId), eq(schema.member.userId, userId))).limit(1);
  return !!m;
}

/* ============================================================== insurance */

export async function addInsurer(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("billing", "manage");
  const p = z
    .object({
      name: z.string().trim().min(2).max(120),
      phone: opt(30),
      coveragePercent: z.coerce.number().min(0).max(100),
      maxPerClaim: optMoney,
      paymentTermsDays: z.coerce.number().int().min(0).max(365).default(30),
      notes: opt(500),
    })
    .safeParse(fields(form));
  if (!p.success) return fail("invalid");
  const { maxPerClaim, coveragePercent, ...rest } = p.data;
  return run(
    () => db.insert(schema.insurer).values({ id: newId("ins"), organizationId: ctx.orgId, ...rest, coveragePercent: String(coveragePercent), maxPerClaim: maxPerClaim == null ? null : String(maxPerClaim) }),
    ["/insurance"],
  );
}

export async function toggleInsurer(form: FormData): Promise<void> {
  const ctx = await requirePermission("billing", "manage");
  const p = z.object({ id, active: z.enum(["true", "false"]) }).parse(fields(form));
  await db.update(schema.insurer).set({ active: p.active === "true" }).where(and(eq(schema.insurer.id, p.id), eq(schema.insurer.organizationId, ctx.orgId)));
  revalidatePath("/insurance");
}

export async function addPolicy(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("patient", "update");
  const p = z
    .object({
      patientId: id,
      insurerId: id,
      policyNumber: opt(60),
      memberId: opt(60),
      coveragePercent: z.union([z.literal(""), z.coerce.number().min(0).max(100)]).optional(),
      validUntil: optDate,
    })
    .safeParse(fields(form));
  if (!p.success) return fail("invalid");
  const d = p.data;
  const [ins] = await db.select({ id: schema.insurer.id }).from(schema.insurer).where(and(eq(schema.insurer.id, d.insurerId), eq(schema.insurer.organizationId, ctx.orgId)));
  if (!ins || !(await ownPatient(ctx.orgId, d.patientId))) return fail("invalid");
  await db.insert(schema.patientInsurance).values({
    id: newId("pol"),
    organizationId: ctx.orgId,
    patientId: d.patientId,
    insurerId: d.insurerId,
    policyNumber: d.policyNumber,
    memberId: d.memberId,
    coveragePercent: d.coveragePercent === "" || d.coveragePercent === undefined ? null : String(d.coveragePercent),
    validUntil: d.validUntil,
  });
  revalidatePath(`/patients/${d.patientId}`);
  return ok;
}

export async function removePolicy(form: FormData): Promise<void> {
  const ctx = await requirePermission("patient", "update");
  const pid = id.parse(form.get("id"));
  const [row] = await db
    .update(schema.patientInsurance)
    .set({ active: false })
    .where(and(eq(schema.patientInsurance.id, pid), eq(schema.patientInsurance.organizationId, ctx.orgId)))
    .returning({ patientId: schema.patientInsurance.patientId });
  if (row) revalidatePath(`/patients/${row.patientId}`);
}

export async function createClaimAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("billing", "collect");
  const p = z.object({ invoiceId: id, patientInsuranceId: id, amount: optMoney, reference: opt(80) }).safeParse(fields(form));
  if (!p.success) return fail("invalid");
  const d = p.data;
  const r = await run(
    () => createClaim(db, { organizationId: ctx.orgId, userId: ctx.user.id, invoiceId: d.invoiceId, patientInsuranceId: d.patientInsuranceId, amount: d.amount ?? undefined, reference: d.reference }),
    [`/finance/invoices/${d.invoiceId}`, "/insurance"],
  );
  if (r.ok) await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "claim.created", entity: "invoice", entityId: d.invoiceId });
  return r;
}

export async function updateClaimAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("billing", "manage");
  const p = z
    .object({ claimId: id, action: z.enum(["approve", "reject", "pay"]), amount: optMoney, reason: opt(300), method: z.enum(METHODS).optional(), reference: opt(80) })
    .safeParse(fields(form));
  if (!p.success) return fail("invalid");
  const d = p.data;
  const r = await run(
    () => updateClaim(db, { organizationId: ctx.orgId, userId: ctx.user.id, claimId: d.claimId, action: d.action, amount: d.amount ?? undefined, reason: d.reason, method: d.method, reference: d.reference }),
    ["/insurance", "/finance/invoices", "/finance/cash"],
  );
  if (r.ok) await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: `claim.${d.action}`, entity: "insurance_claim", entityId: d.claimId, data: { amount: d.amount } });
  return r;
}

/* ======================================================== treatment plans */

export async function createPlan(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("medical", "write");
  const p = z.object({ patientId: id, title: z.string().trim().min(2).max(160), validUntil: optDate, notes: opt(2000) }).safeParse(fields(form));
  if (!p.success) return fail("invalid");
  if (!(await ownPatient(ctx.orgId, p.data.patientId))) return fail("invalid");
  const pid = newId("tpl");
  await db.insert(schema.treatmentPlan).values({ id: pid, organizationId: ctx.orgId, ...p.data, token: token(), providerUserId: ctx.user.id, createdByUserId: ctx.user.id });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "plan.created", entity: "treatment_plan", entityId: pid });
  redirect(`/plans/${pid}`);
}

async function ownPlan(orgId: string, planId: string) {
  const [p] = await db.select().from(schema.treatmentPlan).where(and(eq(schema.treatmentPlan.id, planId), eq(schema.treatmentPlan.organizationId, orgId))).limit(1);
  return p ?? null;
}

export async function addPlanItem(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("medical", "write");
  const p = z
    .object({
      planId: id,
      serviceId: opt(64),
      description: z.string().trim().max(200).optional(),
      area: opt(60),
      phase: z.coerce.number().int().min(1).max(20).default(1),
      quantity: z.coerce.number().int().min(1).max(100).default(1),
      unitPrice: optMoney,
    })
    .safeParse(fields(form));
  if (!p.success) return fail("invalid");
  const d = p.data;
  const plan = await ownPlan(ctx.orgId, d.planId);
  if (!plan || !["draft", "proposed", "accepted"].includes(plan.status)) return fail("invalid");
  let description = d.description ?? "";
  let price = d.unitPrice;
  if (d.serviceId) {
    const [s] = await db.select().from(schema.service).where(and(eq(schema.service.id, d.serviceId), eq(schema.service.organizationId, ctx.orgId)));
    if (!s) return fail("invalid");
    description ||= ctx.settings.defaultLocale === "en" ? s.nameEn : s.nameAr;
    price ??= Number(s.price);
  }
  if (!description || price == null) return fail("invalid");
  const [{ n }] = (await db.select({ n: sql<number>`count(*)::int` }).from(schema.treatmentPlanItem).where(eq(schema.treatmentPlanItem.planId, plan.id))) as [{ n: number }];
  await db.insert(schema.treatmentPlanItem).values({
    id: newId("tpi"),
    organizationId: ctx.orgId,
    planId: plan.id,
    serviceId: d.serviceId,
    description,
    area: d.area,
    phase: d.phase,
    quantity: d.quantity,
    unitPrice: price.toFixed(2),
    position: n,
  });
  revalidatePath(`/plans/${plan.id}`);
  return ok;
}

export async function planItemStatus(form: FormData): Promise<void> {
  const ctx = await requirePermission("medical", "write");
  const p = z.object({ id, status: z.enum(["planned", "done", "cancelled", "delete"]) }).parse(fields(form));
  const [it] = await db.select().from(schema.treatmentPlanItem).where(and(eq(schema.treatmentPlanItem.id, p.id), eq(schema.treatmentPlanItem.organizationId, ctx.orgId)));
  if (!it) return;
  if (p.status === "delete") {
    if (!it.invoiceId) await db.delete(schema.treatmentPlanItem).where(eq(schema.treatmentPlanItem.id, it.id));
  } else {
    await db.update(schema.treatmentPlanItem).set({ status: p.status }).where(eq(schema.treatmentPlanItem.id, it.id));
  }
  revalidatePath(`/plans/${it.planId}`);
}

export async function updatePlanMeta(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("medical", "write");
  const p = z.object({ planId: id, discount: money.default(0), validUntil: optDate, notes: opt(2000) }).safeParse(fields(form));
  if (!p.success) return fail("invalid");
  await db
    .update(schema.treatmentPlan)
    .set({ discount: p.data.discount.toFixed(2), validUntil: p.data.validUntil, notes: p.data.notes })
    .where(and(eq(schema.treatmentPlan.id, p.data.planId), eq(schema.treatmentPlan.organizationId, ctx.orgId)));
  revalidatePath(`/plans/${p.data.planId}`);
  return ok;
}

export async function setPlanStatus(form: FormData): Promise<void> {
  const ctx = await requirePermission("medical", "write");
  const p = z.object({ id, status: z.enum(["proposed", "done", "cancelled", "draft"]) }).parse(fields(form));
  await db
    .update(schema.treatmentPlan)
    .set({ status: p.status })
    .where(and(eq(schema.treatmentPlan.id, p.id), eq(schema.treatmentPlan.organizationId, ctx.orgId)));
  revalidatePath(`/plans/${p.id}`);
  revalidatePath("/plans");
}

/** Marks the plan as sent and opens WhatsApp with the patient's review link. */
export async function proposePlan(form: FormData): Promise<void> {
  const ctx = await requirePermission("medical", "write");
  const pid = id.parse(form.get("id"));
  const plan = await ownPlan(ctx.orgId, pid);
  if (!plan) return;
  const p = await ownPatient(ctx.orgId, plan.patientId);
  if (!p) return;
  if (plan.status === "draft") await db.update(schema.treatmentPlan).set({ status: "proposed" }).where(eq(schema.treatmentPlan.id, plan.id));
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "plan.sent", entity: "treatment_plan", entityId: plan.id });
  const loc = ctx.settings.defaultLocale === "en" ? "en" : "ar";
  redirect(waLink(p.phone, ctx.settings.country, extraDictionaries[loc].plans.sendMsg(p.fullName.split(/\s+/)[0]!, ctx.clinicName, `${env.appUrl}/s/${plan.token}`)));
}

/** Bills the picked plan items in one invoice (plan prices, plan discount shared in proportion). */
export async function invoicePlanItems(form: FormData): Promise<void> {
  const ctx = await requirePermission("billing", "collect");
  const pid = id.parse(form.get("planId"));
  const ids = form.getAll("item").map(String).filter(Boolean).slice(0, 50);
  const plan = await ownPlan(ctx.orgId, pid);
  if (!plan || ids.length === 0) redirect(`/plans/${pid}?e=empty_plan`);
  const all = await db.select().from(schema.treatmentPlanItem).where(eq(schema.treatmentPlanItem.planId, plan.id));
  const picked = all.filter((i) => ids.includes(i.id) && !i.invoiceId && i.status !== "cancelled");
  if (picked.length === 0) redirect(`/plans/${pid}?e=empty_plan`);
  const line = (i: (typeof all)[number]) => Number(i.unitPrice) * i.quantity;
  const planTotal = all.filter((i) => i.status !== "cancelled").reduce((s, i) => s + line(i), 0);
  const pickedTotal = picked.reduce((s, i) => s + line(i), 0);
  const discount = planTotal > 0 ? Math.round(((Number(plan.discount) * pickedTotal) / planTotal) * 100) / 100 : 0;
  let inv: { id: string } | undefined;
  try {
    inv = await createInvoice(db, {
      organizationId: ctx.orgId,
      userId: ctx.user.id,
      patientId: plan.patientId,
      discount,
      taxRate: ctx.settings.country === "SA" ? 15 : 0,
      notes: plan.title,
      items: picked.map((i) =>
        i.serviceId
          ? { kind: "service" as const, refId: i.serviceId, description: i.area ? `${i.description} (${i.area})` : i.description, quantity: i.quantity, unitPrice: Number(i.unitPrice), providerUserId: plan.providerUserId }
          : { kind: "custom" as const, description: i.area ? `${i.description} (${i.area})` : i.description, quantity: i.quantity, unitPrice: Number(i.unitPrice), providerUserId: plan.providerUserId },
      ),
    });
  } catch (e) {
    if (e instanceof DomainError) redirect(`/plans/${pid}?e=${e.code}`);
    throw e;
  }
  await db.update(schema.treatmentPlanItem).set({ invoiceId: inv.id }).where(inArray(schema.treatmentPlanItem.id, picked.map((i) => i.id)));
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "plan.invoiced", entity: "treatment_plan", entityId: plan.id, data: { invoiceId: inv.id } });
  redirect(`/finance/invoices/${inv.id}`);
}

/* ============================================================ promo codes */

export async function addPromo(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("billing", "manage");
  const p = z
    .object({
      code: z.string().trim().min(3).max(30).regex(/^[A-Za-z0-9_\-\s]+$/),
      description: opt(200),
      kind: z.enum(["percent", "amount"]),
      value: z.coerce.number().positive().max(100_000_000),
      minSpend: money.default(0),
      maxDiscount: optMoney,
      maxUses: optInt,
      startsOn: optDate,
      endsOn: optDate,
    })
    .safeParse(fields(form));
  if (!p.success) return fail("invalid");
  const d = p.data;
  if (d.kind === "percent" && d.value > 100) return fail("invalid");
  return run(
    () =>
      db.insert(schema.promoCode).values({
        id: newId("prm"),
        organizationId: ctx.orgId,
        code: normalizeCode(d.code),
        description: d.description,
        kind: d.kind,
        value: String(d.value),
        minSpend: d.minSpend.toFixed(2),
        maxDiscount: d.maxDiscount == null ? null : d.maxDiscount.toFixed(2),
        maxUses: d.maxUses,
        oncePerPatient: check(form.get("oncePerPatient")),
        newPatientsOnly: check(form.get("newPatientsOnly")),
        startsOn: d.startsOn,
        endsOn: d.endsOn,
        createdByUserId: ctx.user.id,
      }),
    ["/promos"],
  );
}

export async function togglePromo(form: FormData): Promise<void> {
  const ctx = await requirePermission("billing", "manage");
  const p = z.object({ id, active: z.enum(["true", "false"]) }).parse(fields(form));
  await db.update(schema.promoCode).set({ active: p.active === "true" }).where(and(eq(schema.promoCode.id, p.id), eq(schema.promoCode.organizationId, ctx.orgId)));
  revalidatePath("/promos");
}

export async function applyPromoAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("billing", "collect");
  const p = z.object({ invoiceId: id, code: z.string().trim().min(2).max(40) }).safeParse(fields(form));
  if (!p.success) return fail("invalid");
  const r = await run(
    () => applyPromoCode(db, { organizationId: ctx.orgId, userId: ctx.user.id, invoiceId: p.data.invoiceId, code: p.data.code, today: todayIn(ctx.settings.timezone) }),
    [`/finance/invoices/${p.data.invoiceId}`, "/finance/invoices", "/promos"],
  );
  if (r.ok) await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "promo.applied", entity: "invoice", entityId: p.data.invoiceId, data: { code: normalizeCode(p.data.code) } });
  return r;
}

/* ========================================================== loyalty */

export async function saveLoyalty(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("billing", "manage");
  const n = z.coerce.number().int().min(0).max(100_000);
  const p = z
    .object({ pointsPer100: n, pointValue: z.coerce.number().min(0).max(100_000), minRedeem: n, referralBonus: n, referredBonus: n })
    .safeParse(fields(form));
  if (!p.success) return fail("invalid");
  const v = { ...p.data, pointValue: p.data.pointValue.toFixed(2), enabled: check(form.get("enabled")) };
  await db.insert(schema.loyaltyProgram).values({ organizationId: ctx.orgId, ...v }).onConflictDoUpdate({ target: schema.loyaltyProgram.organizationId, set: v });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "loyalty.settings", entity: "loyalty_program", entityId: ctx.orgId, data: v });
  revalidatePath("/loyalty");
  return ok;
}

export async function redeemPointsAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("billing", "collect");
  const p = z.object({ patientId: id, points: z.coerce.number().int().positive().max(10_000_000) }).safeParse(fields(form));
  if (!p.success) return fail("invalid");
  const r = await run(() => redeemPoints(db, { organizationId: ctx.orgId, userId: ctx.user.id, ...p.data }), [`/patients/${p.data.patientId}`, "/loyalty"]);
  if (r.ok) await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "loyalty.redeemed", entity: "patient", entityId: p.data.patientId, data: { points: p.data.points } });
  return r;
}

export async function addReferralAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("patient", "update");
  const p = z.object({ referrerPatientId: id, referredPatientId: id }).safeParse(fields(form));
  if (!p.success) return fail("invalid");
  return run(() => addReferral(db, { organizationId: ctx.orgId, ...p.data }), [`/patients/${p.data.referredPatientId}`, `/patients/${p.data.referrerPatientId}`, "/loyalty"]);
}

/* ===================================================== patient credit */

const WalletInput = z.object({ patientId: id, amount: money, method: z.enum(METHODS), note: opt(200) });

export async function depositAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("billing", "collect");
  const p = WalletInput.safeParse(fields(form));
  if (!p.success) return fail("invalid");
  const r = await run(() => walletDeposit(db, { organizationId: ctx.orgId, userId: ctx.user.id, ...p.data }), [`/patients/${p.data.patientId}`, "/finance/cash"]);
  if (r.ok) await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "credit.deposit", entity: "patient", entityId: p.data.patientId, data: { amount: p.data.amount, method: p.data.method } });
  return r;
}

export async function refundAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("billing", "manage");
  const p = WalletInput.safeParse(fields(form));
  if (!p.success) return fail("invalid");
  const r = await run(() => walletRefund(db, { organizationId: ctx.orgId, userId: ctx.user.id, ...p.data }), [`/patients/${p.data.patientId}`, "/finance/cash"]);
  if (r.ok) await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "credit.refund", entity: "patient", entityId: p.data.patientId, data: { amount: p.data.amount, method: p.data.method } });
  return r;
}

export async function payFromCreditAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("billing", "collect");
  const p = z.object({ invoiceId: id, amount: optMoney }).safeParse(fields(form));
  if (!p.success) return fail("invalid");
  const r = await run(
    () => payFromWallet(db, { organizationId: ctx.orgId, userId: ctx.user.id, invoiceId: p.data.invoiceId, amount: p.data.amount ?? undefined }),
    [`/finance/invoices/${p.data.invoiceId}`, "/finance/invoices", "/dashboard"],
  );
  if (r.ok) await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "credit.paid", entity: "invoice", entityId: p.data.invoiceId });
  return r;
}

/* ============================================================ lab orders */

export async function addLabOrder(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("medical", "write");
  const p = z
    .object({
      patientId: id,
      labName: z.string().trim().min(2).max(120),
      kind: z.enum(["dental", "medical", "imaging", "other"]),
      work: z.string().trim().min(2).max(500),
      teeth: opt(60),
      shade: opt(20),
      dueOn: optDate,
      cost: optMoney,
      providerUserId: opt(64),
    })
    .safeParse(fields(form));
  if (!p.success) return fail("invalid");
  const d = p.data;
  if (!(await ownPatient(ctx.orgId, d.patientId)) || !(await ownMember(ctx.orgId, d.providerUserId))) return fail("invalid");
  const details: Record<string, string> = {};
  if (d.teeth) details.teeth = d.teeth;
  if (d.shade) details.shade = d.shade;
  const lid = newId("lab");
  await db.transaction(async (tx) => {
    await tx.insert(schema.labOrder).values({
      id: lid,
      organizationId: ctx.orgId,
      number: await nextNumber(tx, ctx.orgId, "lab_order"),
      patientId: d.patientId,
      labName: d.labName,
      kind: d.kind,
      work: d.work,
      details,
      dueOn: d.dueOn,
      cost: d.cost == null ? null : d.cost.toFixed(2),
      providerUserId: d.providerUserId ?? ctx.user.id,
      createdByUserId: ctx.user.id,
    });
  });
  revalidatePath("/labs");
  revalidatePath(`/patients/${d.patientId}`);
  return ok;
}

export async function labStatusAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("medical", "write");
  const p = z
    .object({ id, status: z.enum(["received", "delivered", "cancelled", "sent"]), cost: optMoney, resultNotes: opt(2000), asExpense: z.string().optional() })
    .safeParse(fields(form));
  if (!p.success) return fail("invalid");
  const d = p.data;
  const [o] = await db.select().from(schema.labOrder).where(and(eq(schema.labOrder.id, d.id), eq(schema.labOrder.organizationId, ctx.orgId)));
  if (!o) return fail("not_found");
  const set: Partial<typeof schema.labOrder.$inferInsert> = { status: d.status };
  if (d.status === "received") set.receivedAt = o.receivedAt ?? new Date();
  if (d.cost != null) set.cost = d.cost.toFixed(2);
  if (d.resultNotes) set.resultNotes = d.resultNotes;
  const cost = d.cost ?? (o.cost ? Number(o.cost) : 0);
  if (check(form.get("asExpense")) && !o.expenseId && cost > 0) {
    // only someone who may spend the clinic's money records it as an expense
    if (can(ctx.role, "billing", "manage")) {
      const loc = ctx.settings.defaultLocale === "en" ? "en" : "ar";
      set.expenseId = await addExpense(db, {
        organizationId: ctx.orgId,
        userId: ctx.user.id,
        category: extraDictionaries[loc].labs.expenseCategory,
        description: `${o.labName} · #${o.number} · ${o.work}`.slice(0, 300),
        amount: cost,
        method: "cash",
      });
    }
  }
  await db.update(schema.labOrder).set(set).where(eq(schema.labOrder.id, o.id));
  revalidatePath("/labs");
  revalidatePath(`/patients/${o.patientId}`);
  return ok;
}

/* ===================================================== patient documents */

const DOC_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const MAX_DOC_BYTES = 2_500_000;
const MEDICAL_DOCS = ["lab", "imaging", "report", "referral"];

export async function uploadDocument(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("patient", "update");
  const p = z
    .object({ patientId: id, category: z.enum(["lab", "imaging", "report", "referral", "id", "insurance", "other"]), title: opt(160), labOrderId: opt(64) })
    .safeParse(fields(form, ["file"]));
  if (!p.success) return fail("invalid");
  const d = p.data;
  if (MEDICAL_DOCS.includes(d.category) && !can(ctx.role, "medical", "write")) return fail("invalid");
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return fail("file_required");
  if (!DOC_TYPES.includes(file.type)) return fail("file_type");
  if (file.size > MAX_DOC_BYTES) return fail("file_size");
  if (!(await ownPatient(ctx.orgId, d.patientId))) return fail("invalid");
  const bytes = Buffer.from(await file.arrayBuffer());
  const did = newId("doc");
  await db.insert(schema.patientDocument).values({
    id: did,
    organizationId: ctx.orgId,
    patientId: d.patientId,
    category: d.category,
    title: d.title ?? file.name.slice(0, 160),
    fileName: file.name.slice(0, 200),
    contentType: file.type,
    size: bytes.length,
    bytes,
    labOrderId: d.labOrderId,
    createdByUserId: ctx.user.id,
  });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "document.uploaded", entity: "patient_document", entityId: did, data: { patientId: d.patientId, category: d.category } });
  revalidatePath(`/patients/${d.patientId}`);
  return ok;
}

export async function deleteDocument(form: FormData): Promise<void> {
  const ctx = await requirePermission("patient", "delete");
  const did = id.parse(form.get("id"));
  const [row] = await db
    .delete(schema.patientDocument)
    .where(and(eq(schema.patientDocument.id, did), eq(schema.patientDocument.organizationId, ctx.orgId)))
    .returning({ patientId: schema.patientDocument.patientId });
  if (!row) return;
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "document.deleted", entity: "patient_document", entityId: did });
  revalidatePath(`/patients/${row.patientId}`);
}
