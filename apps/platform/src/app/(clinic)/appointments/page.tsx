import Link from "next/link";
import { and, asc, eq, gte, lt } from "drizzle-orm";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { StatusBadge } from "@/components/status-badge";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { addDays, dayRange, isDateString, todayIn } from "@/lib/time";
import { formatMoney, formatTime } from "@/lib/utils";
import { createAppointment, setAppointmentStatus } from "@/server/actions/clinic";
import { requireFeature, requirePermission } from "@/server/tenant";

export const metadata = { title: "Appointments" };

const STATUSES = ["booked", "confirmed", "arrived", "in_session", "completed", "cancelled", "no_show"] as const;

export default async function AppointmentsPage({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  await requireFeature("appointments");
  const [ctx, { t, locale, dir }, { d }] = await Promise.all([requirePermission("appointment", "read"), getI18n(), searchParams]);
  const tz = ctx.settings.timezone;
  const today = todayIn(tz);
  const day = isDateString(d) ? d : today;
  const { start, end } = dayRange(day, tz);
  const a = t.appointments;

  const [rows, patients, services] = await Promise.all([
    db
      .select({
        id: schema.appointment.id,
        startsAt: schema.appointment.startsAt,
        status: schema.appointment.status,
        price: schema.appointment.price,
        patient: schema.patient.fullName,
        phone: schema.patient.phone,
        serviceAr: schema.service.nameAr,
        serviceEn: schema.service.nameEn,
      })
      .from(schema.appointment)
      .innerJoin(schema.patient, eq(schema.patient.id, schema.appointment.patientId))
      .leftJoin(schema.service, eq(schema.service.id, schema.appointment.serviceId))
      .where(and(eq(schema.appointment.organizationId, ctx.orgId), gte(schema.appointment.startsAt, start), lt(schema.appointment.startsAt, end)))
      .orderBy(asc(schema.appointment.startsAt)),
    db.select({ id: schema.patient.id, name: schema.patient.fullName, phone: schema.patient.phone }).from(schema.patient)
      .where(eq(schema.patient.organizationId, ctx.orgId)).orderBy(asc(schema.patient.fullName)).limit(500),
    db.select().from(schema.service)
      .where(and(eq(schema.service.organizationId, ctx.orgId), eq(schema.service.active, true))).orderBy(asc(schema.service.nameAr)),
  ]);

  const dayLabel = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
    .format(new Date(`${day}T12:00:00Z`));
  const Prev = dir === "rtl" ? ChevronRight : ChevronLeft;
  const Next = dir === "rtl" ? ChevronLeft : ChevronRight;
  const canEdit = can(ctx.role, "appointment", "update");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{a.title}</h1>
        <div className="flex items-center gap-1">
          <Link aria-label={a.prevDay} href={`?d=${addDays(day, -1)}`} className="btn-outline px-2.5"><Prev className="size-4" /></Link>
          <Link href="?" className="btn-outline">{a.today}</Link>
          <Link aria-label={a.nextDay} href={`?d=${addDays(day, 1)}`} className="btn-outline px-2.5"><Next className="size-4" /></Link>
        </div>
      </div>

      <section className="card">
        <h2 className="border-b border-line px-5 py-4 font-semibold">{dayLabel}</h2>
        {rows.length === 0 ? (
          <p className="p-10 text-center text-sm text-muted">{a.empty}</p>
        ) : (
          <ul>
            {rows.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-4 border-t border-line px-5 py-3 first:border-t-0">
                <span className="w-20 font-semibold tabular-nums text-brand-700">{formatTime(r.startsAt, tz, locale)}</span>
                <div className="min-w-40 flex-1">
                  <p className="font-medium">{r.patient}</p>
                  <p className="text-xs text-muted">{(locale === "ar" ? r.serviceAr : r.serviceEn) ?? "-"} · {formatMoney(r.price, ctx.settings.currency, locale)}</p>
                </div>
                {canEdit ? (
                  <form action={setAppointmentStatus} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={r.id} />
                    <select name="status" defaultValue={r.status} className="input w-auto py-1.5 text-xs">
                      {STATUSES.map((s) => <option key={s} value={s}>{a.statuses[s]}</option>)}
                    </select>
                    <button className="btn-outline px-3 py-1.5 text-xs">{t.common.save}</button>
                  </form>
                ) : (
                  <StatusBadge status={r.status} label={a.statuses[r.status]} />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {can(ctx.role, "appointment", "create") && (
        <section id="new" className="card p-5">
          <h2 className="mb-4 font-semibold">{a.add}</h2>
          <ActionForm
            action={createAppointment}
            submitLabel={t.common.save}
            pendingLabel={t.common.loading}
            errors={{ default: t.common.error }}
            className="grid gap-4 sm:grid-cols-3"
          >
            <div>
              <label className="label" htmlFor="patientId">{a.patient}</label>
              <select className="input" id="patientId" name="patientId" required defaultValue="">
                <option value="" disabled>{a.pickPatient}</option>
                {patients.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.phone}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="serviceId">{a.service}</label>
              <select className="input" id="serviceId" name="serviceId" required defaultValue="">
                <option value="" disabled>{a.pickService}</option>
                {services.map((s) => <option key={s.id} value={s.id}>{locale === "ar" ? s.nameAr : s.nameEn} · {s.durationMinutes}′</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="startsAt">{a.when}</label>
              <input className="input" id="startsAt" name="startsAt" type="datetime-local" required defaultValue={`${day}T10:00`} />
            </div>
          </ActionForm>
        </section>
      )}
    </div>
  );
}
