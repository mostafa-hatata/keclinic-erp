import { intlTag, pick } from "@/lib/locale";
import Link from "next/link";
import { and, asc, count, eq, gt, gte, inArray, lt, lte, sql } from "drizzle-orm";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  CircleDollarSign,
  ClipboardList,
  DoorOpen,
  FilePlus2,
  FlaskConical,
  HandCoins,
  Hourglass,
  ListChecks,
  Lock,
  Receipt,
  RefreshCcw,
  Stethoscope,
  TrendingUp,
  UserPlus,
  Users,
  CheckCircle2,
} from "lucide-react";
import { db, getOpenCashSession, schema, stockLevels } from "@keclinic/db";
import { GettingStarted, type StartStep } from "@/components/getting-started";
import { StatusBadge } from "@/components/status-badge";
import { VisitButton } from "@/components/workflow/visit-button";
import { workflowDict } from "@/lib/dict-workflow";
import { shellDictionaries } from "@/lib/dict-shell";
import { dashboardDict } from "@/lib/dict-dashboard";
import { AreaChart, BarList } from "@/components/ui/charts";
import { Section } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { roleHas } from "@/lib/freelance";
import { colorOf } from "@/lib/colors";
import { addDays, dayRange, minutesInZone, todayIn, zonedToUtc } from "@/lib/time";
import { cn, formatMoney, formatTime } from "@/lib/utils";
import { deskStatus } from "@/server/actions/desk";
import { lookupProviders } from "@/server/lookups";
import { requireClinic } from "@/server/tenant";

export const metadata = { title: "Dashboard" };

/**
 * Home. Built around how a clinic day actually runs:
 * 1. who is with the doctor, who is next, who is waiting (one tap to call in / finish),
 * 2. today's appointments as a timeline with the flags a doctor checks first (first visit, allergy, intake),
 * 3. what is waiting on this person (intake forms, lab results, recalls, unpaid...),
 * 4. money last, and only for people who handle it.
 * A doctor without "read_all" only ever sees their own patients here.
 */
