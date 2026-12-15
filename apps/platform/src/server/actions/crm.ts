"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import {
  CAMPAIGN_CHANNELS,
  DomainError,
  LEAD_SOURCES,
  LEAD_STAGES,
  completeTask,
  convertLead,
  createLead,
  createTask,
  db,
  logActivity,
  newId,
  queueMessage,
  renderTemplate,
  saveCrmSettings,
  schema,
  sendToSegment,
  setLeadStage,
  setRecallStatus,
  type SegmentFilters,
} from "@keclinic/db";
import { zonedToUtc } from "@/lib/time";
import { audit } from "@/server/audit";
import { requireFeature, requirePermission } from "@/server/tenant";
import type { ActionResult } from "./clinic";

const ok: ActionResult = { ok: true };
const fail = (error: string): ActionResult => ({ ok: false, error });
const id = z.string().min(1).max(64);
const opt = (max: number) => z.string().trim().max(max).optional().transform((v) => (v ? v : null));
const optNum = z.union([z.literal(""), z.coerce.number().min(0).max(100_000_000)]).optional().transform((v) => (v === "" || v == null ? null : v));
const optInt = (max: number) => z.union([z.literal(""), z.coerce.number().int().min(0).max(max)]).optional().transform((v) => (v === "" || v == null ? undefined : v));
const localDT = z.string().regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/);

async function ctxFor(action: "read" | "manage") {
  await requireFeature("crm");
  return requirePermission("crm", action);
}

async function run(fn: () => Promise<unknown>, paths: string[]): Promise<ActionResult> {
  try {
    await fn();
  } catch (e) {
    if (e instanceof DomainError) return fail(e.code);
    if (e instanceof Error && /unique|duplicate key/i.test(e.message)) return fail("duplicate");
    throw e;
  }
  for (const p of paths) revalidatePath(p);
  return ok;
}

/* ================================================================ leads */

const LeadInput = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().regex(/^\+?[\d\s-]{6,20}$/),
  email: opt(120),
  source: z.enum(LEAD_SOURCES).default("other"),
  campaignId: opt(64),
  specialty: opt(40),
  serviceId: opt(64),
  value: optNum,
  ownerUserId: opt(64),
  message: opt(2000),
  notes: opt(2000),
});

export async function createLeadAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await ctxFor("manage");
  const parsed = LeadInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("invalid");
  return run(async () => {
    const r = await createLead(db, { organizationId: ctx.orgId, userId: ctx.user.id, ...parsed.data, ownerUserId: parsed.data.ownerUserId ?? ctx.user.id });
    await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: r.created ? "lead.created" : "lead.repeat", entity: "crm_lead", entityId: r.id });
  }, ["/crm", "/crm/leads", "/crm/tasks"]);
}

export async function setLeadStageAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await ctxFor("manage");
  const parsed = z.object({ leadId: id, stage: z.enum(LEAD_STAGES), lostReason: opt(200) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("invalid");
  return run(() => setLeadStage(db, { organizationId: ctx.orgId, userId: ctx.user.id, ...parsed.data }), ["/crm", "/crm/leads", `/crm/leads/${parsed.data.leadId}`]);
}

/** Plain form version for the board's quick stage buttons. */
export async function moveLeadAction(form: FormData): Promise<void> {
  await setLeadStageAction(null, form);
}

export async function convertLeadAction(form: FormData): Promise<void> {
  const ctx = await ctxFor("manage");
  const leadId = id.parse(form.get("leadId"));
  const { patientId } = await convertLead(db, { organizationId: ctx.orgId, leadId, userId: ctx.user.id });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "lead.converted", entity: "crm_lead", entityId: leadId, data: { patientId } });
  revalidatePath("/crm", "layout");
  redirect(form.get("book") ? `/appointments?patient=${patientId}#new` : `/patients/${patientId}`);
}

const ActivityInput = z.object({
  leadId: opt(64),
  patientId: opt(64),
  type: z.enum(["note", "call", "whatsapp", "sms", "visit"]),
  outcome: opt(40),
  body: opt(2000),
});

