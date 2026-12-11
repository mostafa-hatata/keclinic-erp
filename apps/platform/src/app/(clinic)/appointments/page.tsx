import Link from "next/link";
import { and, asc, eq, gte, lt, sql } from "drizzle-orm";
import { CalendarDays, ChevronLeft, ChevronRight, Cpu, Package, Receipt, Stethoscope, UserRound, X } from "lucide-react";
import { db, schema, visitMaterials } from "@keclinic/db";
import { StatusBadge } from "@/components/status-badge";
import { PageHeader, Section } from "@/components/ui/page-header";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { addDays, dayRange, isDateString, layoutLanes, minutesInZone, todayIn, weekStart, zonedToUtc } from "@/lib/time";
import { cn, formatMoney, formatTime } from "@/lib/utils";
import { createAppointment, updateAppointmentStatus } from "@/server/actions/clinic";
import { adjustVisitMaterialsAction } from "@/server/actions/modules";
import { lookupPatients, lookupProviders, lookupResources, lookupServices } from "@/server/lookups";
import { requireFeature, requirePermission } from "@/server/tenant";
import { freelanceDict } from "@/lib/dict-freelance";
import { BookingForm } from "./booking-form";
import { extraDictionaries } from "@/lib/dict-extra";
import { MaterialsForm } from "./materials-form";
import { StatusForm } from "./status-form";

export const metadata = { title: "Calendar" };

const HOUR_PX = 64;
const blockColor: Record<string, string> = {
  booked: "border-sky-300 bg-sky-50 text-sky-900",
  confirmed: "border-indigo-300 bg-indigo-50 text-indigo-900",
  arrived: "border-amber-300 bg-amber-50 text-amber-900",
  in_session: "border-violet-300 bg-violet-50 text-violet-900",
  completed: "border-emerald-300 bg-emerald-50 text-emerald-900",
  cancelled: "border-zinc-200 bg-zinc-50 text-zinc-500 line-through",
  no_show: "border-red-200 bg-red-50 text-red-800",
};

type SP = { d?: string; v?: string; by?: string; a?: string; patient?: string };

export default async function CalendarPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireFeature("appointments");
  const [ctx, { t, m, locale, dir }, sp] = await Promise.all([requirePermission("appointment", "read"), getI18n(), searchParams]);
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
  const [rows, allProviders, resources, patients, services, packages] = await Promise.all([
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
  const dfmt = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { ...o, timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`));
  const title = view === "week" ? `${dfmt(from, { day: "numeric", month: "short" })} – ${dfmt(addDays(from, 6), { day: "numeric", month: "short" })}` : dfmt(day, { weekday: "long", day: "numeric", month: "long" });

  // columns for the day view
  const lanesFor = by === "provider" ? providers.map((p) => ({ id: p.id, name: p.name, icon: UserRound })) : resources.map((r) => ({ id: r.id, name: r.name, icon: Cpu }));
  const keyOf = (r: (typeof rows)[number]) => (by === "provider" ? r.providerUserId : r.resourceId);
  const columns = [...lanesFor.filter((l) => view === "day")];
  if (rows.some((r) => !keyOf(r) || !lanesFor.some((l) => l.id === keyOf(r)))) columns.push({ id: "__none", name: c.unassigned, icon: CalendarDays });
  if (columns.length === 0) columns.push({ id: "__none", name: c.unassigned, icon: CalendarDays });

  const mins = rows.map((r) => [minutesInZone(r.startsAt, tz), minutesInZone(r.endsAt, tz) || 24 * 60] as const);
  const startHour = Math.min(8, ...mins.map(([s]) => Math.floor(s / 60)));
  const endHour = Math.max(22, ...mins.map(([, e]) => Math.ceil(e / 60)));
  const hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i);
  const nowMin = day === today ? minutesInZone(new Date(), tz) : null;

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

      <div className={cn("grid gap-6", selected && "xl:grid-cols-[1fr_340px]")}>
        {view === "day" ? (
          <section className="card overflow-x-auto">
            <div className="min-w-[640px]" style={{ display: "grid", gridTemplateColumns: `56px repeat(${columns.length}, minmax(160px, 1fr))` }}>
              <div className="sticky top-0 z-10 border-b border-line bg-white" />
              {columns.map((col) => (
                <div key={col.id} className="sticky top-0 z-10 flex items-center gap-2 border-b border-s border-line bg-white px-3 py-2.5 text-sm font-semibold">
                  <col.icon className="size-4 text-brand-600" />
                  <span className="truncate">{col.name}</span>
                </div>
              ))}
              <div className="relative" style={{ height: hours.length * HOUR_PX }}>
                {hours.map((h, i) => (
                  <span key={h} className="absolute end-2 -translate-y-1/2 text-[11px] tabular-nums text-muted" style={{ top: i * HOUR_PX }} dir="ltr">
                    {i === 0 ? "" : `${String(h).padStart(2, "0")}:00`}
                  </span>
                ))}
              </div>
              {columns.map((col) => {
                const colRows = rows
                  .map((r, i) => ({ r, start: mins[i]![0], end: Math.max(mins[i]![1], mins[i]![0] + 15) }))
                  .filter(({ r }) => (col.id === "__none" ? !keyOf(r) || !lanesFor.some((l) => l.id === keyOf(r)) : keyOf(r) === col.id));
                const placed = layoutLanes(colRows);
                return (
                  <div key={col.id} className="relative border-s border-line" style={{ height: hours.length * HOUR_PX }}>
                    {hours.map((h, i) => (
                      <div key={h} className="absolute inset-x-0 border-t border-line/70" style={{ top: i * HOUR_PX }} />
                    ))}
                    {nowMin !== null && nowMin >= startHour * 60 && nowMin <= endHour * 60 && (
                      <div className="absolute inset-x-0 z-[5] border-t-2 border-red-500" style={{ top: ((nowMin - startHour * 60) / 60) * HOUR_PX }}>
                        <span className="absolute -top-1.5 -start-1 size-3 rounded-full bg-red-500" />
                      </div>
                    )}
                    {placed.map(({ r, start: s, end: e, lane, lanes }) => (
                      <Link
                        key={r.id}
                        href={qs({ a: r.id })}
                        scroll={false}
                        className={cn(
                          "absolute z-[6] overflow-hidden rounded-lg border px-2 py-1 text-xs shadow-sm transition hover:z-20 hover:shadow-md",
                          blockColor[r.status],
                          sp.a === r.id && "ring-2 ring-brand-500",
                        )}
                        style={{
                          top: ((s - startHour * 60) / 60) * HOUR_PX + 1,
                          height: Math.max(22, ((e - s) / 60) * HOUR_PX - 2),
                          insetInlineStart: `calc(${(lane / lanes) * 100}% + 3px)`,
                          width: `calc(${100 / lanes}% - 6px)`,
                        }}
                      >
                        <p className="truncate font-semibold">{r.patient}</p>
                        <p className="truncate opacity-80">{formatTime(r.startsAt, tz, locale)} · {svcName(r)}</p>
                        {r.patientPackageId && <Package className="absolute top-1 end-1 size-3 opacity-70" />}
                      </Link>
                    ))}
                  </div>
                );
              })}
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
                        <Link href={qs({ a: r.id })} scroll={false} className={cn("block rounded-lg border px-2 py-1.5 text-xs", blockColor[r.status], sp.a === r.id && "ring-2 ring-brand-500")}>
                          <p className="font-semibold tabular-nums">{formatTime(r.startsAt, tz, locale)}</p>
                          <p className="truncate">{r.patient}</p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </section>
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
