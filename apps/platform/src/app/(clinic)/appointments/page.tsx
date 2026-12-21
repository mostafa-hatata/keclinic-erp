import { intlTag } from "@/lib/locale";
import Link from "next/link";
import { and, asc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, Clock, Cpu, Package, Receipt, Stethoscope, UserRound, X } from "lucide-react";
import { db, schema, visitMaterials } from "@keclinic/db";
import { ScrollToNow } from "@/components/scroll-to-now";
import { StatusBadge } from "@/components/status-badge";
import { DOCTOR_COLORS, colorOf } from "@/lib/colors";
import { DEFAULT_HOURS, weekdayOf } from "@/lib/slots";
import { PageHeader, Section } from "@/components/ui/page-header";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { addDays, dayRange, isDateString, layoutLanes, minutesInZone, todayIn, weekStart, zonedToUtc } from "@/lib/time";
import { cn, formatMoney, formatTime } from "@/lib/utils";
import { createAppointment, updateAppointmentStatus } from "@/server/actions/clinic";
import { adjustVisitMaterialsAction } from "@/server/actions/modules";
import { lookupPatients, lookupProviders, lookupResources, lookupServices, lookupWorkingHours } from "@/server/lookups";
import { requireFeature, requirePermission } from "@/server/tenant";
import { freelanceDict } from "@/lib/dict-freelance";
import { BookingForm } from "./booking-form";
import { extraDictionaries } from "@/lib/dict-extra";
import { MaterialsForm } from "./materials-form";
import { workflowDict } from "@/lib/dict-workflow";
import { StatusForm } from "./status-form";
import { VisitButton } from "@/components/workflow/visit-button";

export const metadata = { title: "Calendar" };

const HOUR_PX = 96;
/** Status colours: a solid bar, a soft fill and readable text. Fills and text are remapped for dark mode in theme-dark.css. */
const tone: Record<string, { bar: string; card: string; dot: string }> = {
  booked: { bar: "bg-sky-500", card: "bg-sky-50 text-sky-900 hover:bg-sky-100", dot: "bg-sky-500" },
  confirmed: { bar: "bg-indigo-500", card: "bg-indigo-50 text-indigo-900 hover:bg-indigo-100", dot: "bg-indigo-500" },
  arrived: { bar: "bg-amber-500", card: "bg-amber-50 text-amber-900 hover:bg-amber-100", dot: "bg-amber-500" },
  in_session: { bar: "bg-violet-500", card: "bg-violet-50 text-violet-900 hover:bg-violet-100", dot: "bg-violet-500" },
  completed: { bar: "bg-emerald-500", card: "bg-emerald-50 text-emerald-900 hover:bg-emerald-100", dot: "bg-emerald-500" },
  cancelled: { bar: "bg-zinc-400", card: "bg-zinc-50 text-zinc-500 hover:bg-zinc-100", dot: "bg-zinc-400" },
  no_show: { bar: "bg-red-500", card: "bg-red-50 text-red-900 hover:bg-red-100", dot: "bg-red-500" },
};
const toneOf = (status: string) => tone[status] ?? tone.booked!;

type SP = { d?: string; v?: string; by?: string; a?: string; patient?: string };

