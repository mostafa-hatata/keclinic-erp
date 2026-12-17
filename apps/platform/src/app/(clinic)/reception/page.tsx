import Link from "next/link";
import { CancelBadge } from "@/components/workflow/cancel-badge";
import { VisitButton } from "@/components/workflow/visit-button";
import { workflowDict } from "@/lib/dict-workflow";
import { cancelLevels } from "@/server/workflow";
import { and, asc, eq, gte, lt, lte, sql } from "drizzle-orm";
import { ConciergeBell, MessageCircle, MonitorPlay, Package, Phone, TriangleAlert, Vault } from "lucide-react";
import { db, getOpenCashSession, schema } from "@keclinic/db";
import { Section } from "@/components/ui/page-header";
import { PageHeader } from "@/components/ui/page-header";
import { colorOf } from "@/lib/colors";
import { directoryDict } from "@/lib/dict-directory";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { dayRange, todayIn } from "@/lib/time";
import { cn, formatMoney, formatTime } from "@/lib/utils";
import { collectAtDesk, deskStatus, quickVisit, sharePortal } from "@/server/actions/desk";
import { lookupProviders, lookupServices } from "@/server/lookups";
import { requireFeature, requirePermission } from "@/server/tenant";
import { AutoRefresh } from "@/components/auto-refresh";
import { PayForm } from "./pay-form";
import { ActionForm } from "@/components/action-form";
import { careDictionaries } from "@/lib/dict-care";
import { recordVitals } from "@/server/actions/care";
import { QuickVisit } from "./quick-visit";
import { RiskBadge } from "@/components/noshow/risk-badge";
import { noShowRxDict } from "@/lib/dict-noshow-rx";
import type { Risk } from "@/lib/no-show";
import { riskFor } from "@/server/no-show";

export const metadata = { title: "Front desk" };