export async function logActivityAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await ctxFor("manage");
  const parsed = ActivityInput.safeParse(Object.fromEntries(form));
  if (!parsed.success || (!parsed.data.leadId && !parsed.data.patientId)) return fail("invalid");
  if (parsed.data.leadId) await assertOwned(schema.crmLead, parsed.data.leadId, ctx.orgId);
  if (parsed.data.patientId) await assertOwned(schema.patient, parsed.data.patientId, ctx.orgId);
  return run(
    () => logActivity(db, { organizationId: ctx.orgId, userId: ctx.user.id, ...parsed.data }),
    [parsed.data.leadId ? `/crm/leads/${parsed.data.leadId}` : `/patients/${parsed.data.patientId}`, "/crm/leads"],
  );
}

async function assertOwned(table: typeof schema.crmLead | typeof schema.patient, rowId: string, orgId: string) {
  const [row] = await db.select({ id: table.id }).from(table).where(and(eq(table.id, rowId), eq(table.organizationId, orgId)));
  if (!row) throw new DomainError("not_found");
}

/* ================================================================ tasks */

const TaskInput = z.object({
  title: z.string().trim().min(2).max(200),
  type: z.enum(["call", "whatsapp", "follow_up", "review", "other"]).default("call"),
  due: localDT,
  leadId: opt(64),
  patientId: opt(64),
  assignedUserId: opt(64),
});

export async function createTaskAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await ctxFor("manage");
  const parsed = TaskInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("invalid");
  const { due, ...rest } = parsed.data;
  return run(async () => {
    if (rest.leadId) await assertOwned(schema.crmLead, rest.leadId, ctx.orgId);
    if (rest.patientId) await assertOwned(schema.patient, rest.patientId, ctx.orgId);
    await createTask(db, { organizationId: ctx.orgId, userId: ctx.user.id, ...rest, assignedUserId: rest.assignedUserId ?? ctx.user.id, dueAt: zonedToUtc(due, ctx.settings.timezone) });
  }, ["/crm", "/crm/tasks", rest.leadId ? `/crm/leads/${rest.leadId}` : "/crm/leads", rest.patientId ? `/patients/${rest.patientId}` : "/crm"]);
}

export async function completeTaskAction(form: FormData): Promise<void> {
  const ctx = await ctxFor("manage");
  const parsed = z
    .object({ taskId: id, outcome: opt(40), note: opt(1000), status: z.enum(["done", "cancelled"]).default("done") })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return;
  await completeTask(db, { organizationId: ctx.orgId, userId: ctx.user.id, ...parsed.data });
  revalidatePath("/crm", "layout");
}

/* ============================================================== recalls */

