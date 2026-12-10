import Link from "next/link";
import { and, desc, eq, gte, ilike, inArray, or, sql } from "drizzle-orm";
import { FileText, Plus, Receipt, Wallet, AlertCircle } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { ShimmerLink } from "@/components/ui/shimmer-button";
import { StatCard } from "@/components/ui/stat-card";
import { InvoiceStatus } from "@/components/invoice-status";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { dayRange, todayIn } from "@/lib/time";
import { cn, formatDate, formatMoney } from "@/lib/utils";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Invoices" };

const FILTERS = ["all", "unpaid", "paid", "void"] as const;

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<{ s?: string; q?: string }> }) {
  const [ctx, { m, locale }, sp] = await Promise.all([requirePermission("billing", "read"), getI18n(), searchParams]);
  const filter = (FILTERS as readonly string[]).includes(sp.s ?? "") ? (sp.s as (typeof FILTERS)[number]) : "all";
  const q = (sp.q ?? "").trim().slice(0, 60);
  const cur = ctx.settings.currency;
  const tz = ctx.settings.timezone;
  const inv = schema.invoice;

  const statusCond =
    filter === "unpaid" ? inArray(inv.status, ["issued", "partial"]) : filter === "paid" ? eq(inv.status, "paid") : filter === "void" ? eq(inv.status, "void") : undefined;
  const qCond = q
    ? or(ilike(schema.patient.fullName, `%${q}%`), ilike(schema.patient.phone, `%${q}%`), /^\d+$/.test(q) ? eq(inv.number, Number(q)) : undefined)
    : undefined;

  const { start: todayStart } = dayRange(todayIn(tz), tz);
  const [rows, [sum], [today]] = await Promise.all([
    db
      .select({ id: inv.id, number: inv.number, status: inv.status, total: inv.total, paid: inv.paid, issuedAt: inv.issuedAt, patient: schema.patient.fullName, phone: schema.patient.phone })
      .from(inv)
      .innerJoin(schema.patient, eq(schema.patient.id, inv.patientId))
      .where(and(eq(inv.organizationId, ctx.orgId), statusCond, qCond))
      .orderBy(desc(inv.issuedAt))
      .limit(200),
    db
      .select({
        due: sql<string>`coalesce(sum(${inv.total} - ${inv.paid}) filter (where ${inv.status} in ('issued','partial')), 0)`,
        unpaid: sql<number>`count(*) filter (where ${inv.status} in ('issued','partial'))::int`,
        month: sql<string>`coalesce(sum(${inv.total}) filter (where ${inv.status} <> 'void' and ${inv.issuedAt} >= date_trunc('month', now())), 0)`,
        monthCount: sql<number>`count(*) filter (where ${inv.status} <> 'void' and ${inv.issuedAt} >= date_trunc('month', now()))::int`,
      })
      .from(inv)
      .where(eq(inv.organizationId, ctx.orgId)),
    db
      .select({ total: sql<string>`coalesce(sum(${schema.payment.amount}), 0)`, n: sql<number>`count(*)::int` })
      .from(schema.payment)
      .where(and(eq(schema.payment.organizationId, ctx.orgId), gte(schema.payment.receivedAt, todayStart))),
  ]);

  const label = { all: m.invoices.all, unpaid: m.invoices.unpaid, paid: m.invoices.statuses.paid, void: m.invoices.statuses.void };

  return (
    <div className="space-y-6">
      <PageHeader title={m.invoices.title} subtitle={m.invoices.subtitle} icon={Receipt}>
        {can(ctx.role, "billing", "collect") && (
          <ShimmerLink href="/finance/invoices/new">
            <Plus className="size-4" /> {m.invoices.new}
          </ShimmerLink>
        )}
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={m.reports.billed + " · " + m.expenses.thisMonth} value={Number(sum?.month ?? 0)} currency={cur} locale={locale} icon={FileText} hint={`${sum?.monthCount ?? 0} ${m.reports.invoices}`} />
        <StatCard label={m.reports.outstanding} value={Number(sum?.due ?? 0)} currency={cur} locale={locale} icon={AlertCircle} tone="warn" href="/finance/invoices?s=unpaid" hint={`${sum?.unpaid ?? 0} ${m.reports.invoices}`} />
        <StatCard label={m.dash.revenueToday} value={Number(today?.total ?? 0)} currency={cur} locale={locale} icon={Wallet} tone="good" href="/finance/cash" beam hint={`${today?.n ?? 0} ${m.invoices.payments}`} />
      </div>

      <Section
        title={
          <div className="flex flex-wrap gap-1">
            {FILTERS.map((f) => (
              <Link key={f} href={`?s=${f}${q ? `&q=${encodeURIComponent(q)}` : ""}`} className={cn(f === filter ? "tab-on" : "tab")}>
                {label[f]}
              </Link>
            ))}
          </div>
        }
        action={
          <form className="w-full max-w-64">
            <input type="hidden" name="s" value={filter} />
            <input name="q" defaultValue={q} className="input py-1.5" placeholder={m.invoices.patient + " / #"} />
          </form>
        }
      >
        {rows.length === 0 ? (
          <EmptyState icon={Receipt} title={m.invoices.empty} hint={m.invoices.emptyHint} />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{m.invoices.number}</th>
                  <th>{m.invoices.patient}</th>
                  <th>{m.invoices.date}</th>
                  <th>{m.money.total}</th>
                  <th>{m.money.due}</th>
                  <th>{m.invoices.status}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const due = Number(r.total) - Number(r.paid);
                  return (
                    <tr key={r.id} className="relative">
                      <td className="font-mono text-xs text-muted">
                        <Link href={`/finance/invoices/${r.id}`} className="after:absolute after:inset-0">#{r.number}</Link>
                      </td>
                      <td>
                        <p className="font-medium">{r.patient}</p>
                        <p className="text-xs text-muted" dir="ltr">{r.phone}</p>
                      </td>
                      <td className="text-muted">{formatDate(r.issuedAt, tz, locale)}</td>
                      <td className="font-semibold tabular-nums">{formatMoney(r.total, cur, locale, true)}</td>
                      <td className={cn("tabular-nums", due > 0 && r.status !== "void" ? "font-semibold text-amber-700" : "text-muted")}>
                        {r.status === "void" ? "—" : formatMoney(due, cur, locale, true)}
                      </td>
                      <td><InvoiceStatus status={r.status} label={m.invoices.statuses[r.status]} /></td>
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
