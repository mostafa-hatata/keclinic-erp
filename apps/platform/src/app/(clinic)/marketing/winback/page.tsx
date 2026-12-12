import Link from "next/link";
import { sql } from "drizzle-orm";
import { RotateCcw } from "lucide-react";
import { db } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { StatCard } from "@/components/ui/stat-card";
import { PageHeader, Section } from "@/components/ui/page-header";
import { marketingDict } from "@/lib/dict-marketing";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { cn, formatDate, formatMoney } from "@/lib/utils";
import { saveMessageTemplate } from "@/server/actions/marketing";
import { connectionsFor } from "@/server/integrations/connections";
import { getMarketingSettings, requireTool } from "@/server/marketing";
import { QueueAll, WaButton } from "../_bits";

export const metadata = { title: "Win back" };

type Row = { id: string; name: string; phone: string; last: Date; service_ar: string | null; service_en: string | null; visits: number; spent: string; contacted: Date | null };

export default async function WinbackPage({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const [ctx, { locale }, sp] = await Promise.all([requireTool("mkt_winback"), getI18n(), searchParams]);
  const d = marketingDict[locale];
  const w = d.winback;
  const settings = await getMarketingSettings(ctx.orgId);
  const months = [3, 6, 12].includes(Number(sp.m)) ? Number(sp.m) : (settings.winbackMonths ?? 6);
  const org = ctx.orgId;
  const [rows, [stats], kechat] = await Promise.all([
    db.execute(sql`
      with last as (
        select a.patient_id, max(a.starts_at) as last, count(*)::int as visits
        from appointment a where a.organization_id = ${org} and a.status = 'completed' group by a.patient_id
      )
      select p.id, p.full_name as name, p.phone, l.last, l.visits,
        (select s.name_ar from appointment a2 left join service s on s.id = a2.service_id where a2.patient_id = p.id and a2.status = 'completed' order by a2.starts_at desc limit 1) as service_ar,
        (select s.name_en from appointment a2 left join service s on s.id = a2.service_id where a2.patient_id = p.id and a2.status = 'completed' order by a2.starts_at desc limit 1) as service_en,
        coalesce((select sum(i.paid) from invoice i where i.patient_id = p.id and i.status <> 'void'), 0)::numeric as spent,
        (select max(o.created_at) from mkt_outreach o where o.patient_id = p.id and o.kind = 'winback') as contacted
      from last l join patient p on p.id = l.patient_id
      where l.last < now() - make_interval(months => ${months})
        and not exists (select 1 from appointment f where f.patient_id = p.id and f.starts_at > now() and f.status in ('booked','confirmed'))
      order by spent desc, l.last desc
      limit 200
    `),
    db.execute(sql`
      select
        (select count(distinct o.patient_id)::int from mkt_outreach o where o.organization_id = ${org} and o.kind = 'winback' and o.created_at > now() - interval '90 days') as contacted,
        (select count(distinct o.patient_id)::int from mkt_outreach o
          where o.organization_id = ${org} and o.kind = 'winback' and o.created_at > now() - interval '90 days'
          and exists (select 1 from appointment a where a.patient_id = o.patient_id and a.created_at > o.created_at and a.status <> 'cancelled')) as returned
    `),
    connectionsFor(ctx.orgId, "kechat"),
  ]);
  const list = rows as unknown as Row[];
  const st = stats as unknown as { contacted: number; returned: number } | undefined;
  const manage = can(ctx.role, "crm", "manage");
  const tz = ctx.settings.timezone;
  const nf = new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en");

  return (
    <div className="space-y-6">
      <PageHeader title={w.title} subtitle={w.sub} icon={RotateCcw}>
        <div className="flex gap-1 rounded-xl border border-line p-1">
          {[3, 6, 12].map((m) => (
            <Link key={m} href={`?m=${m}`} className={cn("rounded-lg px-3 py-1.5 text-sm", m === months ? "bg-brand-600 text-white" : "text-muted hover:bg-brand-50")}>
              {w.months(nf.format(m))}
            </Link>
          ))}
        </div>
      </PageHeader>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={`${w.lapsed} (${w.since} ${w.months(nf.format(months))})`} value={list.length} locale={locale} icon={RotateCcw} tone="warn" />
        <StatCard label={w.contacted} value={st?.contacted ?? 0} locale={locale} icon={RotateCcw} />
        <StatCard label={w.returned} value={st?.returned ?? 0} locale={locale} icon={RotateCcw} tone="good" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Section action={manage && kechat.length > 0 ? <QueueAll kind="winback" ids={list.filter((r) => !r.contacted).map((r) => r.id)} d={d} /> : undefined}>
          {list.length === 0 ? (
            <p className="p-6 text-sm text-muted">{w.empty}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr><th>{d.common.name}</th><th>{w.lastVisit}</th><th>{w.lastService}</th><th>{w.visits}</th><th>{w.spent}</th><th /></tr></thead>
                <tbody>
                  {list.map((r) => (
                    <tr key={r.id}>
                      <td><Link href={`/patients/${r.id}`} className="font-medium hover:underline">{r.name}</Link><p className="text-xs text-muted" dir="ltr">{r.phone}</p></td>
                      <td className="text-sm">{formatDate(new Date(r.last), tz, locale)}</td>
                      <td className="text-sm text-muted">{(locale === "ar" ? r.service_ar : r.service_en) ?? "—"}</td>
                      <td className="tabular-nums">{nf.format(r.visits)}</td>
                      <td className="tabular-nums">{formatMoney(r.spent, ctx.settings.currency, locale)}</td>
                      <td className="text-end">{manage && <WaButton kind="winback" patientId={r.id} label={d.common.whatsapp} sent={r.contacted ? `✓ ${w.contactedOn} ${formatDate(new Date(r.contacted), tz, locale)}` : null} />}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
        {manage && (
          <section className="card h-fit p-5">
            <h2 className="mb-4 font-semibold">{w.message}</h2>
            <ActionForm action={saveMessageTemplate} submitLabel={d.common.save} pendingLabel="…" errors={d.errors} success={d.common.saved} className="grid gap-3">
              <input type="hidden" name="which" value="winbackMessage" />
              <input type="hidden" name="months" value={months} />
              <textarea name="message" rows={5} maxLength={600} className="input" defaultValue={settings.winbackMessage ?? w.defaultMsg} />
              <p className="text-xs text-muted">{d.common.vars}</p>
            </ActionForm>
          </section>
        )}
      </div>
    </div>
  );
}
