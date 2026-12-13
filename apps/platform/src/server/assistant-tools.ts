import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import { and, desc, eq, gte, ilike, isNull, lt, or, sql } from "drizzle-orm";
import { db, financeReport, schema, stockLevels } from "@keclinic/db";
import { z } from "zod";
import { can } from "@/lib/permissions";
import { isDateString, todayIn } from "@/lib/time";
import { newPatientCount, rangeOf, serviceProfit, visitCounts, weekMetrics, lastFinishedWeek } from "./ai-finance";
import type { ClinicContext } from "./tenant";

/**
 * Read-only tools the assistant can call. Each one checks the asker's role before it runs, and
 * the list given to the model only holds the tools this person may use. Patients come back as
 * ids only (no names, phones or notes): the app swaps ids for names when it shows the answer.
 */

const day = z.string().refine(isDateString, "date must be YYYY-MM-DD");
const Range = z.object({ from: day, to: day }).refine((r) => r.from <= r.to, "from must be before to");
const MAX_DAYS = 400;

function range(ctx: ClinicContext, input: unknown) {
  const r = Range.parse(input);
  const days = (Date.parse(r.to) - Date.parse(r.from)) / 86_400_000;
  if (days > MAX_DAYS) throw new Error(`range too long (max ${MAX_DAYS} days)`);
  return { ...r, ...rangeOf(r.from, r.to, ctx.settings.timezone) };
}

const rangeSchema = (extra: Record<string, unknown> = {}, required: string[] = []) => ({
  type: "object" as const,
  properties: {
    from: { type: "string", description: "First day, YYYY-MM-DD (clinic time)" },
    to: { type: "string", description: "Last day, YYYY-MM-DD, inclusive" },
    ...extra,
  },
  required: ["from", "to", ...required],
  additionalProperties: false,
});

const canMoney = (ctx: ClinicContext) => can(ctx.role, "billing", "read") || can(ctx.role, "report", "read");
const canAllVisits = (ctx: ClinicContext) => can(ctx.role, "appointment", "read_all");

type Tool = {
  def: Anthropic.Tool;
  allowed: (ctx: ClinicContext) => boolean;
  run: (ctx: ClinicContext, input: unknown) => Promise<unknown>;
};