export default async function Dashboard({ searchParams }: { searchParams: Promise<{ scope?: string }> }) {
  const [ctx, { t, m, locale }, sp] = await Promise.all([requireClinic(), getI18n(), searchParams]);
  const dd = dashboardDict[locale];
  const tz = ctx.settings.timezone;
  const cur = ctx.settings.currency;
  const org = ctx.orgId;
  const me = ctx.user.id;
  const today = todayIn(tz);
  const { start, end } = dayRange(today, tz);
  const monthStart = zonedToUtc(`${today.slice(0, 7)}-01`, tz);
  const prevMonthDay = addDays(`${today.slice(0, 7)}-01`, -1);
  const prevMonthStart = zonedToUtc(`${prevMonthDay.slice(0, 7)}-01`, tz);
  const prevSameDay = zonedToUtc(addDays(prevMonthDay.slice(0, 8) + today.slice(8, 10) <= prevMonthDay ? prevMonthDay.slice(0, 8) + today.slice(8, 10) : prevMonthDay, 1), tz);
  const from14 = addDays(today, -13);
  const thirty = zonedToUtc(addDays(today, -29), tz);

  const r = ctx.role;
  const readAll = can(r, "appointment", "read_all");
  const isDoctor = roleHas(r, "doctor");
  // Doctors without read_all: always their own list. Everyone else: the clinic, or "mine" on request.
  const mineOnly = !readAll || sp.scope === "mine";
  const showBilling = ctx.features.has("billing") && can(r, "billing", "read");
  const showInv = ctx.features.has("inventory") && can(r, "inventory", "read");
  const showMedical = can(r, "medical", "read");
  const showCrm = ctx.features.has("crm") && can(r, "crm", "read");
  const canUpdate = can(r, "appointment", "update");
  const canBook = ctx.features.has("appointments") && can(r, "appointment", "create");
  const pay = schema.payment;
  const inv = schema.invoice;
  const apt = schema.appointment;
  const scoped = mineOnly ? eq(apt.providerUserId, me) : undefined;
  const startIso = start.toISOString();
  const endIso = end.toISOString();
  const scopedSql = mineOnly ? sql`and a.provider_user_id = ${me}` : sql``;

  const sumPay = (a: Date, b: Date) =>
    db.select({ v: sql<string>`coalesce(sum(${pay.amount}), 0)` }).from(pay).where(and(eq(pay.organizationId, org), gte(pay.receivedAt, a), lt(pay.receivedAt, b)));

  const [schedule, [newPatients], [noShow], [payToday], [payMonth], [payPrev], [due], daily, topServices, levels, [expiring], session, [todo], providers, [setup]] = await Promise.all([
    db
      .select({
        id: apt.id,
        startsAt: apt.startsAt,
        status: apt.status,
        checkedInAt: apt.checkedInAt,
        startedAt: apt.startedAt,
        queueNumber: apt.queueNumber,
        providerUserId: apt.providerUserId,
        patient: schema.patient.fullName,
        patientId: schema.patient.id,
        alert: schema.patient.alert,
        tags: schema.patient.tags,
        serviceAr: schema.service.nameAr,
        serviceEn: schema.service.nameEn,
        firstVisit: sql<boolean>`not exists(select 1 from appointment p where p.patient_id = "appointment"."patient_id" and p.status = 'completed' and p.id <> "appointment"."id" and p.starts_at < "appointment"."starts_at")`,
        lastVisit: sql<string | null>`(select max(p.starts_at) from appointment p where p.patient_id = "appointment"."patient_id" and p.status = 'completed' and p.starts_at < ${startIso}::timestamptz)`,
        intakeOpen: showMedical
          ? sql<boolean>`exists(select 1 from intake_form f where f.patient_id = "appointment"."patient_id" and f.reviewed_at is null)`
          : sql<boolean>`false`,
      })
      .from(apt)
      .innerJoin(schema.patient, eq(schema.patient.id, apt.patientId))
      .leftJoin(schema.service, eq(schema.service.id, apt.serviceId))
      .where(and(eq(apt.organizationId, org), gte(apt.startsAt, start), lt(apt.startsAt, end), scoped))
      .orderBy(asc(apt.startsAt)),
    db
      .select({ n: count() })
      .from(schema.patient)
      .where(
        and(
          eq(schema.patient.organizationId, org),
          gte(schema.patient.createdAt, monthStart),
          mineOnly ? sql`exists(select 1 from appointment a where a.patient_id = ${schema.patient.id} and a.provider_user_id = ${me})` : undefined,
        ),
      ),
    db
      .select({ total: sql<number>`count(*) filter (where ${apt.status} in ('completed','no_show'))::int`, missed: sql<number>`count(*) filter (where ${apt.status} = 'no_show')::int` })
      .from(apt)
      .where(and(eq(apt.organizationId, org), gte(apt.startsAt, thirty), lt(apt.startsAt, end), scoped)),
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
    // Everything that is waiting on this person, in one round trip.
    db
      .select({
        intake: showMedical
          ? sql<number>`(select count(distinct f.patient_id)::int from intake_form f where f.organization_id = ${org} and f.reviewed_at is null and f.patient_id in (select a.patient_id from appointment a where a.organization_id = ${org} and a.starts_at >= ${startIso}::timestamptz and a.starts_at < ${endIso}::timestamptz and a.status <> 'cancelled' ${scopedSql}))`
          : sql<number>`0`,
        labsBack: showMedical
          ? sql<number>`(select count(*)::int from lab_order o where o.organization_id = ${org} and o.status = 'received' ${mineOnly ? sql`and o.provider_user_id = ${me}` : sql``})`
          : sql<number>`0`,
        labsLate: showMedical
          ? sql<number>`(select count(*)::int from lab_order o where o.organization_id = ${org} and o.status = 'sent' and o.due_on < ${today}::date ${mineOnly ? sql`and o.provider_user_id = ${me}` : sql``})`
          : sql<number>`0`,
        recalls: showCrm ? sql<number>`(select count(*)::int from crm_recall c where c.organization_id = ${org} and c.status = 'due' and c.due_at <= now())` : sql<number>`0`,
        tasks: showCrm
          ? sql<number>`(select count(*)::int from crm_task k where k.organization_id = ${org} and k.status = 'open' and k.due_at < ${endIso}::timestamptz ${can(r, "crm", "manage") ? sql`` : sql`and k.assigned_user_id = ${me}`})`
          : sql<number>`0`,
        waitlist: canBook ? sql<number>`(select count(*)::int from waitlist_entry w where w.organization_id = ${org} and w.status = 'waiting')` : sql<number>`0`,
      })
      .from(sql`(select 1) as one`),
    readAll ? lookupProviders(org) : Promise.resolve([]),
    can(r, "settings", "update")
      ? db
          .select({
            pricedServices: sql<number>`(select count(*)::int from ${schema.service} where ${schema.service.organizationId} = ${org} and ${schema.service.price} > 0)`,
            resources: sql<number>`(select count(*)::int from ${schema.resource} where ${schema.resource.organizationId} = ${org})`,
            patients: sql<number>`(select count(*)::int from ${schema.patient} where ${schema.patient.organizationId} = ${org})`,
            appointments: sql<number>`(select count(*)::int from ${apt} where ${apt.organizationId} = ${org})`,
            cashSessions: sql<number>`(select count(*)::int from ${schema.cashSession} where ${schema.cashSession.organizationId} = ${org})`,
          })
          .from(sql`(select 1) as one`)
      : Promise.resolve([null]),
  ]);

  // The first-run checklist is for whoever sets the clinic up, not for a doctor who was invited in.
  const steps: StartStep[] | null = setup
    ? [
        { key: "services", href: "/services", done: setup.pricedServices > 0 },
        { key: "resources", href: "/resources", done: setup.resources > 0 },
        { key: "patient", href: "/patients?new=1", done: setup.patients > 0 },
        { key: "booking", href: "/appointments#new", done: setup.appointments > 0 },
        ...(showBilling ? [{ key: "cash" as const, href: "/finance/cash", done: setup.cashSessions > 0 }] : []),
      ]
    : null;

  // ---- numbers and wording -------------------------------------------------
  const num = new Intl.NumberFormat(intlTag(locale));
  const n = (v: number) => num.format(v);
  const now = Date.now();
  const minsSince = (d: Date | null) => (d ? Math.max(0, Math.round((now - d.getTime()) / 60_000)) : 0);
  const svc = (a: (typeof schedule)[number]) => (locale === "ar" ? a.serviceAr : a.serviceEn) ?? "";
  const dayFmt = new Intl.DateTimeFormat(intlTag(locale), { day: "numeric", month: "short", timeZone: "UTC" });
  const visitFmt = new Intl.DateTimeFormat(intlTag(locale), { day: "numeric", month: "short", year: "2-digit", timeZone: tz });

  const byDay = new Map(daily.map((d) => [d.day, Number(d.v)]));
  const series = Array.from({ length: 14 }, (_, i) => addDays(from14, i)).map((d) => ({ label: dayFmt.format(new Date(`${d}T12:00:00Z`)), value: byDay.get(d) ?? 0 }));
  const month = Number(payMonth?.v ?? 0);
  const prev = Number(payPrev?.v ?? 0);
  const change = prev > 0 ? Math.round(((month - prev) / prev) * 100) : null;
  const low = levels.filter((l) => l.low);
  const noShowRate = noShow && noShow.total > 0 ? Math.round((noShow.missed / noShow.total) * 100) : 0;

  const active = schedule.filter((s) => s.status !== "cancelled" && s.status !== "no_show");
  const seen = schedule.filter((s) => s.status === "completed").length;
  const inside = schedule.filter((s) => s.status === "in_session");
  const waiting = schedule.filter((s) => s.status === "arrived").sort((a, b) => (a.queueNumber ?? 0) - (b.queueNumber ?? 0) || a.startsAt.getTime() - b.startsAt.getTime());
  const coming = schedule.filter((s) => s.status === "booked" || s.status === "confirmed");
  const next = waiting[0] ?? coming[0] ?? null;
  const left = active.length - seen;

  const hour = Math.floor(minutesInZone(new Date(), tz) / 60);
  const hello = pick(locale, {
    ar: hour < 12 ? "صباح الخير" : "مساء الخير",
    en: hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening",
    ru: hour < 12 ? "Доброе утро" : hour < 18 ? "Добрый день" : "Добрый вечер",
    de: hour < 12 ? "Guten Morgen" : hour < 18 ? "Guten Tag" : "Guten Abend",
  });
  const first = ctx.user.name.split(" ")[0] ?? "";
  const who = isDoctor ? `${dd.dr} ${first}` : first;
  const dateLabel = new Intl.DateTimeFormat(intlTag(locale), { weekday: "long", day: "numeric", month: "long", timeZone: tz }).format(new Date());
  const summary = [
    active.length === 0 ? dd.summary.none : left === 0 ? dd.summary.allDone(n(active.length)) : dd.summary.left(n(left), n(active.length)),
    ...(waiting.length ? [dd.summary.waiting(n(waiting.length))] : []),
  ].join(" · ");

  const provider = (id: string | null) => providers.find((p) => p.id === id);
  const showProvider = !mineOnly && providers.length > 1;
  const hasMine = readAll && schedule.some((s) => s.providerUserId === me);
  const hasOthers = readAll && schedule.some((s) => s.providerUserId !== me);
  // Can this person act on a visit from the dashboard (their own patient, or anyone with read_all)?
  const mayAct = (a: { providerUserId: string | null }) => canUpdate && (readAll || a.providerUserId === me);
  // ...and open its doctor screen (the visit page shows other doctors' visits only with read_all)
  const mayOpen = (a: { providerUserId: string | null }) => showMedical && (readAll || a.providerUserId === me);
  const vl = workflowDict[locale].visit;

  type Todo = { icon: typeof Lock; text: string; href: string; tone: string };
  const sep = locale === "ar" ? "، " : ", ";
  const todos: Todo[] = [
    ...(todo?.intake ? [{ icon: ClipboardList, text: dd.todo.intake(n(todo.intake)), href: "/reception", tone: "bg-sky-50 text-sky-800" }] : []),
    ...(todo?.labsBack ? [{ icon: FlaskConical, text: dd.todo.labsBack(n(todo.labsBack)), href: "/labs", tone: "bg-emerald-50 text-emerald-800" }] : []),
    ...(todo?.labsLate ? [{ icon: FlaskConical, text: dd.todo.labsLate(n(todo.labsLate)), href: "/labs", tone: "bg-amber-50 text-amber-800" }] : []),
    ...(todo?.recalls ? [{ icon: RefreshCcw, text: dd.todo.recalls(n(todo.recalls)), href: "/crm/recalls", tone: "bg-violet-50 text-violet-800" }] : []),
    ...(todo?.tasks ? [{ icon: ListChecks, text: dd.todo.tasks(n(todo.tasks)), href: "/crm/tasks", tone: "bg-violet-50 text-violet-800" }] : []),
    ...(todo?.waitlist ? [{ icon: Hourglass, text: dd.todo.waitlist(n(todo.waitlist)), href: "/waitlist", tone: "bg-zinc-100 text-zinc-700" }] : []),
    ...(due && due.n > 0 ? [{ icon: Receipt, text: `${m.dash.unpaid}: ${n(due.n)} · ${formatMoney(due.v, cur, locale)}`, href: "/finance/invoices?s=unpaid", tone: "bg-amber-50 text-amber-800" }] : []),
    ...(showBilling && !session ? [{ icon: Lock, text: m.dash.cashClosed, href: "/finance/cash", tone: "bg-zinc-100 text-zinc-700" }] : []),
    ...(low.length ? [{ icon: Boxes, text: `${m.dash.lowStock}: ${low.slice(0, 3).map((l) => l.name).join(sep)}${low.length > 3 ? "…" : ""}`, href: "/inventory?f=low", tone: "bg-red-50 text-red-700" }] : []),
    ...(expiring && expiring.n > 0 ? [{ icon: CalendarClock, text: `${m.dash.expiringSoon}: ${n(expiring.n)}`, href: "/inventory", tone: "bg-amber-50 text-amber-800" }] : []),
  ];

  const StatusBtn = ({ id, status, label, primary }: { id: string; status: string; label: string; primary?: boolean }) => (
    <form action={deskStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <button className={cn(primary ? "btn-primary" : "btn-outline", "px-3 py-1.5 text-xs")}>{label}</button>
    </form>
  );

  const Flags = ({ a, compact }: { a: (typeof schedule)[number]; compact?: boolean }) => (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      {a.firstVisit ? (
        <span className="badge bg-brand-50 text-brand-800">{dd.flags.firstVisit}</span>
      ) : (
        !compact && a.lastVisit && <span className="badge bg-zinc-100 text-zinc-700">{dd.flags.lastVisit(visitFmt.format(new Date(a.lastVisit)))}</span>
      )}
      {a.intakeOpen && <span className="badge bg-sky-50 text-sky-800">{dd.flags.intake}</span>}
      {a.tags.slice(0, 2).map((tag) => <span key={tag} className="badge bg-zinc-100 text-zinc-700">{tag}</span>)}
    </div>
  );

  const Alert = ({ text }: { text: string | null }) =>
    text ? (
      <p className="flex items-center gap-1.5 rounded-lg bg-red-50 px-2 py-1 text-xs font-semibold text-red-800">
        <AlertTriangle className="size-3.5 shrink-0" />
        <span className="line-clamp-1">{text}</span>
      </p>
    ) : null;

  // Where the "now" line goes in the timeline: before the first visit that hasn't started yet.
  const nowIdx = schedule.findIndex((s) => s.startsAt.getTime() > now);

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Greeting + the day in one sentence */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-muted">{dateLabel}</p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight sm:text-3xl">
            {hello}
            {locale === "ar" ? " يا " : ", "}
            <span className="text-brand-700">{who}</span>
          </h1>
          <p className="mt-1 text-[0.95rem] text-ink/75">{summary}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canBook && (
            <Link href="/appointments#new" className="btn-primary">
              <CalendarPlus className="size-4" />
              {t.dashboard.quickAdd}
            </Link>
          )}
          {can(r, "patient", "create") && (
            <Link href="/patients?new=1" className="btn-outline">
              <UserPlus className="size-4" />
              {t.patients.add}
            </Link>
          )}
          {showBilling && can(r, "billing", "collect") && (
            <Link href="/finance/invoices/new" className="btn-outline">
              <FilePlus2 className="size-4" />
              {m.invoices.new}
            </Link>
          )}
        </div>
      </header>

      {steps && <GettingStarted locale={locale} steps={steps} name={first} />}

      {/* 2. Right now: with you, next, waiting room */}
      {active.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-3">
          <section className={cn("card flex flex-col p-5", inside.length > 0 ? "ring-2 ring-violet-300/70" : "max-lg:hidden")}>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-muted">
              <Stethoscope className="size-4 text-violet-600" />
              {dd.now.inside}
            </h2>
            {inside.length === 0 ? (
              <p className="flex flex-1 items-center py-6 text-sm text-muted">{dd.now.nobodyInside}</p>
            ) : (
              inside.slice(0, 2).map((a) => (
                <div key={a.id} className="mt-3 space-y-2 border-t border-line pt-3 first-of-type:border-0 first-of-type:pt-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link href={`/patients/${a.patientId}`} className="block truncate text-lg font-semibold hover:text-brand-700">{a.patient}</Link>
                      <p className="truncate text-sm text-muted">{[svc(a), showProvider ? provider(a.providerUserId)?.name : null].filter(Boolean).join(" · ")}</p>
                    </div>
                    <span className="badge shrink-0 bg-violet-50 text-violet-700 tabular-nums">{dd.now.since(n(minsSince(a.startedAt)))}</span>
                  </div>
                  <Alert text={a.alert} />
                  <Flags a={a} />
                  <div className="flex flex-wrap gap-2 pt-1">
                    {mayOpen(a) && <VisitButton a={a} tz={tz} canStart={mayAct(a)} l={vl} primary />}
                    <Link href={`/patients/${a.patientId}`} className="btn-outline px-3 py-1.5 text-xs">{dd.now.openFile}</Link>
                    {mayAct(a) && <StatusBtn id={a.id} status="completed" label={dd.now.finish} primary={!mayOpen(a)} />}
                  </div>
                </div>
              ))
            )}
          </section>

          <section className="card flex flex-col p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-muted">
              <DoorOpen className="size-4 text-brand-600" />
              {dd.now.next}
            </h2>
            {!next ? (
              <p className="flex flex-1 items-center py-6 text-sm text-muted">{dd.now.nothingNext}</p>
            ) : (
              <div className="mt-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link href={`/patients/${next.patientId}`} className="block truncate text-lg font-semibold hover:text-brand-700">{next.patient}</Link>
                    <p className="truncate text-sm text-muted">
                      {[formatTime(next.startsAt, tz, locale), svc(next), showProvider ? provider(next.providerUserId)?.name : null].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  {next.status === "arrived" ? (
                    <span className={cn("badge shrink-0 tabular-nums", minsSince(next.checkedInAt) > 20 ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800")}>{dd.now.waitedFor(n(minsSince(next.checkedInAt)))}</span>
                  ) : next.startsAt.getTime() < now - 5 * 60_000 ? (
                    <span className="badge shrink-0 bg-red-50 text-red-700 tabular-nums">{dd.now.late(n(minsSince(next.startsAt)))}</span>
                  ) : (
                    <span className="badge shrink-0 bg-sky-50 text-sky-700 tabular-nums">{dd.now.in(n(Math.max(0, Math.round((next.startsAt.getTime() - now) / 60_000))))}</span>
                  )}
                </div>
                <Alert text={next.alert} />
                <Flags a={next} />
                <div className="flex flex-wrap gap-2 pt-1">
                  <Link href={`/patients/${next.patientId}`} className="btn-outline px-3 py-1.5 text-xs">{dd.now.openFile}</Link>
                  {mayOpen(next) && <VisitButton a={next} tz={tz} canStart={mayAct(next)} l={vl} primary={next.status === "arrived"} />}
                  {!mayOpen(next) && mayAct(next) && next.status === "arrived" && <StatusBtn id={next.id} status="in_session" label={dd.now.callIn} primary />}
                  {mayAct(next) && next.status !== "arrived" && <StatusBtn id={next.id} status="arrived" label={dd.now.checkIn} />}
                </div>
              </div>
            )}
          </section>

          <section className={cn("card flex flex-col p-5", waiting.length === 0 && "max-lg:hidden")}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-muted">
                <Hourglass className="size-4 text-amber-600" />
                {dd.now.waitingRoom}
                {waiting.length > 0 && <span className="badge bg-amber-50 text-amber-800 tabular-nums">{n(waiting.length)}</span>}
              </h2>
              {ctx.features.has("appointments") && <Link href="/reception" className="text-xs font-medium text-brand-700 hover:underline">{dd.now.desk}</Link>}
            </div>
            {waiting.length === 0 ? (
              <p className="flex flex-1 items-center py-6 text-sm text-muted">{dd.now.emptyRoom}</p>
            ) : (
              <ul className="mt-2 divide-y divide-line">
                {waiting.slice(0, 4).map((w) => (
                  <li key={w.id} className="flex items-center gap-3 py-2">
                    {w.queueNumber !== null && <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-amber-100 text-xs font-bold text-amber-900 tabular-nums">{n(w.queueNumber)}</span>}
                    <Link href={`/patients/${w.patientId}`} className="min-w-0 flex-1 truncate text-sm font-medium hover:text-brand-700">{w.patient}</Link>
                    {w.alert && <AlertTriangle className="size-3.5 shrink-0 text-red-600" aria-label={w.alert} />}
                    <span className={cn("shrink-0 text-xs tabular-nums", minsSince(w.checkedInAt) > 20 ? "font-semibold text-red-700" : "text-muted")}>{dd.now.waitedFor(n(minsSince(w.checkedInAt)))}</span>
                  </li>
                ))}
                {waiting.length > 4 && <li className="pt-2 text-xs text-muted">{dd.now.more(n(waiting.length - 4))}</li>}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* 3. Key numbers, by role */}
      {/* On phones the day comes first and the numbers move below it */}
      <div className={cn("grid gap-4 max-lg:order-1", showBilling ? "grid-cols-2 xl:grid-cols-4" : "sm:grid-cols-3")}>
        <StatCard label={dd.kpi.patientsToday} value={active.length} locale={locale} icon={CalendarDays} href={ctx.features.has("appointments") ? "/reception" : undefined} hint={dd.kpi.seen(n(seen))} />
        {showBilling ? (
          <>
            <StatCard label={m.dash.revenueToday} value={Number(payToday?.v ?? 0)} currency={cur} locale={locale} icon={CircleDollarSign} tone="good" href="/finance/cash" />
            <StatCard
              label={m.dash.revenueMonth}
              value={month}
              currency={cur}
              locale={locale}
              icon={TrendingUp}
              tone="info"
              href={can(r, "report", "read") ? "/finance/reports" : undefined}
              hint={
                change !== null ? (
                  <span className={cn("inline-flex items-center gap-0.5 font-medium", change >= 0 ? "text-emerald-700" : "text-red-700")}>
                    {change >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                    {n(Math.abs(change))}% {m.dash.vsLast}
                  </span>
                ) : undefined
              }
            />
            <StatCard label={m.dash.outstanding} value={Number(due?.v ?? 0)} currency={cur} locale={locale} icon={HandCoins} tone="warn" href="/finance/invoices?s=unpaid" hint={`${n(due?.n ?? 0)} ${m.reports.invoices}`} />
          </>
        ) : (
          <>
            <StatCard label={dd.kpi.newPatients} value={newPatients?.n ?? 0} locale={locale} icon={Users} tone="info" href="/patients" />
            <StatCard label={dd.kpi.noShow} value={noShowRate} unit="%" locale={locale} icon={AlertTriangle} tone={noShowRate > 15 ? "bad" : "good"} hint={dd.kpi.noShowHint} />
          </>
        )}
      </div>

      {/* 4. Today's timeline + what's waiting on you */}
      <div className="grid gap-6 xl:grid-cols-3">
        <Section
          className="xl:col-span-2"
          title={
            <span className="flex items-center gap-2 whitespace-nowrap">
              {dd.schedule.title}
              <span className="badge bg-zinc-100 text-zinc-700 tabular-nums">{n(active.length)}</span>
            </span>
          }
          action={
            <div className="flex items-center gap-2">
              {hasMine && hasOthers && (
                <div className="flex whitespace-nowrap rounded-lg bg-zinc-100 p-0.5 text-xs font-medium">
                  <Link href="/dashboard" scroll={false} className={cn("rounded-md px-2.5 py-1", !mineOnly ? "bg-white shadow-sm" : "text-muted")}>{dd.schedule.all}</Link>
                  <Link href="/dashboard?scope=mine" scroll={false} className={cn("rounded-md px-2.5 py-1", mineOnly ? "bg-white shadow-sm" : "text-muted")}>{dd.schedule.mine}</Link>
                </div>
              )}
              <Link href="/appointments" className={cn("text-xs font-medium text-brand-700 hover:underline", hasMine && hasOthers && "max-sm:hidden")}>{m.nav.calendar}</Link>
            </div>
          }
        >
          {schedule.length === 0 ? (
            <div className="dot-pattern flex flex-col items-center gap-3 px-5 py-12 text-center text-sm text-muted">
              <CalendarDays className="size-8 text-brand-500" />
              {dd.schedule.empty}
              {canBook && <Link href="/appointments#new" className="btn-primary px-4 py-1.5 text-xs">{dd.schedule.book}</Link>}
            </div>
          ) : (
            <ol className="relative py-2">
              {schedule.map((a, i) => {
                const done = a.status === "completed" || a.status === "cancelled" || a.status === "no_show";
                const p = showProvider ? provider(a.providerUserId) : undefined;
                return (
                  <li key={a.id}>
                    {i === nowIdx && (
                      <div className="flex items-center gap-2 px-5 py-1 text-[11px] font-semibold text-red-600" aria-label={dd.schedule.now}>
                        <span className="w-14 text-end">{formatTime(new Date(), tz, locale)}</span>
                        <span className="size-2 rounded-full bg-red-500" />
                        <span className="h-px flex-1 bg-red-300" />
                      </div>
                    )}
                    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2.5 transition sm:flex-nowrap sm:px-5 hover:bg-brand-50/40", done && "opacity-55", a.status === "in_session" && "bg-violet-50/50")}>
                      <span className={cn("w-14 shrink-0 text-end text-sm font-semibold tabular-nums", done ? "text-muted" : "text-ink")}>{formatTime(a.startsAt, tz, locale)}</span>
                      <span className={cn("h-9 w-1 shrink-0 rounded-full", p ? colorOf(p.color).dot : a.status === "in_session" ? "bg-violet-500" : a.status === "arrived" ? "bg-amber-400" : done ? "bg-zinc-200" : "bg-brand-300")} />
                      <div className="min-w-0 flex-1 max-sm:basis-[calc(100%-5.5rem)]">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <Link href={`/patients/${a.patientId}`} className={cn("truncate font-medium hover:text-brand-700", a.status === "cancelled" && "line-through")}>{a.patient}</Link>
                          {a.alert && (
                            <span className="badge gap-1 bg-red-50 text-red-700" title={a.alert}>
                              <AlertTriangle className="size-3" />
                              <span className="max-w-40 truncate">{a.alert}</span>
                            </span>
                          )}
                          {!done && <Flags a={a} compact />}
                        </div>
                        <p className="truncate text-xs text-muted">{[svc(a), p?.name].filter(Boolean).join(" · ") || "—"}</p>
                      </div>
                      <div className="ms-auto flex shrink-0 items-center gap-2">
                        {mayOpen(a) && (a.status === "arrived" || a.status === "in_session") && <VisitButton a={a} tz={tz} canStart={mayAct(a)} l={vl} primary={a.status === "arrived"} />}
                        {!mayOpen(a) && mayAct(a) && a.status === "arrived" && <StatusBtn id={a.id} status="in_session" label={dd.now.callIn} primary />}
                        {mayAct(a) && a.status === "in_session" && <StatusBtn id={a.id} status="completed" label={dd.now.finish} />}
                        <StatusBadge status={a.status} label={t.appointments.statuses[a.status]} />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </Section>

        <div className="space-y-6">
          <Section title={dd.todo.title}>
            {todos.length === 0 ? (
              <p className="flex items-center justify-center gap-2 px-5 py-8 text-center text-sm text-emerald-700">
                <CheckCircle2 className="size-4" />
                {dd.todo.clear}
              </p>
            ) : (
              <ul className="space-y-2 p-3">
                {todos.map((x, i) => (
                  <li key={i}>
                    <Link href={x.href} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition hover:brightness-95", x.tone)}>
                      <x.icon className="size-4 shrink-0" />
                      <span className="line-clamp-2">{x.text}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>

        </div>
      </div>

      {/* 5. Money, for people who handle it */}
      {showBilling && (series.some((x) => x.value > 0) || topServices.length > 0) && (
        <div className="grid gap-6 xl:grid-cols-3">
          <Section className="xl:col-span-2" title={m.dash.last14} action={can(r, "report", "read") ? <Link href="/finance/reports" className="text-xs font-medium text-brand-700 hover:underline">{m.nav.reports}</Link> : undefined}>
            <div className="p-4">
              <AreaChart data={series} currency={cur} locale={locale} label={m.dash.last14} height={200} />
            </div>
          </Section>
          {topServices.length > 0 && (
            <Section title={m.dash.topServices}>
              <div className="p-5">
                <BarList data={topServices.map((s) => ({ label: s.name, value: Number(s.v) }))} currency={cur} locale={locale} />
              </div>
            </Section>
          )}
        </div>
      )}
    </div>
  );
}
