import { and, eq, sql } from "drizzle-orm";
import type { DB } from "../client";
import { newId } from "../ids";
import { invoice, paymentAttempt, paymentLink, type PaymentProvider } from "../schema";
import type { Tx } from "./common";
import { walletDeposit } from "./extra";
import { createInvoice, recordPayment, type PaymentMethod } from "./finance";
import { DomainError, fromCents, toCents } from "./money";

/** How an online payment shows in the cash drawer and reports. */
export const PROVIDER_METHOD: Record<PaymentProvider, PaymentMethod> = { paymob: "online", fawry: "fawry", instapay: "instapay" };

/**
 * Marks a payment link paid and books the money once, whatever calls it (provider webhook,
 * status poll, staff confirming an InstaPay screenshot). Safe to repeat: the link row is
 * locked and a paid link is left alone.
 *
 * - deposit: credit on the patient's account (used later on any invoice)
 * - package: an invoice for the package, paid in full, which creates the patient's package
 * - balance: a payment on the open invoice
 */
export async function settlePaymentLink(
  db: DB,
  input: { organizationId: string; linkId: string; attemptId: string; provider: PaymentProvider; amount: number; reference?: string | null; userId?: string | null; taxRate?: number },
): Promise<{ settled: boolean; link: typeof paymentLink.$inferSelect }> {
  return db.transaction(async (tx) => {
    const [link] = await tx
      .select()
      .from(paymentLink)
      .where(and(eq(paymentLink.id, input.linkId), eq(paymentLink.organizationId, input.organizationId)))
      .for("update");
    if (!link) throw new DomainError("not_found");
    if (link.status === "paid") return { settled: false, link };
    if (toCents(input.amount) < toCents(link.amount)) throw new DomainError("amount_low");
    const method = PROVIDER_METHOD[input.provider];
    const reference = `${input.provider}:${input.reference ?? input.attemptId}`.slice(0, 120);
    const userId = input.userId ?? null;
    const amount = Number(link.amount);
    let resultRef: string;
    if (link.purpose === "package" && link.packageId) {
      const inv = await createInvoice(tx as unknown as DB, {
        organizationId: link.organizationId,
        userId,
        patientId: link.patientId,
        items: [{ kind: "package", refId: link.packageId, quantity: 1 }],
        taxRate: input.taxRate ?? 0,
        notes: link.description,
      });
      // pay the invoice; anything above its total (price changed since the link) stays as credit
      const payC = Math.min(toCents(amount), Math.round(inv.total * 100));
      if (payC > 0) await recordPayment(tx as Tx, { organizationId: link.organizationId, userId, invoiceId: inv.id, amount: payC / 100, method, reference });
      if (toCents(amount) > payC) await walletDeposit(tx as unknown as DB, { organizationId: link.organizationId, userId, patientId: link.patientId, amount: (toCents(amount) - payC) / 100, method, note: reference });
      resultRef = inv.id;
    } else if (link.purpose === "balance" && link.invoiceId) {
      // pay what is still due; anything more (paid at the desk meanwhile) stays as credit
      const [inv] = await tx.select({ total: invoice.total, paid: invoice.paid, status: invoice.status }).from(invoice).where(eq(invoice.id, link.invoiceId));
      const dueC = inv && inv.status !== "void" ? Math.max(0, toCents(inv.total) - toCents(inv.paid)) : 0;
      const payC = Math.min(toCents(amount), dueC);
      resultRef = payC > 0 ? await recordPayment(tx as Tx, { organizationId: link.organizationId, userId, invoiceId: link.invoiceId, amount: payC / 100, method, reference }) : link.invoiceId;
      if (toCents(amount) > payC) await walletDeposit(tx as unknown as DB, { organizationId: link.organizationId, userId, patientId: link.patientId, amount: (toCents(amount) - payC) / 100, method, note: reference });
    } else {
      resultRef = await walletDeposit(tx as unknown as DB, { organizationId: link.organizationId, userId, patientId: link.patientId, amount, method, note: `${link.description} (${reference})` });
    }
    await tx.update(paymentAttempt).set({ status: "paid", reviewedByUserId: userId, reviewedAt: userId ? new Date() : null }).where(eq(paymentAttempt.id, input.attemptId));
    const [updated] = await tx
      .update(paymentLink)
      .set({ status: "paid", paidAt: new Date(), paidVia: input.provider, resultRef })
      .where(eq(paymentLink.id, link.id))
      .returning();
    // tell partners (KeChat, the clinic's own webhooks) through the outbox
    await tx.execute(sql`select integration_enqueue(${link.organizationId}, 'payment.paid', ${link.id})`);
    return { settled: true, link: updated! };
  });
}

/** Adds an attempt row (provider call or InstaPay screenshot) for a link. */
export async function addPaymentAttempt(db: DB | Tx, values: Omit<typeof paymentAttempt.$inferInsert, "id">) {
  const id = newId("pyt");
  await db.insert(paymentAttempt).values({ id, ...values });
  return id;
}

export const moneyString = (n: number) => fromCents(toCents(n));
