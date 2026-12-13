import Link from "next/link";
import { and, asc, eq } from "drizzle-orm";
import { BadgeCheck, CalendarClock, HandCoins, Info, MessageCircle, UserX } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { RiskBadge } from "@/components/noshow/risk-badge";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { careDictionaries } from "@/lib/dict-care";
import { noShowRxDict } from "@/lib/dict-noshow-rx";
import { getI18n } from "@/lib/i18n";
import { standbyMatches } from "@/lib/no-show";
import { can } from "@/lib/permissions";
import { minutesInZone, todayIn } from "@/lib/time";
import { cn, formatDateTime, formatNumber } from "@/lib/utils";
import { offerSlot } from "@/server/actions/extra";
import { riskOutreach, saveNoShowSettings } from "@/server/actions/noshow-rx";
import { keChatReady, upcomingRisk } from "@/server/no-show";
import { requireFeature, requirePermission } from "@/server/tenant";

export const metadata = { title: "No-show risk" };

const RANGES = [1, 3, 7, 14] as const;

export default async function NoShowPage({ searchParams }: { searchParams: Promise<{ days?: string; all?: string }> }) {
  await requireFeature("appointments");
  const [ctx, { locale }, sp] = await Promise.all([requirePermission("appointment", "read_all"), getI18n(), searchParams]);
  const d = noShowRxDict[locale].risk;
  const tz = ctx.settings.timezone;
  const days = RANGES.find((n) => String(n) === sp.days) ?? 7;
  const now = new Date();
  const [{ rows, settings, base }, waReady, waiting] = await Promise.all([
    upcomingRisk(ctx.orgId, tz, { from: now, to: new Date(now.getTime() + days * 86_400_000) }),
    keChatReady(ctx.orgId),
    db
      .select({ e: schema.waitlistEntry, patient: schema.patient.fullName })
      .from(schema.waitlistEntry)
      .innerJoin(schema.patient, eq(schema.patient.id, schema.waitlistEntry.patientId))
      .where(and(eq(schema.waitlistEntry.organizationId, ctx.orgId), eq(schema.waitlistEntry.status, "waiting")))
      .orderBy(asc(schema.waitlistEntry.createdAt)),
  ]);
  const showAll = sp.all === "1";
  const list = rows.filter((r) => showAll || r.risk.level !== "low").sort((a, b) => (a.risk.level === b.risk.level ? a.a.startsAt.getTime() - b.a.startsAt.getTime() : b.risk.score - a.risk.score));
  const manage = can(ctx.role, "appointment", "update");
  const pct = (n: number) => `${formatNumber(Math.round(n * 100), locale)}%`;
  const high = rows.filter((r) => r.risk.level === "high").length;

  return (
    <div className="space-y-6">
      <PageHeader title={d.title} subtitle={d.subtitle} icon={UserX} />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <nav className="flex flex-wrap gap-1" aria-label={d.days}>
              {RANGES.map((n) => (
                <Link key={n} href={`?days=${n}${showAll ? "&all=1" : ""}`} className={cn("rounded-full px-3 py-1 text-sm", n === days ? "bg-brand-600 text-white" : "bg-white ring-1 ring-line hover:bg-brand-50")}>{d.nextDays(n)}</Link>
              ))}
            </nav>
            <p className="flex flex-wrap gap-x-3 text-sm text-muted"><span>{d.clinicRate(pct(base.rate))}</span><span>{d.levels.high}: {formatNumber(high, locale)}</span></p>
          </div>

          {list.length === 0 ? (
            <Section><EmptyState icon={BadgeCheck} title={d.noneAtRisk} /></Section>
          ) : (
            <ul className="space-y-3">
              {list.map((r) => {
                const svc = (locale === "ar" ? r.serviceAr : r.serviceEn) ?? null;
                const matches = standbyMatches(
                  waiting.map((w) => ({ ...w.e, patient: w.patient })),
                  { patientId: r.a.patientId, serviceId: r.a.serviceId, providerUserId: r.a.providerUserId, day: todayIn(tz, r.a.startsAt), minutes: minutesInZone(r.a.startsAt, tz) },
                );
                return (
                  <li key={r.a.id} className="card space-y-3 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <Link href={`/patients/${r.a.patientId}`} className="font-semibold hover:text-brand-700">{r.patient}</Link>
                        <p className="flex items-center gap-1.5 text-sm text-muted"><CalendarClock className="size-4" />{formatDateTime(r.a.startsAt, tz, locale)}{svc ? ` · ${svc}` : ""}{r.doctor ? ` · ${r.doctor}` : ""}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {r.a.status === "confirmed" && <span className="badge bg-emerald-50 text-emerald-800">{d.confirmed}</span>}
                        <RiskBadge risk={r.risk} d={d} />
                      </div>
                    </div>
                    <ul className="flex flex-wrap gap-1.5">
                      {r.risk.reasons.map((x) => <li key={x} className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-700">{d.reasons[x]}</li>)}
                    </ul>
                    {r.deposit && !r.done.deposit && <p className="flex items-center gap-2 text-sm text-amber-900"><HandCoins className="size-4" />{d.depositHint}</p>}
                    {manage && r.phone && (
                      <div className="flex flex-wrap gap-2">
                        <form action={riskOutreach}>
                          <input type="hidden" name="id" value={r.a.id} />
                          <input type="hidden" name="kind" value="confirm" />
                          <button className="btn-outline px-3 py-1.5 text-xs" disabled={r.done.confirm && waReady}><MessageCircle className="size-4 text-emerald-700" />{r.done.confirm ? d.confirmSent : d.confirm}</button>
                        </form>
                        {r.deposit && (
                          <form action={riskOutreach}>
                            <input type="hidden" name="id" value={r.a.id} />
                            <input type="hidden" name="kind" value="deposit" />
                            <button className="btn-outline px-3 py-1.5 text-xs" disabled={r.done.deposit && waReady}><HandCoins className="size-4 text-amber-700" />{r.done.deposit ? d.depositAsked : d.deposit}</button>
                          </form>
                        )}
                      </div>
                    )}
                    {r.risk.level === "high" && (
                      <div className="rounded-lg bg-zinc-50 p-2 text-xs">
                        <p className="text-muted">{d.standby(matches.length)}</p>
                        {matches.length > 0 && manage && (
                          <ul className="mt-1.5 flex flex-wrap gap-1.5">
                            {matches.slice(0, 5).map((m) => (
                              <li key={m.id} className="flex items-center gap-1 rounded-full border border-line bg-white py-0.5 pe-1 ps-3">
                                {m.patient}
                                <form action={offerSlot}>
                                  <input type="hidden" name="id" value={m.id} />
                                  <input type="hidden" name="at" value={r.a.startsAt.toISOString()} />
                                  <button className="grid size-6 place-items-center rounded-full text-emerald-700 hover:bg-emerald-50" aria-label={d.offer} title={d.offer}><MessageCircle className="size-3.5" /></button>
                                </form>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {!showAll && rows.length > list.length && (
            <Link href={`?days=${days}&all=1`} className="block text-center text-sm text-brand-700 hover:underline">{d.levels.low} ({formatNumber(rows.length - list.length, locale)})</Link>
          )}
        </div>

        <aside className="space-y-4">
          {can(ctx.role, "settings", "update") && (
            <section className="card p-5">
              <h2 className="mb-3 font-semibold">{d.settings}</h2>
              <ActionForm action={saveNoShowSettings} submitLabel={d.save} pendingLabel="…" errors={careDictionaries[locale].errors} success={d.saved} className="space-y-3 text-sm">
                <label className="flex items-start gap-2"><input type="checkbox" name="autoConfirm" defaultChecked={settings.autoConfirm} className="mt-0.5 size-4" />{d.autoConfirm}</label>
                {!waReady && <p className="text-xs text-muted">{d.autoNeedsKeChat} · <Link href="/integrations/kechat" className="text-brand-700 hover:underline">{d.connectKeChat}</Link></p>}
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1"><span className="label">{d.highFrom} %</span><input name="highFrom" type="number" min={10} max={90} defaultValue={settings.highFrom} className="input" /></label>
                  <label className="space-y-1"><span className="label">{d.depositFrom} %</span><input name="depositFrom" type="number" min={10} max={95} defaultValue={settings.depositFrom} className="input" /></label>
                </div>
              </ActionForm>
            </section>
          )}
          <section className="card flex gap-2 p-4 text-sm text-muted"><Info className="mt-0.5 size-4 shrink-0" /><p>{d.how}</p></section>
        </aside>
      </div>
    </div>
  );
}