const TOOLS: Tool[] = [
  {
    def: {
      name: "money_summary",
      description:
        "Money for a period: billed (invoiced), collected (payments received), expenses, net (collected - expenses), discounts, unpaid amount of those invoices, collections by payment method, expenses by category, top services by revenue, revenue by doctor, revenue by patient source, and collections per day.",
      input_schema: rangeSchema(),
    },
    allowed: canMoney,
    async run(ctx, input) {
      const r = range(ctx, input);
      const f = await financeReport(db, ctx.orgId, r.start, r.end, ctx.settings.timezone);
      return { period: { from: r.from, to: r.to }, currency: ctx.settings.currency, ...f, daily: f.daily.length > 62 ? undefined : f.daily };
    },
  },
  {
    def: {
      name: "service_profit",
      description: "For each service sold in the period: how many, revenue, cost of the consumables it uses (from inventory), profit and margin %. Sorted by profit, best first. Use for 'most profitable services'.",
      input_schema: rangeSchema(),
    },
    allowed: canMoney,
    async run(ctx, input) {
      const r = range(ctx, input);
      return { period: { from: r.from, to: r.to }, currency: ctx.settings.currency, services: await serviceProfit(ctx.orgId, r.start, r.end, 25) };
    },
  },
  {
    def: {
      name: "weekly_numbers",
      description: "The full weekly numbers (this finished week vs the week before): money, visits, no-shows, new patients, services by profit, doctors, sources, unpaid invoices, low stock. Weeks run Saturday to Friday. Leave week_start empty for the last finished week.",
      input_schema: {
        type: "object",
        properties: { week_start: { type: "string", description: "A Saturday, YYYY-MM-DD. Empty for last week." } },
        required: [],
        additionalProperties: false,
      },
    },
    allowed: canMoney,
    async run(ctx, input) {
      const ws = z.object({ week_start: day.optional().or(z.literal("")) }).parse(input).week_start;
      return { currency: ctx.settings.currency, ...(await weekMetrics(ctx.orgId, ws || lastFinishedWeek(ctx.settings.timezone).from, ctx.settings.timezone)) };
    },
  },
  {
    def: {
      name: "visits",
      description: "Appointments in a period, counted by status (booked, confirmed, arrived, completed, cancelled, no_show) and grouped the way asked: by doctor, service, weekday, hour of day, booking source, or day.",
      input_schema: rangeSchema({ group_by: { type: "string", enum: ["status", "doctor", "service", "weekday", "hour", "source", "day"] } }, ["group_by"]),
    },
    allowed: (ctx) => can(ctx.role, "appointment", "read"),
    async run(ctx, input) {
      const r = range(ctx, input);
      const g = z.object({ group_by: z.enum(["status", "doctor", "service", "weekday", "hour", "source", "day"]) }).parse(input).group_by;
      const tz = ctx.settings.timezone;
      const a = schema.appointment;
      const key = {
        status: sql<string>`${a.status}::text`,
        doctor: sql<string>`coalesce(${schema.user.name}, '-')`,
        service: sql<string>`coalesce(${schema.service.nameEn}, '-')`,
        weekday: sql<string>`to_char(${a.startsAt} at time zone ${tz}, 'FMDay')`,
        hour: sql<string>`to_char(${a.startsAt} at time zone ${tz}, 'HH24')`,
        source: sql<string>`coalesce(nullif(${a.source}, ''), 'unknown')`,
        day: sql<string>`to_char(${a.startsAt} at time zone ${tz}, 'YYYY-MM-DD')`,
      }[g];
      const rows = await db
        .select({
          key,
          total: sql<number>`count(*)::int`,
          completed: sql<number>`count(*) filter (where ${a.status} = 'completed')::int`,
          noShow: sql<number>`count(*) filter (where ${a.status} = 'no_show')::int`,
          cancelled: sql<number>`count(*) filter (where ${a.status} = 'cancelled')::int`,
        })
        .from(a)
        .leftJoin(schema.user, eq(schema.user.id, a.providerUserId))
        .leftJoin(schema.service, eq(schema.service.id, a.serviceId))
        .where(and(eq(a.organizationId, ctx.orgId), gte(a.startsAt, r.start), lt(a.startsAt, r.end), canAllVisits(ctx) ? undefined : eq(a.providerUserId, ctx.user.id)))
        .groupBy(sql`1`)
        .orderBy(sql`count(*) desc`)
        .limit(60);
      return { period: { from: r.from, to: r.to }, onlyMine: !canAllVisits(ctx), groupBy: g, rows };
    },
  },
  {
    def: {
      name: "new_patients",
      description: "How many new patients were added in a period, and where they came from (source).",
      input_schema: rangeSchema(),
    },
    allowed: (ctx) => can(ctx.role, "patient", "read"),
    async run(ctx, input) {
      const r = range(ctx, input);
      const bySource = await db
        .select({ source: sql<string>`coalesce(nullif(${schema.patient.source}, ''), 'unknown')`, n: sql<number>`count(*)::int` })
        .from(schema.patient)
        .where(and(eq(schema.patient.organizationId, ctx.orgId), gte(schema.patient.createdAt, r.start), lt(schema.patient.createdAt, r.end)))
        .groupBy(sql`1`)
        .orderBy(sql`count(*) desc`);
      return { period: { from: r.from, to: r.to }, total: await newPatientCount(ctx.orgId, r.start, r.end), bySource };
    },
  },
  {
    def: {
      name: "find_patients",
      description: "Find patients by name or phone (the text the user typed). Returns ids, visit counts, last visit and next appointment. Write a found patient as [[id]] in the answer.",
      input_schema: { type: "object", properties: { query: { type: "string" } }, required: ["query"], additionalProperties: false },
    },
    allowed: (ctx) => can(ctx.role, "patient", "read"),
    async run(ctx, input) {
      const q = z.object({ query: z.string().trim().min(2).max(80) }).parse(input).query;
      const like = `%${q.replace(/[%_]/g, "")}%`;
      const p = schema.patient;
      const rows = await db
        .select({ id: p.id })
        .from(p)
        .where(and(eq(p.organizationId, ctx.orgId), or(ilike(p.fullName, like), ilike(p.phone, like))))
        .limit(8);
      return { patients: await Promise.all(rows.map((x) => patientFacts(ctx, x.id))) };
    },
  },
  {
    def: {
      name: "patient_details",
      description: "One patient by id: age, gender, source, tags, visits (last 10), next appointment, unpaid balance, and (for clinical staff) allergies and recent medical entries.",
      input_schema: { type: "object", properties: { patient_id: { type: "string" } }, required: ["patient_id"], additionalProperties: false },
    },
    allowed: (ctx) => can(ctx.role, "patient", "read"),
    async run(ctx, input) {
      const id = z.object({ patient_id: z.string().min(1).max(64) }).parse(input).patient_id;
      return patientFacts(ctx, id, true);
    },
  },
  {
    def: {
      name: "lapsed_patients",
      description: "Patients whose last completed visit was more than N days ago and who have no upcoming appointment: people to call back. Sorted by how much they spent.",
      input_schema: {
        type: "object",
        properties: { days: { type: "integer", description: "Days since last visit, e.g. 90" }, limit: { type: "integer", description: "Max patients, up to 30" } },
        required: ["days"],
        additionalProperties: false,
      },
    },
    allowed: (ctx) => can(ctx.role, "patient", "read") && canAllVisits(ctx),
    async run(ctx, input) {
      const { days, limit } = z.object({ days: z.number().int().min(7).max(3650), limit: z.number().int().min(1).max(30).optional() }).parse(input);
      const cutoff = new Date(Date.now() - days * 86_400_000).toISOString();
      const rows = (await db.execute(sql`
        select a.patient_id as id,
               to_char(max(a.starts_at) at time zone ${ctx.settings.timezone}, 'YYYY-MM-DD') as "lastVisit",
               count(*)::int as visits,
               coalesce((select sum(i.paid) from invoice i where i.patient_id = a.patient_id and i.status <> 'void'), 0) as spent
        from appointment a
        where a.organization_id = ${ctx.orgId} and a.status = 'completed'
        group by a.patient_id
        having max(a.starts_at) < ${cutoff}::timestamptz
           and not exists (select 1 from appointment f where f.patient_id = a.patient_id and f.starts_at > now() and f.status in ('booked','confirmed'))
        order by spent desc
        limit ${limit ?? 15}
      `)) as unknown as { id: string; lastVisit: string; visits: number; spent: string }[];
      return { days, patients: rows.map((x) => ({ ...x, spent: Number(x.spent) })) };
    },
  },
  {
    def: {
      name: "unpaid_invoices",
      description: "Invoices not fully paid, biggest amount due first, with the patient id, invoice number, date and amount due. Also the total due.",
      input_schema: { type: "object", properties: { limit: { type: "integer", description: "Max rows, up to 30" } }, required: [], additionalProperties: false },
    },
    allowed: (ctx) => can(ctx.role, "billing", "read"),
    async run(ctx, input) {
      const { limit } = z.object({ limit: z.number().int().min(1).max(30).optional() }).parse(input);
      const i = schema.invoice;
      const open = and(eq(i.organizationId, ctx.orgId), sql`${i.status} in ('issued','partial')`);
      const [rows, [tot]] = await Promise.all([
        db
          .select({ patientId: i.patientId, number: i.number, issued: sql<string>`to_char(${i.issuedAt} at time zone ${ctx.settings.timezone}, 'YYYY-MM-DD')`, due: sql<string>`${i.total} - ${i.paid}` })
          .from(i)
          .where(open)
          .orderBy(desc(sql`${i.total} - ${i.paid}`))
          .limit(limit ?? 10),
        db.select({ n: sql<number>`count(*)::int`, due: sql<string>`coalesce(sum(${i.total} - ${i.paid}), 0)` }).from(i).where(open),
      ]);
      return { currency: ctx.settings.currency, count: tot?.n ?? 0, totalDue: Number(tot?.due ?? 0), invoices: rows.map((x) => ({ ...x, due: Number(x.due) })) };
    },
  },
  {
    def: {
      name: "stock",
      description: "Products in stock: quantity on hand, reorder level, whether it is low, stock value and the nearest expiry date.",
      input_schema: { type: "object", properties: { only_low: { type: "boolean" } }, required: [], additionalProperties: false },
    },
    allowed: (ctx) => ctx.features.has("inventory") && can(ctx.role, "inventory", "read"),
    async run(ctx, input) {
      const { only_low } = z.object({ only_low: z.boolean().optional() }).parse(input);
      const all = await stockLevels(db, ctx.orgId);
      const rows = (only_low ? all.filter((s) => s.low) : all).slice(0, 60);
      return { products: rows.map((s) => ({ name: s.name, unit: s.unit, onHand: s.onHand, reorderLevel: s.reorderLevel, low: s.low, value: s.value, nextExpiry: s.nextExpiry })) };
    },
  },
  {
    def: {
      name: "services_and_team",
      description: "The clinic's active services (name, price, duration) and team members (name, role).",
      input_schema: { type: "object", properties: {}, required: [], additionalProperties: false },
    },
    allowed: () => true,
    async run(ctx) {
      const [services, team] = await Promise.all([
        db
          .select({ name: schema.service.nameEn, nameAr: schema.service.nameAr, price: schema.service.price, minutes: schema.service.durationMinutes, sessions: schema.service.sessions })
          .from(schema.service)
          .where(and(eq(schema.service.organizationId, ctx.orgId), eq(schema.service.active, true)))
          .limit(120),
        db
          .select({ name: schema.user.name, role: schema.member.role })
          .from(schema.member)
          .innerJoin(schema.user, eq(schema.user.id, schema.member.userId))
          .where(eq(schema.member.organizationId, ctx.orgId)),
      ]);
      return { currency: ctx.settings.currency, services: services.map((s) => ({ ...s, price: Number(s.price) })), team };
    },
  },
];