export default async function ReceptionPage({ searchParams }: { searchParams: Promise<{ doc?: string }> }) {
  await requireFeature("appointments");
  const [ctx, { t, m, f, locale }, sp] = await Promise.all([requirePermission("appointment", "read"), getI18n(), searchParams]);
  const tz = ctx.settings.timezone;
  const cur = ctx.settings.currency;
  const all = can(ctx.role, "appointment", "read_all");
  const doc = all ? sp.doc : ctx.user.id;
  const { start, end } = dayRange(todayIn(tz), tz);
  const showBilling = ctx.features.has("billing") && can(ctx.role, "billing", "collect");

  const [rows, providers, services, cash, offToday] = await Promise.all([
    db
      .select({
        id: schema.appointment.id,
        status: schema.appointment.status,
        startsAt: schema.appointment.startsAt,
        checkedInAt: schema.appointment.checkedInAt,
        startedAt: schema.appointment.startedAt,
        queueNumber: schema.appointment.queueNumber,
        price: schema.appointment.price,
        patientPackageId: schema.appointment.patientPackageId,
        providerUserId: schema.appointment.providerUserId,
        source: schema.appointment.source,
        patientId: schema.patient.id,
        patient: schema.patient.fullName,
        phone: schema.patient.phone,
        tags: schema.patient.tags,
        alert: schema.patient.alert,
        hasVitals: sql<boolean>`exists(select 1 from medical_entry v where v.appointment_id = "appointment"."id" and v.kind = 'vitals' and v.voided_at is null)`,
        intakeOpen: sql<boolean>`exists(select 1 from intake_form f where f.patient_id = "patient"."id" and f.reviewed_at is null)`,
        serviceAr: schema.service.nameAr,
        serviceEn: schema.service.nameEn,
        invTotal: sql<string | null>`(select i.total from invoice i where i.appointment_id = "appointment"."id" and i.status <> 'void' limit 1)`,
        invPaid: sql<string | null>`(select i.paid from invoice i where i.appointment_id = "appointment"."id" and i.status <> 'void' limit 1)`,
        // the visit took more materials than were in stock (net of anything returned)
        stockShort: sql<boolean>`(select coalesce(-sum(sm.quantity) filter (where sm.note = 'shortage'), 0) > coalesce(sum(sm.quantity) filter (where sm.type = 'return'), 0) from stock_movement sm where sm.ref_type = 'appointment' and sm.ref_id = "appointment"."id")`,
      })
      .from(schema.appointment)
      .innerJoin(schema.patient, eq(schema.patient.id, schema.appointment.patientId))
      .leftJoin(schema.service, eq(schema.service.id, schema.appointment.serviceId))
      .where(
        and(
          eq(schema.appointment.organizationId, ctx.orgId),
          gte(schema.appointment.startsAt, start),
          lt(schema.appointment.startsAt, end),
          doc ? eq(schema.appointment.providerUserId, doc) : undefined,
        ),
      )
      .orderBy(asc(schema.appointment.startsAt)),
    lookupProviders(ctx.orgId),
    lookupServices(ctx.orgId, locale),
    showBilling ? getOpenCashSession(db, ctx.orgId) : Promise.resolve(null),
    db
      .select({ userId: schema.doctorTimeOff.userId })
      .from(schema.doctorTimeOff)
      .where(and(eq(schema.doctorTimeOff.organizationId, ctx.orgId), lte(schema.doctorTimeOff.startsOn, todayIn(tz)), gte(schema.doctorTimeOff.endsOn, todayIn(tz)))),
  ]);
  const cd = careDictionaries[locale];
  const vitalsOk = can(ctx.role, "medical", "write");

  const d = f.desk;
  const now = Date.now();
  const mins = (from: Date | null) => (from ? Math.max(0, Math.round((now - from.getTime()) / 60_000)) : 0);
  const svc = (r: (typeof rows)[number]) => (locale === "ar" ? r.serviceAr : r.serviceEn) ?? "—";
  const prov = (id: string | null) => providers.find((p) => p.id === id);
  const errors = { ...m.errors, ...f.errors };
  const due = (r: (typeof rows)[number]) => (r.invTotal === null ? (r.patientPackageId ? 0 : Number(r.price ?? 0)) : Number(r.invTotal) - Number(r.invPaid ?? 0));

  const comingIds = rows.filter((r) => r.status === "booked" || r.status === "confirmed").map((r) => r.id);
  const risks = comingIds.length && can(ctx.role, "appointment", "read_all") ? await riskFor(ctx.orgId, tz, comingIds) : new Map<string, Risk>();
  const nd = noShowRxDict[locale].risk;
  const cancels = await cancelLevels(ctx.orgId, [...new Set(rows.map((r) => r.patientId))]);
  const wf = workflowDict[locale];
  const medRead = can(ctx.role, "medical", "read");
  const cols = [
    { key: "coming", title: d.coming, tone: "bg-sky-500", list: rows.filter((r) => r.status === "booked" || r.status === "confirmed") },
    {
      key: "waiting",
      title: d.waiting,
      tone: "bg-amber-500",
      list: rows.filter((r) => r.status === "arrived").sort((a, b) => (a.queueNumber ?? 0) - (b.queueNumber ?? 0)),
    },
    { key: "inside", title: d.inside, tone: "bg-violet-500", list: rows.filter((r) => r.status === "in_session") },
    { key: "done", title: d.done, tone: "bg-emerald-500", list: rows.filter((r) => r.status === "completed") },
  ];
  const lost = rows.filter((r) => r.status === "no_show" || r.status === "cancelled");

  const Btn = ({ id, status, label, tone = "btn-outline" }: { id: string; status: string; label: string; tone?: string }) => (
    <form action={deskStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <button className={cn(tone, "px-2.5 py-1 text-xs")}>{label}</button>
    </form>
  );

  return (
    <div className="space-y-6">
      <AutoRefresh seconds={30} />
      <PageHeader title={all ? d.title : d.myDay} subtitle={`${d.subtitle} · ${d.refresh}`} icon={ConciergeBell}>
        <Link href="/queue-screen" target="_blank" className="btn-outline"><MonitorPlay className="size-4" />{d.screen}</Link>
      </PageHeader>

      {showBilling && !cash && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span className="flex items-center gap-2"><Vault className="size-4" />{d.cashClosed}</span>
          <Link href="/finance/cash" className="btn-outline bg-white py-1 text-xs">{d.openCash}</Link>
        </div>
      )}

      {offToday.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-900">
          {offToday.map((o) => prov(o.userId)?.name).filter(Boolean).join("، ")} {cd.timeOff.todayOff}
          <Link href="/time-off" className="ms-auto text-xs font-medium underline">{cd.nav.timeOff}</Link>
        </div>
      )}

      {can(ctx.role, "appointment", "create") && can(ctx.role, "patient", "create") && (
        <Section>
          <div className="p-4">
            <QuickVisit
              action={quickVisit}
              services={services}
              providers={providers.map((p) => ({ id: p.id, name: p.name }))}
              showDoctor={all}
              defaultStart={`${todayIn(tz)}T${new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(now + 3_600_000))}`}
              errors={errors}
              l={{ walkIn: d.walkIn, quickBook: d.quickBook, name: d.name, phone: d.phone, service: d.service, doctor: d.doctor, anyDoctor: d.anyDoctor, time: d.time, add: d.add, addWalkIn: d.addWalkIn, saved: f.team.saved }}
            />
          </div>
        </Section>
      )}

      {all && providers.length > 1 && (
        <div className="flex flex-wrap gap-2">
          <Link href="/reception" className={cn("badge py-1.5", !doc ? "bg-brand-600 text-white" : "bg-white ring-1 ring-line")}>{d.allDoctors}</Link>
          {providers.map((p) => (
            <Link key={p.id} href={`?doc=${p.id}`} className={cn("badge gap-1.5 py-1.5", doc === p.id ? "bg-brand-600 text-white" : "bg-white ring-1 ring-line")}>
              <span className={cn("size-2 rounded-full", colorOf(p.color).dot)} />
              {p.name} · {rows.filter((r) => r.providerUserId === p.id && r.status !== "cancelled").length}
            </Link>
          ))}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-4">
        {cols.map((col) => (
          <section key={col.key} className="card flex min-h-64 flex-col overflow-hidden">
            <header className="flex items-center justify-between border-b border-line px-4 py-3">
              <h2 className="flex items-center gap-2 font-semibold"><span className={cn("size-2.5 rounded-full", col.tone)} />{col.title}</h2>
              <span className="badge bg-zinc-100 text-zinc-700">{col.list.length}</span>
            </header>
            <ul className="flex-1 space-y-2 p-3">
              {col.list.length === 0 && <li className="py-8 text-center text-sm text-muted">{d.empty}</li>}
              {col.list.map((r) => {
                const p = prov(r.providerUserId);
                const owed = due(r);
                const late = col.key === "coming" && r.startsAt.getTime() < now - 10 * 60_000;
                return (
                  <li key={r.id} className="space-y-2 rounded-xl border border-line bg-white p-3 shadow-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link href={`/patients/${r.patientId}`} className="block truncate font-semibold hover:text-brand-700">
                          {r.queueNumber && <span className="me-1.5 rounded-md bg-amber-100 px-1.5 text-xs font-bold text-amber-900 tabular-nums">{d.queueNo(r.queueNumber)}</span>}
                          {r.patient}
                        </Link>
                        <p className="truncate text-xs text-muted">{formatTime(r.startsAt, tz, locale)} · {svc(r)}</p>
                      </div>
                      <a href={`tel:${r.phone}`} className="btn-ghost shrink-0 px-1.5" aria-label={d.phone}><Phone className="size-3.5" /></a>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      {p && <span className="inline-flex items-center gap-1 text-muted"><span className={cn("size-2 rounded-full", colorOf(p.color).dot)} />{p.name}</span>}
                      <CancelBadge stats={cancels.get(r.patientId)} l={wf.cancels} />
                      {medRead && <VisitButton a={r} tz={tz} canStart={can(ctx.role, "appointment", "update")} l={wf.visit} size="badge" />}
                      {r.source === "walk_in" && <span className="badge bg-zinc-100 text-zinc-700">{d.walkIn}</span>}
                      {r.source === "online" && <span className="badge bg-sky-50 text-sky-700">{f.nav.booking}</span>}
                      {r.source === "directory" && <span className="badge bg-amber-50 text-amber-800">{directoryDict[locale].badge}</span>}
                      {col.key === "waiting" && <span className={cn("badge", mins(r.checkedInAt) > 20 ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800")}>{d.waitingFor(mins(r.checkedInAt))}</span>}
                      {col.key === "inside" && <span className="badge bg-violet-50 text-violet-700">{mins(r.startedAt)}′</span>}
                      {late && <span className="badge bg-red-50 text-red-700">{d.late}</span>}
                      {col.key === "coming" && risks.get(r.id) && risks.get(r.id)!.level !== "low" && <RiskBadge risk={risks.get(r.id)!} d={nd} />}
                      {r.patientPackageId && <span className="badge gap-1 bg-brand-50 text-brand-700"><Package className="size-3" />{d.noCharge}</span>}
                      {r.intakeOpen && <span className="badge bg-sky-50 text-sky-800">{cd.intake.badge}</span>}
                      {r.hasVitals && <span className="badge bg-emerald-50 text-emerald-700">{cd.vitals.title} ✓</span>}
                      {r.tags.map((tag) => <span key={tag} className="badge bg-zinc-100 text-zinc-700">{tag}</span>)}
                      {r.stockShort && ctx.features.has("inventory") && (
                        <Link href={`/appointments?d=${todayIn(tz)}&a=${r.id}`} className="badge gap-1 bg-red-50 text-red-700 hover:bg-red-100"><TriangleAlert className="size-3" />{m.stock.shortBadge}</Link>
                      )}
                    </div>
                    {r.alert && <p className="rounded-lg bg-red-50 px-2 py-1 text-xs font-semibold text-red-800">⚠ {r.alert}</p>}
                    {vitalsOk && !r.hasVitals && (col.key === "waiting" || col.key === "inside") && (
                      <details className="rounded-lg bg-zinc-50 p-2 text-xs">
                        <summary className="cursor-pointer font-medium text-brand-700">{cd.vitals.record}</summary>
                        <ActionForm action={recordVitals} submitLabel={cd.save} pendingLabel={cd.saving} errors={cd.errors} className="mt-2 grid grid-cols-3 gap-1.5">
                          <input type="hidden" name="appointmentId" value={r.id} />
                          <input name="bp" placeholder={`${cd.vitals.bp} 120/80`} className="input col-span-2 px-2 py-1 text-xs" dir="ltr" aria-label={cd.vitals.bp} />
                          <input name="pulse" inputMode="numeric" placeholder={cd.vitals.pulse} className="input px-2 py-1 text-xs" aria-label={cd.vitals.pulse} />
                          <input name="temp" inputMode="decimal" placeholder={cd.vitals.temp} className="input px-2 py-1 text-xs" aria-label={cd.vitals.temp} />
                          <input name="weight" inputMode="decimal" placeholder={cd.vitals.weight} className="input px-2 py-1 text-xs" aria-label={cd.vitals.weight} />
                          <input name="spo2" inputMode="numeric" placeholder={cd.vitals.spo2} className="input px-2 py-1 text-xs" aria-label={cd.vitals.spo2} />
                          <input name="sugar" inputMode="numeric" placeholder={cd.vitals.sugar} className="input px-2 py-1 text-xs" aria-label={cd.vitals.sugar} />
                          <input name="height" inputMode="numeric" placeholder={cd.vitals.height} className="input px-2 py-1 text-xs" aria-label={cd.vitals.height} />
                        </ActionForm>
                      </details>
                    )}
                    {can(ctx.role, "appointment", "update") && (
                      <div className="flex flex-wrap gap-1.5">
                        {r.status === "booked" && <Btn id={r.id} status="confirmed" label={d.confirm} />}
                        {col.key === "coming" && <Btn id={r.id} status="arrived" label={d.checkIn} tone="btn-primary" />}
                        {col.key === "coming" && <Btn id={r.id} status="no_show" label={d.noShow} tone="btn-ghost text-red-700" />}
                        {col.key === "waiting" && <Btn id={r.id} status="in_session" label={d.callIn} tone="btn-primary" />}
                        {col.key === "inside" && <Btn id={r.id} status="completed" label={d.finish} tone="btn-primary" />}
                      </div>
                    )}
                    {showBilling && col.key !== "coming" && (
                      owed > 0 ? (
                        <div className="rounded-lg bg-zinc-50 p-2">
                          <p className="mb-1 text-xs font-medium text-red-700">{d.due}: {formatMoney(owed, cur, locale)}</p>
                          <PayForm action={collectAtDesk} appointmentId={r.id} due={owed} methods={m.money.methods} errors={errors} l={{ pay: d.pay, amount: d.amount, method: d.method }} />
                        </div>
                      ) : (
                        r.invTotal !== null && <span className="badge bg-emerald-50 text-emerald-700">{d.paid}</span>
                      )
                    )}
                    {col.key === "done" && (
                      <form action={sharePortal}>
                        <input type="hidden" name="patientId" value={r.patientId} />
                        <button className="btn-ghost px-1.5 py-0.5 text-xs text-emerald-700"><MessageCircle className="size-3.5" />{d.portal}</button>
                      </form>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      {lost.length > 0 && (
        <details className="card p-4">
          <summary className="cursor-pointer font-semibold">{d.lost} · {lost.length}</summary>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {lost.map((r) => (
              <li key={r.id} className="rounded-lg border border-line p-2 text-sm">
                <Link href={`/patients/${r.patientId}`} className="font-medium hover:text-brand-700">{r.patient}</Link>
                <p className="text-xs text-muted">{formatTime(r.startsAt, tz, locale)} · {t.appointments.statuses[r.status]}</p>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
