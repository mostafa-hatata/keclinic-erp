import Link from "next/link";
import { and, asc, desc, eq, ilike, inArray, or } from "drizzle-orm";
import { Magnet } from "lucide-react";
import { LEAD_SOURCES, OPEN_STAGES, db, schema, type LeadStage } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { ContactLinks, Pill } from "@/components/crm/bits";
import { EmptyState, PageHeader } from "@/components/ui/page-header";
import { cn, formatDateTime, formatMoney } from "@/lib/utils";
import { createLeadAction, moveLeadAction } from "@/server/actions/crm";
import { getCrm, specialtyName } from "@/server/crm";
import { lookupProviders, lookupServices } from "@/server/lookups";

export const metadata = { title: "Leads" };

type SP = { q?: string; source?: string; closed?: string; new?: string; view?: string };

export default async function LeadsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const [{ ctx, c, t, locale, manage, wa }, sp] = await Promise.all([getCrm(), searchParams]);
  const tz = ctx.settings.timezone;
  const cur = ctx.settings.currency;
  const term = (sp.q ?? "").trim().slice(0, 60);
  const like = `%${term.replace(/[%_\\]/g, "\\$&")}%`;
  const source = (LEAD_SOURCES as readonly string[]).includes(sp.source ?? "") ? sp.source! : null;
  const showClosed = sp.closed === "1";
  const view = sp.view === "list" || showClosed ? "list" : "board";
  const L = schema.crmLead;

  const [leads, campaigns, services, people] = await Promise.all([
    db
      .select({ l: L, campaign: schema.crmCampaign.name, owner: schema.user.name })
      .from(L)
      .leftJoin(schema.crmCampaign, eq(schema.crmCampaign.id, L.campaignId))
      .leftJoin(schema.user, eq(schema.user.id, L.ownerUserId))
      .where(
        and(
          eq(L.organizationId, ctx.orgId),
          showClosed ? undefined : inArray(L.stage, OPEN_STAGES),
          source ? eq(L.source, source) : undefined,
          term ? or(ilike(L.fullName, like), ilike(L.phone, like)) : undefined,
        ),
      )
      .orderBy(asc(L.nextFollowUpAt), desc(L.createdAt))
      .limit(400),
    db
      .select({ id: schema.crmCampaign.id, name: schema.crmCampaign.name })
      .from(schema.crmCampaign)
      .where(and(eq(schema.crmCampaign.organizationId, ctx.orgId), eq(schema.crmCampaign.active, true)))
      .orderBy(desc(schema.crmCampaign.createdAt)),
    lookupServices(ctx.orgId, locale),
    lookupProviders(ctx.orgId),
  ]);
  const now = new Date();
  const qs = (extra: Record<string, string | null>) => {
    const p = new URLSearchParams();
    const base = { q: term || null, source, closed: showClosed ? "1" : null, view: view === "list" ? "list" : null, ...extra };
    for (const [k, v] of Object.entries(base)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `?${s}` : "";
  };

  const card = ({ l, campaign }: (typeof leads)[number]) => {
    const late = l.nextFollowUpAt && l.nextFollowUpAt < now;
    const nextStage = OPEN_STAGES[OPEN_STAGES.indexOf(l.stage as LeadStage) + 1];
    return (
      <div key={l.id} className="rounded-xl border border-line bg-white p-3 shadow-[0_1px_2px_rgb(0_0_0/0.03)] transition hover:border-brand-200">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/crm/leads/${l.id}`} className="min-w-0">
            <p className="truncate text-sm font-semibold hover:text-brand-700">{l.fullName}</p>
            <p className="truncate text-xs text-muted" dir="ltr">{l.phone}</p>
          </Link>
          <ContactLinks phone={l.phone} wa={wa(l.phone)} waLabel={c.lead.whatsapp} callLabel={c.lead.call} />
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
          <span className="badge bg-stone-100 text-stone-700">{c.sources[l.source] ?? l.source}</span>
          {campaign && <span className="badge bg-brand-50 text-brand-800">{campaign}</span>}
          {l.specialty && <span className="badge bg-violet-50 text-violet-700">{specialtyName(l.specialty, locale)}</span>}
          {l.value && Number(l.value) > 0 && <span className="badge bg-emerald-50 text-emerald-700">{formatMoney(l.value, cur, locale)}</span>}
        </div>
        {l.nextFollowUpAt && (
          <p className={cn("mt-2 text-[11px]", late ? "font-semibold text-red-600" : "text-muted")}>
            {c.leads.nextFollow}: {formatDateTime(l.nextFollowUpAt, tz, locale)}
          </p>
        )}
        {manage && nextStage && (
          <form action={moveLeadAction} className="mt-2">
            <input type="hidden" name="leadId" value={l.id} />
            <input type="hidden" name="stage" value={nextStage} />
            <button className="w-full rounded-lg bg-stone-50 px-2 py-1 text-xs font-medium text-muted transition hover:bg-brand-50 hover:text-brand-800">
              {c.lead.moveTo} {c.stages[nextStage]}
            </button>
          </form>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader title={c.leads.title} subtitle={c.leads.subtitle} icon={Magnet}>
        <div className="inline-flex rounded-xl bg-black/[0.04] p-1 text-sm">
          <Link href={`/crm/leads${qs({ view: null, closed: null })}`} className={cn("rounded-lg px-3 py-1.5", view === "board" ? "bg-white shadow-sm" : "text-muted")}>{c.leads.board}</Link>
          <Link href={`/crm/leads${qs({ view: "list" })}`} className={cn("rounded-lg px-3 py-1.5", view === "list" ? "bg-white shadow-sm" : "text-muted")}>{c.leads.list}</Link>
        </div>
      </PageHeader>

      {manage && (
        <details className="card p-5 [&[open]>summary]:mb-4" open={!!sp.new}>
          <summary className="cursor-pointer font-semibold text-brand-700">+ {c.leads.add}</summary>
          <ActionForm action={createLeadAction} submitLabel={t.common.save} pendingLabel={t.common.loading} errors={c.errors} className="grid gap-3 sm:grid-cols-3">
            <div><label className="label" htmlFor="fullName">{c.leads.name}</label><input id="fullName" name="fullName" className="input" required minLength={2} maxLength={120} /></div>
            <div><label className="label" htmlFor="phone">{c.leads.phone}</label><input id="phone" name="phone" className="input" dir="ltr" required inputMode="tel" maxLength={20} /></div>
            <div>
              <label className="label" htmlFor="source">{c.leads.source}</label>
              <select id="source" name="source" className="input" defaultValue="whatsapp">
                {LEAD_SOURCES.map((s) => <option key={s} value={s}>{c.sources[s]}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="campaignId">{c.leads.campaign} <span className="text-muted">({t.common.optional})</span></label>
              <select id="campaignId" name="campaignId" className="input" defaultValue="">
                <option value="">—</option>
                {campaigns.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="specialty">{c.leads.specialty}</label>
              <select id="specialty" name="specialty" className="input" defaultValue={ctx.settings.specialties[0] ?? ""}>
                <option value="">—</option>
                {ctx.settings.specialties.map((s) => <option key={s} value={s}>{specialtyName(s, locale)}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="serviceId">{c.leads.service} <span className="text-muted">({t.common.optional})</span></label>
              <select id="serviceId" name="serviceId" className="input" defaultValue="">
                <option value="">—</option>
                {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div><label className="label" htmlFor="value">{c.leads.value} <span className="text-muted">({t.common.optional})</span></label><input id="value" name="value" type="number" min={0} step="1" className="input" /></div>
            <div>
              <label className="label" htmlFor="ownerUserId">{c.leads.owner}</label>
              <select id="ownerUserId" name="ownerUserId" className="input" defaultValue={ctx.user.id}>
                {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div><label className="label" htmlFor="email">{c.leads.email} <span className="text-muted">({t.common.optional})</span></label><input id="email" name="email" type="email" className="input" dir="ltr" maxLength={120} /></div>
            <div className="sm:col-span-3"><label className="label" htmlFor="message">{c.leads.message}</label><textarea id="message" name="message" className="input min-h-16" maxLength={2000} /></div>
          </ActionForm>
        </details>
      )}

      <form className="flex flex-wrap items-center gap-2">
        <input name="q" defaultValue={term} placeholder={c.leads.searchPlaceholder} className="input max-w-xs" />
        <select name="source" defaultValue={source ?? ""} className="input max-w-48">
          <option value="">{c.leads.source}: {c.leads.all}</option>
          {LEAD_SOURCES.map((s) => <option key={s} value={s}>{c.sources[s]}</option>)}
        </select>
        {view === "list" && <input type="hidden" name="view" value="list" />}
        <label className="flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" name="closed" value="1" defaultChecked={showClosed} className="size-4 accent-brand-600" />
          {c.leads.showClosed}
        </label>
        <button className="btn-outline">{t.common.search}</button>
      </form>

      {leads.length === 0 ? (
        <section className="card overflow-hidden"><EmptyState icon={Magnet} title={c.leads.empty} hint={c.leads.emptyHint} /></section>
      ) : view === "board" ? (
        <div className="grid gap-4 overflow-x-auto pb-2 md:grid-cols-2 xl:grid-cols-4">
          {OPEN_STAGES.map((stage) => {
            const col = leads.filter((x) => x.l.stage === stage);
            return (
              <div key={stage} className="flex min-w-64 flex-col gap-2 rounded-2xl bg-black/[0.03] p-2.5">
                <div className="flex items-center justify-between px-1 py-1">
                  <Pill tone={stage}>{c.stages[stage]}</Pill>
                  <span className="text-xs tabular-nums text-muted">{col.length}</span>
                </div>
                {col.map(card)}
              </div>
            );
          })}
        </div>
      ) : (
        <section className="card overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>{c.leads.name}</th>
                <th>{c.leads.source}</th>
                <th>{c.lead.stage}</th>
                <th>{c.leads.owner}</th>
                <th>{c.leads.nextFollow}</th>
                <th>{c.leads.created}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {leads.map(({ l, campaign, owner }) => (
                <tr key={l.id}>
                  <td><Link href={`/crm/leads/${l.id}`} className="font-medium hover:text-brand-700">{l.fullName}</Link><p className="text-xs text-muted" dir="ltr">{l.phone}</p></td>
                  <td>{c.sources[l.source] ?? l.source}{campaign && <p className="text-xs text-muted">{campaign}</p>}</td>
                  <td><Pill tone={l.stage}>{c.stages[l.stage]}</Pill>{l.lostReason && <p className="text-xs text-muted">{c.lostReasons[l.lostReason] ?? l.lostReason}</p>}</td>
                  <td className="text-muted">{owner ?? "—"}</td>
                  <td className={cn(l.nextFollowUpAt && l.nextFollowUpAt < now ? "font-semibold text-red-600" : "text-muted")}>{l.nextFollowUpAt ? formatDateTime(l.nextFollowUpAt, tz, locale) : "—"}</td>
                  <td className="text-muted">{formatDateTime(l.createdAt, tz, locale)}</td>
                  <td><ContactLinks phone={l.phone} wa={wa(l.phone)} waLabel={c.lead.whatsapp} callLabel={c.lead.call} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