export async function setRecallStatusAction(form: FormData): Promise<void> {
  const ctx = await ctxFor("manage");
  const parsed = z.object({ recallId: id, status: z.enum(["due", "contacted", "dismissed", "booked"]), note: opt(500) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return;
  await setRecallStatus(db, { organizationId: ctx.orgId, userId: ctx.user.id, ...parsed.data });
  revalidatePath("/crm", "layout");
}

/** Puts one personalised message in the WhatsApp outbox for a recall, lead or patient. */
export async function queueMessageAction(form: FormData): Promise<void> {
  const ctx = await ctxFor("manage");
  const parsed = z
    .object({ patientId: opt(64), leadId: opt(64), recallId: opt(64), body: z.string().trim().min(2).max(2000) })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return;
  const { patientId, leadId, recallId, body } = parsed.data;
  let phone: string | null = null;
  let name = "";
  if (patientId) {
    const [p] = await db.select().from(schema.patient).where(and(eq(schema.patient.id, patientId), eq(schema.patient.organizationId, ctx.orgId)));
    phone = p?.phone ?? null;
    name = p?.fullName ?? "";
  } else if (leadId) {
    const [l] = await db.select().from(schema.crmLead).where(and(eq(schema.crmLead.id, leadId), eq(schema.crmLead.organizationId, ctx.orgId)));
    phone = l?.phone ?? null;
    name = l?.fullName ?? "";
  }
  if (!phone) return;
  await queueMessage(db, {
    organizationId: ctx.orgId,
    userId: ctx.user.id,
    toPhone: phone,
    body: renderTemplate(body, { name: name.split(/\s+/)[0], clinic: ctx.clinicName }),
    patientId,
    leadId,
    recallId,
  });
  if (recallId) await setRecallStatus(db, { organizationId: ctx.orgId, recallId, status: "contacted", userId: ctx.user.id });
  revalidatePath("/crm", "layout");
}

/* ================================================================ rules */

const RuleInput = z.object({
  name: z.string().trim().min(2).max(120),
  serviceId: opt(64),
  serviceCategory: opt(60),
  serviceKeyword: opt(60),
  kind: z.enum(["recall", "aftercare"]).default("recall"),
  intervalDays: z.coerce.number().int().min(1).max(1095),
  message: opt(1000),
});

export async function createRuleAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await ctxFor("manage");
  const parsed = RuleInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("invalid");
  if (!parsed.data.serviceId && !parsed.data.serviceCategory && !parsed.data.serviceKeyword) return fail("invalid");
  return run(async () => {
    if (parsed.data.serviceId) {
      const [s] = await db.select({ id: schema.service.id }).from(schema.service).where(and(eq(schema.service.id, parsed.data.serviceId), eq(schema.service.organizationId, ctx.orgId)));
      if (!s) throw new DomainError("not_found");
    }
    await db.insert(schema.crmRecallRule).values({ id: newId("rr"), organizationId: ctx.orgId, ...parsed.data });
  }, ["/crm/rules"]);
}

export async function updateRuleAction(form: FormData): Promise<void> {
  const ctx = await ctxFor("manage");
  const parsed = z
    .object({ ruleId: id, intervalDays: z.coerce.number().int().min(1).max(1095).optional(), message: opt(1000), active: z.enum(["true", "false"]).optional(), autoSend: z.enum(["true", "false"]).optional() })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return;
  const { ruleId, intervalDays, message, active, autoSend } = parsed.data;
  await db
    .update(schema.crmRecallRule)
    .set({
      ...(intervalDays ? { intervalDays } : {}),
      ...(message ? { message } : {}),
      ...(active ? { active: active === "true" } : {}),
      ...(autoSend ? { autoSend: autoSend === "true" } : {}),
    })
    .where(and(eq(schema.crmRecallRule.id, ruleId), eq(schema.crmRecallRule.organizationId, ctx.orgId)));
  revalidatePath("/crm/rules");
}

const SettingsInput = z.object({
  leadAssign: z.enum(["none", "round_robin"]),
  autoDailyCap: z.coerce.number().int().min(1).max(500),
  autoFromHour: z.coerce.number().int().min(0).max(23),
  autoToHour: z.coerce.number().int().min(1).max(24),
});

export async function saveCrmSettingsAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await ctxFor("manage");
  const parsed = SettingsInput.safeParse(Object.fromEntries(form));
  const roles = form.getAll("assignRoles").map(String).filter((r) => ["reception", "admin", "owner", "doctor"].includes(r));
  if (!parsed.success || parsed.data.autoToHour <= parsed.data.autoFromHour) return fail("invalid");
  if (parsed.data.leadAssign === "round_robin" && roles.length === 0) return fail("invalid");
  return run(async () => {
    await saveCrmSettings(db, ctx.orgId, { ...parsed.data, assignRoles: roles.join(",") || "reception,admin,owner" });
    await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "crm.settings", entity: "crm_settings", entityId: ctx.orgId, data: { ...parsed.data, roles } });
  }, ["/crm/rules"]);
}

/* ============================================================ campaigns */

const CampaignInput = z.object({
  name: z.string().trim().min(2).max(120),
  channel: z.enum(CAMPAIGN_CHANNELS),
  specialty: opt(40),
  utmCampaign: opt(80),
  spend: optNum,
  startsOn: z.union([z.literal(""), localDT]).optional(),
  endsOn: z.union([z.literal(""), localDT]).optional(),
});

export async function createCampaignAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await ctxFor("manage");
  const parsed = CampaignInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("invalid");
  const d = parsed.data;
  const tz = ctx.settings.timezone;
  return run(
    () =>
      db.insert(schema.crmCampaign).values({
        id: newId("cmp"),
        organizationId: ctx.orgId,
        name: d.name,
        channel: d.channel,
        specialty: d.specialty,
        utmCampaign: d.utmCampaign?.toLowerCase() ?? null,
        spend: String(d.spend ?? 0),
        startsOn: d.startsOn ? zonedToUtc(d.startsOn, tz) : null,
        endsOn: d.endsOn ? zonedToUtc(d.endsOn, tz) : null,
        createdByUserId: ctx.user.id,
      }),
    ["/crm/campaigns", "/crm"],
  );
}

