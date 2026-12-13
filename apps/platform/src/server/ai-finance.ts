import "server-only";
import { and, eq, gte, lt, sql } from "drizzle-orm";
import { db, financeReport, schema, stockLevels } from "@keclinic/db";
import { addDays, todayIn, weekStart, zonedToUtc } from "@/lib/time";

/**
 * The numbers behind the AI financial manager and the assistant's money questions.
 * Everything here is plain SQL: the AI only writes words around these figures.
 */

const r2 = (n: number) => Math.round(n * 100) / 100;

/** The last finished Saturday-to-Friday week in the clinic's zone. */
export function lastFinishedWeek(timeZone: string, now = new Date()) {
  const from = addDays(weekStart(todayIn(timeZone, now)), -7);
  return { from, to: addDays(from, 6) };
}

/** UTC bounds for inclusive local dates. */
export function rangeOf(from: string, to: string, timeZone: string) {
  return { start: zonedToUtc(from, timeZone), end: zonedToUtc(addDays(to, 1), timeZone) };
}

/** Revenue, consumables cost and profit per service sold in the period. */
export async function serviceProfit(orgId: string, start: Date, end: Date, limit = 15) {
  const unitCost = db
    .select({
      serviceId: schema.serviceConsumable.serviceId,
      cost: sql<string>`sum(${schema.serviceConsumable.quantity} * ${schema.product.costPrice})`.as("cost"),
    })
    .from(schema.serviceConsumable)
    .innerJoin(schema.product, eq(schema.product.id, schema.serviceConsumable.productId))
    .where(eq(schema.serviceConsumable.organizationId, orgId))
    .groupBy(schema.serviceConsumable.serviceId)
    .as("unit_cost");
  const rows = await db
    .select({
      name: sql<string>`max(${schema.invoiceItem.description})`,
      qty: sql<string>`sum(${schema.invoiceItem.quantity})`,
      revenue: sql<string>`sum(${schema.invoiceItem.total})`,
      cost: sql<string>`sum(${schema.invoiceItem.quantity} * coalesce(${unitCost.cost}, 0))`,
    })
    .from(schema.invoiceItem)
    .innerJoin(schema.invoice, eq(schema.invoice.id, schema.invoiceItem.invoiceId))
    .leftJoin(unitCost, eq(unitCost.serviceId, schema.invoiceItem.refId))
    .where(
      and(
        eq(schema.invoice.organizationId, orgId),
        gte(schema.invoice.issuedAt, start),
        lt(schema.invoice.issuedAt, end),
        sql`${schema.invoice.status} <> 'void'`,
        eq(schema.invoiceItem.kind, "service"),
      ),
    )
    .groupBy(sql`coalesce(${schema.invoiceItem.refId}, ${schema.invoiceItem.description})`)
    .orderBy(sql`sum(${schema.invoiceItem.total}) - sum(${schema.invoiceItem.quantity} * coalesce(${unitCost.cost}, 0)) desc`)
    .limit(limit);
  return rows.map((x) => {
    const revenue = Number(x.revenue);
    const cost = r2(Number(x.cost));
    return { service: x.name, sold: Number(x.qty), revenue, consumablesCost: cost, profit: r2(revenue - cost), marginPct: revenue > 0 ? Math.round(((revenue - cost) / revenue) * 100) : 0 };
  });
}

/** Visits by status in the period; `providerUserId` limits it to one doctor. */
export async function visitCounts(orgId: string, start: Date, end: Date, providerUserId?: string) {
  const rows = await db
    .select({ status: schema.appointment.status, n: sql<number>`count(*)::int` })
    .from(schema.appointment)
    .where(
      and(
        eq(schema.appointment.organizationId, orgId),
        gte(schema.appointment.startsAt, start),
        lt(schema.appointment.startsAt, end),
        providerUserId ? eq(schema.appointment.providerUserId, providerUserId) : undefined,
      ),
    )
    .groupBy(schema.appointment.status);
  const by = Object.fromEntries(rows.map((x) => [x.status, x.n])) as Record<string, number>;
  const total = rows.reduce((s, x) => s + x.n, 0);
  const past = (by.completed ?? 0) + (by.no_show ?? 0);
  return { booked: total, completed: by.completed ?? 0, noShow: by.no_show ?? 0, cancelled: by.cancelled ?? 0, noShowRatePct: past ? Math.round(((by.no_show ?? 0) / past) * 100) : 0, byStatus: by };
}

export async function newPatientCount(orgId: string, start: Date, end: Date) {
  const [x] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.patient)
    .where(and(eq(schema.patient.organizationId, orgId), gte(schema.patient.createdAt, start), lt(schema.patient.createdAt, end)));
  return x?.n ?? 0;
}

async function weekBlock(orgId: string, from: string, to: string, timeZone: string) {
  const { start, end } = rangeOf(from, to, timeZone);
  const [fin, visits, newPatients] = await Promise.all([financeReport(db, orgId, start, end, timeZone), visitCounts(orgId, start, end), newPatientCount(orgId, start, end)]);
  return { fin, visits, newPatients, start, end };
}

/** Everything the weekly report needs for the week starting `from` (a Saturday), with the week before for comparison. */
export async function weekMetrics(orgId: string, from: string, timeZone: string) {
  const to = addDays(from, 6);
  const [cur, prev, unpaid, stock] = await Promise.all([
    weekBlock(orgId, from, to, timeZone),
    weekBlock(orgId, addDays(from, -7), addDays(from, -1), timeZone),
    db
      .select({ n: sql<number>`count(*)::int`, due: sql<string>`coalesce(sum(${schema.invoice.total} - ${schema.invoice.paid}), 0)` })
      .from(schema.invoice)
      .where(and(eq(schema.invoice.organizationId, orgId), sql`${schema.invoice.status} in ('issued','partial')`)),
    stockLevels(db, orgId),
  ]);
  const services = await serviceProfit(orgId, cur.start, cur.end, 8);
  const money = (b: typeof cur) => ({ billed: b.fin.billed, collected: b.fin.collected, expenses: b.fin.expenses, net: b.fin.net, discounts: b.fin.discounts, invoices: b.fin.invoices });
  return {
    week: { from, to },
    thisWeek: { ...money(cur), visits: cur.visits.completed, booked: cur.visits.booked, noShows: cur.visits.noShow, cancelled: cur.visits.cancelled, noShowRatePct: cur.visits.noShowRatePct, newPatients: cur.newPatients },
    lastWeek: { ...money(prev), visits: prev.visits.completed, booked: prev.visits.booked, noShows: prev.visits.noShow, cancelled: prev.visits.cancelled, noShowRatePct: prev.visits.noShowRatePct, newPatients: prev.newPatients },
    servicesByProfit: services,
    byDoctor: cur.fin.byProvider.slice(0, 8),
    bySource: cur.fin.bySource.slice(0, 6),
    collectionsByMethod: cur.fin.collections,
    expensesByCategory: cur.fin.expensesByCategory,
    dailyCollections: cur.fin.daily,
    unpaidInvoices: { count: unpaid[0]?.n ?? 0, due: Number(unpaid[0]?.due ?? 0) },
    lowStockProducts: stock.filter((s) => s.low).map((s) => s.name).slice(0, 10),
  };
}
export type WeekMetrics = Awaited<ReturnType<typeof weekMetrics>>;
