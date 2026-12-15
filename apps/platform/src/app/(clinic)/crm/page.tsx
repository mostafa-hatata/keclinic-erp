import Link from "next/link";
import { and, asc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { HeartHandshake, ListChecks } from "lucide-react";
import { db, leadRoi, lossReasons, schema, teamPerformance, unfinishedPackages } from "@keclinic/db";
import { ContactLinks, Kpi } from "@/components/crm/bits";
import { BarList } from "@/components/ui/charts";
import { PageHeader, Section } from "@/components/ui/page-header";
import { cn, formatMoney, formatNumber, formatTime } from "@/lib/utils";
import { dayRange, todayIn } from "@/lib/time";
import { completeTaskAction } from "@/server/actions/crm";
import { getCrm } from "@/server/crm";
import { RoiTable } from "./roi-table";

export const metadata = { title: "CRM" };

export default async function CrmOverview() {
  const { ctx, c, m, locale, manage, specialtyNames, wa } = await getCrm();
  const apptReasons = m.calendar.reasons as Record<string, string>;
  const org = ctx.orgId;
  const tz = ctx.settings.timezone;
  const cur = ctx.settings.currency;
  const now = new Date();
  const d30 = new Date(now.getTime() - 30 * 86_400_000);
  const d90 = new Date(now.getTime() - 90 * 86_400_000);
  const { end: endOfToday } = dayRange(todayIn(tz), tz);
  const L = schema.crmLead;
  const T = schema.crmTask;

  const [[leadStats], [taskStats], [recallStats], packages, bySource, reasons, lost, roi, today, team] = await Promise.all([
    db
      .select({
        total: sql<number>`count(*)::int`,
        converted: sql<number>`count(*) filter (where ${L.stage} = 'converted')::int`,
        pipeline: sql<string>`coalesce((select sum(value) from crm_lead x where x.organization_id = ${org} and x.stage in ('new','contacted','interested','booked')), 0)::text`,
      })
      .from(L)
      .where(and(eq(L.organizationId, org), gte(L.createdAt, d30))),
    db
      .select({
        today: sql<number>`count(*) filter (where ${T.dueAt} <= ${endOfToday.toISOString()})::int`,
        overdue: sql<number>`count(*) filter (where ${T.dueAt} < now())::int`,
      })
      .from(T)
      .where(and(eq(T.organizationId, org), eq(T.status, "open"))),
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(schema.crmRecall)
      .where(and(eq(schema.crmRecall.organizationId, org), eq(schema.crmRecall.status, "due"), lte(schema.crmRecall.dueAt, now))),
    unfinishedPackages(db, org),
    db
      .select({ source: L.source, n: sql<number>`count(*)::int` })
      .from(L)
      .where(and(eq(L.organizationId, org), gte(L.createdAt, d30)))
      .groupBy(L.source)
      .orderBy(sql`2 desc`),
    lossReasons(db, org, d90),
    db
      .select({ reason: L.lostReason, n: sql<number>`count(*)::int` })
      .from(L)
      .where(and(eq(L.organizationId, org), eq(L.stage, "lost"), gte(L.updatedAt, d90)))
      .groupBy(L.lostReason)
      .orderBy(sql`2 desc`),
    leadRoi(db, org, d90),
    db
      .select({ t: T, leadName: L.fullName, leadPhone: L.phone, patientName: schema.patient.fullName, patientPhone: schema.patient.phone })
      .from(T)
      .leftJoin(L, eq(L.id, T.leadId))
      .leftJoin(schema.patient, eq(schema.patient.id, T.patientId))
      .where(and(eq(T.organizationId, org), eq(T.status, "open"), lte(T.dueAt, endOfToday), inArray(T.type, ["call", "whatsapp", "follow_up", "review", "other"])))
      .orderBy(asc(T.dueAt))
      .limit(8),
    teamPerformance(db, org, d30),
  ]);

  const pkgValue = packages.reduce((s, p) => s + (Number(p.price) * (p.sessionsTotal - p.sessionsUsed)) / Math.max(1, p.sessionsTotal), 0);
  const rate = leadStats && leadStats.total > 0 ? Math.round((leadStats.converted / leadStats.total) * 100) : 0;
  const src = (k: string | null) => c.sources[k ?? "unknown"] ?? k ?? c.sources.unknown!;

  return (
    <div className="space-y-6">
      <PageHeader title={c.overview.title} subtitle={c.overview.subtitle(specialtyNames.join(locale === "ar" ? "، " : ", "))} icon={HeartHandshake}>
        {manage && <Link href="/crm/leads?new=1" className="btn-primary">+ {c.newLead}</Link>}
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label={c.overview.newLeads} value={formatNumber(leadStats?.total ?? 0, locale)} hint={`${c.overview.conversion}: ${formatNumber(rate, locale)}%`} />
        <Link href="/crm/tasks"><Kpi label={c.overview.dueToday} value={formatNumber(taskStats?.today ?? 0, locale)} hint={`${c.overview.overdue}: ${formatNumber(taskStats?.overdue ?? 0, locale)}`} tone={(taskStats?.overdue ?? 0) > 0 ? "bad" : "brand"} /></Link>
        <Link href="/crm/recalls"><Kpi label={c.overview.recallsDue} value={formatNumber(recallStats?.n ?? 0, locale)} tone={(recallStats?.n ?? 0) > 0 ? "warn" : "brand"} /></Link>
        <Link href="/crm/recalls?tab=packages"><Kpi label={c.overview.unfinished} value={formatNumber(packages.length, locale)} hint={`${c.overview.unfinishedValue}: ${formatMoney(pkgValue, cur, locale)}`} tone={packages.length ? "warn" : "brand"} /></Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title={c.overview.todayTasks} action={<Link href="/crm/tasks" className="text-sm font-medium text-brand-700"><ListChecks className="inline size-4" /></Link>}>
          {today.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-emerald-700">{c.overview.noTasks}</p>
          ) : (
            <ul className="divide-y divide-line">
              {today.map(({ t, leadName, leadPhone, patientName, patientPhone }) => {
                const phone = leadPhone ?? patientPhone;
                const href = t.leadId ? `/crm/leads/${t.leadId}` : t.patientId ? `/patients/${t.patientId}` : "/crm/tasks";
                return (
                  <li key={t.id} className="flex items-center gap-3 px-5 py-3">
                    <span className={cn("w-14 shrink-0 text-xs tabular-nums", t.dueAt < now ? "font-semibold text-red-600" : "text-muted")}>{formatTime(t.dueAt, tz, locale)}</span>
                    <Link href={href} className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{leadName ?? patientName ?? t.title}</p>
                      <p className="truncate text-xs text-muted">{c.taskTypes[t.type] ?? t.type}{t.title !== (leadName ?? patientName) ? ` · ${t.title}` : ""}</p>
                    </Link>
                    {phone && <ContactLinks phone={phone} wa={wa(phone)} waLabel={c.lead.whatsapp} callLabel={c.lead.call} />}
                    {manage && (
                      <form action={completeTaskAction}>
                        <input type="hidden" name="taskId" value={t.id} />
                        <button className="btn-outline px-2.5 py-1 text-xs">{c.tasks.markDone}</button>
                      </form>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        <Section title={c.overview.bySource}>
          <div className="p-5">
            <BarList locale={locale} data={bySource.map((s) => ({ label: src(s.source), value: Number(s.n) }))} empty={c.leads.empty} />
          </div>
        </Section>

        <Section title={c.overview.lossReasons}>
          <div className="p-5">
            <BarList
              locale={locale}
              empty="—"
              data={reasons.slice(0, 8).map((r) => ({
                label: `${r.status === "no_show" ? c.overview.noShow : c.overview.cancelled} · ${r.reason ? (apptReasons[r.reason] ?? c.lostReasons[r.reason] ?? r.reason) : c.overview.noReason}`,
                value: r.n,
              }))}
            />
          </div>
        </Section>

        <Section title={c.overview.lostReasons}>
          <div className="p-5">
            <BarList locale={locale} empty="—" data={lost.map((r) => ({ label: c.lostReasons[r.reason ?? "other"] ?? r.reason ?? "—", value: Number(r.n) }))} />
          </div>
        </Section>
      </div>

      {team.length > 0 && (
        <Section title={c.team.title}>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>{c.team.owner}</th><th>{c.team.leads}</th><th>{c.team.converted}</th><th>{c.team.lost}</th><th>{c.team.firstReply}</th><th>{c.team.late}</th></tr></thead>
              <tbody>
                {team.map((r) => (
                  <tr key={r.ownerUserId ?? "none"}>
                    <td className="font-medium">{r.name ?? c.team.nobody}</td>
                    <td className="tabular-nums">{formatNumber(r.leads, locale)}</td>
                    <td className="tabular-nums">{formatNumber(r.converted, locale)}{r.leads > 0 && <span className="ms-1 text-xs text-muted">({formatNumber(Math.round((r.converted / r.leads) * 100), locale)}%)</span>}</td>
                    <td className="tabular-nums">{formatNumber(r.lost, locale)}</td>
                    <td className={cn("tabular-nums", r.medianMinutes != null && r.medianMinutes > 60 && "font-semibold text-red-600")}>{r.medianMinutes == null ? "—" : c.team.minutes(r.medianMinutes)}</td>
                    <td className={cn("tabular-nums", r.late > 0 && "font-semibold text-red-600")}>{formatNumber(r.late, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      <Section title={c.overview.roi}>
        <RoiTable rows={roi} c={c} cur={cur} locale={locale} />
      </Section>
    </div>
  );
}
