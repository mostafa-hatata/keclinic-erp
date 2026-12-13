"use server";
import { and, eq, gte, sql } from "drizzle-orm";
import { db, schema, stockLevels } from "@keclinic/db";
import { aiDict } from "@/lib/dict-ai";
import { marketingDict } from "@/lib/dict-marketing";
import { getLocale } from "@/lib/i18n";
import { intlTag } from "@/lib/locale";
import { MARKETING_TOOLS } from "@/lib/marketing/tools";
import { can } from "@/lib/permissions";
import { formatPrice, PRICES } from "@/lib/pricing";
import { todayIn, weekStart } from "@/lib/time";
import { formatMoney } from "@/lib/utils";
import { lastFinishedWeek } from "@/server/ai-finance";
import { connectionsFor } from "@/server/integrations/connections";
import { type MarketingFeature, OPTIONAL_MODULES } from "@/server/plans";
import { requireClinic } from "@/server/tenant";

/**
 * What the assistant offers on its own, without being asked: things in the clinic's data worth a
 * look, and KeClinic services the clinic doesn't use yet (with their real price). Plain SQL, no AI
 * cost. Ids carry the week or month so a dismissed tip comes back later, not on every page.
 */
export type Tip = { id: string; kind: "insight" | "offer"; text: string; ask?: string; href?: string };

export async function assistantTips(): Promise<Tip[]> {
  const ctx = await requireClinic();
  const locale = await getLocale();
  const t = aiDict[locale].tips;
  const r = ctx.role;
  const f = ctx.features;
  const tz = ctx.settings.timezone;
  const today = todayIn(tz);
  const week = weekStart(today);
  const month = today.slice(0, 7);
  const nf = (n: number) => new Intl.NumberFormat(intlTag(locale)).format(n);
  const pct = (n: number) => new Intl.NumberFormat(intlTag(locale), { style: "percent" }).format(n);
  const money = (n: number) => formatMoney(n, ctx.settings.currency, locale);
  const price = (n: number) => formatPrice(n, ctx.settings.country, locale);
  const aiOn = f.has("ai_assistant");
  const tips: Tip[] = [];
  const insight = (id: string, text: string, ask: string, href: string) => tips.push({ id: `${id}:${week}`, kind: "insight", text, ...(aiOn ? { ask } : { href }) });

  const moneyRole = can(r, "billing", "read") || can(r, "report", "read");
  const monthStart = new Date(`${month}-01T00:00:00Z`);
  const [unpaid, visits, lapsed, stock, report, kechatConn] = await Promise.all([
    can(r, "billing", "read")
      ? db
          .select({ n: sql<number>`count(*)::int`, due: sql<string>`coalesce(sum(${schema.invoice.total} - ${schema.invoice.paid}), 0)` })
          .from(schema.invoice)
          .where(and(eq(schema.invoice.organizationId, ctx.orgId), sql`${schema.invoice.status} in ('issued','partial')`))
      : Promise.resolve([]),
    can(r, "appointment", "read_all")
      ? db
          .select({ done: sql<number>`count(*) filter (where ${schema.appointment.status} in ('completed','no_show'))::int`, missed: sql<number>`count(*) filter (where ${schema.appointment.status} = 'no_show')::int` })
          .from(schema.appointment)
          .where(and(eq(schema.appointment.organizationId, ctx.orgId), gte(schema.appointment.startsAt, monthStart)))
      : Promise.resolve([]),
    can(r, "patient", "read") && can(r, "appointment", "read_all")
      ? (db.execute(sql`
          select count(*)::int as n from (
            select a.patient_id from appointment a
            where a.organization_id = ${ctx.orgId} and a.status = 'completed'
            group by a.patient_id
            having max(a.starts_at) < now() - interval '90 days'
               and not exists (select 1 from appointment f where f.patient_id = a.patient_id and f.starts_at > now() and f.status in ('booked','confirmed'))
          ) x`) as unknown as Promise<{ n: number }[]>)
      : Promise.resolve([]),
    f.has("inventory") && can(r, "inventory", "read") ? stockLevels(db, ctx.orgId) : Promise.resolve([]),
    moneyRole && aiOn
      ? db
          .select({ id: schema.aiReport.id })
          .from(schema.aiReport)
          .where(and(eq(schema.aiReport.organizationId, ctx.orgId), eq(schema.aiReport.weekStart, lastFinishedWeek(tz).from)))
          .limit(1)
      : Promise.resolve([]),
    can(r, "settings", "update") ? connectionsFor(ctx.orgId, "kechat") : Promise.resolve([{}]),
  ]);

  const u = unpaid[0];
  if (u && u.n > 0) insight("unpaid", t.unpaid(nf(u.n), money(Number(u.due))), t.unpaidAsk, "/finance/invoices");
  const v = visits[0];
  if (v && v.done >= 10 && v.missed / v.done >= 0.1) insight("noshows", t.noShows(pct(v.missed / v.done)), t.noShowsAsk, "/appointments");
  const l = lapsed[0];
  if (l && l.n > 0) insight("lapsed", t.lapsed(nf(l.n)), t.lapsedAsk, f.has("mkt_winback") ? "/marketing/winback" : "/patients");
  const low = stock.filter((s) => s.low).length;
  if (low > 0) insight("lowstock", t.lowStock(nf(low)), t.lowStockAsk, "/inventory");
  if (report.length) tips.push({ id: `report:${week}`, kind: "insight", text: t.report, href: "/assistant" });

  // Offers: only to people who can switch things on, at real prices.
  if (can(r, "settings", "update")) {
    const pr = PRICES[ctx.settings.country];
    const md = marketingDict[locale].tools;
    if (!kechatConn.length) tips.push({ id: `offer-kechat:${month}`, kind: "offer", text: t.kechat, href: "/integrations/kechat" });
    const order: MarketingFeature[] = ["mkt_reviews", ...(l && l.n > 0 ? (["mkt_winback"] as const) : []), "mkt_website", "mkt_occasions", "mkt_links"];
    for (const key of order) {
      const tool = MARKETING_TOOLS.find((x) => x.key === key);
      if (!tool || f.has(key)) continue;
      tips.push({ id: `offer-${key}:${month}`, kind: "offer", text: `${t.offer(md[key].name, price(pr.marketing[key]))}: ${md[key].pitch}`, href: "/marketing" });
    }
    if (ctx.planType === "flex") {
      for (const m of OPTIONAL_MODULES) if (!f.has(m)) tips.push({ id: `offer-${m}:${month}`, kind: "offer", text: t.module(t.modules[m] ?? m, price(pr.modules[m] ?? 0)), href: "/billing" });
    }
  }
  return tips.slice(0, 8);
}
