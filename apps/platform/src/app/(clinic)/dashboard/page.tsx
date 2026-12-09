import Link from "next/link";
import { and, asc, count, eq, gte, lt } from "drizzle-orm";
import { CalendarDays, Plus, Stethoscope, Users } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { getI18n } from "@/lib/i18n";
import { dayRange, todayIn } from "@/lib/time";
import { formatDateTime } from "@/lib/utils";
import { requireClinic } from "@/server/tenant";
import { StatusBadge } from "@/components/status-badge";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const [ctx, { t, locale }] = await Promise.all([requireClinic(), getI18n()]);
  const tz = ctx.settings.timezone;
  const { start, end } = dayRange(todayIn(tz), tz);
  const org = ctx.orgId;

  const [[todayCount], [patients], [services], upcoming] = await Promise.all([
    db.select({ n: count() }).from(schema.appointment).where(and(eq(schema.appointment.organizationId, org), gte(schema.appointment.startsAt, start), lt(schema.appointment.startsAt, end))),
    db.select({ n: count() }).from(schema.patient).where(eq(schema.patient.organizationId, org)),
    db.select({ n: count() }).from(schema.service).where(and(eq(schema.service.organizationId, org), eq(schema.service.active, true))),
    db
      .select({
        id: schema.appointment.id,
        startsAt: schema.appointment.startsAt,
        status: schema.appointment.status,
        patient: schema.patient.fullName,
        serviceAr: schema.service.nameAr,
        serviceEn: schema.service.nameEn,
      })
      .from(schema.appointment)
      .innerJoin(schema.patient, eq(schema.patient.id, schema.appointment.patientId))
      .leftJoin(schema.service, eq(schema.service.id, schema.appointment.serviceId))
      .where(and(eq(schema.appointment.organizationId, org), gte(schema.appointment.startsAt, new Date())))
      .orderBy(asc(schema.appointment.startsAt))
      .limit(8),
  ]);

  const stats = [
    { label: t.dashboard.today, value: todayCount?.n ?? 0, icon: CalendarDays, href: "/appointments" },
    { label: t.dashboard.patients, value: patients?.n ?? 0, icon: Users, href: "/patients" },
    { label: t.dashboard.services, value: services?.n ?? 0, icon: Stethoscope, href: "/services" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted">{t.dashboard.hello}</p>
          <h1 className="text-2xl font-bold">{ctx.user.name}</h1>
        </div>
        <Link href="/appointments#new" className="btn-primary">
          <Plus className="size-4" /> {t.dashboard.quickAdd}
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, icon: Icon, href }) => (
          <Link key={label} href={href} className="card group flex items-center gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-md">
            <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700 transition group-hover:bg-brand-600 group-hover:text-white">
              <Icon className="size-6" />
            </span>
            <span>
              <span className="block text-3xl font-bold tabular-nums">{value}</span>
              <span className="text-sm text-muted">{label}</span>
            </span>
          </Link>
        ))}
      </div>

      <section className="card">
        <h2 className="border-b border-line px-5 py-4 font-semibold">{t.dashboard.upcoming}</h2>
        {upcoming.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted">{t.dashboard.noAppointments}</p>
        ) : (
          <ul>
            {upcoming.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 first:border-t-0">
                <div>
                  <p className="font-medium">{a.patient}</p>
                  <p className="text-xs text-muted">{locale === "ar" ? a.serviceAr : a.serviceEn}</p>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <span className="text-muted">{formatDateTime(a.startsAt, ctx.settings.timezone, locale)}</span>
                  <StatusBadge status={a.status} label={t.appointments.statuses[a.status]} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
