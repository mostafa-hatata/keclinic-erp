import { pick } from "@/lib/locale";
import Link from "next/link";
import { and, asc, eq, gt, inArray, lte } from "drizzle-orm";
import { BellRing, CalendarPlus, Send } from "lucide-react";
import { db, lapseDaysFor, missedToRebook, plansToFollow, renderTemplate, schema, segmentPatients, unfinishedPackages } from "@keclinic/db";
import { ContactLinks, Pill } from "@/components/crm/bits";
import { EmptyState, PageHeader } from "@/components/ui/page-header";
import { cn, formatDate, formatMoney, formatNumber } from "@/lib/utils";
import { queueMessageAction, setRecallStatusAction } from "@/server/actions/crm";
import { getCrm } from "@/server/crm";
import { env } from "@/lib/env";

export const metadata = { title: "Recalls" };

const TABS = ["due", "upcoming", "packages", "plans", "missed", "lapsed"] as const;
type Tab = (typeof TABS)[number];

export default async function RecallsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const [{ ctx, c, m, locale, manage, wa }, sp] = await Promise.all([getCrm(), searchParams]);
  const tab: Tab = (TABS as readonly string[]).includes(sp.tab ?? "") ? (sp.tab as Tab) : "due";
  const tz = ctx.settings.timezone;
  const cur = ctx.settings.currency;
  const now = new Date();
  const first = (n: string) => n.split(/\s+/)[0] ?? n;
  const fill = (tpl: string, name: string) => renderTemplate(tpl, { name: first(name), clinic: ctx.clinicName });
  const lapseDays = lapseDaysFor(ctx.settings.specialties);
  const R = schema.crmRecall;
  const isAr = locale === "ar";

  const recalls =
    tab === "due" || tab === "upcoming"
      ? await db
          .select({ r: R, rule: schema.crmRecallRule.name, message: schema.crmRecallRule.message, kind: schema.crmRecallRule.kind, patient: schema.patient.fullName, phone: schema.patient.phone, serviceAr: schema.service.nameAr, serviceEn: schema.service.nameEn })
          .from(R)
          .innerJoin(schema.crmRecallRule, eq(schema.crmRecallRule.id, R.ruleId))
          .innerJoin(schema.patient, eq(schema.patient.id, R.patientId))
          .leftJoin(schema.service, eq(schema.service.id, R.serviceId))
          .where(
            and(
              eq(R.organizationId, ctx.orgId),
              tab === "due" ? and(inArray(R.status, ["due", "contacted"]), lte(R.dueAt, now)) : and(eq(R.status, "due"), gt(R.dueAt, now), lte(R.dueAt, new Date(now.getTime() + 14 * 86_400_000))),
            ),
          )
          .orderBy(asc(R.dueAt))
          .limit(300)
      : [];
  const packages = tab === "packages" ? await unfinishedPackages(db, ctx.orgId) : [];
  const plans = tab === "plans" ? await plansToFollow(db, ctx.orgId) : [];
  const missed = tab === "missed" ? await missedToRebook(db, ctx.orgId) : [];
  const lapsed = tab === "lapsed" ? await segmentPatients(db, ctx.orgId, { lastVisitMinDays: lapseDays, noUpcoming: true }, 300) : [];

  const pkgMsg = pick(locale, { ar: "أهلاً {name} 🌸 لسه عندك جلسات في باكدج {pkg} مستنياكي. نحجزلك الجلسة الجاية امتى؟", en: "Hi {name}, you still have sessions left in your {pkg} package. When shall we book the next one?", ru: "Здравствуйте, {name}! В вашем пакете «{pkg}» ещё остались сеансы. Когда записать вас на следующий?", de: "Hallo {name}, in Ihrem Paket „{pkg}“ sind noch Sitzungen übrig. Wann sollen wir die nächste buchen?" });
  const missMsg = pick(locale, { ar: "أهلاً {name}، وحشتنا في ميعادك الأخير. تحب نحجزلك ميعاد جديد يناسبك؟", en: "Hi {name}, we missed you at your last appointment. Shall we book a new time that suits you?", ru: "Здравствуйте, {name}! Мы ждали вас на прошлом приёме. Подобрать вам новое удобное время?", de: "Hallo {name}, wir haben Sie bei Ihrem letzten Termin vermisst. Sollen wir einen neuen Termin buchen, der Ihnen passt?" });
  const lapseMsg = pick(locale, { ar: "أهلاً {name}، وحشتنا في {clinic} 🤍 بقالنا فترة مشوفناكش، تحب نحجزلك ميعاد متابعة؟", en: "Hi {name}, we have missed you at {clinic}. Would you like to book a check-up?", ru: "Здравствуйте, {name}! Давно не видели вас в {clinic}. Хотите записаться на контрольный визит?", de: "Hallo {name}, wir haben Sie in {clinic} länger nicht gesehen. Möchten Sie einen Kontrolltermin buchen?" });

  const Actions = ({ patientId, phone, text, recallId }: { patientId: string; phone: string; text: string; recallId?: string }) => (
    <div className="flex flex-wrap items-center justify-end gap-1">
      <ContactLinks phone={phone} wa={wa(phone, text)} waLabel={c.recalls.whatsapp} callLabel={c.lead.call} />
      {manage && (
        <form action={queueMessageAction}>
          <input type="hidden" name="patientId" value={patientId} />
          {recallId && <input type="hidden" name="recallId" value={recallId} />}
          <input type="hidden" name="body" value={text} />
          <button title={c.recalls.queue} aria-label={c.recalls.queue} className="grid size-8 place-items-center rounded-lg text-brand-700 hover:bg-brand-50"><Send className="size-4" /></button>
        </form>
      )}
      <Link href={`/appointments?patient=${patientId}#new`} className="btn-outline px-2.5 py-1 text-xs"><CalendarPlus className="size-3.5" />{c.recalls.book}</Link>
    </div>
  );

  const empty = <EmptyState icon={BellRing} title={c.recalls.empty} />;

  return (
    <div className="space-y-6">
      <PageHeader title={c.recalls.title} subtitle={c.recalls.subtitle} icon={BellRing} />
      <div className="inline-flex max-w-full overflow-x-auto rounded-xl bg-black/[0.04] p-1 text-sm">
        {TABS.map((k) => (
          <Link key={k} href={`/crm/recalls?tab=${k}`} className={cn("shrink-0 rounded-lg px-3 py-1.5", tab === k ? "bg-white shadow-sm" : "text-muted")}>{k === "plans" ? c.plans.tab : c.recalls[k]}</Link>
        ))}
      </div>
      {tab === "lapsed" && <p className="text-sm text-muted">{c.recalls.lapsedHint(lapseDays)}</p>}

      <section className="card overflow-x-auto">
        {(tab === "due" || tab === "upcoming") &&
          (recalls.length === 0 ? empty : (
            <table className="data-table">
              <thead><tr><th>{m.invoices.patient}</th><th>{c.recalls.rule}</th><th>{c.recalls.service}</th><th>{c.recalls.dueOn}</th><th></th></tr></thead>
              <tbody>
                {recalls.map(({ r, rule, message, kind, patient, phone, serviceAr, serviceEn }) => {
                  const late = Math.floor((now.getTime() - r.dueAt.getTime()) / 86_400_000);
                  return (
                    <tr key={r.id}>
                      <td><Link href={`/patients/${r.patientId}`} className="font-medium hover:text-brand-700">{patient}</Link><p className="text-xs text-muted" dir="ltr">{phone}</p></td>
                      <td>{rule}{kind === "aftercare" && <span className="ms-1 badge bg-sky-50 text-sky-700">✓</span>}</td>
                      <td className="text-muted">{(isAr ? serviceAr : serviceEn) ?? "—"}</td>
                      <td>
                        <span className={cn(late > 7 && "font-semibold text-red-600")}>{formatDate(r.dueAt, tz, locale)}</span>
                        {r.status !== "due" && <span className="ms-2"><Pill tone={r.status}>{c.recalls.statuses[r.status]}</Pill></span>}
                      </td>
                      <td>
                        <div className="flex flex-wrap items-center justify-end gap-1">
                          <Actions patientId={r.patientId} phone={phone} recallId={r.id} text={fill(message ?? "", patient) || fill(lapseMsg, patient)} />
                          {manage && (
                            <>
                              {r.status === "due" && (
                                <form action={setRecallStatusAction}>
                                  <input type="hidden" name="recallId" value={r.id} />
                                  <input type="hidden" name="status" value="contacted" />
                                  <button className="btn-ghost px-2 py-1 text-xs">{c.recalls.contacted}</button>
                                </form>
                              )}
                              <form action={setRecallStatusAction}>
                                <input type="hidden" name="recallId" value={r.id} />
                                <input type="hidden" name="status" value="dismissed" />
                                <button className="btn-ghost px-2 py-1 text-xs text-muted">{c.recalls.dismiss}</button>
                              </form>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ))}

        {tab === "packages" &&
          (packages.length === 0 ? empty : (
            <table className="data-table">
              <thead><tr><th>{m.invoices.patient}</th><th>{m.packages.name}</th><th>{c.recalls.remaining}</th><th>{c.recalls.remainingValue}</th><th>{c.recalls.lastVisit}</th><th></th></tr></thead>
              <tbody>
                {packages.map((p) => {
                  const left = p.sessionsTotal - p.sessionsUsed;
                  return (
                    <tr key={p.id}>
                      <td><Link href={`/patients/${p.patientId}`} className="font-medium hover:text-brand-700">{p.patientName}</Link><p className="text-xs text-muted" dir="ltr">{p.phone}</p></td>
                      <td>{p.name}{p.expiresAt && <p className="text-xs text-muted">{m.packages.expires}: {formatDate(p.expiresAt, tz, locale)}</p>}</td>
                      <td className="tabular-nums">{formatNumber(left, locale)}/{formatNumber(p.sessionsTotal, locale)}</td>
                      <td className="tabular-nums">{formatMoney((Number(p.price) * left) / Math.max(1, p.sessionsTotal), cur, locale)}</td>
                      <td className="text-muted">{p.lastVisit ? formatDate(new Date(p.lastVisit), tz, locale) : "—"}</td>
                      <td><Actions patientId={p.patientId} phone={p.phone} text={renderTemplate(pkgMsg, { name: first(p.patientName), pkg: p.name })} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ))}

        {tab === "missed" &&
          (missed.length === 0 ? empty : (
            <table className="data-table">
              <thead><tr><th>{m.invoices.patient}</th><th>{c.recalls.service}</th><th>{m.invoices.date}</th><th>{c.recalls.reason}</th><th></th></tr></thead>
              <tbody>
                {missed.map((a) => (
                  <tr key={a.id}>
                    <td><Link href={`/patients/${a.patientId}`} className="font-medium hover:text-brand-700">{a.patientName}</Link><p className="text-xs text-muted" dir="ltr">{a.phone}</p></td>
                    <td className="text-muted">{(isAr ? a.serviceAr : a.serviceEn) ?? "—"}</td>
                    <td>{formatDate(a.startsAt, tz, locale)}</td>
                    <td>
                      <Pill tone={a.status}>{a.status === "no_show" ? c.recalls.noShow : c.recalls.cancelled}</Pill>
                      {a.reason && <span className="ms-2 text-xs text-muted">{(m.calendar.reasons as Record<string, string>)[a.reason] ?? a.reason}</span>}
                    </td>
                    <td><Actions patientId={a.patientId} phone={a.phone} text={fill(missMsg, a.patientName)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}

        {tab === "plans" &&
          (plans.length === 0 ? empty : (
            <table className="data-table">
              <thead><tr><th>{m.invoices.patient}</th><th>{c.plans.name}</th><th>{c.plans.left}</th><th>{c.plans.since}</th><th></th></tr></thead>
              <tbody>
                {plans.map((p) => {
                  const tpl = p.status === "proposed" ? c.plans.quoteMsg : c.plans.stalledMsg;
                  const text = renderTemplate(tpl, { name: first(p.patientName), plan: p.title, link: `${env.appUrl}/s/${p.token}` });
                  return (
                    <tr key={p.id}>
                      <td><Link href={`/patients/${p.patientId}`} className="font-medium hover:text-brand-700">{p.patientName}</Link><p className="text-xs text-muted" dir="ltr">{p.phone}</p></td>
                      <td>
                        <Link href={`/plans/${p.id}`} className="font-medium hover:text-brand-700">{p.title}</Link>
                        <p className="text-xs"><Pill tone={p.status === "proposed" ? "due" : "open"}>{p.status === "proposed" ? c.plans.quote : c.plans.stalled}</Pill></p>
                      </td>
                      <td className="tabular-nums">{formatMoney(p.leftValue, cur, locale)}<p className="text-xs text-muted">{c.plans.items(p.leftItems)}</p></td>
                      <td className="text-muted">{formatDate(p.updatedAt, tz, locale)}</td>
                      <td><Actions patientId={p.patientId} phone={p.phone} text={text} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ))}

        {tab === "lapsed" &&
          (lapsed.length === 0 ? empty : (
            <table className="data-table">
              <thead><tr><th>{m.invoices.patient}</th><th>{c.recalls.lastVisit}</th><th>{c.segments.spent}</th><th></th></tr></thead>
              <tbody>
                {lapsed.map((p) => (
                  <tr key={p.id}>
                    <td><Link href={`/patients/${p.id}`} className="font-medium hover:text-brand-700">{p.fullName}</Link><p className="text-xs text-muted" dir="ltr">{p.phone}</p></td>
                    <td className="text-muted">{p.lastVisit ? formatDate(p.lastVisit, tz, locale) : "—"}</td>
                    <td className="tabular-nums">{formatMoney(p.spent, cur, locale)}</td>
                    <td><Actions patientId={p.id} phone={p.phone} text={fill(lapseMsg, p.fullName)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
      </section>
    </div>
  );
}
