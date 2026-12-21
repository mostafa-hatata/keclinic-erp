import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { CalendarPlus, CalendarX2, Clock, MessageCircle, Package, Phone, Receipt, Wallet } from "lucide-react";
import { db, patientBalance, schema } from "@keclinic/db";
import { InvoiceStatus } from "@/components/invoice-status";
import { StatusBadge } from "@/components/status-badge";
import { AnimatedList } from "@/components/ui/animated-list";
import { BorderBeam } from "@/components/ui/border-beam";
import { Section } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { PatientCrmCard } from "@/components/crm/patient-crm-card";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { cn, formatDate, formatDateTime, formatMoney } from "@/lib/utils";
import { MedicalRecord } from "@/components/medical/medical-record";
import { RecordShareCard } from "@/components/freelance/record-share-card";
import { PatientExtras } from "@/components/extra/patient-extras";
import { PatientCases } from "@/components/photos/cases";
import { PatientCareCard } from "@/components/care/patient-care-card";
import { PatientAiSummary } from "@/components/ai/patient-summary";
import { requirePermission } from "@/server/tenant";
import { sharePortal } from "@/server/actions/desk";
import { markDocumentReviewed } from "@/server/actions/workflow";
import { cancelLevels, logRecordView, recordViews } from "@/server/workflow";
import { CancelBadge } from "@/components/workflow/cancel-badge";
import { VisitButton } from "@/components/workflow/visit-button";
import { workflowDict } from "@/lib/dict-workflow";

export const metadata = { title: "Patient" };

