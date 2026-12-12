import { sql } from "drizzle-orm";
import { TrendingUp, UserPlus } from "lucide-react";
import { db } from "@keclinic/db";
import { AreaChart, BarList } from "@/components/ui/charts";
import { StatCard } from "@/components/ui/stat-card";
import { PageHeader, Section } from "@/components/ui/page-header";
import { marketingDict } from "@/lib/dict-marketing";
import { getI18n } from "@/lib/i18n";
import { requireTool } from "@/server/marketing";
import { lastMonths, pct, rowsOf } from "../_analytics";

export const metadata = { title: "New patient analytics" };

export default async function AcquisitionPage() {
  const [ctx, { locale }] = await Promise.all([requireTool("mkt_acquisition"), getI18n()]);
  const d = marketingDict[locale];
  const a = d.acq;
  const org = ctx.orgId;
  const tz = ctx.settings.timezone;
  const since = sql`date_trunc('month', now() - interval '11 months')`;
  const [byMonth, bySource, [totals], firstSvc, leads] = await Promise.all([
    db.execute(sql`select to_char(created_at at time zone ${tz}, 'YYYY-MM') as m, count(*)::int as n from patient where organization_id = ${org} and created_at >= ${since} group by 1`),
    db.execute(sql`select coalesce(nullif(source, ''), '-') as s, count(*)::int as n from patient where organization_id = ${org} and created_at >= ${since} group by 1 order by 2 desc limit 10`),
    db.execute(sql`
      select count(*)::int as n,
        count(*) filter (where exists (select 1 from appointment a where a.patient_id = p.id and a.status = 'completed'))::int as visited,
        coalesce(sum((select sum(i.paid) from invoice i where i.patient_id = p.id and i.status <> 'void' and i.issued_at < p.created_at + interval '90 days')), 0)::float as rev
      from patient p where p.organization_id = ${org} and p.created_at >= ${since}
    `),
    db.execute(sql`
      select coalesce(${locale === "ar" ? sql`s.name_ar` : sql`s.name_en`}, '-') as name, count(*)::int as n from (
        select distinct on (a.patient_id) a.patient_id, a.service_id from appointment a
        join patient p on p.id = a.patient_id
        where a.organization_id = ${org} and p.created_at >= ${since} and a.status <> 'cancelled'
        order by a.patient_id, a.starts_at
      ) f left join service s on s.id = f.service_id group by 1 order by 2 desc limit 8
    `),
    db.execute(sql`select source as s, count(*)::int as n, count(*) filter (where stage = 'converted')::int as won from crm_lead where organization_id = ${org} and created_at >= ${since} group by 1 order by 2 desc limit 10`),
  ]);
  const months = lastMonths(12, locale);
  const bm = new Map(rowsOf<{ m: string; n: number }>(byMonth).map((r) => [r.m, r.n]));
  const t = (totals ?? { n: 0, visited: 0, rev: 0 }) as { n: number; visited: number; rev: number };
  const name = (s: string) => (s === "-" ? a.unknown : (a.sourceNames[s] ?? s));
  const cur = ctx.settings.currency;

  return (
    <div className="space-y-6">
      <PageHeader title={a.title} subtitle={`${a.sub} · ${d.common.last12m}`} icon={TrendingUp} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={a.newPatients} value={t.n} locale={locale} icon={UserPlus} beam />
        <StatCard label={`${a.firstVisit} %`} value={pct(t.visited, t.n)} locale={locale} icon={UserPlus} tone="good" />
        <StatCard label={a.revenue90} value={Math.round(t.rev)} currency={cur} locale={locale} icon={TrendingUp} tone="info" />
        <StatCard label={a.perPatient} value={t.n ? Math.round(t.rev / t.n) : 0} currency={cur} locale={locale} icon={TrendingUp} tone="warn" />
      </div>
      <Section title={a.perMonth}>
        <div className="p-4"><AreaChart data={months.map((m) => ({ label: m.label, value: bm.get(m.key) ?? 0 }))} locale={locale} label={a.perMonth} /></div>
      </Section>
      <div className="grid gap-6 lg:grid-cols-3">
        <Section title={a.sources}>
          <div className="p-5"><BarList data={rowsOf<{ s: string; n: number }>(bySource).map((r) => ({ label: name(r.s), value: r.n }))} locale={locale} empty={d.common.none} /></div>
        </Section>
        <Section title={a.topServices}>
          <div className="p-5"><BarList data={rowsOf<{ name: string; n: number }>(firstSvc).map((r) => ({ label: r.name === "-" ? a.unknown : r.name, value: r.n }))} locale={locale} empty={d.common.none} /></div>
        </Section>
        <Section title={a.leads}>
          <div className="p-5"><BarList data={rowsOf<{ s: string; n: number; won: number }>(leads).map((r) => ({ label: name(r.s), value: r.n, sub: `✓ ${r.won}` }))} locale={locale} empty={d.common.none} /></div>
        </Section>
      </div>
    </div>
  );
}
