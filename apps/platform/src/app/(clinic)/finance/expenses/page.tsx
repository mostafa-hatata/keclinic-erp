import { and, desc, eq, gte, sql } from "drizzle-orm";
import { HandCoins } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { BarList } from "@/components/ui/charts";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { getI18n } from "@/lib/i18n";
import { todayIn } from "@/lib/time";
import { formatDate, formatMoney } from "@/lib/utils";
import { addExpenseAction } from "@/server/actions/modules";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Expenses" };

export default async function ExpensesPage() {
  const [ctx, { m, t, locale }] = await Promise.all([requirePermission("billing", "manage"), getI18n()]);
  const cur = ctx.settings.currency;
  const tz = ctx.settings.timezone;
  const e = m.expenses;
  const monthStart = sql`date_trunc('month', now())`;
  const [rows, byCat, suppliers] = await Promise.all([
    db
      .select({ x: schema.expense, supplier: schema.supplier.name })
      .from(schema.expense)
      .leftJoin(schema.supplier, eq(schema.supplier.id, schema.expense.supplierId))
      .where(eq(schema.expense.organizationId, ctx.orgId))
      .orderBy(desc(schema.expense.paidAt))
      .limit(100),
    db
      .select({ category: schema.expense.category, total: sql<string>`sum(${schema.expense.amount})` })
      .from(schema.expense)
      .where(and(eq(schema.expense.organizationId, ctx.orgId), gte(schema.expense.paidAt, monthStart)))
      .groupBy(schema.expense.category)
      .orderBy(sql`2 desc`),
    db.select({ id: schema.supplier.id, name: schema.supplier.name }).from(schema.supplier).where(eq(schema.supplier.organizationId, ctx.orgId)),
  ]);
  const cats = e.categories as Record<string, string>;

  return (
    <div className="space-y-6">
      <PageHeader title={e.title} subtitle={e.subtitle} icon={HandCoins} />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Section title={e.title}>
          {rows.length === 0 ? (
            <EmptyState icon={HandCoins} title={e.empty} />
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{e.date}</th>
                    <th>{e.category}</th>
                    <th>{e.description}</th>
                    <th>{m.money.method}</th>
                    <th className="text-end">{m.money.amount}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ x, supplier }) => (
                    <tr key={x.id}>
                      <td className="text-muted">{formatDate(x.paidAt, tz, locale)}</td>
                      <td><span className="badge bg-brand-50 text-brand-800">{cats[x.category] ?? x.category}</span></td>
                      <td>{x.description ?? "—"}{supplier && <span className="block text-xs text-muted">{supplier}</span>}</td>
                      <td className="text-muted">{m.money.methods[x.method]}</td>
                      <td className="text-end font-medium tabular-nums">{formatMoney(x.amount, cur, locale, true)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-4 font-semibold">{e.add}</h2>
            <ActionForm action={addExpenseAction} submitLabel={t.common.save} pendingLabel={t.common.loading} errors={m.errors} className="grid gap-3">
              <div>
                <label className="label" htmlFor="category">{e.category}</label>
                <select id="category" name="category" className="input">
                  {Object.entries(cats).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label" htmlFor="amount">{m.money.amount}</label>
                  <input id="amount" name="amount" type="number" min={0.01} step="0.01" className="input" required />
                </div>
                <div>
                  <label className="label" htmlFor="method">{m.money.method}</label>
                  <select id="method" name="method" className="input" defaultValue="cash">
                    {Object.entries(m.money.methods).filter(([k]) => k !== "online" && k !== "fawry").map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="label" htmlFor="description">{e.description}</label>
                <input id="description" name="description" className="input" maxLength={300} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label" htmlFor="paidAt">{e.date}</label>
                  <input id="paidAt" name="paidAt" type="date" defaultValue={todayIn(tz)} className="input" />
                </div>
                <div>
                  <label className="label" htmlFor="supplierId">{e.supplier}</label>
                  <select id="supplierId" name="supplierId" className="input" defaultValue="">
                    <option value="">—</option>
                    {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              </div>
            </ActionForm>
          </section>
          <Section title={`${m.reports.expensesByCategory} · ${e.thisMonth}`}>
            <div className="p-5">
              <BarList data={byCat.map((b) => ({ label: cats[b.category] ?? b.category, value: Number(b.total) }))} currency={cur} locale={locale} empty={e.empty} />
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}
