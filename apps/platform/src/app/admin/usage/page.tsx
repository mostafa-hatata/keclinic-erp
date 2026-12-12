import Link from "next/link";
import { sql } from "drizzle-orm";
import { BarChart3, Bot, Globe, Plug, Sparkles } from "lucide-react";
import { db } from "@keclinic/db";
import { AreaChart } from "@/components/ui/charts";
import { PageHeader, Section } from "@/components/ui/page-header";
import { Bar, Kpi } from "@/components/admin/ui";
import { weekStart } from "@/lib/admin-metrics";
import { env } from "@/lib/env";
import { AI_USD_CAP } from "@/lib/pricing";
import { aiUsage, getAdminI18n, listClinics, platformCounts } from "@/server/admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Usage" };

/** Tables that prove a clinic uses a module (at least one row). */
const MODULE_TABLES: [string, string][] = [
  ["appointments", "appointment"],
  ["billing", "invoice"],
  ["packages", "patient_package"],
  ["inventory", "stock_movement"],
  ["crm", "crm_lead"],
  ["ai_assistant", "ai_summary"],
];

export default async function AdminUsage() {
  const [{ a, n, usd, locale, tag }, clinics, ai, counts] = await Promise.all([getAdminI18n(), listClinics(), aiUsage(), platformCounts()]);
  const u = a.usage;
  const [adoption] = (await db.execute(
    sql.raw(`select ${MODULE_TABLES.map(([k, t]) => `(select count(distinct organization_id)::int from ${t}) as ${k}`).join(", ")}`),
  )) as unknown as Record<string, number>[];
  const weeks = (await db.execute(sql`
    select date_trunc('week', starts_at) as w, count(*)::int as n from appointment
    where starts_at >= now() - interval '12 weeks' and starts_at < now() + interval '1 day' group by 1 order by 1
  `)) as unknown as { w: Date; n: number }[];
  const weekFmt = new Intl.DateTimeFormat(tag, { day: "numeric", month: "short" });
  const start = weekStart(new Date());
  const weekly = Array.from({ length: 12 }, (_, i) => {
    const w = new Date(start);
    w.setUTCDate(w.getUTCDate() - (11 - i) * 7);
    const hit = weeks.find((x) => Math.abs(new Date(x.w).getTime() - w.getTime()) < 3 * 86_400_000);
    return { label: weekFmt.format(w), value: hit?.n ?? 0 };
  });

  const aiRows = clinics
    .map((c) => ({ c, ...(ai.get(c.id) ?? { usd: 0, calls: 0 }) }))
    .filter((r) => r.usd > 0 || r.calls > 0)
    .sort((x, y) => y.usd - x.usd);
  const aiTotal = aiRows.reduce((s, r) => s + r.usd, 0);
  const calls = aiRows.reduce((s, r) => s + r.calls, 0);
  const booking = clinics.filter((c) => c.onlineBooking).length;
  const cap = env.aiUsdCapPerDoctor;

  return (
    <div className="space-y-6">
      <PageHeader title={u.title} subtitle={u.sub} icon={BarChart3} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label={u.aiMonth} value={usd(aiTotal)} hint={u.aiCap(cap !== undefined ? usd(cap) : `${usd(AI_USD_CAP.EG)} / ${usd(AI_USD_CAP.SA)}`)} icon={Bot} tone="warn" />
        <Kpi label={u.aiCalls} value={n(calls)} icon={Sparkles} />
        <Kpi label={u.integrations} value={n(counts.integrations)} icon={Plug} tone="info" />
        <Kpi label={u.booking} value={a.common.of(n(booking), n(clinics.length))} hint={`${u.portal}: ${n(counts.portal)}`} icon={Globe} tone="good" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Section title={u.apptsWeekly} className="lg:col-span-2">
          <div className="p-4"><AreaChart data={weekly} locale={locale} label={u.apptsWeekly} /></div>
        </Section>
        <Section title={u.adoption}>
          <div className="space-y-3 p-5">
            <p className="text-xs text-muted">{u.adoptionHint}</p>
            {MODULE_TABLES.map(([k]) => {
              const v = Number(adoption?.[k] ?? 0);
              return (
                <div key={k}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="font-medium">{a.features[k]}</span>
                    <span className="tabular-nums text-muted">{a.common.of(n(v), n(clinics.length))}</span>
                  </div>
                  <Bar value={v} max={clinics.length} />
                </div>
              );
            })}
          </div>
        </Section>
      </div>

      <Section title={u.aiByClinic}>
        {aiRows.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted">{u.noAi}</p>
        ) : (
          <table className="data-table">
            <thead><tr><th>{u.clinic}</th><th className="text-end">{u.calls}</th><th className="text-end">{u.cost}</th></tr></thead>
            <tbody>
              {aiRows.map((r) => (
                <tr key={r.c.id}>
                  <td><Link href={`/admin/clinics/${r.c.id}`} className="font-medium hover:text-brand-700 hover:underline">{r.c.name}</Link></td>
                  <td className="text-end tabular-nums">{n(r.calls)}</td>
                  <td className="text-end tabular-nums">{usd(r.usd)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>
    </div>
  );
}
