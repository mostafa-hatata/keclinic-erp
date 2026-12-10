import Link from "next/link";
import { and, asc, eq, gte, lte } from "drizzle-orm";
import { CalendarX2, Hourglass, MessageCircle } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { Pill } from "@/components/extra/pill";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { extraDictionaries } from "@/lib/dict-extra";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { minutesInZone, todayIn } from "@/lib/time";
import { formatDate, formatDateTime } from "@/lib/utils";
import { addWaitlistAction, offerSlot, setWaitlistStatus } from "@/server/actions/extra";
import { lookupPatients, lookupProviders, lookupServices } from "@/server/lookups";
import { requireFeature, requirePermission } from "@/server/tenant";

export const metadata = { title: "Waitlist" };

const fits = (tod: string, minutes: number) =>
  tod === "any" || (tod === "morning" && minutes < 12 * 60) || (tod === "afternoon" && minutes >= 12 * 60 && minutes < 17 * 60) || (tod === "evening" && minutes >= 17 * 60);

export default async function WaitlistPage({ searchParams }: { searchParams: Promise<{ patient?: string }> }) {
  await requireFeature("appointments");
  const [ctx, { locale }, sp] = await Promise.all([requirePermission("appointment", "read"), getI18n(), searchParams]);
  const x = extraDictionaries[locale];
  const w = x.waitlist;
  const tz = ctx.settings.timezone;
  const today = todayIn(tz);
  const now = new Date();
  const [entries, freed, patients, services, providers] = await Promise.all([
    db
      .select({ e: schema.waitlistEntry, patient: schema.patient.fullName, phone: schema.patient.phone, serviceAr: schema.service.nameAr, serviceEn: schema.service.nameEn, doctor: schema.user.name })
      .from(schema.waitlistEntry)
      .innerJoin(schema.patient, eq(schema.patient.id, schema.waitlistEntry.patientId))
      .leftJoin(schema.service, eq(schema.service.id, schema.waitlistEntry.serviceId))
      .leftJoin(schema.user, eq(schema.user.id, schema.waitlistEntry.providerUserId))
      .where(and(eq(schema.waitlistEntry.organizationId, ctx.orgId), eq(schema.waitlistEntry.status, "waiting")))
      .orderBy(asc(schema.waitlistEntry.createdAt)),
    db
      .select({ a: schema.appointment, serviceAr: schema.service.nameAr, serviceEn: schema.service.nameEn, doctor: schema.user.name })
      .from(schema.appointment)
      .leftJoin(schema.service, eq(schema.service.id, schema.appointment.serviceId))
      .leftJoin(schema.user, eq(schema.user.id, schema.appointment.providerUserId))
      .where(
        and(
          eq(schema.appointment.organizationId, ctx.orgId),
          eq(schema.appointment.status, "cancelled"),
          gte(schema.appointment.startsAt, now),
          lte(schema.appointment.startsAt, new Date(now.getTime() + 14 * 86_400_000)),
        ),
      )
      .orderBy(asc(schema.appointment.startsAt))
      .limit(30),
    lookupPatients(ctx.orgId),
    lookupServices(ctx.orgId, locale),
    lookupProviders(ctx.orgId),
  ]);
  const manage = can(ctx.role, "appointment", "create");
  const svcName = (ar: string | null, en: string | null) => (locale === "ar" ? ar : en);
  const matchesFor = (a: (typeof freed)[number]["a"]) => {
    const day = todayIn(tz, a.startsAt);
    const mins = minutesInZone(a.startsAt, tz);
    return entries.filter(
      ({ e }) =>
        e.patientId !== a.patientId &&
        (!e.serviceId || e.serviceId === a.serviceId) &&
        (!e.providerUserId || e.providerUserId === a.providerUserId) &&
        e.fromDate <= day &&
        (!e.toDate || e.toDate >= day) &&
        fits(e.timeOfDay, mins),
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader title={w.title} subtitle={w.subtitle} icon={Hourglass} />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Section title={w.freed}>
            <p className="px-5 pt-3 text-xs text-muted">{w.freedHint}</p>
            {freed.length === 0 ? (
              <p className="px-5 py-6 text-center text-sm text-muted">{w.noFreed}</p>
            ) : (
              <ul className="py-2">
                {freed.map(({ a, serviceAr, serviceEn, doctor }) => {
                  const ms = matchesFor(a);
                  return (
                    <li key={a.id} className="border-t border-line px-5 py-3 first:border-t-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="flex items-center gap-2 font-medium"><CalendarX2 className="size-4 text-zinc-400" />{formatDateTime(a.startsAt, tz, locale)}</p>
                        <span className="text-xs text-muted">{svcName(serviceAr, serviceEn) ?? "—"}{doctor ? ` · ${doctor}` : ""}</span>
                      </div>
                      <p className="mt-1 text-xs text-muted">{w.matches(ms.length)}</p>
                      {ms.length > 0 && (
                        <ul className="mt-2 flex flex-wrap gap-2">
                          {ms.slice(0, 5).map(({ e, patient }) => (
                            <li key={e.id} className="flex items-center gap-1 rounded-full border border-line bg-white py-0.5 pe-1 ps-3 text-sm">
                              {patient}
                              <form action={offerSlot} target="_blank">
                                <input type="hidden" name="id" value={e.id} />
                                <input type="hidden" name="at" value={a.startsAt.toISOString()} />
                                <button className="grid size-7 place-items-center rounded-full text-emerald-700 hover:bg-emerald-50" aria-label={x.common.whatsapp}><MessageCircle className="size-4" /></button>
                              </form>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>

          <Section title={`${w.title} (${entries.length})`}>
            {entries.length === 0 ? (
              <EmptyState icon={Hourglass} title={w.empty} hint={w.emptyHint} />
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{x.common.patient}</th>
                      <th>{x.common.service}</th>
                      <th>{w.from}</th>
                      <th>{w.timeOfDay}</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map(({ e, patient, phone, serviceAr, serviceEn, doctor }) => {
                      const days = Math.max(0, Math.floor((now.getTime() - e.createdAt.getTime()) / 86_400_000));
                      return (
                        <tr key={e.id}>
                          <td>
                            <Link href={`/patients/${e.patientId}`} className="font-medium hover:text-brand-700">{patient}</Link>
                            <p className="text-xs text-muted" dir="ltr">{phone}</p>
                            <p className="text-xs text-muted">{w.waitingFor(days)}</p>
                          </td>
                          <td>
                            {svcName(serviceAr, serviceEn) ?? x.common.anyService}
                            <p className="text-xs text-muted">{doctor ?? x.common.anyDoctor}</p>
                          </td>
                          <td className="text-sm">
                            {formatDate(e.fromDate, tz, locale)}
                            {e.toDate && <p className="text-xs text-muted">→ {formatDate(e.toDate, tz, locale)}</p>}
                          </td>
                          <td><Pill status="waiting" label={w.times[e.timeOfDay]} />{e.notes && <p className="mt-1 max-w-48 truncate text-xs text-muted">{e.notes}</p>}</td>
                          <td>
                            {manage && (
                              <div className="flex justify-end gap-1">
                                <Link href={`/appointments?patient=${e.patientId}#new`} className="btn-outline px-2 py-1 text-xs">{w.book}</Link>
                                <form action={setWaitlistStatus}>
                                  <input type="hidden" name="id" value={e.id} />
                                  <input type="hidden" name="status" value="booked" />
                                  <button className="btn-ghost px-2 py-1 text-xs">{w.markBooked}</button>
                                </form>
                                <form action={setWaitlistStatus}>
                                  <input type="hidden" name="id" value={e.id} />
                                  <input type="hidden" name="status" value="removed" />
                                  <button className="btn-ghost px-2 py-1 text-xs text-red-700">{x.common.remove}</button>
                                </form>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        </div>

        {manage && (
          <section id="add" className="card h-fit p-5">
            <h2 className="mb-4 font-semibold">{w.add}</h2>
            <ActionForm action={addWaitlistAction} submitLabel={x.common.add} pendingLabel="…" errors={x.errors} className="grid gap-3">
              <div>
                <label className="label" htmlFor="patientId">{x.common.patient}</label>
                <select id="patientId" name="patientId" className="input" required defaultValue={sp.patient ?? ""}>
                  <option value="" disabled>{x.common.pickPatient}</option>
                  {patients.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.phone}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="serviceId">{x.common.service}</label>
                <select id="serviceId" name="serviceId" className="input" defaultValue="">
                  <option value="">{x.common.anyService}</option>
                  {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="providerUserId">{x.common.doctor}</label>
                <select id="providerUserId" name="providerUserId" className="input" defaultValue="">
                  <option value="">{x.common.anyDoctor}</option>
                  {providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="label" htmlFor="fromDate">{w.from}</label>
                  <input id="fromDate" name="fromDate" type="date" className="input" required defaultValue={today} />
                </div>
                <div>
                  <label className="label" htmlFor="toDate">{w.to}</label>
                  <input id="toDate" name="toDate" type="date" className="input" />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="timeOfDay">{w.timeOfDay}</label>
                <select id="timeOfDay" name="timeOfDay" className="input" defaultValue="any">
                  {Object.entries(w.times).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <input name="notes" className="input" placeholder={x.common.notes} maxLength={500} />
            </ActionForm>
          </section>
        )}
      </div>
    </div>
  );
}
