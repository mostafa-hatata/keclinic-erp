import { and, desc, eq, isNotNull } from "drizzle-orm";
import { ArrowDownCircle, Banknote, Lock, LockOpen, Scale, Vault } from "lucide-react";
import { cashSessionSummary, db, getOpenCashSession, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { BorderBeam } from "@/components/ui/border-beam";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { BarList } from "@/components/ui/charts";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { cn, formatDateTime, formatMoney } from "@/lib/utils";
import { closeCashAction, openCashAction } from "@/server/actions/modules";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Cash drawer" };

export default async function CashPage() {
  const [ctx, { m, t, locale }] = await Promise.all([requirePermission("billing", "read"), getI18n()]);
  const cur = ctx.settings.currency;
  const tz = ctx.settings.timezone;
  const f = (v: number | string) => formatMoney(v, cur, locale, true);
  const c = m.cash;
  const session = await getOpenCashSession(db, ctx.orgId);
  const [summary, history] = await Promise.all([
    session ? cashSessionSummary(db, ctx.orgId, session.id) : Promise.resolve(null),
    db
      .select({ s: schema.cashSession, by: schema.user.name })
      .from(schema.cashSession)
      .leftJoin(schema.user, eq(schema.user.id, schema.cashSession.closedByUserId))
      .where(and(eq(schema.cashSession.organizationId, ctx.orgId), isNotNull(schema.cashSession.closedAt)))
      .orderBy(desc(schema.cashSession.closedAt))
      .limit(30),
  ]);
  const canCollect = can(ctx.role, "billing", "collect");

  return (
    <div className="space-y-6">
      <PageHeader title={c.title} subtitle={c.subtitle} icon={Vault}>
        <span className={cn("badge gap-1.5 py-1", session ? "bg-emerald-50 text-emerald-800" : "bg-zinc-100 text-zinc-600")}>
          {session ? <LockOpen className="size-3.5" /> : <Lock className="size-3.5" />}
          {session ? `${c.openSince} ${formatDateTime(session.openedAt, tz, locale)}` : c.noSession}
        </span>
      </PageHeader>

      {session && summary ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label={c.opening} value={summary.opening} currency={cur} locale={locale} icon={Banknote} />
            <StatCard label={c.collected} value={summary.totalCollected} currency={cur} locale={locale} icon={ArrowDownCircle} tone="good" />
            <StatCard label={c.cashExpenses} value={summary.cashExpenses} currency={cur} locale={locale} icon={ArrowDownCircle} tone="bad" />
            <StatCard label={c.expected} value={summary.expectedCash} currency={cur} locale={locale} icon={Scale} tone="info" beam />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Section title={c.byMethod}>
              <div className="p-5">
                <BarList data={summary.byMethod.map((x) => ({ label: m.money.methods[x.method], value: x.total, sub: `× ${x.count}` }))} currency={cur} locale={locale} empty={m.invoices.noPayments} />
              </div>
            </Section>
            {canCollect && (
              <section className="card relative overflow-hidden p-5">
                <BorderBeam duration={10} />
                <h2 className="mb-1 font-semibold">{c.close}</h2>
                <p className="mb-4 text-sm text-muted">{c.expected}: <b className="tabular-nums text-ink">{f(summary.expectedCash)}</b></p>
                <ActionForm action={closeCashAction} submitLabel={c.close} pendingLabel={t.common.loading} errors={m.errors} className="grid gap-3">
                  <input type="hidden" name="sessionId" value={session.id} />
                  <div>
                    <label className="label" htmlFor="countedCash">{c.counted}</label>
                    <input id="countedCash" name="countedCash" type="number" min={0} step="0.01" className="input text-lg" required />
                  </div>
                  <div>
                    <label className="label" htmlFor="notes">{m.invoices.notes}</label>
                    <input id="notes" name="notes" className="input" maxLength={500} />
                  </div>
                </ActionForm>
              </section>
            )}
          </div>
        </>
      ) : (
        <section className="card overflow-hidden">
          <EmptyState icon={Lock} title={c.noSession} hint={c.noSessionHint}>
            {canCollect && (
              <ActionForm action={openCashAction} submitLabel={c.open} pendingLabel={t.common.loading} errors={m.errors} className="mt-2 flex items-end gap-2">
                <div className="text-start">
                  <label className="label" htmlFor="openingCash">{c.opening}</label>
                  <input id="openingCash" name="openingCash" type="number" min={0} step="0.01" defaultValue={0} className="input w-40" />
                </div>
              </ActionForm>
            )}
          </EmptyState>
        </section>
      )}

      <Section title={c.history}>
        {history.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted">—</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{c.closedAt}</th>
                  <th>{c.opening}</th>
                  <th>{c.expected}</th>
                  <th>{c.counted}</th>
                  <th>{c.difference}</th>
                </tr>
              </thead>
              <tbody>
                {history.map(({ s, by }) => {
                  const d = Number(s.difference ?? 0);
                  return (
                    <tr key={s.id}>
                      <td>
                        <p>{formatDateTime(s.closedAt!, tz, locale)}</p>
                        {by && <p className="text-xs text-muted">{by}</p>}
                      </td>
                      <td className="tabular-nums">{f(s.openingCash)}</td>
                      <td className="tabular-nums">{f(s.expectedCash ?? 0)}</td>
                      <td className="tabular-nums">{f(s.countedCash ?? 0)}</td>
                      <td>
                        <span className={cn("badge tabular-nums", d === 0 ? "bg-emerald-50 text-emerald-800" : d > 0 ? "bg-sky-50 text-sky-800" : "bg-red-50 text-red-700")}>
                          {d === 0 ? c.balanced : `${d > 0 ? c.over : c.short} ${f(Math.abs(d))}`}
                        </span>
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