/** Facts about one patient, without identity data. */
async function patientFacts(ctx: ClinicContext, patientId: string, detailed = false) {
  const p = schema.patient;
  const [row] = await db
    .select({ id: p.id, gender: p.gender, birthDate: p.birthDate, source: p.source, tags: p.tags, createdAt: p.createdAt })
    .from(p)
    .where(and(eq(p.id, patientId), eq(p.organizationId, ctx.orgId)))
    .limit(1);
  if (!row) throw new Error("patient not found");
  const tz = ctx.settings.timezone;
  const a = schema.appointment;
  const mine = canAllVisits(ctx) ? undefined : eq(a.providerUserId, ctx.user.id);
  const today = todayIn(tz);
  const [visits, [next], [bal]] = await Promise.all([
    db
      .select({ date: sql<string>`to_char(${a.startsAt} at time zone ${tz}, 'YYYY-MM-DD')`, status: a.status, service: schema.service.nameEn })
      .from(a)
      .leftJoin(schema.service, eq(schema.service.id, a.serviceId))
      .where(and(eq(a.patientId, row.id), eq(a.organizationId, ctx.orgId), lt(a.startsAt, new Date()), mine))
      .orderBy(desc(a.startsAt))
      .limit(detailed ? 10 : 3),
    db
      .select({ date: sql<string>`to_char(${a.startsAt} at time zone ${tz}, 'YYYY-MM-DD HH24:MI')`, service: schema.service.nameEn })
      .from(a)
      .leftJoin(schema.service, eq(schema.service.id, a.serviceId))
      .where(and(eq(a.patientId, row.id), eq(a.organizationId, ctx.orgId), gte(a.startsAt, new Date()), sql`${a.status} in ('booked','confirmed')`, mine))
      .orderBy(a.startsAt)
      .limit(1),
    can(ctx.role, "billing", "read")
      ? db
          .select({ due: sql<string>`coalesce(sum(${schema.invoice.total} - ${schema.invoice.paid}) filter (where ${schema.invoice.status} in ('issued','partial')), 0)`, paid: sql<string>`coalesce(sum(${schema.invoice.paid}) filter (where ${schema.invoice.status} <> 'void'), 0)` })
          .from(schema.invoice)
          .where(and(eq(schema.invoice.patientId, row.id), eq(schema.invoice.organizationId, ctx.orgId)))
      : Promise.resolve([undefined]),
  ]);
  const age = row.birthDate ? Math.floor((Date.parse(today) - Date.parse(row.birthDate)) / (365.25 * 86_400_000)) : undefined;
  const facts: Record<string, unknown> = {
    id: row.id,
    age,
    gender: row.gender,
    source: row.source,
    tags: row.tags,
    patientSince: row.createdAt.toISOString().slice(0, 10),
    recentVisits: visits,
    nextAppointment: next ?? null,
    ...(bal ? { unpaid: Number(bal.due), totalPaid: Number(bal.paid) } : {}),
  };
  if (detailed && can(ctx.role, "medical", "read")) {
    const [[profile], entries] = await Promise.all([
      db.select({ allergies: schema.medicalProfile.allergies, conditions: schema.medicalProfile.conditions, medications: schema.medicalProfile.medications }).from(schema.medicalProfile).where(and(eq(schema.medicalProfile.patientId, row.id), eq(schema.medicalProfile.organizationId, ctx.orgId))).limit(1),
      db
        .select({ kind: schema.medicalEntry.kind, title: schema.medicalEntry.title, date: sql<string>`to_char(${schema.medicalEntry.occurredAt} at time zone ${tz}, 'YYYY-MM-DD')`, nextDue: schema.medicalEntry.nextDueOn })
        .from(schema.medicalEntry)
        .where(and(eq(schema.medicalEntry.patientId, row.id), eq(schema.medicalEntry.organizationId, ctx.orgId), isNull(schema.medicalEntry.voidedAt)))
        .orderBy(desc(schema.medicalEntry.occurredAt))
        .limit(12),
    ]);
    facts.medical = { ...(profile ?? {}), recentEntries: entries };
  }
  return facts;
}

/** The tools this person may use, ready for the model. */
export function toolsFor(ctx: ClinicContext) {
  const mine = TOOLS.filter((t) => t.allowed(ctx));
  return {
    defs: mine.map((t) => t.def),
    run: async (name: string, input: unknown) => {
      const t = mine.find((x) => x.def.name === name);
      if (!t) throw new Error(`unknown tool ${name}`);
      return t.run(ctx, input);
    },
  };
}

/** Which kinds of question this person can ask (for the suggestions under the chat). */
export function askScopes(ctx: ClinicContext) {
  return { money: canMoney(ctx), visits: can(ctx.role, "appointment", "read"), patients: can(ctx.role, "patient", "read"), stock: ctx.features.has("inventory") && can(ctx.role, "inventory", "read"), allVisits: canAllVisits(ctx) };
}

