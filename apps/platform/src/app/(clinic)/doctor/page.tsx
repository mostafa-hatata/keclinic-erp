import { intlTag } from "@/lib/locale";
import Link from "next/link";
import { BriefcaseMedical, CalendarDays, Coins, Link2, MapPin, MessageCircle, ShieldCheck, Sparkles } from "lucide-react";
import { db, doctorAgenda, doctorEarnings } from "@keclinic/db";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { freelanceDict } from "@/lib/dict-freelance";
import { env } from "@/lib/env";
import { roleHas, waLink } from "@/lib/freelance";
import { getI18n } from "@/lib/i18n";
import { FREELANCE_PRICES } from "@/lib/pricing-freelance";
import { addDays, todayIn, zonedToUtc } from "@/lib/time";
import { cn, formatMoney } from "@/lib/utils";
import { respondInvite, switchWorkspace } from "@/server/actions/freelance";
import { pendingInvites, requireDoctorHub } from "@/server/doctor";
import { CopyLink } from "./copy-link";

export const metadata = { title: "My day" };

const PALETTE = ["bg-sky-500", "bg-violet-500", "bg-amber-500", "bg-rose-500", "bg-emerald-500", "bg-indigo-500", "bg-orange-500", "bg-teal-500"];

export default async function DoctorHubPage() {
  const [{ ctx, spaces, practice }, { locale }] = await Promise.all([requireDoctorHub(), getI18n()]);
  const d = freelanceDict[locale];
  const tz = practice?.timezone ?? ctx.settings.timezone;
  const today = todayIn(tz);
  const from = zonedToUtc(today, tz);
  const to = zonedToUtc(addDays(today, 7), tz);
  const month = today.slice(0, 7);
  const [y, m] = month.split("-").map(Number) as [number, number];
  const monthEnd = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
  const [agenda, earnings, invites] = await Promise.all([
    doctorAgenda(db, ctx.user.id, spaces.map((s) => s.orgId), from, to),
    doctorEarnings(db, ctx.user.id, spaces, zonedToUtc(`${month}-01`, tz), zonedToUtc(monthEnd, tz)),
    pendingInvites(ctx.user.id),
  ]);

  const color = new Map<string, string>();
  [...spaces.map((s) => s.orgId), ...agenda.map((a) => a.workplaceId).filter((x): x is string => !!x)].forEach((k) => {
    if (!color.has(k)) color.set(k, PALETTE[color.size % PALETTE.length]!);
  });
  const totals = new Map<string, number>();
  for (const e of earnings) totals.set(e.currency, (totals.get(e.currency) ?? 0) + e.earned);

  const fmtDay = (dt: Date) => new Intl.DateTimeFormat(intlTag(locale), { weekday: "long", day: "numeric", month: "short", timeZone: tz }).format(dt);
  const fmtTime = (dt: Date) => new Intl.DateTimeFormat(intlTag(locale), { hour: "numeric", minute: "2-digit", timeZone: tz }).format(dt);
  const byDay = new Map<string, typeof agenda>();
  for (const a of agenda) {
    const k = todayIn(tz, a.startsAt);
    byDay.set(k, [...(byDay.get(k) ?? []), a]);
  }

  const bookingUrl = practice?.slug ? `${env.appUrl}/book/${practice.slug}` : null;
  const wa = waLink(practice?.phone);

  return (
    <div className="space-y-6">
      <PageHeader title={d.hub.title} subtitle={d.hub.subtitle} icon={BriefcaseMedical} />

      {invites.length > 0 && (
        <Section title={d.hub.invites}>
          <ul className="divide-y divide-line">
            {invites.map((iv) => (
              <li key={iv.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <span>
                  <span className="font-medium">{d.hub.invitedAs(iv.clinic)}</span>
                  {Number(iv.commission) > 0 && <span className="badge ms-2 bg-amber-50 text-amber-800">{d.hub.commission(Number(iv.commission))}</span>}
                </span>
                <span className="flex gap-2">
                  <form action={respondInvite}>
                    <input type="hidden" name="id" value={iv.id} />
                    <input type="hidden" name="answer" value="accept" />
                    <button className="btn-primary">{d.hub.accept}</button>
                  </form>
                  <form action={respondInvite}>
                    <input type="hidden" name="id" value={iv.id} />
                    <input type="hidden" name="answer" value="decline" />
                    <button className="btn-ghost">{d.hub.decline}</button>
                  </form>
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Section className="lg:col-span-2" title={<span className="flex items-center gap-2"><CalendarDays className="size-4 text-brand-600" />{d.hub.week}</span>}>
          {agenda.length === 0 ? (
            <EmptyState icon={CalendarDays} title={d.hub.empty} />
          ) : (
            <div className="divide-y divide-line">
              {[...byDay.entries()].map(([day, items]) => (
                <div key={day} className="px-5 py-3">
                  <p className="mb-2 text-sm font-semibold">{day === today ? d.hub.today : fmtDay(items[0]!.startsAt)}</p>
                  <ul className="space-y-1.5">
                    {items.map((a) => (
                      <li key={a.id} className="flex items-center gap-3 text-sm">
                        <span className="w-16 shrink-0 tabular-nums text-muted">{fmtTime(a.startsAt)}</span>
                        <span className={cn("size-2.5 shrink-0 rounded-full", color.get(a.workplaceId ?? a.orgId))} />
                        <span className="min-w-0 flex-1 truncate">
                          <span className="font-medium">{a.patientName}</span>
                          {(a.serviceAr || a.serviceEn) && <span className="text-muted"> · {locale === "ar" ? a.serviceAr : a.serviceEn}</span>}
                        </span>
                        <span className="flex shrink-0 items-center gap-1 text-xs text-muted"><MapPin className="size-3" />{a.place}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
          <p className="flex items-start gap-2 border-t border-line bg-zinc-50 px-5 py-3 text-xs text-muted"><ShieldCheck className="mt-0.5 size-3.5 shrink-0" />{d.hub.busyNote}</p>
        </Section>

        <div className="space-y-6">
          <Section title={<span className="flex items-center gap-2"><Coins className="size-4 text-brand-600" />{d.hub.thisMonth}</span>} action={<Link href="/doctor/earnings" className="text-xs text-brand-700 hover:underline">{d.hub.seeAll}</Link>}>
            <div className="space-y-2 p-5">
              {totals.size === 0 ? (
                <p className="text-sm text-muted">{d.earnings.empty}</p>
              ) : (
                [...totals.entries()].map(([cur, v]) => <p key={cur} className="text-2xl font-bold tabular-nums">{formatMoney(v, cur, locale)}</p>)
              )}
              <ul className="space-y-1 text-sm">
                {earnings.filter((e) => e.earned > 0).map((e) => (
                  <li key={e.key} className="flex justify-between gap-2"><span className="truncate text-muted">{e.place}</span><span className="tabular-nums">{formatMoney(e.earned, e.currency, locale)}</span></li>
                ))}
              </ul>
            </div>
          </Section>

          {practice ? (
            <Section title={<span className="flex items-center gap-2"><Link2 className="size-4 text-brand-600" />{d.hub.link}</span>}>
              <div className="space-y-3 p-5 text-sm">
                {bookingUrl && practice.onlineBooking ? (
                  <>
                    <p className="text-muted">{d.hub.linkHint}</p>
                    <p className="truncate rounded-lg bg-zinc-50 px-3 py-2 font-mono text-xs" dir="ltr">{bookingUrl}</p>
                    <div className="flex flex-wrap gap-2">
                      <CopyLink url={bookingUrl} label={d.hub.copy} />
                      {wa && (
                        <a href={waLink(practice.phone, bookingUrl)!} target="_blank" rel="noopener noreferrer" className="btn-outline gap-1.5 border-emerald-300 text-emerald-700">
                          <MessageCircle className="size-4" />{d.hub.whatsapp}
                        </a>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="text-muted">{d.hub.linkOff} <Link href="/settings" className="text-brand-700 hover:underline">→</Link></p>
                )}
                <p className="text-xs text-muted">{wa ? d.hub.whatsappHint : d.hub.noPhone}</p>
                <Link href="/integrations/kechat" className="block text-xs text-brand-700 hover:underline">{d.hub.kechat}</Link>
              </div>
            </Section>
          ) : (
            <Section>
              <div className="space-y-3 p-5">
                <p className="flex items-center gap-2 font-semibold"><Sparkles className="size-4 text-brand-600" />{d.hub.noPractice}</p>
                <p className="text-sm text-muted">{d.hub.noPracticeHint}</p>
                <Link href="/onboarding?as=doctor" className="btn-primary">{d.hub.createPractice}</Link>
              </div>
            </Section>
          )}

          {practice && (
            <Section>
              <div className="space-y-1 p-5 text-sm">
                <p className="font-semibold">{d.hub.plan}</p>
                {(() => {
                  const c = (practice.currency === "SAR" ? "SA" : "EG") as keyof typeof FREELANCE_PRICES;
                  return <p className="text-muted"><span className="line-through">{d.hub.planPrice(formatMoney(FREELANCE_PRICES[c].monthly, FREELANCE_PRICES[c].currency, locale))}</span></p>;
                })()}
                <p className="font-medium text-emerald-700">{d.hub.planFree}</p>
                <p className="text-xs text-muted">{d.hub.planNote}</p>
              </div>
            </Section>
          )}

          <Section title={d.hub.workspaces}>
            <ul className="divide-y divide-line">
              {spaces.map((w) => (
                <li key={w.orgId} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className={cn("size-2.5 shrink-0 rounded-full", color.get(w.orgId))} />
                    <span className="truncate">{w.name}</span>
                    {w.kind === "solo" && roleHas(w.role, "owner") && <span className="badge bg-brand-50 text-brand-800">{d.hub.you}</span>}
                  </span>
                  {w.orgId !== ctx.orgId && (
                    <form action={switchWorkspace}>
                      <input type="hidden" name="orgId" value={w.orgId} />
                      <button className="btn-ghost px-2 py-1 text-xs">{d.hub.switchTo}</button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </div>
    </div>
  );
}
