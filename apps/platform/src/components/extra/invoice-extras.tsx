import { and, desc, eq } from "drizzle-orm";
import { ShieldPlus, TicketPercent, Wallet } from "lucide-react";
import { db, schema, walletBalance } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { extraDictionaries } from "@/lib/dict-extra";
import type { Locale } from "@/lib/dictionaries";
import { can } from "@/lib/permissions";
import { formatDate, formatMoney } from "@/lib/utils";
import { applyPromoAction, createClaimAction, payFromCreditAction } from "@/server/actions/extra";
import type { ClinicContext } from "@/server/tenant";
import { Pill } from "./pill";

/** Invoice side panel: pay from patient credit, apply a promo code, claim the insurer's share. */
export async function InvoiceExtras({ ctx, invoice, locale }: { ctx: ClinicContext; invoice: typeof schema.invoice.$inferSelect; locale: Locale }) {
  const x = extraDictionaries[locale];
  const cur = ctx.settings.currency;
  const tz = ctx.settings.timezone;
  const org = ctx.orgId;
  const due = Number(invoice.total) - Number(invoice.paid);
  const open = invoice.status === "issued" || invoice.status === "partial";
  const collect = can(ctx.role, "billing", "collect");
  const [credit, [promo], claims, policies] = await Promise.all([
    walletBalance(db, org, invoice.patientId),
    db
      .select({ code: schema.promoCode.code, amount: schema.promoRedemption.amount })
      .from(schema.promoRedemption)
      .innerJoin(schema.promoCode, eq(schema.promoCode.id, schema.promoRedemption.promoId))
      .where(eq(schema.promoRedemption.invoiceId, invoice.id)),
    db
      .select({ c: schema.insuranceClaim, insurer: schema.insurer.name })
      .from(schema.insuranceClaim)
      .innerJoin(schema.insurer, eq(schema.insurer.id, schema.insuranceClaim.insurerId))
      .where(and(eq(schema.insuranceClaim.organizationId, org), eq(schema.insuranceClaim.invoiceId, invoice.id)))
      .orderBy(desc(schema.insuranceClaim.submittedAt)),
    db
      .select({ id: schema.patientInsurance.id, insurer: schema.insurer.name, coverage: schema.insurer.coveragePercent, own: schema.patientInsurance.coveragePercent })
      .from(schema.patientInsurance)
      .innerJoin(schema.insurer, eq(schema.insurer.id, schema.patientInsurance.insurerId))
      .where(and(eq(schema.patientInsurance.organizationId, org), eq(schema.patientInsurance.patientId, invoice.patientId), eq(schema.patientInsurance.active, true), eq(schema.insurer.active, true))),
  ]);
  const pending = claims.filter((c) => c.c.status === "submitted" || c.c.status === "approved").reduce((s, c) => s + Number(c.c.approvedAmount ?? c.c.amount), 0);

  return (
    <>
      {claims.length > 0 && (
        <section className="card space-y-2 p-5">
          <h3 className="flex items-center gap-2 font-semibold"><ShieldPlus className="size-4 text-brand-600" />{x.insurance.claims}</h3>
          {claims.map(({ c, insurer }) => (
            <div key={c.id} className="flex items-center justify-between gap-2 text-sm">
              <span>#{c.number} · {insurer}<span className="block text-xs text-muted">{formatDate(c.submittedAt, tz, locale)}</span></span>
              <span className="text-end"><span className="block tabular-nums">{formatMoney(c.approvedAmount ?? c.amount, cur, locale, true)}</span><Pill status={c.status} label={x.insurance.statuses[c.status]} /></span>
            </div>
          ))}
          {pending > 0 && open && (
            <div className="rounded-lg bg-amber-50 p-2 text-xs text-amber-900">
              {x.insurance.pendingOnInvoice}: {formatMoney(pending, cur, locale, true)} · {x.insurance.patientShare}: {formatMoney(Math.max(0, due - pending), cur, locale, true)}
            </div>
          )}
        </section>
      )}
      {open && collect && credit > 0 && due - pending > 0 && (
        <section className="card p-5">
          <h3 className="mb-3 flex items-center gap-2 font-semibold"><Wallet className="size-4 text-brand-600" />{x.wallet.title}</h3>
          <ActionForm action={payFromCreditAction} submitLabel={x.wallet.payFromCredit(formatMoney(Math.min(credit, due - pending), cur, locale, true))} pendingLabel="…" errors={x.errors} className="grid gap-2">
            <input type="hidden" name="invoiceId" value={invoice.id} />
            <input name="amount" type="number" min={0.01} step="0.01" max={Math.min(credit, due - pending)} defaultValue={Math.min(credit, due - pending).toFixed(2)} className="input" aria-label={x.common.amount} />
          </ActionForm>
        </section>
      )}
      {promo ? (
        <p className="card flex items-center justify-between p-4 text-sm"><span className="flex items-center gap-2"><TicketPercent className="size-4 text-brand-600" />{x.promos.applied(promo.code)}</span><span className="tabular-nums text-emerald-700">−{formatMoney(promo.amount, cur, locale, true)}</span></p>
      ) : (
        invoice.status !== "void" &&
        collect && (
          <details className="card p-5">
            <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold"><TicketPercent className="size-4 text-brand-600" />{x.promos.apply}</summary>
            <ActionForm action={applyPromoAction} submitLabel={x.common.save} pendingLabel="…" errors={x.errors} className="mt-3 grid gap-2">
              <input type="hidden" name="invoiceId" value={invoice.id} />
              <input name="code" className="input font-mono uppercase" required minLength={2} maxLength={40} dir="ltr" placeholder="EID20" />
            </ActionForm>
          </details>
        )
      )}
      {open && collect && pending === 0 && (
        <details className="card p-5">
          <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold"><ShieldPlus className="size-4 text-brand-600" />{x.insurance.newClaim}</summary>
          {policies.length === 0 ? (
            <p className="mt-3 text-xs text-muted">{x.insurance.noPolicy}</p>
          ) : (
            <ActionForm action={createClaimAction} submitLabel={x.common.save} pendingLabel="…" errors={x.errors} className="mt-3 grid gap-2">
              <p className="text-xs text-muted">{x.insurance.claimHint}</p>
              <input type="hidden" name="invoiceId" value={invoice.id} />
              <select name="patientInsuranceId" className="input" required defaultValue={policies[0]!.id}>
                {policies.map((p) => <option key={p.id} value={p.id}>{p.insurer} · {Number(p.own ?? p.coverage)}%</option>)}
              </select>
              <input name="amount" type="number" min={0.01} step="0.01" max={due} className="input" placeholder={`${x.common.amount} (${x.common.optional})`} />
              <input name="reference" className="input" placeholder={x.insurance.reference} maxLength={80} />
            </ActionForm>
          )}
        </details>
      )}
    </>
  );
}
