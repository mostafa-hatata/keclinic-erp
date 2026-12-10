import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { CalendarClock } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { PortalForm } from "@/components/care/portal-form";
import { PublicShell } from "@/components/public-shell";
import { careDictionaries } from "@/lib/dict-care";
import { getI18n } from "@/lib/i18n";
import { hhmm } from "@/lib/slots";
import { addDays, isDateString, todayIn } from "@/lib/time";
import { cn, formatDateTime } from "@/lib/utils";
import { rescheduleFromPortal } from "@/server/actions/portal-care";
import { daySlots } from "@/server/booking";
import { portalContext } from "@/server/portal-page";

export const metadata = { title: "Change time", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export const dynamic = "force-dynamic";

export default async function ReschedulePage({ params, searchParams }: { params: Promise<{ token: string; id: string }>; searchParams: Promise<{ date?: string }> }) {
  const [{ token, id }, sp, { t, f, locale }] = await Promise.all([params, searchParams, getI18n()]);
  const ctx = await portalContext(token);
  const [a] = await db
    .select({ a: schema.appointment, doctor: schema.user.name })
    .from(schema.appointment)
    .leftJoin(schema.user, eq(schema.user.id, schema.appointment.providerUserId))
    .where(and(eq(schema.appointment.id, id), eq(schema.appointment.patientId, ctx.p.id), eq(schema.appointment.organizationId, ctx.p.organizationId), inArray(schema.appointment.status, ["booked", "confirmed"])))
    .limit(1);
  if (!a || !a.a.providerUserId) notFound();
  const d = careDictionaries[locale];
  const tz = ctx.settings.timezone;
  const today = todayIn(tz);
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i));
  const date = isDateString(sp.date) && days.includes(sp.date) ? sp.date : days[0]!;
  const duration = Math.max(5, Math.round((a.a.endsAt.getTime() - a.a.startsAt.getTime()) / 60_000));
  const slots = (await daySlots(ctx.p.organizationId, tz, date, duration, [a.a.providerUserId], a.a.id, a.a.workplaceId ?? undefined)).get(a.a.providerUserId) ?? [];
  const dayLabel = (x: string) => new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }).format(new Date(`${x}T12:00:00Z`));
  const timeLabel = (m: number) => new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { timeZone: "UTC", hour: "numeric", minute: "2-digit" }).format(new Date(`2000-01-01T${hhmm(m)}:00Z`));

  return (
    <PublicShell clinic={ctx.clinic} langLabel={t.common.language} footer={f.booking.poweredBy}>
      <section className="card space-y-1 p-5">
        <h1 className="flex items-center gap-2 text-xl font-bold"><CalendarClock className="size-5 text-brand-600" />{d.reschedule.title}</h1>
        <p className="text-sm text-muted">{d.reschedule.current}: {formatDateTime(a.a.startsAt, tz, locale)}{a.doctor ? ` · ${a.doctor}` : ""}</p>
      </section>
      <section className="card space-y-4 p-5">
        <h2 className="text-sm font-semibold">{d.reschedule.pickDay}</h2>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {days.map((x) => (
            <Link key={x} href={`?date=${x}`} scroll={false} className={cn("badge shrink-0 py-2", x === date ? "bg-brand-600 text-white" : "bg-white ring-1 ring-line")}>{dayLabel(x)}</Link>
          ))}
        </div>
        {slots.length === 0 ? (
          <p className="rounded-xl bg-zinc-50 p-4 text-sm text-muted">{d.reschedule.noSlots}</p>
        ) : (
          <PortalForm action={rescheduleFromPortal} submitLabel={d.reschedule.confirm} errors={d.errors} className="space-y-4">
            <input type="hidden" name="token" value={token} />
            <input type="hidden" name="appointmentId" value={id} />
            <input type="hidden" name="date" value={date} />
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {slots.map((m) => (
                <label key={m} className="cursor-pointer rounded-xl border border-line py-2 text-center text-sm tabular-nums has-[:checked]:border-brand-600 has-[:checked]:bg-brand-600 has-[:checked]:text-white">
                  <input type="radio" name="minute" value={m} required className="sr-only" />{timeLabel(m)}
                </label>
              ))}
            </div>
          </PortalForm>
        )}
      </section>
      <Link href={`/p/${token}`} className="block text-center text-sm text-muted hover:text-brand-700">{d.back}</Link>
    </PublicShell>
  );
}
