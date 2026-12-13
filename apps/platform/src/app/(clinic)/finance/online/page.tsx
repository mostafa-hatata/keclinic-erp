import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { AlertTriangle, BadgeCheck, CircleDollarSign, Hourglass, Settings2, Wallet } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { paymentsDict } from "@/lib/dict-payments";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import type { Country } from "@/lib/payments";
import { cn, formatDateTime, formatMoney } from "@/lib/utils";
import { cancelLinkAction, createLinkAction, reviewAction } from "@/server/actions/payments";
import { activeProviders } from "@/server/payments/accounts";
import { payUrl } from "@/server/payments/providers";
import { requirePermission } from "@/server/tenant";
import { CopyText } from "@/app/pay/[token]/pay-forms";
import { LinkForm } from "./link-form";

export const metadata = { title: "Online payments" };

const tone: Record<string, string> = {
  pending: "bg-sky-50 text-sky-800",
  pending_review: "bg-amber-50 text-amber-800",
  paid: "bg-emerald-50 text-emerald-800",
  expired: "bg-zinc-100 text-zinc-600",
  cancelled: "bg-zinc-100 text-zinc-600",
};

export default async function OnlinePaymentsPage({ searchParams }: { searchParams: Promise<{ e?: string; link?: string }> }) {
  const [ctx, { locale }, sp] = await Promise.all([requirePermission("billing", "read"), getI18n(), searchParams]);
  const d = paymentsDict[locale];
  const p = d.page;
  const cur = ctx.settings.currency;
  const tz = ctx.settings.timezone;
  const collect = can(ctx.role, "billing", "collect");
  const monthStart = new Date(Date.now() - 30 * 86_400_000);
  const [providers, links, review, packages] = await Promise.all([
    activeProviders(ctx.orgId, ctx.settings.country as Country),
    db
      .select({ l: schema.paymentLink, name: schema.patient.fullName, phone: schema.patient.phone })
      .from(schema.paymentLink)
      .innerJoin(schema.patient, eq(schema.patient.id, schema.paymentLink.patientId))
      .where(eq(schema.paymentLink.organizationId, ctx.orgId))
      .orderBy(desc(schema.paymentLink.createdAt))
      .limit(60),
    db
      .select({ a: schema.paymentAttempt, l: schema.paymentLink, name: schema.patient.fullName })
      .from(schema.paymentAttempt)
      .innerJoin(schema.paymentLink, eq(schema.paymentLink.id, schema.paymentAttempt.linkId))
      .innerJoin(schema.patient, eq(schema.patient.id, schema.paymentLink.patientId))
      .where(and(eq(schema.paymentAttempt.organizationId, ctx.orgId), eq(schema.paymentAttempt.provider, "instapay"), eq(schema.paymentAttempt.status, "pending_review")))
      .orderBy(desc(schema.paymentAttempt.createdAt))
      .limit(30),
    db
      .select({ id: schema.servicePackage.id, name: schema.servicePackage.name })
      .from(schema.servicePackage)
      .where(and(eq(schema.servicePackage.organizationId, ctx.orgId), eq(schema.servicePackage.active, true))),
  ]);
  const now = new Date();
  const status = (l: (typeof links)[number]["l"]) => (l.status === "pending" && l.expiresAt <= now ? "expired" : l.status);
  const paid30 = links.filter((x) => x.l.status === "paid" && x.l.paidAt && x.l.paidAt >= monthStart).reduce((s, x) => s + Number(x.l.amount), 0);
  const waiting = links.filter((x) => status(x.l) === "pending").reduce((s, x) => s + Number(x.l.amount), 0);
  const highlight = sp.link;

  return (
    <div className="space-y-6">
      <PageHeader title={p.title} subtitle={p.subtitle} icon={Wallet}>
        <Link href="/integrations/payments" className="btn-outline"><Settings2 className="size-4" />{p.setup}</Link>
      </PageHeader>
      {sp.e && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{d.errors[sp.e] ?? d.errors.default}</p>}
      {providers.length === 0 && (
        <p className="flex items-center gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800"><AlertTriangle className="size-4" />{p.setupFirst} <Link href="/integrations/payments" className="font-medium underline">{p.setup}</Link></p>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={p.received} value={paid30} currency={cur} locale={locale} icon={BadgeCheck} tone="good" />
        <StatCard label={p.waiting} value={waiting} currency={cur} locale={locale} icon={Hourglass} tone="info" />
        <StatCard label={p.review} value={review.length} locale={locale} icon={CircleDollarSign} />
      </div>

      {review.length > 0 && (
        <Section title={p.review}>
          <p className="px-5 pt-3 text-sm text-muted">{p.reviewHint}</p>
          <ul className="divide-y divide-line">
            {review.map(({ a, l, name }) => {
              const issues = a.check?.issues ?? [];
              return (
                <li key={a.id} className="grid gap-4 p-5 sm:grid-cols-[160px_1fr]">
                  {a.proofType ? (
                    <a href={`/finance/online/proof/${a.id}`} target="_blank" rel="noopener noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/finance/online/proof/${a.id}`} alt="" className="max-h-56 w-full rounded-lg border border-line object-contain" />
                    </a>
                  ) : (
                    <div className="grid h-32 place-items-center rounded-lg bg-zinc-50 text-xs text-muted">{p.noShot}</div>
                  )}
                  <div className="space-y-2 text-sm">
                    <p className="font-semibold">{name} · {formatMoney(l.amount, l.currency, locale)} <span className="font-normal text-muted">· {d.purpose[l.purpose]}</span></p>
                    <p className="text-muted">{d.pay.from} <b dir="ltr" className="text-ink">{a.senderHandle}</b></p>
                    {a.check && (a.check.amount !== null || a.check.receiver || a.check.reference) && (
                      <p className="text-xs text-muted">
                        {p.aiRead}: {a.check.amount !== null && a.check.amount !== undefined ? formatMoney(a.check.amount, l.currency, locale) : "?"}
                        {a.check.receiver && <> → <span dir="ltr">{a.check.receiver}</span></>}
                        {a.check.reference && <> · #{a.check.reference}</>}
                        {a.check.date && <> · {a.check.date}</>}
                      </p>
                    )}
                    <ul className="flex flex-wrap gap-1.5">
                      {issues.length === 0 ? (
                        <li className="badge bg-emerald-50 text-emerald-800">{p.clean}</li>
                      ) : (
                        issues.map((i) => <li key={i} className="badge bg-amber-50 text-amber-800">{p.issues[i] ?? i}</li>)
                      )}
                    </ul>
                    {collect && (
                      <div className="flex flex-wrap items-end gap-2 pt-1">
                        <form action={reviewAction}><input type="hidden" name="attemptId" value={a.id} /><input type="hidden" name="approve" value="1" /><button className="btn-primary px-3 py-1.5 text-xs">{p.confirm}</button></form>
                        <form action={reviewAction} className="flex items-center gap-2">
                          <input type="hidden" name="attemptId" value={a.id} />
                          <input name="reason" className="input py-1.5 text-xs" placeholder={p.rejectReason} maxLength={200} />
                          <button className="btn-outline px-3 py-1.5 text-xs text-red-700">{p.reject}</button>
                        </form>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      {collect && providers.length > 0 && (
        <Section title={p.new}>
          <div className="p-5">
            <LinkForm
              action={createLinkAction}
              cc={ctx.settings.country === "SA" ? "966" : "20"}
              l={{ ...p, copy: d.pay.copy }}
              purposes={packages.length ? d.purpose : Object.fromEntries(Object.entries(d.purpose).filter(([k]) => k !== "package"))}
              packages={packages}
              errors={d.errors}
            />
          </div>
        </Section>
      )}

      <Section title={p.list}>
        {links.length === 0 ? (
          <EmptyState icon={Wallet} title={p.empty} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-line">
                {links.map(({ l, name, phone }) => {
                  const st = status(l);
                  return (
                    <tr key={l.id} className={cn(highlight === l.id && "bg-brand-50/60")}>
                      <td className="px-5 py-3">
                        <p className="font-medium">{name}</p>
                        <p className="text-xs text-muted" dir="ltr">{phone}</p>
                      </td>
                      <td className="px-3 py-3">
                        <p>{d.purpose[l.purpose]}</p>
                        <p className="max-w-56 truncate text-xs text-muted">{l.description}</p>
                      </td>
                      <td className="px-3 py-3 font-semibold tabular-nums">{formatMoney(l.amount, l.currency, locale)}</td>
                      <td className="px-3 py-3">
                        <span className={cn("badge", tone[st])}>{d.status[st]}</span>
                        {l.paidVia && <span className="ms-1 text-xs text-muted">{d.via[l.paidVia]}</span>}
                      </td>
                      <td className="px-3 py-3 text-xs text-muted">{formatDateTime(l.paidAt ?? l.createdAt, tz, locale)}</td>
                      <td className="px-5 py-3 text-end">
                        {(st === "pending" || st === "pending_review") && (
                          <div className="flex items-center justify-end gap-1">
                            <CopyText text={payUrl(l.token)} label={d.pay.copy} />
                            {collect && (
                              <form action={cancelLinkAction}><input type="hidden" name="id" value={l.id} /><button className="btn-ghost px-2 py-1 text-xs text-red-700">{p.cancel}</button></form>
                            )}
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
  );
}