export async function updateSpendAction(form: FormData): Promise<void> {
  const ctx = await ctxFor("manage");
  const parsed = z.object({ campaignId: id, spend: z.coerce.number().min(0).max(100_000_000) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return;
  await db
    .update(schema.crmCampaign)
    .set({ spend: String(parsed.data.spend) })
    .where(and(eq(schema.crmCampaign.id, parsed.data.campaignId), eq(schema.crmCampaign.organizationId, ctx.orgId)));
  revalidatePath("/crm/campaigns");
}

/* ============================================================= segments */

const bool = z.union([z.literal("on"), z.literal("1"), z.literal("true")]).optional().transform((v) => !!v);

const FilterInput = z.object({
  lastVisitMinDays: optInt(3650),
  lastVisitMaxDays: optInt(3650),
  serviceKeyword: z.string().trim().max(60).optional().transform((v) => v || undefined),
  specialty: z.string().trim().max(40).optional().transform((v) => v || undefined),
  source: z.string().trim().max(40).optional().transform((v) => v || undefined),
  gender: z.enum(["female", "male", ""]).optional().transform((v) => v || undefined),
  hasUnusedPackage: bool,
  noUpcoming: bool,
  neverVisited: bool,
  minNoShows: optInt(100),
  minSpend: optInt(100_000_000),
  birthdayWithinDays: optInt(60),
});

/** Strips empty values so saved filters stay readable. */
export async function filtersFromForm(form: FormData | Record<string, string | undefined>): Promise<SegmentFilters | null> {
  const obj = form instanceof FormData ? Object.fromEntries(form) : form;
  const parsed = FilterInput.safeParse(obj);
  if (!parsed.success) return null;
  return Object.fromEntries(Object.entries(parsed.data).filter(([, v]) => v !== undefined && v !== false)) as SegmentFilters;
}

export async function saveSegmentAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await ctxFor("manage");
  const name = z.string().trim().min(2).max(120).safeParse(form.get("name"));
  const filters = await filtersFromForm(form);
  if (!name.success || !filters) return fail("invalid");
  return run(
    () => db.insert(schema.crmSegment).values({ id: newId("seg"), organizationId: ctx.orgId, name: name.data, filters, createdByUserId: ctx.user.id }),
    ["/crm/segments"],
  );
}

export async function sendSegmentAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await ctxFor("manage");
  const parsed = z.object({ campaignName: z.string().trim().min(2).max(120), message: z.string().trim().min(5).max(1000), filters: z.string().max(2000) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("invalid");
  let raw: Record<string, string>;
  try {
    raw = Object.fromEntries(Object.entries(JSON.parse(parsed.data.filters) as Record<string, unknown>).map(([k, v]) => [k, String(v)]));
  } catch {
    return fail("invalid");
  }
  const filters = await filtersFromForm(raw);
  if (!filters) return fail("invalid");
  const campaignId = newId("cmp");
  let queued = 0;
  const res = await run(async () => {
    await db.insert(schema.crmCampaign).values({
      id: campaignId,
      organizationId: ctx.orgId,
      name: parsed.data.campaignName,
      channel: "whatsapp",
      message: parsed.data.message,
      createdByUserId: ctx.user.id,
      startsOn: new Date(),
    });
    const r = await sendToSegment(db, { organizationId: ctx.orgId, campaignId, filters, message: parsed.data.message, clinicName: ctx.clinicName, userId: ctx.user.id });
    queued = r.queued;
    if (queued === 0) throw new DomainError("empty_segment");
    await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "campaign.sent", entity: "crm_campaign", entityId: campaignId, data: { queued, filters } });
  }, ["/crm/segments", "/crm/campaigns"]);
  if (!res.ok) await db.delete(schema.crmCampaign).where(eq(schema.crmCampaign.id, campaignId));
  return res;
}
