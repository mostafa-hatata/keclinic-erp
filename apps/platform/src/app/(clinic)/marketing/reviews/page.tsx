import { and, desc, eq, gte, isNull, lt, sql } from "drizzle-orm";
import { Star } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { StatCard } from "@/components/ui/stat-card";
import { PageHeader, Section } from "@/components/ui/page-header";
import { marketingDict } from "@/lib/dict-marketing";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { formatDate } from "@/lib/utils";
import { markReviewHandled, saveReviewSettings } from "@/server/actions/marketing";
import { connectionsFor } from "@/server/integrations/connections";
import { getMarketingSettings, publicUrl, requireTool } from "@/server/marketing";
import { CopyLink } from "../../doctor/copy-link";
import { QueueAll, WaButton } from "../_bits";

export const metadata = { title: "Google reviews" };

export default async function ReviewsPage() {
  const [ctx, { locale }] = await Promise.all([requireTool("mkt_reviews"), getI18n()]);
  const d = marketingDict[locale];
  const r = d.reviews;
  const tz = ctx.settings.timezone;
  const since = new Date(Date.now() - 90 * 86_400_000);
  const [settings, [org], [stats], [opened], toAsk, notes, kechat] = await Promise.all([
    getMarketingSettings(ctx.orgId),
    db.select({ slug: schema.organization.slug }).from(schema.organization).where(eq(schema.organization.id, ctx.orgId)),
    db
      .select({
        n: sql<number>`count(*)::int`,
        avg: sql<number>`coalesce(avg(${schema.mktReview.rating}), 0)::float`,
        google: sql<number>`count(*) filter (where ${schema.mktReview.sentToGoogle})::int`,
        priv: sql<number>`count(*) filter (where ${schema.mktReview.comment} is not null)::int`,
        asked: sql<number>`(select count(*)::int from mkt_outreach o where o.organization_id = ${ctx.orgId} and o.kind = 'review' and o.created_at >= ${since.toISOString()})`,
      })
      .from(schema.mktReview)
      .where(and(eq(schema.mktReview.organizationId, ctx.orgId), gte(schema.mktReview.createdAt, since))),
    db.select({ n: sql<number>`count(*)::int` }).from(schema.mktEvent).where(and(eq(schema.mktEvent.organizationId, ctx.orgId), eq(schema.mktEvent.kind, "review_open"), gte(schema.mktEvent.createdAt, since))),
    db
      .select({ id: schema.patient.id, name: schema.patient.fullName, phone: schema.patient.phone, last: sql<Date>`max(${schema.appointment.startsAt})` })
      .from(schema.appointment)
      .innerJoin(schema.patient, eq(schema.patient.id, schema.appointment.patientId))
      .where(
        and(
          eq(schema.appointment.organizationId, ctx.orgId),
          eq(schema.appointment.status, "completed"),
          gte(schema.appointment.startsAt, new Date(Date.now() - 14 * 86_400_000)),
          lt(schema.appointment.startsAt, new Date()),
          sql`not exists (select 1 from mkt_outreach o where o.patient_id = ${schema.patient.id} and o.kind = 'review' and o.created_at > now() - interval '60 days')`,
        ),
      )
      .groupBy(schema.patient.id)
      .orderBy(desc(sql`max(${schema.appointment.startsAt})`))
      .limit(50),
    db
      .select()
      .from(schema.mktReview)
      .where(and(eq(schema.mktReview.organizationId, ctx.orgId), sql`${schema.mktReview.comment} is not null`))
      .orderBy(isNull(schema.mktReview.handledAt), desc(schema.mktReview.createdAt))
      .limit(30),
    connectionsFor(ctx.orgId, "kechat"),
  ]);
  const manage = can(ctx.role, "crm", "manage");
  const pageUrl = org?.slug ? publicUrl(`/r/${org.slug}`) : null;

  return (
    <div className="space-y-6">
      <PageHeader title={r.title} subtitle={r.sub} icon={Star}>
        {pageUrl && <CopyLink url={pageUrl} label={r.pageLink} />}
      </PageHeader>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label={r.asked} value={stats?.asked ?? 0} locale={locale} icon={Star} />
        <StatCard label={r.opened} value={opened?.n ?? 0} locale={locale} icon={Star} tone="info" />
        <StatCard label={r.avg} value={Math.round((stats?.avg ?? 0) * 10) / 10} decimals={1} locale={locale} icon={Star} tone="warn" />
        <StatCard label={r.toGoogle} value={stats?.google ?? 0} locale={locale} icon={Star} tone="good" />
        <StatCard label={r.private} value={stats?.priv ?? 0} locale={locale} icon={Star} tone="bad" />
      </div>
      {!settings.googleReviewUrl && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{r.noGoogle}</p>}
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Section title={r.toAsk} action={manage && kechat.length > 0 ? <QueueAll kind="review" ids={toAsk.map((p) => p.id)} d={d} /> : undefined}>
            {toAsk.length === 0 ? (
              <p className="p-5 text-sm text-muted">{d.common.none}</p>
            ) : (
              <table className="data-table">
                <thead><tr><th>{d.common.name}</th><th>{r.lastVisit}</th><th /></tr></thead>
                <tbody>
                  {toAsk.map((p) => (
                    <tr key={p.id}>
                      <td><p className="font-medium">{p.name}</p><p className="text-xs text-muted" dir="ltr">{p.phone}</p></td>
                      <td className="text-sm">{formatDate(new Date(p.last), tz, locale)}</td>
                      <td className="text-end">{manage && <WaButton kind="review" patientId={p.id} label={d.common.whatsapp} />}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Section>
          <Section title={r.privateTitle}>
            {notes.length === 0 ? (
              <p className="p-5 text-sm text-muted">{d.common.none}</p>
            ) : (
              <ul className="divide-y divide-line">
                {notes.map((n) => (
                  <li key={n.id} className={`flex items-start justify-between gap-4 p-4 ${n.handledAt ? "opacity-60" : ""}`}>
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 text-sm">
                        <span className="font-semibold text-amber-600" dir="ltr">{"★".repeat(n.rating)}{"☆".repeat(5 - n.rating)}</span>
                        <span className="text-muted">{formatDate(n.createdAt, tz, locale)}</span>
                      </p>
                      <p className="mt-1 text-sm">{n.comment}</p>
                      {(n.name || n.phone) && <p className="mt-1 text-xs text-muted">{n.name} <span dir="ltr">{n.phone}</span></p>}
                    </div>
                    {n.handledAt ? (
                      <span className="badge bg-emerald-50 text-emerald-700">{r.handled}</span>
                    ) : (
                      manage && (
                        <form action={markReviewHandled}>
                          <input type="hidden" name="id" value={n.id} />
                          <button className="btn-outline px-2.5 py-1 text-xs">{r.markHandled}</button>
                        </form>
                      )
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
        {manage && (
          <section className="card h-fit p-5">
            <h2 className="mb-4 font-semibold">{r.setup}</h2>
            <ActionForm action={saveReviewSettings} submitLabel={d.common.save} pendingLabel="…" errors={d.errors} success={d.common.saved} className="grid gap-3">
              <div>
                <label className="label" htmlFor="googleReviewUrl">{r.googleUrl}</label>
                <input id="googleReviewUrl" name="googleReviewUrl" type="url" className="input" dir="ltr" defaultValue={settings.googleReviewUrl ?? ""} placeholder="https://g.page/r/..." />
                <p className="mt-1 text-xs text-muted">{r.googleHint}</p>
              </div>
              <div>
                <label className="label" htmlFor="reviewMessage">{r.message}</label>
                <textarea id="reviewMessage" name="reviewMessage" rows={4} className="input" maxLength={600} defaultValue={settings.reviewMessage ?? r.defaultMsg} />
                <p className="mt-1 text-xs text-muted">{d.common.vars}</p>
              </div>
            </ActionForm>
          </section>
        )}
      </div>
    </div>
  );
}