export default async function CalendarPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireFeature("appointments");
  const [ctx, { t, m, f, locale, dir }, sp] = await Promise.all([requirePermission("appointment", "read"), getI18n(), searchParams]);
  const tz = ctx.settings.timezone;
  const today = todayIn(tz);
  const day = isDateString(sp.d) ? sp.d : today;
  const view = sp.v === "week" ? "week" : "day";
  const by = sp.by === "resource" ? "resource" : "provider";
  const from = view === "week" ? weekStart(day) : day;
  const days = view === "week" ? 7 : 1;
  const start = zonedToUtc(from, tz);
  const end = zonedToUtc(addDays(from, days), tz);
  const a = t.appointments;
  const c = m.calendar;
  // a doctor without read_all sees only their own column
  const own = !can(ctx.role, "appointment", "read_all");

  const fl = freelanceDict[locale];
  const workplaces =
    ctx.settings.kind === "solo"
      ? await db
          .select({ id: schema.doctorWorkplace.id, name: schema.doctorWorkplace.name })
          .from(schema.doctorWorkplace)
          .where(and(eq(schema.doctorWorkplace.organizationId, ctx.orgId), eq(schema.doctorWorkplace.active, true)))
      : [];
  const [rows, allProviders, resources, patients, services, packages, hoursRows] = await Promise.all([
    db
      .select({
        id: schema.appointment.id,
        startsAt: schema.appointment.startsAt,
        endsAt: schema.appointment.endsAt,
        status: schema.appointment.status,
        statusReason: schema.appointment.statusReason,
        price: schema.appointment.price,
        notes: schema.appointment.notes,
        providerUserId: schema.appointment.providerUserId,
        resourceId: schema.appointment.resourceId,
        patientPackageId: schema.appointment.patientPackageId,
        patientId: schema.patient.id,
        patient: schema.patient.fullName,
        phone: schema.patient.phone,
        serviceAr: schema.service.nameAr,
        serviceEn: schema.service.nameEn,
        invoiceId: sql<string | null>`(select i.id from invoice i where i.appointment_id = "appointment"."id" and i.status <> 'void' limit 1)`,
      })
      .from(schema.appointment)
      .innerJoin(schema.patient, eq(schema.patient.id, schema.appointment.patientId))
      .leftJoin(schema.service, eq(schema.service.id, schema.appointment.serviceId))
      .where(and(eq(schema.appointment.organizationId, ctx.orgId), gte(schema.appointment.startsAt, start), lt(schema.appointment.startsAt, end), own ? eq(schema.appointment.providerUserId, ctx.user.id) : undefined))
      .orderBy(asc(schema.appointment.startsAt)),
    lookupProviders(ctx.orgId),
    lookupResources(ctx.orgId),
    lookupPatients(ctx.orgId),
    lookupServices(ctx.orgId, locale),
    db
      .select({ id: schema.patientPackage.id, patientId: schema.patientPackage.patientId, serviceId: schema.patientPackage.serviceId, name: schema.patientPackage.name, total: schema.patientPackage.sessionsTotal, used: schema.patientPackage.sessionsUsed })
      .from(schema.patientPackage)
      .where(and(eq(schema.patientPackage.organizationId, ctx.orgId), eq(schema.patientPackage.status, "active")))
      .limit(2000),
    lookupWorkingHours(ctx.orgId),
  ]);

  const providers = own ? allProviders.filter((p) => p.id === ctx.user.id) : allProviders;
  const svcName = (r: (typeof rows)[number]) => (locale === "ar" ? r.serviceAr : r.serviceEn) ?? "—";
  const selected = rows.find((r) => r.id === sp.a);
  // a finished visit shows what it took from stock, and the doctor can correct it
  const showMaterials = !!selected && selected.status === "completed" && ctx.features.has("inventory") && can(ctx.role, "appointment", "update");
  const [materials, stockProducts] = showMaterials
    ? await Promise.all([
        visitMaterials(db, ctx.orgId, selected.id),
        db
          .select({ id: schema.product.id, name: schema.product.name, unit: schema.product.unit })
          .from(schema.product)
          .where(and(eq(schema.product.organizationId, ctx.orgId), eq(schema.product.active, true), eq(schema.product.kind, "consumable")))
          .orderBy(asc(schema.product.name)),
      ])
    : [[], []];
  const qs = (patch: Partial<SP>) => {
    const p = new URLSearchParams();
    const merged = { d: day, v: view, by, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    return `?${p.toString()}`;
  };
  const Prev = dir === "rtl" ? ChevronRight : ChevronLeft;
  const Next = dir === "rtl" ? ChevronLeft : ChevronRight;
  const step = view === "week" ? 7 : 1;
  const dfmt = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(intlTag(locale), { ...o, timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`));
  const title = view === "week" ? `${dfmt(from, { day: "numeric", month: "short" })} – ${dfmt(addDays(from, 6), { day: "numeric", month: "short" })}` : dfmt(day, { weekday: "long", day: "numeric", month: "long" });

  // columns for the day view
  // a booking can name a member who is not (or no longer) set up as bookable: give them a column too, not "unassigned"
  const strayIds = [...new Set(rows.map((r) => r.providerUserId).filter((id): id is string => !!id && !providers.some((p) => p.id === id)))];
  const strays = by === "provider" && view === "day" && strayIds.length
    ? await db.select({ id: schema.user.id, name: schema.user.name }).from(schema.member).innerJoin(schema.user, eq(schema.user.id, schema.member.userId)).where(and(eq(schema.member.organizationId, ctx.orgId), inArray(schema.member.userId, strayIds)))
    : [];
  const lanesFor = by === "provider" ? [...providers, ...strays].map((p) => ({ id: p.id, name: p.name, icon: UserRound })) : resources.map((r) => ({ id: r.id, name: r.name, icon: Cpu }));
  const keyOf = (r: (typeof rows)[number]) => (by === "provider" ? r.providerUserId : r.resourceId);
  const columns = [...lanesFor.filter((l) => view === "day")];
  if (rows.some((r) => !keyOf(r) || !lanesFor.some((l) => l.id === keyOf(r)))) columns.push({ id: "__none", name: c.unassigned, icon: CalendarDays });
  if (columns.length === 0) columns.push({ id: "__none", name: c.unassigned, icon: CalendarDays });

  const mins = rows.map((r) => [minutesInZone(r.startsAt, tz), minutesInZone(r.endsAt, tz) || 24 * 60] as const);
  // the grid spans the clinic's working hours for this day, stretched to fit any booking outside them
  const wd = weekdayOf(day);
  const shownIds = new Set(providers.map((p) => p.id));
  const dayHours = hoursRows.filter((h) => h.weekday === wd && shownIds.has(h.userId));
  const open = dayHours.length ? dayHours : hoursRows.length ? [] : (DEFAULT_HOURS[wd] ?? []);
  const openStart = open.length ? Math.min(...open.map((h) => h.start)) : 9 * 60;
  const openEnd = open.length ? Math.max(...open.map((h) => h.end)) : 21 * 60;
  const startHour = Math.max(0, Math.min(Math.floor(openStart / 60), ...mins.map(([st]) => Math.floor(st / 60))));
  const endHour = Math.min(24, Math.max(Math.ceil(openEnd / 60), ...mins.map(([, e]) => Math.ceil(e / 60))));
  const hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i);
  const nowMin = day === today ? minutesInZone(new Date(), tz) : null;
  const nowVisible = nowMin !== null && nowMin >= startHour * 60 && nowMin <= endHour * 60;
  const yOf = (min: number) => ((min - startHour * 60) / 60) * HOUR_PX;
  const hourLabel = (h: number) => new Intl.DateTimeFormat(intlTag(locale), { hour: "numeric", hour12: locale === "ar", timeZone: "UTC" }).format(new Date(Date.UTC(2000, 0, 1, h)));
  const firstMin = mins.length ? Math.min(...mins.map(([st]) => st)) : null;
  const scrollTop = nowVisible ? yOf(nowMin!) : firstMin !== null ? yOf(firstMin) : null;
  const live = rows.filter((r) => r.status !== "cancelled");
  const counts = Object.entries(a.statuses as Record<string, string>)
    .map(([k, label]) => ({ k, label, n: rows.filter((r) => r.status === k).length }))
    .filter((x) => x.n > 0);
  const upcoming = rows.filter((r) => (day === today ? r.endsAt > new Date() : true) && ["booked", "confirmed", "arrived", "in_session"].includes(r.status)).slice(0, 6);
  // doctors without a chosen colour get one by position, so columns stay distinct
  const palette = Object.keys(DOCTOR_COLORS);
  const providerColor = (id: string) => {
    const i = lanesFor.findIndex((l) => l.id === id);
    return colorOf(allProviders.find((p) => p.id === id)?.color ?? palette[Math.max(0, i) % palette.length]);
  };
  const canBook = can(ctx.role, "appointment", "create");

  return (
    <div className="space-y-6">
      <PageHeader title={c.title} icon={CalendarDays} subtitle={`${title} · ${c.count(rows.filter((r) => r.status !== "cancelled").length)}`}>
        <div className="inline-flex gap-1 rounded-xl bg-black/[0.04] p-1">
          <Link href={qs({ v: "day", a: undefined })} className={view === "day" ? "tab-on" : "tab"}>{c.day}</Link>
          <Link href={qs({ v: "week", a: undefined })} className={view === "week" ? "tab-on" : "tab"}>{c.week}</Link>
        </div>
        {view === "day" && (
          <div className="inline-flex gap-1 rounded-xl bg-black/[0.04] p-1">
            <Link href={qs({ by: "provider", a: undefined })} className={by === "provider" ? "tab-on" : "tab"}>{c.byProvider}</Link>
            <Link href={qs({ by: "resource", a: undefined })} className={by === "resource" ? "tab-on" : "tab"}>{c.byResource}</Link>
          </div>
        )}
        <div className="flex items-center gap-1">
          <Link aria-label={a.prevDay} href={qs({ d: addDays(day, -step), a: undefined })} className="btn-outline px-2.5"><Prev className="size-4" /></Link>
          <Link href={qs({ d: today, a: undefined })} className="btn-outline">{a.today}</Link>
          <Link aria-label={a.nextDay} href={qs({ d: addDays(day, step), a: undefined })} className="btn-outline px-2.5"><Next className="size-4" /></Link>
        </div>
      </PageHeader>

      <div className={cn("grid gap-6", (selected || view === "day") && "xl:grid-cols-[minmax(0,1fr)_320px]")}>
        {view === "day" ? (
          <section className="card relative overflow-hidden">
            <div data-scroll-box className="max-h-[calc(100vh-13rem)] min-h-[28rem] overflow-auto">
              <ScrollToNow top={scrollTop} />
              <div style={{ display: "grid", gridTemplateColumns: `64px repeat(${columns.length}, minmax(220px, 1fr))`, minWidth: 64 + columns.length * 220 }}>
                <div className="sticky top-0 z-20 border-b border-line bg-white" />
                {columns.map((col) => {
                  const n = rows.filter((r) => r.status !== "cancelled" && (col.id === "__none" ? !keyOf(r) || !lanesFor.some((l) => l.id === keyOf(r)) : keyOf(r) === col.id)).length;
                  const dot = by === "provider" && col.id !== "__none" ? providerColor(col.id).dot : "bg-zinc-300";
                  return (
                    <div key={col.id} className="sticky top-0 z-20 flex items-center gap-2.5 border-b border-s border-line bg-white px-4 py-3">
                      <span className={cn("grid size-8 shrink-0 place-items-center rounded-full text-white", dot)}>
                        <col.icon className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{col.name}</p>
                        <p className="text-xs text-muted">{f.cal.appts(n)}</p>
                      </div>
                    </div>
                  );
                })}

                {/* hour gutter */}
                <div className="relative" style={{ height: hours.length * HOUR_PX }}>
                  {hours.map((h, i) => (
                    <span key={h} className="absolute inset-x-0 -translate-y-1/2 pe-2 text-end text-[11px] font-medium tabular-nums text-muted" style={{ top: i * HOUR_PX }}>
                      {i === 0 ? "" : hourLabel(h)}
                    </span>
                  ))}
                  {nowVisible && (
                    <span className="absolute end-1 z-10 -translate-y-1/2 rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-white" style={{ top: yOf(nowMin!) }}>
                      {formatTime(new Date(), tz, locale)}
                    </span>
                  )}
                </div>

                {columns.map((col) => {
                  const colRows = rows
                    .map((r, i) => ({ r, start: mins[i]![0], end: Math.max(mins[i]![1], mins[i]![0] + 15) }))
                    .filter(({ r }) => (col.id === "__none" ? !keyOf(r) || !lanesFor.some((l) => l.id === keyOf(r)) : keyOf(r) === col.id));
                  const placed = layoutLanes(colRows);
                  return (
                    <div key={col.id} className="relative border-s border-line" style={{ height: hours.length * HOUR_PX }}>
                      {/* closed hours are shaded */}
                      {openStart > startHour * 60 && <div className="absolute inset-x-0 top-0 bg-black/[0.025]" style={{ height: yOf(openStart) }} />}
                      {openEnd < endHour * 60 && <div className="absolute inset-x-0 bottom-0 bg-black/[0.025]" style={{ top: yOf(openEnd) }} />}
                      {hours.map((h, i) => (
                        <div key={h}>
                          <div className="absolute inset-x-0 border-t border-line" style={{ top: i * HOUR_PX }} />
                          <div className="absolute inset-x-0 border-t border-dashed border-line/60" style={{ top: i * HOUR_PX + HOUR_PX / 2 }} />
                        </div>
                      ))}
                      {canBook && (
                        <Link href="#new" className="absolute inset-0" aria-label={f.cal.book} tabIndex={-1} />
                      )}
                      {nowVisible && (
                        <div className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-red-500" style={{ top: yOf(nowMin!) }}>
                          <span className="absolute -top-[5px] -start-[5px] size-2 rounded-full bg-red-500 ring-2 ring-white" />
                        </div>
                      )}
                      {placed.map(({ r, start: st, end: e, lane, lanes }) => {
                        const h = Math.max(30, yOf(e) - yOf(st) - 4);
                        const roomy = h >= 64;
                        const tiny = h < 44;
                        const ton = toneOf(r.status);
                        return (
                          <Link
                            key={r.id}
                            href={qs({ a: r.id })}
                            scroll={false}
                            title={`${formatTime(r.startsAt, tz, locale)} – ${formatTime(r.endsAt, tz, locale)} · ${r.patient} · ${svcName(r)} · ${a.statuses[r.status]}`}
                            className={cn(
                              "group @container absolute z-[6] flex overflow-hidden rounded-xl border border-black/[0.06] shadow-[0_1px_2px_rgb(0_0_0/0.06)] transition hover:z-30 hover:shadow-lg",
                              ton.card,
                              sp.a === r.id && "z-30 ring-2 ring-brand-500 ring-offset-1",
                            )}
                            style={{ top: yOf(st) + 2, height: h, insetInlineStart: `calc(${(lane / lanes) * 100}% + 4px)`, width: `calc(${100 / lanes}% - 8px)` }}
                          >
                            <span className={cn("w-1 shrink-0", ton.bar)} />
                            {tiny ? (
                              <span className="flex min-w-0 flex-1 items-center gap-1.5 px-2.5 text-xs">
                                <span className="shrink-0 font-medium tabular-nums opacity-75">{formatTime(r.startsAt, tz, locale)}</span>
                                <span className={cn("truncate font-semibold", r.status === "cancelled" && "line-through")}>{r.patient}</span>
                                <span className="hidden truncate opacity-70 @[14rem]:inline">· {svcName(r)}</span>
                              </span>
                            ) : (
                            <span className={cn("flex min-w-0 flex-1 flex-col px-2.5", roomy ? "justify-start gap-0.5 py-2" : "justify-center")}>
                              <span className="flex items-center gap-1.5 text-[11px] font-medium tabular-nums opacity-75">
                                <Clock className="size-3 shrink-0" />
                                <span className="truncate">
                                  {formatTime(r.startsAt, tz, locale)}
                                  {roomy && ` – ${formatTime(r.endsAt, tz, locale)}`}
                                </span>
                                {r.patientPackageId && <Package className="ms-auto size-3 shrink-0" />}
                              </span>
                              <span className={cn("truncate text-[13px] font-semibold leading-tight", r.status === "cancelled" && "line-through")}>
                                {r.patient}
                                {!roomy && <span className="font-normal opacity-70"> · {svcName(r)}</span>}
                              </span>
                              {roomy && <span className="truncate text-xs opacity-75">{svcName(r)}</span>}
                              {roomy && h >= 84 && (
                                <span className="mt-auto inline-flex items-center gap-1 text-[11px] font-medium">
                                  <span className={cn("size-1.5 rounded-full", ton.dot)} />
                                  {a.statuses[r.status]}
                                </span>
                              )}
                            </span>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
              {rows.length === 0 && (
                <div className="pointer-events-none absolute inset-x-0 top-28 z-20 flex justify-center px-4">
                  <div className="pointer-events-auto flex flex-col items-center gap-2 rounded-2xl border border-line bg-white px-6 py-5 text-center shadow-lg">
                    <CalendarDays className="size-6 text-brand-600" />
                    <p className="text-sm font-semibold">{f.cal.empty}</p>
                    <p className="text-xs text-muted">{f.cal.emptyHint}</p>
                    {canBook && <Link href="#new" className="btn-primary mt-1"><CalendarPlus className="size-4" />{f.cal.book}</Link>}
                  </div>
                </div>
              )}
            </div>
          </section>
        ) : (
          <section className="grid gap-3 md:grid-cols-7">
            {Array.from({ length: 7 }, (_, i) => addDays(from, i)).map((d) => {
              const { start: ds, end: de } = dayRange(d, tz);
              const list = rows.filter((r) => r.startsAt >= ds && r.startsAt < de);
              return (
                <div key={d} className={cn("card min-h-48 overflow-hidden", d === today && "ring-2 ring-brand-500/40")}>
                  <Link href={qs({ v: "day", d, a: undefined })} className="flex items-baseline justify-between border-b border-line px-3 py-2 hover:bg-brand-50/50">
                    <span className="text-xs font-medium text-muted">{dfmt(d, { weekday: "short" })}</span>
                    <span className={cn("text-lg font-bold", d === today && "text-brand-700")}>{dfmt(d, { day: "numeric" })}</span>
                  </Link>
                  <ul className="space-y-1.5 p-2">
                    {list.map((r) => (
                      <li key={r.id}>
                        <Link href={qs({ a: r.id })} scroll={false} title={`${r.patient} · ${svcName(r)} · ${a.statuses[r.status]}`} className={cn("flex overflow-hidden rounded-lg border border-black/[0.06] text-xs transition", toneOf(r.status).card, sp.a === r.id && "ring-2 ring-brand-500")}>
                          <span className={cn("w-1 shrink-0", toneOf(r.status).bar)} />
                          <span className="min-w-0 flex-1 px-2 py-1.5">
                            <span className="block font-semibold tabular-nums opacity-80">{formatTime(r.startsAt, tz, locale)}</span>
                            <span className={cn("block truncate font-medium", r.status === "cancelled" && "line-through")}>{r.patient}</span>
                            <span className="block truncate opacity-70">{svcName(r)}</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </section>
        )}

        {!selected && view === "day" && (
          <aside className="card h-fit space-y-5 p-5 xl:sticky xl:top-6">
            <div>
              <h2 className="text-sm font-semibold">{f.cal.summary}</h2>
              <p className="mt-1 text-3xl font-bold tabular-nums">{live.length}</p>
              <p className="text-xs text-muted">{f.cal.appts(live.length)}</p>
            </div>
            {counts.length > 0 && (
              <ul className="space-y-1.5">
                {counts.map((x) => (
                  <li key={x.k} className="flex items-center gap-2 text-sm">
                    <span className={cn("size-2 rounded-full", toneOf(x.k).dot)} />
                    <span className="flex-1 text-muted">{x.label}</span>
                    <span className="font-semibold tabular-nums">{x.n}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="border-t border-line pt-4">
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{f.cal.next}</h3>
              {upcoming.length === 0 ? (
                <p className="text-sm text-muted">{f.cal.noNext}</p>
              ) : (
                <ul className="space-y-1">
                  {upcoming.map((r) => (
                    <li key={r.id}>
                      <Link href={qs({ a: r.id })} scroll={false} className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-black/[0.03]">
                        <span className={cn("h-8 w-1 shrink-0 rounded-full", toneOf(r.status).bar)} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{r.patient}</span>
                          <span className="block truncate text-xs text-muted">{svcName(r)}</span>
                        </span>
                        <span className="text-xs font-medium tabular-nums text-muted">{formatTime(r.startsAt, tz, locale)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {canBook && <Link href="#new" className="btn-primary w-full"><CalendarPlus className="size-4" />{f.cal.book}</Link>}
          </aside>
        )}

        {selected && (
          <aside className="card h-fit space-y-4 p-5 xl:sticky xl:top-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Link href={`/patients/${selected.patientId}`} className="text-lg font-semibold hover:text-brand-700">{selected.patient}</Link>
                <p className="text-sm text-muted" dir="ltr">{selected.phone}</p>
              </div>
              <Link href={qs({ a: undefined })} scroll={false} className="btn-ghost px-2" aria-label="close"><X className="size-4" /></Link>
            </div>
            <dl className="space-y-2 text-sm">
              <div className="flex items-center gap-2"><Stethoscope className="size-4 text-muted" />{svcName(selected)}</div>
              <div className="flex items-center gap-2"><CalendarDays className="size-4 text-muted" />{formatTime(selected.startsAt, tz, locale)} – {formatTime(selected.endsAt, tz, locale)}</div>
              {selected.providerUserId && <div className="flex items-center gap-2"><UserRound className="size-4 text-muted" />{providers.find((p) => p.id === selected.providerUserId)?.name}</div>}
              {selected.resourceId && <div className="flex items-center gap-2"><Cpu className="size-4 text-muted" />{resources.find((r) => r.id === selected.resourceId)?.name}</div>}
              {selected.patientPackageId && <div className="flex items-center gap-2 text-brand-700"><Package className="size-4" />{c.usePackage}</div>}
              {!selected.patientPackageId && <div className="text-muted">{formatMoney(selected.price, ctx.settings.currency, locale)}</div>}
              <StatusBadge status={selected.status} label={a.statuses[selected.status]} />
              {selected.statusReason && <p className="rounded-lg bg-zinc-50 p-2 text-xs text-muted">{c.reason}: {(c.reasons as Record<string, string>)[selected.statusReason.split(":")[0]!] ?? selected.statusReason}{selected.statusReason.includes(":") ? selected.statusReason.slice(selected.statusReason.indexOf(":")) : ""}</p>}
              {selected.notes && <p className="text-xs text-muted">{selected.notes}</p>}
            </dl>
            {can(ctx.role, "medical", "read") && (
              <VisitButton a={selected} tz={tz} canStart={can(ctx.role, "appointment", "update")} l={workflowDict[locale].visit} size="md" primary />
            )}
            {can(ctx.role, "appointment", "update") && selected.status !== "completed" && (
              <StatusForm
                action={updateAppointmentStatus}
                id={selected.id}
                status={selected.status}
                statuses={a.statuses}
                reasons={c.reasons}
                l={{ reason: c.reason, reasonHint: c.reasonHint, notes: c.notes, save: t.common.save }}
                errors={{ ...m.errors, ...fl.errors }}
              />
            )}
            {showMaterials && (
              <MaterialsForm
                action={adjustVisitMaterialsAction}
                id={selected.id}
                used={materials.map((u) => ({ ...u, shortLabel: m.stock.shortAtVisit(u.short) }))}
                products={stockProducts.filter((p) => !materials.some((u) => u.productId === p.id))}
                l={{ title: m.stock.visitMaterials, hint: m.stock.visitMaterialsHint, none: m.stock.noneUsed, add: m.stock.addMaterial, quantity: m.stock.quantity, save: t.common.save, saved: m.stock.saved, shortWarning: m.stock.shortWarning }}
                errors={{ ...m.errors, default: t.common.error }}
              />
            )}
            {ctx.features.has("billing") && can(ctx.role, "billing", "collect") && (
              selected.invoiceId ? (
                <Link href={`/finance/invoices/${selected.invoiceId}`} className="btn-outline w-full"><Receipt className="size-4" />{c.invoice}</Link>
              ) : (
                selected.status !== "cancelled" && <Link href={`/finance/invoices/new?appointment=${selected.id}`} className="btn-outline w-full"><Receipt className="size-4" />{m.invoices.new}</Link>
              )
            )}
          </aside>
        )}
      </div>

      {can(ctx.role, "appointment", "create") && (
        <Section title={c.newBooking} className="scroll-mt-6">
          <div id="new" className="p-5">
            <BookingForm
              action={createAppointment}
              patients={patients}
              services={services}
              providers={providers.map((p) => ({ id: p.id, name: p.name }))}
              resources={resources}
              packages={packages.filter((p) => p.used < p.total).map((p) => ({ id: p.id, patientId: p.patientId, serviceId: p.serviceId, name: p.name, left: p.total - p.used }))}
              defaultStart={`${day}T10:00`}
              defaultPatient={sp.patient}
              workplaces={workplaces}
              home={ctx.clinicName}
              errors={{ ...m.errors, ...fl.errors, ...extraDictionaries[locale].errors }}
              stockLow={workflowDict[locale].booking.stockLow}
              repeat={{
                label: extraDictionaries[locale].series.repeat,
                times: extraDictionaries[locale].series.times,
                hint: extraDictionaries[locale].series.hint,
                options: [0, 7, 14, 21, 28].map((d) => ({ value: d, label: d === 0 ? extraDictionaries[locale].series.none : extraDictionaries[locale].series.every(d) })),
              }}
              l={{ patient: a.patient, pickPatient: a.pickPatient, service: a.service, pickService: a.pickService, when: a.when, provider: c.provider, resource: c.resource, usePackage: c.usePackage, noPackage: c.noPackage, notes: c.notes, save: t.common.save, saved: t.settings.saved, where: fl.public.where }}
            />
          </div>
        </Section>
      )}
    </div>
  );
}
