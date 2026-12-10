import { desc, eq, sql } from "drizzle-orm";
import { Megaphone } from "lucide-react";
import { CAMPAIGN_CHANNELS, db, leadRoi, patientSourceRevenue, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { Kpi } from "@/components/crm/bits";
import { BarList } from "@/components/ui/charts";
import { PageHeader, Section } from "@/components/ui/page-header";
import { formatDate, formatNumber } from "@/lib/utils";
import { createCampaignAction, updateSpendAction } from "@/server/actions/crm";
import { getCrm, specialtyName } from "@/server/crm";
import { RoiTable } from "../roi-table";

export const metadata = { title: "Campaigns" };

export default async function CampaignsPage() {
  const { ctx, c, t, locale, manage } = await getCrm();
  const cur = ctx.settings.currency;
  const tz = ctx.settings.timezone;
  const d90 = new Date(Date.now() - 90 * 86_400_000);
  const C = schema.crmCampaign;
  const [campaigns, roi, bySource, [outbox]] = await Promise.all([
    db
      .select({
        cmp: C,
        leads: sql<number>`(select count(*)::int from crm_lead l where l.campaign_id = ${C.id})`,
        messages: sql<number>`(select count(*)::int from crm_message x where x.campaign_id = ${C.id})`,
      })
      .from(C)
      .where(eq(C.organizationId, ctx.orgId))
      .orderBy(desc(C.createdAt))
      .limit(100),
    leadRoi(db, ctx.orgId, d90),
    patientSourceRevenue(db, ctx.orgId, d90),
    db
      .select({
        queued: sql<number>`count(*) filter (where status = 'queued')::int`,
        sent: sql<number>`count(*) filter (where status in ('sent','delivered'))::int`,
        failed: sql<number>`count(*) filter (where status = 'failed')::int`,
      })
      .from(schema.crmMessage)
      .where(eq(schema.crmMessage.organizationId, ctx.orgId)),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title={c.campaigns.title} subtitle={c.campaigns.subtitle} icon={Megaphone} />

      <Section title={c.overview.roi}>
        <RoiTable rows={roi} c={c} cur={cur} locale={locale} />
      </Section>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Section title={c.campaigns.title}>
            {campaigns.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-muted">{c.campaigns.empty}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead><tr><th>{c.campaigns.name}</th><th>{c.campaigns.channel}</th><th>{c.campaigns.leads}</th><th>{c.campaigns.sent}</th><th>{c.campaigns.spend}</th></tr></thead>
                  <tbody>
                    {campaigns.map(({ cmp, leads, messages }) => (
                      <tr key={cmp.id}>
                        <td>
                          <p className="font-medium">{cmp.name}</p>
                          <p className="text-xs text-muted">
                            {cmp.specialty ? specialtyName(cmp.specialty, locale) + " · " : ""}
                            {cmp.startsOn ? formatDate(cmp.startsOn, tz, locale) : formatDate(cmp.createdAt, tz, locale)}
                            {cmp.endsOn ? ` – ${formatDate(cmp.endsOn, tz, locale)}` : ""}
                            {cmp.utmCampaign && <span dir="ltr"> · utm: {cmp.utmCampaign}</span>}
                          </p>
                        </td>
                        <td>{c.sources[cmp.channel] ?? cmp.channel}</td>
                        <td className="tabular-nums">{formatNumber(leads, locale)}</td>
                        <td className="tabular-nums">{formatNumber(messages, locale)}</td>
                        <td>
                          {manage ? (
                            <form action={updateSpendAction} className="flex items-center gap-1">
                              <input type="hidden" name="campaignId" value={cmp.id} />
                              <input name="spend" type="number" min={0} step="1" defaultValue={Number(cmp.spend)} className="input h-8 w-28 py-0 text-xs" aria-label={c.campaigns.spend} />
                              <button className="btn-ghost px-2 py-1 text-xs">{t.common.save}</button>
                            </form>
                          ) : (
                            formatNumber(cmp.spend, locale)
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>

          <Section title={c.campaigns.bySource}>
            <div className="p-5">
              <BarList locale={locale} currency={cur} data={bySource.map((s) => ({ label: c.sources[s.source] ?? s.source, value: s.revenue, sub: `${formatNumber(s.patients, locale)} ${c.campaigns.patients}` }))} />
            </div>
          </Section>
        </div>

        <div className="space-y-6">
          {manage && (
            <section className="card h-fit p-5">
              <h2 className="mb-4 font-semibold">{c.campaigns.add}</h2>
              <ActionForm action={createCampaignAction} submitLabel={t.common.save} pendingLabel={t.common.loading} errors={c.errors} className="grid gap-3">
                <div><label className="label" htmlFor="name">{c.campaigns.name}</label><input id="name" name="name" className="input" required minLength={2} maxLength={120} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label" htmlFor="channel">{c.campaigns.channel}</label>
                    <select id="channel" name="channel" className="input" defaultValue="meta_ads">
                      {CAMPAIGN_CHANNELS.map((k) => <option key={k} value={k}>{c.sources[k] ?? k}</option>)}
                    </select>
                  </div>
                  <div><label className="label" htmlFor="spend">{c.campaigns.spend}</label><input id="spend" name="spend" type="number" min={0} step="1" className="input" /></div>
                </div>
                <div>
                  <label className="label" htmlFor="specialty">{c.campaigns.specialty}</label>
                  <select id="specialty" name="specialty" className="input" defaultValue="">
                    <option value="">—</option>
                    {ctx.settings.specialties.map((s) => <option key={s} value={s}>{specialtyName(s, locale)}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="utmCampaign">{c.campaigns.utm} <span className="text-muted">({t.common.optional})</span></label>
                  <input id="utmCampaign" name="utmCampaign" className="input" dir="ltr" maxLength={80} pattern="[A-Za-z0-9_\-.]+" />
                  <p className="mt-1 text-xs text-muted">{c.campaigns.utmHint}</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="label" htmlFor="startsOn">{c.campaigns.starts}</label><input id="startsOn" name="startsOn" type="date" className="input" /></div>
                  <div><label className="label" htmlFor="endsOn">{c.campaigns.ends}</label><input id="endsOn" name="endsOn" type="date" className="input" /></div>
                </div>
              </ActionForm>
            </section>
          )}

          <div className="grid grid-cols-3 gap-3">
            <Kpi label={c.outbox.queued} value={formatNumber(outbox?.queued ?? 0, locale)} tone="warn" />
            <Kpi label={c.outbox.sent} value={formatNumber(outbox?.sent ?? 0, locale)} tone="good" />
            <Kpi label={c.outbox.failed} value={formatNumber(outbox?.failed ?? 0, locale)} tone={(outbox?.failed ?? 0) ? "bad" : "brand"} />
          </div>
          <p className="text-xs text-muted">{c.outbox.title}: {c.outbox.hint}</p>
        </div>
      </div>
    </div>
  );
}
