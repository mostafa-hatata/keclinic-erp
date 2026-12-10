import Link from "next/link";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { ShieldPlus } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { Pill } from "@/components/extra/pill";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { cn } from "@/lib/utils";
import { extraDictionaries } from "@/lib/dict-extra";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { formatDate, formatMoney } from "@/lib/utils";
import { addInsurer, toggleInsurer, updateClaimAction } from "@/server/actions/extra";
import { requireFeature, requirePermission } from "@/server/tenant";

export const metadata = { title: "Insurance" };

export default async function InsurancePage({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  await requireFeature("billing");
  const [ctx, { m, locale }, sp] = await Promise.all([requirePermission("billing", "read"), getI18n(), searchParams]);
  const x = extraDictionaries[locale];
  const ins = x.insurance;
  const cur = ctx.settings.currency;
  const tz = ctx.settings.timezone;
  const showAll = sp.s === "all";
  const [insurers, claims, [owed]] = await Promise.all([
    db
      .select({
        i: schema.insurer,
        open: sql<string>`coalesce((select sum(coalesce(c.approved_amount, c.amount)) from insurance_claim c where c.insurer_id = ${schema.insurer.id} and c.status in ('submitted','approved')), 0)`,
        policies: sql<number>`(select count(*)::int from patient_insurance p where p.insurer_id = ${schema.insurer.id} and p.active)`,
      })
      .from(schema.insurer)
      .where(eq(schema.insurer.organizationId, ctx.orgId))
      .orderBy(desc(schema.insurer.active), schema.insurer.name),
    db
      .select({ c: schema.insuranceClaim, patient: schema.patient.fullName, insurer: schema.insurer.name, terms: schema.insurer.paymentTermsDays, invoiceNo: schema.invoice.number })
      .from(schema.insuranceClaim)
      .innerJoin(schema.patient, eq(schema.patient.id, schema.insuranceClaim.patientId))
      .innerJoin(schema.insurer, eq(schema.insurer.id, schema.insuranceClaim.insurerId))
      .innerJoin(schema.invoice, eq(schema.invoice.id, schema.insuranceClaim.invoiceId))
      .where(and(eq(schema.insuranceClaim.organizationId, ctx.orgId), showAll ? undefined : inArray(schema.insuranceClaim.status, ["submitted", "approved"])))
      .orderBy(desc(schema.insuranceClaim.submittedAt))
      .limit(200),
    db
      .select({ v: sql<string>`coalesce(sum(coalesce(${schema.insuranceClaim.approvedAmount}, ${schema.insuranceClaim.amount})), 0)` })
      .from(schema.insuranceClaim)
      .where(and(eq(schema.insuranceClaim.organizationId, ctx.orgId), inArray(schema.insuranceClaim.status, ["submitted", "approved"]))),
  ]);
  const manage = can(ctx.role, "billing", "manage");
  const now = Date.now();

  return (
    <div className="space-y-6">
      <PageHeader title={ins.title} subtitle={ins.subtitle} icon={ShieldPlus} />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={ins.outstanding} value={Number(owed?.v ?? 0)} currency={cur} locale={locale} icon={ShieldPlus} tone="warn" />
        <StatCard label={ins.claims} value={claims.filter((c) => c.c.status === "submitted" || c.c.status === "approved").length} locale={locale} icon={ShieldPlus} />
        <StatCard label={ins.late} value={claims.filter((c) => (c.c.status === "submitted" || c.c.status === "approved") && now - c.c.submittedAt.getTime() > c.terms * 86_400_000).length} locale={locale} icon={ShieldPlus} tone="bad" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Section title={ins.claims} action={<span className="flex gap-1 text-xs">{[{ href: "/insurance", label: ins.filters.open, on: !showAll }, { href: "/insurance?s=all", label: ins.filters.all, on: showAll }].map((t) => <Link key={t.href} href={t.href} className={cn("rounded-lg px-2.5 py-1", t.on ? "bg-brand-50 font-semibold text-brand-800" : "text-muted hover:text-ink")}>{t.label}</Link>)}</span>}>
            {claims.length === 0 ? (
              <EmptyState icon={ShieldPlus} title={ins.emptyClaims} hint={ins.claimHint} />
            ) : (
              <ul>
                {claims.map(({ c, patient, insurer, terms, invoiceNo }) => {
                  const open = c.status === "submitted" || c.status === "approved";
                  const late = open && now - c.submittedAt.getTime() > terms * 86_400_000;
                  return (
                    <li key={c.id} className="border-t border-line px-5 py-3 first:border-t-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-medium">#{c.number} · {insurer}</p>
                          <p className="text-xs text-muted">
                            <Link href={`/patients/${c.patientId}`} className="hover:text-brand-700">{patient}</Link> · <Link href={`/finance/invoices/${c.invoiceId}`} className="hover:text-brand-700">#{invoiceNo}</Link> · {formatDate(c.submittedAt, tz, locale)}
                            {c.reference && ` · ${c.reference}`}
                          </p>
                          {c.rejectionReason && <p className="text-xs text-red-700">{c.rejectionReason}</p>}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold tabular-nums">{formatMoney(c.approvedAmount ?? c.amount, cur, locale, true)}</span>
                          {c.approvedAmount && c.approvedAmount !== c.amount && <span className="text-xs text-muted line-through">{formatMoney(c.amount, cur, locale)}</span>}
                          <Pill status={late ? "overdue" : c.status} label={late ? ins.late : ins.statuses[c.status]} />
                        </div>
                      </div>
                      {open && manage && (
                        <details className="mt-2">
                          <summary className="cursor-pointer text-xs font-medium text-brand-700">{ins.approve} / {ins.reject} / {ins.markPaid}</summary>
                          <ActionForm action={updateClaimAction} submitLabel={x.common.save} pendingLabel="…" errors={x.errors} className="mt-2 grid gap-2 sm:grid-cols-4">
                            <input type="hidden" name="claimId" value={c.id} />
                            <select name="action" className="input" defaultValue={c.status === "approved" ? "pay" : "approve"}>
                              <option value="approve">{ins.approve}</option>
                              <option value="pay">{ins.markPaid}</option>
                              <option value="reject">{ins.reject}</option>
                            </select>
                            <input name="amount" type="number" min={0} step="0.01" className="input" placeholder={ins.approvedAmount} defaultValue={c.approvedAmount ?? c.amount} />
                            <select name="method" className="input" defaultValue="transfer">
                              {(["transfer", "cash", "card", "instapay", "other"] as const).map((k) => <option key={k} value={k}>{m.money.methods[k]}</option>)}
                            </select>
                            <input name="reason" className="input" placeholder={ins.rejectReason} maxLength={300} />
                          </ActionForm>
                        </details>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>

          <Section title={ins.insurers}>
            {insurers.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted">{ins.emptyInsurers}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr><th>{ins.name}</th><th>{ins.coverage}</th><th>{ins.policies}</th><th>{ins.outstanding}</th><th /></tr>
                  </thead>
                  <tbody>
                    {insurers.map(({ i, open, policies }) => (
                      <tr key={i.id} className={i.active ? "" : "opacity-60"}>
                        <td>
                          <p className="font-medium">{i.name}</p>
                          <p className="text-xs text-muted" dir="ltr">{i.phone}</p>
                        </td>
                        <td>{Number(i.coveragePercent)}%{i.maxPerClaim && <p className="text-xs text-muted">≤ {formatMoney(i.maxPerClaim, cur, locale)}</p>}</td>
                        <td className="tabular-nums">{policies}</td>
                        <td className="tabular-nums">{formatMoney(open, cur, locale)}</td>
                        <td>
                          {manage && (
                            <form action={toggleInsurer}>
                              <input type="hidden" name="id" value={i.id} />
                              <input type="hidden" name="active" value={String(!i.active)} />
                              <button className="btn-ghost px-2 py-1 text-xs">{i.active ? x.consents.off : x.consents.active}</button>
                            </form>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        </div>
        {manage && (
          <section className="card h-fit p-5">
            <h2 className="mb-4 font-semibold">{ins.addInsurer}</h2>
            <ActionForm action={addInsurer} submitLabel={x.common.save} pendingLabel="…" errors={x.errors} className="grid gap-3">
              <div>
                <label className="label" htmlFor="name">{ins.name}</label>
                <input id="name" name="name" className="input" required minLength={2} maxLength={120} />
              </div>
              <div>
                <label className="label" htmlFor="phone">{ins.phone}</label>
                <input id="phone" name="phone" className="input" maxLength={30} dir="ltr" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="label" htmlFor="coveragePercent">{ins.coverage}</label>
                  <input id="coveragePercent" name="coveragePercent" type="number" min={0} max={100} defaultValue={80} className="input" required />
                </div>
                <div>
                  <label className="label" htmlFor="paymentTermsDays">{ins.terms}</label>
                  <input id="paymentTermsDays" name="paymentTermsDays" type="number" min={0} max={365} defaultValue={30} className="input" />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="maxPerClaim">{ins.maxPerClaim} <span className="text-muted">({x.common.optional})</span></label>
                <input id="maxPerClaim" name="maxPerClaim" type="number" min={0} step="0.01" className="input" />
              </div>
            </ActionForm>
          </section>
        )}
      </div>
    </div>
  );
}
