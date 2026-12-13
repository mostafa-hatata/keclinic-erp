import { sql } from "drizzle-orm";
import { CalendarCheck, Eye, MousePointerClick, UserPlus } from "lucide-react";
import { db } from "@keclinic/db";
import { AreaChart, BarList } from "@/components/ui/charts";
import { StatCard } from "@/components/ui/stat-card";
import { PageHeader, Section } from "@/components/ui/page-header";
import { marketingDict } from "@/lib/dict-marketing";
import { getI18n } from "@/lib/i18n";
import { requireTool } from "@/server/marketing";
import { lastDays, pct, rowsOf } from "../_analytics";

export const metadata = { title: "Website analytics" };

export default async function TrafficPage() {
  const [ctx, { locale }] = await Promise.all([requireTool("mkt_traffic"), getI18n()]);
  const d = marketingDict[locale];
  const t = d.traffic;
  const org = ctx.orgId;
  const tz = ctx.settings.timezone;
  const since = sql`now() - interval '30 days'`;
  const [[tot], daily, sources, links] = await Promise.all([
    db.execute(sql`
      select
        count(*) filter (where kind = 'site_view')::int as views,
        count(*) filter (where kind = 'link_click')::int as clicks,
        count(*) filter (where kind in ('site_lead', 'form_submit'))::int as leads,
        (select count(*)::int from appointment a where a.organization_id = ${org} and a.source in ('online', 'directory') and a.created_at >= ${since}) as bookings
      from mkt_event where organization_id = ${org} and created_at >= ${since}
    `),
    db.execute(sql`select to_char(created_at at time zone ${tz}, 'YYYY-MM-DD') as day, count(*)::int as n from mkt_event where organization_id = ${org} and kind = 'site_view' and created_at >= ${since} group by 1`),
    db.execute(sql`select coalesce(source, '-') as s, count(*)::int as n from mkt_event where organization_id = ${org} and kind in ('site_view', 'link_click') and created_at >= ${since} group by 1 order by 2 desc limit 8`),
    db.execute(sql`select l.name, count(e.id)::int as n from mkt_link l left join mkt_event e on e.ref_id = l.id and e.kind = 'link_click' and e.created_at >= ${since} where l.organization_id = ${org} group by l.id, l.name order by 2 desc limit 8`),
  ]);
  const x = (tot ?? { views: 0, clicks: 0, leads: 0, bookings: 0 }) as { views: number; clicks: number; leads: number; bookings: number };
  const days = lastDays(30, locale);
  const dm = new Map(rowsOf<{ day: string; n: number }>(daily).map((r) => [r.day, r.n]));
  const channelName = (s: string) => (s === "-" ? t.direct : ((d.links.channels as Record<string, string>)[s] ?? d.acq.sourceNames[s] ?? s));
  const visits = x.views + x.clicks;

  return (
    <div className="space-y-6">
      <PageHeader title={t.title} subtitle={t.sub} icon={MousePointerClick} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={t.views} value={x.views} locale={locale} icon={Eye} beam />
        <StatCard label={t.clicks} value={x.clicks} locale={locale} icon={MousePointerClick} tone="info" />
        <StatCard label={t.leads} value={x.leads} locale={locale} icon={UserPlus} tone="good" hint={`${pct(x.leads, visits)}%`} />
        <StatCard label={t.bookings} value={x.bookings} locale={locale} icon={CalendarCheck} tone="warn" hint={`${pct(x.bookings, visits)}%`} />
      </div>
      <Section title={`${t.daily} · ${d.common.last30}`}>
        <div className="p-4"><AreaChart data={days.map((day) => ({ label: day.label, value: dm.get(day.key) ?? 0 }))} locale={locale} label={t.daily} /></div>
      </Section>
      <div className="grid gap-6 lg:grid-cols-3">
        <Section title={t.sources}>
          <div className="p-5"><BarList data={rowsOf<{ s: string; n: number }>(sources).map((r) => ({ label: channelName(r.s), value: r.n }))} locale={locale} empty={d.common.none} /></div>
        </Section>
        <Section title={t.topLinks}>
          <div className="p-5"><BarList data={rowsOf<{ name: string; n: number }>(links).map((r) => ({ label: r.name, value: r.n }))} locale={locale} empty={d.common.none} /></div>
        </Section>
        <Section title={t.funnel}>
          <div className="p-5">
            <BarList data={[{ label: t.views, value: visits }, { label: t.leads, value: x.leads }, { label: t.bookings, value: x.bookings }]} locale={locale} />
          </div>
        </Section>
      </div>
    </div>
  );
}
