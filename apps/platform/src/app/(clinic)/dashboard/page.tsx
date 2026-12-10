import Link from "next/link";
import { and, asc, count, desc, eq, gt, gte, inArray, lt, lte, sql } from "drizzle-orm";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  CircleDollarSign,
  FilePlus2,
  HandCoins,
  Lock,
  LockOpen,
  Receipt,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { db, getOpenCashSession, schema, stockLevels } from "@keclinic/db";
import { StatusBadge } from "@/components/status-badge";
import { AnimatedList, BlurFade } from "@/components/ui/animated-list";
import { BorderBeam } from "@/components/ui/border-beam";
import { AreaChart, BarList } from "@/components/ui/charts";
import { Section } from "@/components/ui/page-header";
import { ShimmerLink } from "@/components/ui/shimmer-button";
import { StatCard } from "@/components/ui/stat-card";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { addDays, dayRange, minutesInZone, todayIn, zonedToUtc } from "@/lib/time";
import { cn, formatMoney, formatTime } from "@/lib/utils";
import { requireClinic } from "@/server/tenant";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const [ctx, { t, m, locale }] = await Promise.all([requireClinic(), getI18n()]);
  const tz = ctx.settings.timezone;
  const cur = ctx.settings.currency;
  const org = ctx.orgId;
  const today = todayIn(tz);
  const { start, end } = dayRange(today, tz);
  const monthStart = zonedToUtc(`${today.slice(0, 7)}-01`, tz);
  const prevMonthDay = addDays(`${today.slice(0, 7)}-01`, -1);
  const prevMonthStart = zonedToUtc(`${prevMonthDay.slice(0, 7)}-01`, tz);
  const prevSameDay = zonedToUtc(addDays(prevMonthDay.slice(0, 8) + today.slice(8, 10) <= prevMonthDay ? prevMonthDay.slice(0, 8) + today.slice(8, 10) : prevMonthDay, 1), tz);
  const from14 = addDays(today, -13);
  const thirty = zonedToUtc(addDays(today, -29), tz);
  const showBilling = ctx.features.has("billing") && can(ctx.role, "billing", "read");
  const showInv = ctx.features.has("inventory") && can(ctx.role, "inventory", "read");
  const pay = schema.payment;
  const inv = schema.invoice;
  const apt = schema.appointment;

  const sumPay = (a: Date, b: Date) =>
    db.select({ v: sql<string>`coalesce(sum(${pay.amount}), 0)` }).from(pay).where(and(eq(pay.organizationId, org), gte(pay.receivedAt, a), lt(pay.receivedAt, b)));

  const [
    schedule,
    [newPatients],
    [noShow],
    [payToday],
    [payMonth],
    [payPrev],
    [due],
    daily,
    topServices,
    levels,
    [expiring],
    session,
    recentPayments,
    recentAppointments,
  ] = await Promise.all([
    db
      .select({ id: apt.id, startsAt: apt.startsAt, status: apt.status, patient: schema.patient.fullName, patientId: schema.patient.id, serviceAr: schema.service.nameAr, serviceEn: schema.service.nameEn, provider: schema.user.name })
      .from(apt)
      .innerJoin(schema.patient, eq(schema.patient.id, apt.patientId))
      .leftJoin(schema.service, eq(schema.service.id, apt.serviceId))
      .leftJoin(schema.user, eq(schema.user.id, apt.providerUserId))
      .where(and(eq(apt.organizationId, org), gte(apt.startsAt, start), lt(apt.startsAt, end)))
      .orderBy(asc(apt.startsAt)),
    db.select({ n: count() }).from(schema.patient).where(and(eq(schema.patient.organizationId, org), gte(schema.patient.createdAt, monthStart))),
    db
      .select({ total: sql<number>`count(*) filter (where ${apt.status} in ('completed','no_show'))::int`, missed: sql<number>`count(*) filter (where ${apt.status} = 'no_show')::int` })
      .from(apt)
      .where(and(eq(apt.organizationId, org), gte(apt.startsAt, thirty), lt(apt.startsAt, end))),
    showBilling ? sumPay(start, end) : Promise.resolve([{ v: "0" }]),
    showBilling ? sumPay(monthStart, end) : Promise.resolve([{ v: "0" }]),
    showBilling ? sumPay(prevMonthStart, prevSameDay) : Promise.resolve([{ v: "0" }]),
    showBilling
      ? db.select({ v: sql<string>`coalesce(sum(${inv.total} - ${inv.paid}), 0)`, n: sql<number>`count(*)::int` }).from(inv).where(and(eq(inv.organizationId, org), inArray(inv.status, ["issued", "partial"])))
      : Promise.resolve([{ v: "0", n: 0 }]),
    showBilling
      ? db
          .select({ day: sql<string>`to_char(${pay.receivedAt} at time zone ${tz}, 'YYYY-MM-DD')`, v: sql<string>`sum(${pay.amount})` })
          .from(pay)
          .where(and(eq(pay.organizationId, org), gte(pay.receivedAt, zonedToUtc(from14, tz))))
          .groupBy(sql`1`)
      : Promise.resolve([]),
    showBilling
      ? db
          .select({ name: schema.invoiceItem.description, v: sql<string>`sum(${schema.invoiceItem.total})` })
          .from(schema.invoiceItem)
          .innerJoin(inv, eq(inv.id, schema.invoiceItem.invoiceId))
          .where(and(eq(inv.organizationId, org), gte(inv.issuedAt, monthStart), sql`${inv.status} <> 'void'`))
          .groupBy(schema.invoiceItem.description)
          .orderBy(sql`2 desc`)
          .limit(6)
      : Promise.resolve([]),
    showInv ? stockLevels(db, org) : Promise.resolve([]),
    showInv
      ? db.select({ n: count() }).from(schema.stockBatch).where(and(eq(schema.stockBatch.organizationId, org), gt(schema.stockBatch.quantity, "0"), lte(schema.stockBatch.expiresAt, addDays(today, 60))))
      : Promise.resolve([{ n: 0 }]),
    showBilling ? getOpenCashSession(db, org) : Promise.resolve(null),
    showBilling
      ? db
          .select({ id: pay.id, amount: pay.amount, method: pay.method, at: pay.receivedAt, patient: schema.patient.fullName, invoiceId: pay.invoiceId })
          .from(pay)
          .innerJoin(schema.patient, eq(schema.patient.id, pay.patientId))
          .where(eq(pay.organizationId, org))
          .orderBy(desc(pay.receivedAt))
          .limit(6)
      : Promise.resolve([]),
    db
      .select({ id: apt.id, at: apt.createdAt, patient: schema.patient.fullName, startsAt: apt.startsAt })
      .from(apt)
      .innerJoin(schema.patient, eq(schema.patient.id, apt.patientId))
      .where(eq(apt.organizationId, org))
      .orderBy(desc(apt.createdAt))
      .limit(6),
  ]);

  const byDay = new Map(daily.map((d) => [d.day, Number(d.v)]));
  const dayFmt = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  const series = Array.from({ length: 14 }, (_, i) => addDays(from14, i)).map((d) => ({ label: dayFmt.format(new Date(`${d}T12:00:00Z`)), value: byDay.get(d) ?? 0 }));
  const month = Number(payMonth?.v ?? 0);
  const prev = Number(payPrev?.v ?? 0);
  const change = prev > 0 ? Math.round(((month - prev) / prev) * 100) : null;
  const low = levels.filter((l) => l.low);
  const noShowRate = noShow && noShow.total > 0 ? Math.round((noShow.missed / noShow.total) * 100) : 0;
  const hour = Math.floor(minutesInZone(new Date(), tz) / 60);
  const hello = locale === "ar" ? (hour < 12 ? "صباح الخير" : "مساء الخير") : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const active = schedule.filter((s) => s.status !== "cancelled");
  const doneCount = schedule.filter((s) => s.status === "completed").length;
  const dateLabel = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: tz }).format(new Date());

  type Act = { key: string; at: Date; icon: typeof Wallet; tone: string; text: string; sub: string; href: string };
  const activity: Act[] = [
    ...recentPayments.map((p) => ({ key: p.id, at: p.at, icon: Wallet, tone: "bg-emerald-50 text-emerald-700", text: m.dash.paymentFrom(p.patient), sub: `${formatMoney(p.amount, cur, locale)} · ${m.money.methods[p.method]}`, href: `/finance/invoices/${p.invoiceId}` })),
    ...recentAppointments.map((a) => ({ key: a.id, at: a.at, icon: CalendarPlus, tone: "bg-sky-50 text-sky-700", text: a.patient, sub: `${m.calendar.newBooking} · ${formatTime(a.startsAt, tz, locale)}`, href: `/appointments?d=${todayIn(tz, a.startsAt)}&a=${a.id}` })),
  ]
    .sort((x, y) => y.at.getTime() - x.at.getTime())
    .slice(0, 7);

  const alerts = [
    ...(low.length ? [{ icon: Boxes, text: `${m.dash.lowStock}: ${low.slice(0, 3).map((l) => l.name).join("، ")}${low.length > 3 ? "…" : ""}`, href: "/inventory?f=low", tone: "text-red-700 bg-red-50" }] : []),
    ...(expiring && expiring.n > 0 ? [{ icon: CalendarClock, text: `${m.dash.expiringSoon}: ${expiring.n}`, href: "/inventory", tone: "text-amber-800 bg-amber-50" }] : []),
    ...(due && due.n > 0 ? [{ icon: Receipt, text: `${m.dash.unpaid}: ${due.n} · ${formatMoney(due.v, cur, locale)}`, href: "/finance/invoices?s=unpaid", tone: "text-amber-800 bg-amber-50" }] : []),
    ...(showBilling && !session ? [{ icon: Lock, text: m.dash.cashClosed, href: "/finance/cash", tone: "text-zinc-700 bg-zinc-100" }] : []),
  ];

  return (
    <div className="space-y-6">
      <BlurFade>
        <section className="card relative overflow-hidden">
          <div aria-hidden className="absolute inset-0 overflow-hidden">
            <div className="animate-aurora absolute -top-1/2 -start-1/4 h-[200%] w-[80%] rounded-full bg-[radial-gradient(closest-side,oklch(0.9_0.08_175/0.7),transparent)] blur-2xl" />
            <div className="animate-aurora absolute -bottom-1/2 -end-1/4 h-[160%] w-[60%] rounded-full bg-[radial-gradient(closest-side,oklch(0.92_0.06_220/0.6),transparent)] blur-2xl [animation-delay:-6s]" />
            <div className="grid-pattern absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
          </div>
          <BorderBeam size={220} duration={14} />
          <div className="relative flex flex-wrap items-end justify-between gap-6 p-6 sm:p-8">
            <div>
              <p className="text-sm text-muted">{dateLabel}</p>
              <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
                {hello}{locale === "ar" ? "، " : ", "}<span className="shimmer-text text-brand-700">{ctx.user.name.split(" ")[0]}</span>
              </h1>
              <p className="mt-2 text-sm text-ink/70">
                {m.calendar.count(active.length)} · {doneCount}/{active.length} {t.appointments.statuses.completed}
                {showBilling && (
                  <span className={cn("ms-3 badge gap-1", session ? "bg-emerald-50 text-emerald-800" : "bg-zinc-100 text-zinc-600")}>
                    {session ? <LockOpen className="size-3" /> : <Lock className="size-3" />}
                    {session ? m.dash.cashOpen : m.dash.cashClosed}
                  </span>
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <ShimmerLink href="/appointments#new"><CalendarPlus className="size-4" />{t.dashboard.quickAdd}</ShimmerLink>
              {showBilling && can(ctx.role, "billing", "collect") && <Link href="/finance/invoices/new" className="btn-outline bg-white/80"><FilePlus2 className="size-4" />{m.invoices.new}</Link>}
              <Link href="/patients?new=1" className="btn-outline bg-white/80"><UserPlus className="size-4" />{t.patients.add}</Link>
            </div>
          </div>
        </section>
      </BlurFade>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t.dashboard.today} value={active.length} locale={locale} icon={CalendarDays} href="/appointments" hint={`${doneCount} ${t.appointments.statuses.completed}`} />
        {showBilling ? (
          <>
            <StatCard label={m.dash.revenueToday} value={Number(payToday?.v ?? 0)} currency={cur} locale={locale} icon={CircleDollarSign} tone="good" beam href="/finance/cash" />
            <StatCard
              label={m.dash.revenueMonth}
              value={month}
              currency={cur}
              locale={locale}
              icon={TrendingUp}
              tone="info"
              href="/finance/reports"
              hint={
                change !== null ? (
                  <span className={cn("inline-flex items-center gap-0.5 font-medium", change >= 0 ? "text-emerald-700" : "text-red-700")}>
                    {change >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                    {Math.abs(change)}% {m.dash.vsLast}
                  </span>
                ) : undefined
              }
            />
            <StatCard label={m.dash.outstanding} value={Number(due?.v ?? 0)} currency={cur} locale={locale} icon={HandCoins} tone="warn" href="/finance/invoices?s=unpaid" hint={`${due?.n ?? 0} ${m.reports.invoices}`} />
          </>
        ) : (
          <>
            <StatCard label={m.dash.newPatients} value={newPatients?.n ?? 0} locale={locale} icon={Users} href="/patients" />
            <StatCard label={m.dash.noShowRate} value={noShowRate} locale={locale} icon={AlertTriangle} tone={noShowRate > 15 ? "bad" : "info"} hint="%" />
          </>
        )}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          {showBilling && (
            <Section title={m.dash.last14} action={<Link href="/finance/reports" className="text-xs font-medium text-brand-700 hover:underline">{m.nav.reports}</Link>}>
              <div className="p-4">
                <AreaChart data={series} currency={cur} locale={locale} label={m.dash.last14} height={200} />
              </div>
            </Section>
          )}

          <Section title={m.dash.todaySchedule} action={<Link href="/appointments" className="text-xs font-medium text-brand-700 hover:underline">{m.nav.calendar}</Link>}>
            {schedule.length === 0 ? (
              <div className="dot-pattern px-5 py-12 text-center text-sm text-muted">{t.dashboard.noAppointments}</div>
            ) : (
              <AnimatedList>
                {schedule.map((a) => (
                  <Link key={a.id} href={`/appointments?a=${a.id}`} className="flex items-center gap-4 border-t border-line px-5 py-3 transition hover:bg-brand-50/40">
                    <span className="w-16 shrink-0 text-sm font-semibold tabular-nums text-brand-700">{formatTime(a.startsAt, tz, locale)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{a.patient}</span>
                      <span className="block truncate text-xs text-muted">{(locale === "ar" ? a.serviceAr : a.serviceEn) ?? "—"}{a.provider ? ` · ${a.provider}` : ""}</span>
                    </span>
                    <StatusBadge status={a.status} label={t.appointments.statuses[a.status]} />
                  </Link>
                ))}
              </AnimatedList>
            )}
          </Section>
        </div>

        <div className="space-y-6">
          <Section title={m.dash.alerts}>
            {alerts.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-emerald-700">{m.dash.noAlerts}</p>
            ) : (
              <AnimatedList className="space-y-2 p-3">
                {alerts.map((al, i) => (
                  <Link key={i} href={al.href} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition hover:brightness-95", al.tone)}>
                    <al.icon className="size-4 shrink-0" />
                    <span className="line-clamp-2">{al.text}</span>
                  </Link>
                ))}
              </AnimatedList>
            )}
          </Section>

          {showBilling && topServices.length > 0 && (
            <Section title={m.dash.topServices}>
              <div className="p-5">
                <BarList data={topServices.map((s) => ({ label: s.name, value: Number(s.v) }))} currency={cur} locale={locale} />
              </div>
            </Section>
          )}

          <Section title={m.dash.activity}>
            {activity.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted">—</p>
            ) : (
              <AnimatedList className="p-2">
                {activity.map((x) => (
                  <Link key={x.key} href={x.href} className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-black/[0.03]">
                    <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", x.tone)}><x.icon className="size-4" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{x.text}</span>
                      <span className="block truncate text-xs text-muted">{x.sub}</span>
                    </span>
                    <span className="shrink-0 text-[11px] text-muted">{formatTime(x.at, tz, locale)}</span>
                  </Link>
                ))}
              </AnimatedList>
            )}
          </Section>

          {!showBilling && (
            <div className="grid grid-cols-2 gap-4">
              <StatCard label={m.dash.newPatients} value={newPatients?.n ?? 0} locale={locale} icon={Users} />
              <StatCard label={m.dash.noShowRate} value={noShowRate} locale={locale} icon={AlertTriangle} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
