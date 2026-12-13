import { pick } from "@/lib/locale";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { Ban, CreditCard, Receipt } from "lucide-react";
import { db, pendingClaimsFor, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { InvoiceStatus } from "@/components/invoice-status";
import { PrintButton } from "@/components/print-button";
import { PageHeader, Section } from "@/components/ui/page-header";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { formatDateTime, formatMoney, formatNumber } from "@/lib/utils";
import { addPaymentAction, voidInvoiceAction } from "@/server/actions/modules";
import { requirePermission } from "@/server/tenant";
import { InvoiceExtras } from "@/components/extra/invoice-extras";
import { extraDictionaries } from "@/lib/dict-extra";
import { paymentsDict } from "@/lib/dict-payments";
import { quickLinkAction } from "@/server/actions/payments";

export const metadata = { title: "Invoice" };

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const [ctx, { m, t, locale }, { id }] = await Promise.all([requirePermission("billing", "read"), getI18n(), params]);
  const [inv] = await db
    .select({ inv: schema.invoice, patient: schema.patient })
    .from(schema.invoice)
    .innerJoin(schema.patient, eq(schema.patient.id, schema.invoice.patientId))
    .where(and(eq(schema.invoice.id, id), eq(schema.invoice.organizationId, ctx.orgId)));
  if (!inv) notFound();
  const [items, payments] = await Promise.all([
    db
      .select({ item: schema.invoiceItem, provider: schema.user.name })
      .from(schema.invoiceItem)
      .leftJoin(schema.user, eq(schema.user.id, schema.invoiceItem.providerUserId))
      .where(eq(schema.invoiceItem.invoiceId, id)),
    db
      .select({ p: schema.payment, by: schema.user.name })
      .from(schema.payment)
      .leftJoin(schema.user, eq(schema.user.id, schema.payment.receivedByUserId))
      .where(eq(schema.payment.invoiceId, id))
      .orderBy(asc(schema.payment.receivedAt)),
  ]);

  const cur = ctx.settings.currency;
  const tz = ctx.settings.timezone;
  const f = (v: string | number) => formatMoney(v, cur, locale, true);
  const { inv: i, patient } = inv;
  const due = Number(i.total) - Number(i.paid);
  // the insurer's share still being claimed is not the patient's to pay at the desk
  const patientDue = Math.max(0, due - (await pendingClaimsFor(db, ctx.orgId, i.id)));
  const open = i.status === "issued" || i.status === "partial";

  return (
    <div className="space-y-6">
      <PageHeader title={`#${i.number}`} icon={Receipt} subtitle={formatDateTime(i.issuedAt, tz, locale)}>
        <InvoiceStatus status={i.status} label={m.invoices.statuses[i.status]} />
        <PrintButton label={m.invoices.print} />
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="card p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-dashed border-line pb-5">
              <div>
                <p className="text-xs text-muted">{ctx.clinicName}</p>
                {(ctx.settings.profile?.address || ctx.settings.phone) && (
                  <p className="text-[11px] text-muted">{[ctx.settings.profile?.address, ctx.settings.phone].filter(Boolean).join(" · ")}</p>
                )}
                {ctx.settings.profile?.taxNumber && (
                  <p className="text-[11px] text-muted">{ctx.settings.country === "SA" ? "VAT" : pick(locale, { ar: "رقم التسجيل الضريبي", en: "Tax reg.", ru: "ИНН", de: "USt-IdNr." })}: <span dir="ltr">{ctx.settings.profile.taxNumber}</span>{ctx.settings.profile.crNumber && <> · {locale === "ar" ? "س.ت" : "CR"}: <span dir="ltr">{ctx.settings.profile.crNumber}</span></>}</p>
                )}
                <Link href={`/patients/${patient.id}`} className="mt-1 block text-lg font-semibold hover:text-brand-700">{patient.fullName}</Link>
                <p className="text-sm text-muted" dir="ltr">{patient.phone}</p>
              </div>
              <div className="text-end">
                <p className="text-xs text-muted">{m.money.total}</p>
                <p className="text-3xl font-bold tabular-nums text-brand-700">{f(i.total)}</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{m.invoices.description}</th>
                    <th>{m.invoices.qty}</th>
                    <th>{m.invoices.unitPrice}</th>
                    <th>{m.money.discount}</th>
                    <th className="text-end">{m.money.total}</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map(({ item, provider }) => (
                    <tr key={item.id}>
                      <td>
                        <p className="font-medium">{item.description}</p>
                        <p className="text-xs text-muted">{m.invoices.kind[item.kind]}{provider ? ` · ${provider}` : ""}</p>
                      </td>
                      <td className="tabular-nums">{formatNumber(item.quantity, locale)}</td>
                      <td className="tabular-nums">{f(item.unitPrice)}</td>
                      <td className="tabular-nums text-muted">{Number(item.discount) ? f(item.discount) : "—"}</td>
                      <td className="text-end font-medium tabular-nums">{f(item.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="ms-auto mt-4 max-w-xs space-y-1.5 text-sm">
              <Line k={m.money.subtotal} v={f(i.subtotal)} />
              {Number(i.discount) > 0 && <Line k={m.money.discount} v={`- ${f(i.discount)}`} />}
              {Number(i.tax) > 0 && <Line k={m.money.tax} v={f(i.tax)} />}
              <Line k={m.money.total} v={f(i.total)} strong />
              <Line k={m.money.paid} v={f(i.paid)} />
              {i.status !== "void" && <Line k={m.money.due} v={f(due)} strong={due > 0} />}
            </dl>
            {i.notes && <p className="mt-4 rounded-xl bg-canvas p-3 text-sm text-muted">{i.notes}</p>}
            {i.status === "void" && i.voidReason && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{m.invoices.voidReason}: {i.voidReason}</p>}
          </section>

          <Section title={m.invoices.payments}>
            {payments.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted">{m.invoices.noPayments}</p>
            ) : (
              <ul>
                {payments.map(({ p, by }) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 first:border-t-0">
                    <div className="flex items-center gap-3">
                      <span className="grid size-9 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><CreditCard className="size-4" /></span>
                      <div>
                        <p className="font-medium">{p.reference === "credit" ? extraDictionaries[locale].wallet.credit : `${m.money.methods[p.method]}${p.reference ? ` · ${p.reference}` : ""}`}</p>
                        <p className="text-xs text-muted">{formatDateTime(p.receivedAt, tz, locale)}{by ? ` · ${m.invoices.receivedBy} ${by}` : ""}</p>
                      </div>
                    </div>
                    <span className="font-semibold tabular-nums">{f(p.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>

        <aside className="no-print space-y-4 lg:sticky lg:top-6 lg:self-start">
          <InvoiceExtras ctx={ctx} invoice={i} locale={locale} />
          {open && can(ctx.role, "billing", "collect") && (
            <section className="card p-5">
              <h3 className="mb-3 font-semibold">{m.invoices.addPayment}</h3>
              <ActionForm action={addPaymentAction} submitLabel={m.invoices.addPayment} pendingLabel={t.common.loading} errors={m.errors} className="grid gap-3">
                <input type="hidden" name="invoiceId" value={i.id} />
                <div>
                  <label className="label" htmlFor="amount">{m.money.amount}</label>
                  <input id="amount" name="amount" type="number" min={0.01} step="0.01" max={due} defaultValue={(patientDue > 0 ? patientDue : due).toFixed(2)} className="input" required />
                </div>
                <div>
                  <label className="label" htmlFor="method">{m.money.method}</label>
                  <select id="method" name="method" className="input" defaultValue="cash">
                    {Object.entries(m.money.methods).filter(([k]) => k !== "online" && k !== "fawry").map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="reference">{m.money.reference} <span className="text-muted">({t.common.optional})</span></label>
                  <input id="reference" name="reference" className="input" maxLength={80} />
                </div>
              </ActionForm>
            </section>
          )}
          {open && can(ctx.role, "billing", "collect") && (
            <form action={quickLinkAction} className="card flex items-center justify-between gap-3 p-4">
              <input type="hidden" name="purpose" value="balance" />
              <input type="hidden" name="invoiceId" value={i.id} />
              <span className="text-sm text-muted">{paymentsDict[locale].page.title}</span>
              <button className="btn-outline px-3 py-1.5 text-xs"><CreditCard className="size-3.5" />{paymentsDict[locale].page.new}</button>
            </form>
          )}
          {i.status !== "void" && Number(i.paid) === 0 && can(ctx.role, "billing", "manage") && (
            <details className="card group p-5">
              <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-red-700"><Ban className="size-4" /> {m.invoices.void}</summary>
              <ActionForm action={voidInvoiceAction} submitLabel={m.invoices.void} pendingLabel={t.common.loading} errors={m.errors} className="mt-3 grid gap-3">
                <input type="hidden" name="invoiceId" value={i.id} />
                <input name="reason" className="input" placeholder={m.invoices.voidReason} required minLength={2} maxLength={300} />
              </ActionForm>
            </details>
          )}
        </aside>
      </div>
    </div>
  );
}

function Line({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className={strong ? "flex justify-between font-semibold" : "flex justify-between text-muted"}>
      <dt>{k}</dt>
      <dd className="tabular-nums">{v}</dd>
    </div>
  );
}
