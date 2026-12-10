import Link from "next/link";
import { BarChart3, FileText, HandCoins, PiggyBank, TrendingUp, AlertCircle, Percent } from "lucide-react";
import { db, financeReport } from "@keclinic/db";
import { AreaChart, BarList } from "@/components/ui/charts";
import { PageHeader, Section } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { getI18n } from "@/lib/i18n";
import { addDays, todayIn, zonedToUtc } from "@/lib/time";
import { cn } from "@/lib/utils";
import { requireFeature, requirePermission } from "@/server/tenant";

export const metadata = { title: "Reports" };

const RANGES = ["today", "week", "month", "last30", "year"] as const;
type Range = (typeof RANGES)[number];

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ r?: string }> }) {
  await requireFeature("reports");
  const [ctx, { m, locale }, sp] = await Promise.all([requirePermission("report", "read"), getI18n(), searchParams]);
  const r: Range = (RANGES as readonly string[]).includes(sp.r ?? "") ? (sp.r as Range) : "month";
  const tz = ctx.settings.timezone;
  const cur = ctx.settings.currency;
  const today = todayIn(tz);
  const fromDay =
    r === "today" ? today : r === "week" ? addDays(today, -6) : r === "last30" ? addDays(today, -29) : r === "year" ? `${today.slice(0, 4)}-01-01` : `${today.slice(0, 7)}-01`;
  const from = zonedToUtc(fromDay, tz);
  const to = zonedToUtc(addDays(today, 1), tz);
  const rep = await financeReport(db, ctx.orgId, from, to, tz);

  // fill every day of the range so the line has no gaps
  const byDay = new Map(rep.daily.map((d) => [d.day, d.total]));
  const days: { label: string; value: number }[] = [];
  const dayFmt = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  for (let d = fromDay; d <= today && days.length < 400; d = addDays(d, 1)) {
    days.push({ label: dayFmt.format(new Date(`${d}T12:00:00Z`)), value: byDay.get(d) ?? 0 });
  }
  const rp = m.reports;
  const cats = m.expenses.categories as Record<string, string>;

  return (
    <div className="space-y-6">
      <PageHeader title={rp.title} subtitle={rp.subtitle} icon={BarChart3}>
        <div className="inline-flex gap-1 rounded-xl bg-black/[0.04] p-1">
          {RANGES.map((x) => (
            <Link key={x} href={`?r=${x}`} className={cn(x === r ? "tab-on" : "tab")}>{rp.range[x]}</Link>
          ))}
        </div>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label={rp.billed} value={rep.billed} currency={cur} locale={locale} icon={FileText} hint={`${rep.invoices} ${rp.invoices}`} />
        <StatCard label={rp.collected} value={rep.collected} currency={cur} locale={locale} icon={TrendingUp} tone="good" beam />
        <StatCard label={rp.outstanding} value={rep.outstanding} currency={cur} locale={locale} icon={AlertCircle} tone="warn" href="/finance/invoices?s=unpaid" />
        <StatCard label={rp.expenses} value={rep.expenses} currency={cur} locale={locale} icon={HandCoins} tone="bad" />
        <StatCard label={rp.net} value={rep.net} currency={cur} locale={locale} icon={PiggyBank} tone="info" hint={rep.discounts > 0 ? <span className="inline-flex items-center gap-1"><Percent className="size-3" />{rp.discounts}: {new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-US", { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(rep.discounts)}</span> : undefined} />
      </div>

      <Section title={rp.daily}>
        <div className="p-4">
          <AreaChart data={days} currency={cur} locale={locale} label={rp.daily} />
        </div>
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title={rp.byService}>
          <div className="p-5"><BarList data={rep.byService.map((s) => ({ label: s.name, value: s.total, sub: `× ${s.qty}` }))} currency={cur} locale={locale} /></div>
        </Section>
        <Section title={rp.byProvider}>
          <div className="p-5"><BarList data={rep.byProvider.map((s) => ({ label: s.name === "-" ? rp.noProvider : s.name, value: s.total }))} currency={cur} locale={locale} /></div>
        </Section>
        <Section title={rp.bySource}>
          <div className="p-5"><BarList data={rep.bySource.map((s) => ({ label: s.source === "unknown" ? rp.unknownSource : s.source, value: s.total }))} currency={cur} locale={locale} /></div>
        </Section>
        <Section title={rp.byMethod}>
          <div className="p-5"><BarList data={rep.collections.map((s) => ({ label: m.money.methods[s.method], value: s.total }))} currency={cur} locale={locale} /></div>
        </Section>
        <Section title={rp.expensesByCategory} className="lg:col-span-2">
          <div className="p-5"><BarList data={rep.expensesByCategory.map((s) => ({ label: cats[s.category] ?? s.category, value: s.total }))} currency={cur} locale={locale} /></div>
        </Section>
      </div>
    </div>
  );
}