export default async function PatientProfile({ params }: { params: Promise<{ id: string }> }) {
  const [ctx, { t, m, f, locale }, { id }] = await Promise.all([requirePermission("patient", "read"), getI18n(), params]);
  const [p] = await db.select().from(schema.patient).where(and(eq(schema.patient.id, id), eq(schema.patient.organizationId, ctx.orgId)));
  if (!p) notFound();
  const showBilling = ctx.features.has("billing") && can(ctx.role, "billing", "read");
  const [visits, invoices, packages, [stats], balance] = await Promise.all([
    db
      .select({ a: schema.appointment, serviceAr: schema.service.nameAr, serviceEn: schema.service.nameEn, provider: schema.user.name })
      .from(schema.appointment)
      .leftJoin(schema.service, eq(schema.service.id, schema.appointment.serviceId))
      .leftJoin(schema.user, eq(schema.user.id, schema.appointment.providerUserId))
      .where(and(eq(schema.appointment.patientId, id), eq(schema.appointment.organizationId, ctx.orgId)))
      .orderBy(desc(schema.appointment.startsAt))
      .limit(50),
    showBilling
      ? db.select().from(schema.invoice).where(and(eq(schema.invoice.patientId, id), eq(schema.invoice.organizationId, ctx.orgId))).orderBy(desc(schema.invoice.issuedAt)).limit(50)
      : Promise.resolve([]),
    db.select().from(schema.patientPackage).where(and(eq(schema.patientPackage.patientId, id), eq(schema.patientPackage.organizationId, ctx.orgId))).orderBy(desc(schema.patientPackage.purchasedAt)),
    db
      .select({
        paid: sql<string>`coalesce((select sum(${schema.payment.amount}) from ${schema.payment} where ${schema.payment.patientId} = ${id} and ${schema.payment.organizationId} = ${ctx.orgId}), 0)`,
        noShows: sql<number>`(select count(*)::int from ${schema.appointment} where ${schema.appointment.patientId} = ${id} and ${schema.appointment.status} = 'no_show')`,
        lastVisit: sql<string | null>`(select max(${schema.appointment.startsAt})::text from ${schema.appointment} where ${schema.appointment.patientId} = ${id} and ${schema.appointment.status} = 'completed')`,
      })
      .from(sql`(select 1) x`),
    showBilling ? patientBalance(db, ctx.orgId, id) : Promise.resolve(0),
  ]);
  const showMed = can(ctx.role, "medical", "read");
  const [cancels, views, fromPatient] = await Promise.all([
    cancelLevels(ctx.orgId, [p.id]),
    can(ctx.role, "team", "manage") ? recordViews(ctx.orgId, p.id, 10) : Promise.resolve([]),
    showMed
      ? db
          .select({ id: schema.patientDocument.id, title: schema.patientDocument.title, category: schema.patientDocument.category, at: schema.patientDocument.createdAt })
          .from(schema.patientDocument)
          .where(and(eq(schema.patientDocument.patientId, p.id), eq(schema.patientDocument.organizationId, ctx.orgId), eq(schema.patientDocument.source, "patient"), isNull(schema.patientDocument.reviewedAt)))
          .orderBy(desc(schema.patientDocument.createdAt))
      : Promise.resolve([]),
    logRecordView(ctx.orgId, ctx.user.id, p.id, "patient"),
  ]);
  const wf = workflowDict[locale];
  const cur = ctx.settings.currency;
  const tz = ctx.settings.timezone;
  const pt = m.patient;
  const wa = p.phone.replace(/[^\d]/g, "").replace(/^0/, ctx.settings.country === "SA" ? "966" : "20");
  const initials = p.fullName.split(/\s+/).slice(0, 2).map((w) => w[0]).join("");

  return (
    <div className="space-y-6">
      <section className="card relative overflow-hidden">
        <div aria-hidden className="grid-pattern absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div aria-hidden className="absolute -top-24 -end-24 size-72 rounded-full bg-brand-200/50 blur-3xl" />
        <BorderBeam duration={12} size={200} />
        <div className="relative flex flex-wrap items-center justify-between gap-4 p-6">
          <div className="flex items-center gap-4">
            <span className="grid size-16 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-xl font-bold text-white shadow-lg shadow-brand-600/30">{initials}</span>
            <div>
              <p className="text-xs font-medium text-muted">{pt.profile}</p>
              <h1 className="text-2xl font-bold">{p.fullName}</h1>
              <p className="text-sm text-muted">
                <span dir="ltr">{p.phone}</span>
                {p.gender && ` · ${p.gender === "female" ? t.patients.female : t.patients.male}`}
                {p.source && ` · ${p.source}`}
                {` · ${pt.since} ${formatDate(p.createdAt, tz, locale)}`}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={`tel:${p.phone}`} className="btn-outline"><Phone className="size-4" />{pt.call}</a>
            <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className="btn-outline"><MessageCircle className="size-4 text-emerald-600" />{pt.whatsapp}</a>
            <form action={sharePortal} target="_blank">
              <input type="hidden" name="patientId" value={p.id} />
              <button className="btn-outline"><MessageCircle className="size-4 text-brand-600" />{f.desk.portal}</button>
            </form>
            <Link href={`/appointments?patient=${p.id}#new`} className="btn-outline"><CalendarPlus className="size-4" />{pt.book}</Link>
            {showBilling && can(ctx.role, "billing", "collect") && <Link href={`/finance/invoices/new?patient=${p.id}`} className="btn-primary"><Receipt className="size-4" />{pt.newInvoice}</Link>}
          </div>
        </div>
        {(p.alert || p.tags.length > 0 || (cancels.get(p.id)?.level ?? "ok") !== "ok") && (
          <div className="relative mx-6 mb-4 flex flex-wrap items-center gap-2">
            <CancelBadge stats={cancels.get(p.id)} l={wf.cancels} full />
            {p.alert && <span className="rounded-xl bg-red-50 px-3 py-1.5 text-sm font-semibold text-red-800 ring-1 ring-red-200">⚠ {p.alert}</span>}
            {p.tags.map((tag) => <span key={tag} className="badge bg-brand-50 text-brand-800 ring-1 ring-brand-100">{tag}</span>)}
          </div>
        )}
        {p.notes && <p className="relative mx-6 mb-6 rounded-xl bg-amber-50/80 p-3 text-sm text-amber-900">{p.notes}</p>}
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {showBilling && <StatCard label={pt.balance} value={balance} currency={cur} locale={locale} icon={Wallet} tone={balance > 0 ? "warn" : "good"} />}
        {showBilling && <StatCard label={pt.totalSpent} value={Number(stats?.paid ?? 0)} currency={cur} locale={locale} icon={Receipt} tone="good" />}
        <StatCard label={pt.visits} value={visits.filter((v) => v.a.status === "completed").length} locale={locale} icon={Clock} hint={stats?.lastVisit ? `${pt.lastVisit}: ${formatDate(new Date(stats.lastVisit), tz, locale)}` : undefined} />
        <StatCard label={pt.noShows} value={stats?.noShows ?? 0} locale={locale} icon={CalendarX2} tone={(stats?.noShows ?? 0) > 1 ? "bad" : "info"} />
      </div>

      {fromPatient.length > 0 && (
        <Section title={wf.uploads.toReview(fromPatient.length)}>
          <ul className="divide-y divide-line text-sm">
            {fromPatient.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5">
                <span>{d.title} <span className="text-xs text-muted">· {wf.uploads.categories[d.category as keyof typeof wf.uploads.categories] ?? d.category} · {formatDateTime(d.at, tz, locale)}</span></span>
                <span className="flex gap-2">
                  <a href={`/api/patients/${p.id}/documents/${d.id}`} target="_blank" rel="noopener noreferrer" className="btn-ghost px-2 py-1 text-xs text-brand-700">{wf.uploads.open}</a>
                  <form action={markDocumentReviewed}>
                    <input type="hidden" name="id" value={d.id} />
                    <button className="btn-outline px-2 py-1 text-xs">{wf.uploads.markReviewed}</button>
                  </form>
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <PatientAiSummary ctx={ctx} patientId={p.id} locale={locale} />
      <PatientCareCard ctx={ctx} patient={p} locale={locale} />
      {can(ctx.role, "medical", "read") && <MedicalRecord ctx={ctx} patientId={p.id} locale={locale} />}
      {can(ctx.role, "medical", "read") && <PatientCases ctx={ctx} patientId={p.id} locale={locale} />}
      {can(ctx.role, "medical", "read") && <RecordShareCard ctx={ctx} patientId={p.id} />}
      {ctx.features.has("crm") && can(ctx.role, "crm", "read") && <PatientCrmCard patientId={p.id} phone={p.phone} name={p.fullName} />}
      <PatientExtras ctx={ctx} patientId={p.id} locale={locale} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title={pt.visits}>
          {visits.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted">{pt.none}</p>
          ) : (
            <AnimatedList className="relative ps-5">
              {visits.map(({ a, serviceAr, serviceEn, provider }) => (
                <div key={a.id} className="relative border-s-2 border-brand-100 py-3 pe-5 ps-5">
                  <span className={cn("absolute top-4.5 -start-[7px] size-3 rounded-full ring-4 ring-white", a.status === "completed" ? "bg-emerald-500" : a.status === "no_show" ? "bg-red-500" : a.status === "cancelled" ? "bg-zinc-300" : "bg-sky-500")} />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {showMed && a.status !== "cancelled" ? (
                      <Link href={`/visit/${a.id}`} className="font-medium hover:text-brand-700">{(locale === "ar" ? serviceAr : serviceEn) ?? "—"}{a.patientPackageId && <Package className="ms-1.5 inline size-3.5 text-brand-600" />}</Link>
                    ) : (
                      <p className="font-medium">{(locale === "ar" ? serviceAr : serviceEn) ?? "—"}{a.patientPackageId && <Package className="ms-1.5 inline size-3.5 text-brand-600" />}</p>
                    )}
                    <StatusBadge status={a.status} label={t.appointments.statuses[a.status]} />
                  </div>
                  <p className="text-xs text-muted">{formatDateTime(a.startsAt, tz, locale)}{provider ? ` · ${provider}` : ""}</p>
                  {showMed && ["booked", "confirmed", "arrived", "in_session"].includes(a.status) && (can(ctx.role, "appointment", "read_all") || a.providerUserId === ctx.user.id) && (
                    <VisitButton a={a} tz={tz} canStart={can(ctx.role, "appointment", "update")} l={wf.visit} className="mt-2" />
                  )}
                  {a.statusReason && <p className="mt-1 text-xs text-red-700/80">{m.calendar.reason}: {(m.calendar.reasons as Record<string, string>)[a.statusReason.split(":")[0]!] ?? a.statusReason}</p>}
                </div>
              ))}
            </AnimatedList>
          )}
        </Section>

        <div className="space-y-6">
          {packages.length > 0 && (
            <Section title={pt.packages}>
              <ul>
                {packages.map((pp) => {
                  const left = pp.sessionsTotal - pp.sessionsUsed;
                  return (
                    <li key={pp.id} className="border-t border-line px-5 py-3 first:border-t-0">
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-medium">{pp.name}</p>
                        <InvoiceStatus status={pp.status} label={m.packages.statuses[pp.status]} />
                      </div>
                      <div className="mt-2 flex items-center gap-3">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-brand-50">
                          <div className="h-full rounded-full bg-brand-500" style={{ width: `${(pp.sessionsUsed / pp.sessionsTotal) * 100}%` }} />
                        </div>
                        <span className="text-xs tabular-nums text-muted">{m.packages.remaining} {left}/{pp.sessionsTotal}</span>
                      </div>
                      {pp.expiresAt && <p className="mt-1 text-xs text-muted">{m.packages.expires} {formatDate(pp.expiresAt, tz, locale)}</p>}
                    </li>
                  );
                })}
              </ul>
            </Section>
          )}
          {showBilling && (
            <Section title={pt.invoices}>
              {invoices.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-muted">{pt.none}</p>
              ) : (
                <ul>
                  {invoices.map((inv) => (
                    <li key={inv.id} className="border-t border-line first:border-t-0">
                      <Link href={`/finance/invoices/${inv.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-brand-50/40">
                        <span>
                          <span className="font-mono text-xs text-muted">#{inv.number}</span>
                          <span className="ms-2 text-sm">{formatDate(inv.issuedAt, tz, locale)}</span>
                        </span>
                        <span className="flex items-center gap-3">
                          <span className="font-semibold tabular-nums">{formatMoney(inv.total, cur, locale)}</span>
                          <InvoiceStatus status={inv.status} label={m.invoices.statuses[inv.status]} />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          )}
        </div>
      </div>
      {views.length > 0 && (
        <Section title={wf.security.whoViewed}>
          <ul className="divide-y divide-line text-sm">
            {views.map((v, i) => (
              <li key={i} className="flex justify-between gap-2 px-5 py-2"><span>{v.name ?? "—"}</span><span className="text-xs text-muted">{formatDateTime(v.at, tz, locale)}</span></li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}
