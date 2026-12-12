import Link from "next/link";
import { sql } from "drizzle-orm";
import { Repeat, Wallet } from "lucide-react";
import { db } from "@keclinic/db";
import { BarList } from "@/components/ui/charts";
import { StatCard } from "@/components/ui/stat-card";
import { PageHeader, Section } from "@/components/ui/page-header";
import { marketingDict } from "@/lib/dict-marketing";
import { getI18n } from "@/lib/i18n";
import { formatMoney } from "@/lib/utils";
import { requireTool } from "@/server/marketing";
import { lastMonths, pct, rowsOf } from "../_analytics";

export const metadata = { title: "Retention" };

export default async function RetentionPage() {
  const [ctx, { locale }] = await Promise.all([requireTool("mkt_retention"), getI18n()]);
  const d = marketingDict[locale];
  const r = d.ret;
  const org = ctx.orgId;
  const tz = ctx.settings.timezone;
  const visits = sql`(select a.patient_id, a.starts_at from appointment a where a.organization_id = ${org} and a.status = 'completed')`;
  const [[base], [value], cohorts, split, top] = await Promise.all([
    db.execute(sql`
      with v as ${visits}, f as (select patient_id, min(starts_at) as first, count(*) as n from v group by 1)
      select count(*) filter (where first < now() - interval '90 days')::int as eligible,
        count(*) filter (where first < now() - interval '90 days' and n > 1)::int as returned,
        coalesce(avg(n), 0)::float as avg_visits,
        (select coalesce(avg(gap), 0)::float from (select extract(epoch from starts_at - lag(starts_at) over (partition by patient_id order by starts_at)) / 86400 as gap from v) g where gap is not null) as gap
      from f
    `),
    db.execute(sql`select coalesce(avg(t), 0)::float as ltv from (select sum(paid) as t from invoice where organization_id = ${org} and status <> 'void' group by patient_id having sum(paid) > 0) x`),
    db.execute(sql`
      with v as ${visits}, f as (select patient_id, min(starts_at) as first from v group by 1)
      select to_char(f.first at time zone ${tz}, 'YYYY-MM') as m, count(*)::int as size,
        count(*) filter (where exists (select 1 from v where v.patient_id = f.patient_id and v.starts_at > f.first and v.starts_at <= f.first + interval '30 days'))::int as d30,
        count(*) filter (where exists (select 1 from v where v.patient_id = f.patient_id and v.starts_at > f.first and v.starts_at <= f.first + interval '90 days'))::int as d90
      from f where f.first >= date_trunc('month', now() - interval '6 months') group by 1 order by 1
    `),
    db.execute(sql`
      with f as (select patient_id, min(starts_at) as first from appointment where organization_id = ${org} and status = 'completed' group by 1)
      select coalesce(sum(i.paid) filter (where f.first is null or i.issued_at < f.first + interval '30 days'), 0)::float as new_rev,
        coalesce(sum(i.paid) filter (where i.issued_at >= f.first + interval '30 days'), 0)::float as ret_rev
      from invoice i left join f on f.patient_id = i.patient_id
      where i.organization_id = ${org} and i.status <> 'void' and i.issued_at >= now() - interval '12 months'
    `),
    db.execute(sql`
      select p.id, p.full_name as name, sum(i.paid)::float as total, count(distinct i.id)::int as invoices
      from invoice i join patient p on p.id = i.patient_id
      where i.organization_id = ${org} and i.status <> 'void' group by p.id order by total desc limit 10
    `),
  ]);
  const b = (base ?? { eligible: 0, returned: 0, avg_visits: 0, gap: 0 }) as { eligible: number; returned: number; avg_visits: number; gap: number };
  const ltv = (value as { ltv: number } | undefined)?.ltv ?? 0;
  const cur = ctx.settings.currency;
  const s = (split[0] ?? { new_rev: 0, ret_rev: 0 }) as { new_rev: number; ret_rev: number };
  const labels = new Map(lastMonths(7, locale).map((m) => [m.key, m.label]));
  const nf = new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en");

  return (
    <div className="space-y-6">
      <PageHeader title={r.title} subtitle={r.sub} icon={Repeat} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={`${r.returnRate} %`} value={pct(b.returned, b.eligible)} locale={locale} icon={Repeat} hint={r.returnHint} beam />
        <StatCard label={r.ltv} value={Math.round(ltv)} currency={cur} locale={locale} icon={Wallet} tone="good" />
        <StatCard label={r.avgVisits} value={Math.round(b.avg_visits * 10) / 10} decimals={1} locale={locale} icon={Repeat} tone="info" />
        <StatCard label={r.gap} value={Math.round(b.gap)} locale={locale} icon={Repeat} tone="warn" hint={r.days(nf.format(Math.round(b.gap)))} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title={r.cohorts}>
          {cohorts.length === 0 ? (
            <p className="p-5 text-sm text-muted">{d.common.none}</p>
          ) : (
            <table className="data-table">
              <thead><tr><th>{r.cohort}</th><th>{r.size}</th><th>{r.in30}</th><th>{r.in90}</th></tr></thead>
              <tbody>
                {rowsOf<{ m: string; size: number; d30: number; d90: number }>(cohorts).map((c) => (
                  <tr key={c.m}>
                    <td className="font-medium">{labels.get(c.m) ?? c.m}</td>
                    <td className="tabular-nums">{nf.format(c.size)}</td>
                    {[c.d30, c.d90].map((v, i) => (
                      <td key={i}>
                        <span className="inline-block min-w-14 rounded-md px-2 py-0.5 text-center text-sm font-semibold tabular-nums" style={{ background: `color-mix(in srgb, var(--color-brand-500) ${Math.min(80, pct(v, c.size))}%, transparent)` }}>
                          {pct(v, c.size)}%
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Section>
        <Section title={`${r.split} · ${d.common.last12m}`}>
          <div className="p-5">
            <BarList data={[{ label: r.newRev, value: Math.round(s.new_rev) }, { label: r.returningRev, value: Math.round(s.ret_rev) }]} currency={cur} locale={locale} />
          </div>
        </Section>
      </div>
      <Section title={r.top}>
        {top.length === 0 ? (
          <p className="p-5 text-sm text-muted">{d.common.none}</p>
        ) : (
          <table className="data-table">
            <tbody>
              {rowsOf<{ id: string; name: string; total: number; invoices: number }>(top).map((p, i) => (
                <tr key={p.id}>
                  <td className="w-10 text-muted tabular-nums">{i + 1}</td>
                  <td><Link href={`/patients/${p.id}`} className="font-medium hover:underline">{p.name}</Link></td>
                  <td className="tabular-nums text-muted">{nf.format(p.invoices)}</td>
                  <td className="text-end font-semibold tabular-nums">{formatMoney(p.total, cur, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>
    </div>
  );
}
