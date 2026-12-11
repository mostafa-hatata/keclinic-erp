/**
 * Money rules for patient credit (wallet), loyalty points and referrals, promo codes and
 * insurance claims. Every write that touches an invoice goes through a transaction that
 * locks the invoice row, like the rest of finance.
 */
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import type { DB } from "../client";
import { newId } from "../ids";
import {
  cashSession,
  insuranceClaim,
  insurer,
  invoice,
  loyaltyProgram,
  loyaltyTxn,
  patient,
  patientInsurance,
  patientReferral,
  promoCode,
  promoRedemption,
  walletTxn,
} from "../schema";
import { nextNumber, type Conn, type Tx } from "./common";
import { recordPayment, type PaymentMethod } from "./finance";
import { DomainError, fromCents, toCents } from "./money";

/** Reference written on invoice payments that were paid from the patient's credit. */
export const CREDIT_REFERENCE = "credit";

async function lockPatient(tx: Tx, organizationId: string, patientId: string) {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${"wallet:" + patientId}))`);
  const [p] = await tx
    .select({ id: patient.id, createdAt: patient.createdAt })
    .from(patient)
    .where(and(eq(patient.id, patientId), eq(patient.organizationId, organizationId)))
    .limit(1);
  if (!p) throw new DomainError("patient_not_found");
  return p;
}

async function openSession(tx: Conn, organizationId: string) {
  const [s] = await tx
    .select({ id: cashSession.id })
    .from(cashSession)
    .where(and(eq(cashSession.organizationId, organizationId), isNull(cashSession.closedAt)))
    .orderBy(desc(cashSession.openedAt))
    .limit(1);
  return s?.id ?? null;
}

/* ================================================================ wallet */

export async function walletBalance(db: Conn, organizationId: string, patientId: string): Promise<number> {
  const [r] = await db
    .select({ v: sql<string>`coalesce(sum(${walletTxn.amount}), 0)` })
    .from(walletTxn)
    .where(and(eq(walletTxn.organizationId, organizationId), eq(walletTxn.patientId, patientId)));
  return Number(r?.v ?? 0);
}

/** Patient leaves money with the clinic (deposit for a booking, advance for a course of treatment). */
export async function walletDeposit(db: DB, input: { organizationId: string; userId: string | null; patientId: string; amount: number; method: PaymentMethod; note?: string | null }) {
  const c = toCents(input.amount);
  if (c <= 0) throw new DomainError("invalid_amount");
  return db.transaction(async (tx) => {
    await lockPatient(tx, input.organizationId, input.patientId);
    const id = newId("wal");
    await tx.insert(walletTxn).values({
      id,
      organizationId: input.organizationId,
      patientId: input.patientId,
      amount: fromCents(c),
      kind: "deposit",
      method: input.method,
      cashSessionId: await openSession(tx, input.organizationId),
      note: input.note ?? null,
      createdByUserId: input.userId,
    });
    return id;
  });
}

/** Gives unused credit back to the patient. */
export async function walletRefund(db: DB, input: { organizationId: string; userId: string | null; patientId: string; amount: number; method: PaymentMethod; note?: string | null }) {
  const c = toCents(input.amount);
  if (c <= 0) throw new DomainError("invalid_amount");
  return db.transaction(async (tx) => {
    await lockPatient(tx, input.organizationId, input.patientId);
    if (toCents(await walletBalance(tx, input.organizationId, input.patientId)) < c) throw new DomainError("insufficient_credit");
    const id = newId("wal");
    await tx.insert(walletTxn).values({
      id,
      organizationId: input.organizationId,
      patientId: input.patientId,
      amount: fromCents(-c),
      kind: "refund",
      method: input.method,
      cashSessionId: await openSession(tx, input.organizationId),
      note: input.note ?? null,
      createdByUserId: input.userId,
    });
    return id;
  });
}

/** Pays (part of) an invoice from the patient's credit. Never more than the credit or the amount due. */
export async function payFromWallet(db: DB, input: { organizationId: string; userId: string | null; invoiceId: string; amount?: number }) {
  return db.transaction(async (tx) => {
    const [inv] = await tx
      .select()
      .from(invoice)
      .where(and(eq(invoice.id, input.invoiceId), eq(invoice.organizationId, input.organizationId)));
    if (!inv) throw new DomainError("invoice_not_found");
    await lockPatient(tx, input.organizationId, inv.patientId);
    const credit = toCents(await walletBalance(tx, input.organizationId, inv.patientId));
    // leave the insurer's share that is still being claimed for the insurer
    const due = toCents(inv.total) - toCents(inv.paid) - toCents(await pendingClaimsFor(tx, input.organizationId, inv.id));
    const want = input.amount ? toCents(input.amount) : Math.min(credit, due);
    if (want > due) throw new DomainError("overpayment");
    if (want <= 0) throw new DomainError(credit <= 0 ? "insufficient_credit" : "invalid_amount");
    if (want > credit) throw new DomainError("insufficient_credit");
    const paymentId = await recordPayment(tx, {
      organizationId: input.organizationId,
      userId: input.userId,
      invoiceId: inv.id,
      amount: want / 100,
      method: "other",
      reference: CREDIT_REFERENCE,
    });
    await tx.insert(walletTxn).values({
      id: newId("wal"),
      organizationId: input.organizationId,
      patientId: inv.patientId,
      amount: fromCents(-want),
      kind: "payment",
      paymentId,
      invoiceId: inv.id,
      createdByUserId: input.userId,
    });
    return { paid: want / 100 };
  });
}

/** Cash that went in and out of the drawer through deposits and refunds in a session. */
export async function walletCashInSession(db: Conn, organizationId: string, sessionId: string) {
  const [r] = await db
    .select({
      deposits: sql<string>`coalesce(sum(case when ${walletTxn.amount} > 0 then ${walletTxn.amount} end), 0)`,
      refunds: sql<string>`coalesce(-sum(case when ${walletTxn.amount} < 0 then ${walletTxn.amount} end), 0)`,
    })
    .from(walletTxn)
    .where(and(eq(walletTxn.organizationId, organizationId), eq(walletTxn.cashSessionId, sessionId), eq(walletTxn.method, "cash")));
  return { deposits: toCents(r?.deposits), refunds: toCents(r?.refunds) };
}

/* ================================================================ loyalty */

export type LoyaltySettings = typeof loyaltyProgram.$inferSelect;

/** Points earned for a payment: whole points only, rounded down. */
export function pointsFor(amountCents: number, pointsPer100: number): number {
  if (amountCents <= 0 || pointsPer100 <= 0) return 0;
  return Math.floor((amountCents * pointsPer100) / 10_000);
}

export async function loyaltySettings(db: Conn, organizationId: string): Promise<LoyaltySettings | null> {
  const [p] = await db.select().from(loyaltyProgram).where(eq(loyaltyProgram.organizationId, organizationId)).limit(1);
  return p ?? null;
}

export async function loyaltyBalance(db: Conn, organizationId: string, patientId: string): Promise<number> {
  const [r] = await db
    .select({ v: sql<number>`coalesce(sum(${loyaltyTxn.points}), 0)::int` })
    .from(loyaltyTxn)
    .where(and(eq(loyaltyTxn.organizationId, organizationId), eq(loyaltyTxn.patientId, patientId)));
  return r?.v ?? 0;
}

/**
 * Runs inside every payment's transaction: earns points for real money paid (not for credit),
 * and on a referred patient's first payment rewards both them and whoever referred them.
 */
export async function onPaymentRecorded(tx: Tx, p: { organizationId: string; patientId: string; paymentId: string; amountCents: number; reference?: string | null; userId: string | null }) {
  if (p.reference === CREDIT_REFERENCE) return;
  const prog = await loyaltySettings(tx, p.organizationId);
  if (!prog?.enabled) return;
  const pts = pointsFor(p.amountCents, prog.pointsPer100);
  if (pts > 0) {
    await tx
      .insert(loyaltyTxn)
      .values({ id: newId("loy"), organizationId: p.organizationId, patientId: p.patientId, points: pts, kind: "earn", paymentId: p.paymentId, createdByUserId: p.userId })
      .onConflictDoNothing();
  }
  const [ref] = await tx
    .select()
    .from(patientReferral)
    .where(and(eq(patientReferral.organizationId, p.organizationId), eq(patientReferral.referredPatientId, p.patientId), isNull(patientReferral.rewardedAt)))
    .for("update");
  if (!ref) return;
  await tx.update(patientReferral).set({ rewardedAt: new Date() }).where(eq(patientReferral.id, ref.id));
  const rows = [
    prog.referralBonus > 0 && { id: newId("loy"), organizationId: p.organizationId, patientId: ref.referrerPatientId, points: prog.referralBonus, kind: "referral" as const, paymentId: p.paymentId, createdByUserId: p.userId },
    prog.referredBonus > 0 && { id: newId("loy"), organizationId: p.organizationId, patientId: p.patientId, points: prog.referredBonus, kind: "referral" as const, paymentId: p.paymentId, createdByUserId: p.userId },
  ].filter((x) => !!x);
  if (rows.length) await tx.insert(loyaltyTxn).values(rows).onConflictDoNothing();
}

/** Turns points into credit the patient can spend on any invoice. */
export async function redeemPoints(db: DB, input: { organizationId: string; userId: string | null; patientId: string; points: number }) {
  if (!Number.isInteger(input.points) || input.points <= 0) throw new DomainError("invalid_amount");
  return db.transaction(async (tx) => {
    await lockPatient(tx, input.organizationId, input.patientId);
    const prog = await loyaltySettings(tx, input.organizationId);
    if (!prog?.enabled) throw new DomainError("loyalty_off");
    if (input.points < prog.minRedeem) throw new DomainError("below_min_redeem");
    if ((await loyaltyBalance(tx, input.organizationId, input.patientId)) < input.points) throw new DomainError("insufficient_points");
    const value = Math.round(input.points * toCents(prog.pointValue));
    await tx.insert(loyaltyTxn).values({ id: newId("loy"), organizationId: input.organizationId, patientId: input.patientId, points: -input.points, kind: "redeem", createdByUserId: input.userId });
    await tx.insert(walletTxn).values({ id: newId("wal"), organizationId: input.organizationId, patientId: input.patientId, amount: fromCents(value), kind: "loyalty", note: `${input.points}`, createdByUserId: input.userId });
    return { credit: value / 100 };
  });
}

/** Records who referred a patient (once per referred patient). */
export async function addReferral(db: DB, input: { organizationId: string; referrerPatientId: string; referredPatientId: string }) {
  if (input.referrerPatientId === input.referredPatientId) throw new DomainError("invalid");
  const both = await db
    .select({ id: patient.id })
    .from(patient)
    .where(and(eq(patient.organizationId, input.organizationId), sql`${patient.id} in (${input.referrerPatientId}, ${input.referredPatientId})`));
  if (both.length !== 2) throw new DomainError("patient_not_found");
  await db.insert(patientReferral).values({ id: newId("ref"), ...input });
}

/* ============================================================ promo codes */

export type PromoRule = { kind: "percent" | "amount"; value: number; minSpend?: number; maxDiscount?: number | null };

/** Discount in cents a code gives on an amount in cents (0 when the amount is below the minimum spend). */
export function promoDiscount(rule: PromoRule, baseCents: number): number {
  if (baseCents <= 0 || baseCents < toCents(rule.minSpend ?? 0)) return 0;
  let d = rule.kind === "percent" ? Math.round((baseCents * Math.min(100, Math.max(0, rule.value))) / 100) : toCents(rule.value);
  if (rule.maxDiscount != null && rule.maxDiscount > 0) d = Math.min(d, toCents(rule.maxDiscount));
  return Math.max(0, Math.min(d, baseCents));
}

export const normalizeCode = (c: string) => c.trim().toUpperCase().replace(/\s+/g, "");

/**
 * Applies a promo code to an issued invoice: raises the invoice discount, keeps the tax rate,
 * and records the redemption. One code per invoice.
 */
export async function applyPromoCode(db: DB, input: { organizationId: string; userId: string | null; invoiceId: string; code: string; today: string }) {
  const code = normalizeCode(input.code);
  return db.transaction(async (tx) => {
    const [inv] = await tx
      .select()
      .from(invoice)
      .where(and(eq(invoice.id, input.invoiceId), eq(invoice.organizationId, input.organizationId)))
      .for("update");
    if (!inv) throw new DomainError("invoice_not_found");
    if (inv.status === "void") throw new DomainError("invoice_void");
    const [promo] = await tx
      .select()
      .from(promoCode)
      .where(and(eq(promoCode.organizationId, input.organizationId), eq(promoCode.code, code)))
      .for("update");
    if (!promo || !promo.active) throw new DomainError("promo_not_found");
    if ((promo.startsOn && input.today < promo.startsOn) || (promo.endsOn && input.today > promo.endsOn)) throw new DomainError("promo_expired");
    if (promo.maxUses != null && promo.usedCount >= promo.maxUses) throw new DomainError("promo_used_up");
    const [already] = await tx.select({ id: promoRedemption.id }).from(promoRedemption).where(eq(promoRedemption.invoiceId, inv.id)).limit(1);
    if (already) throw new DomainError("promo_already_applied");
    if (promo.oncePerPatient) {
      const [used] = await tx
        .select({ id: promoRedemption.id })
        .from(promoRedemption)
        .where(and(eq(promoRedemption.promoId, promo.id), eq(promoRedemption.patientId, inv.patientId)))
        .limit(1);
      if (used) throw new DomainError("promo_used_by_patient");
    }
    if (promo.newPatientsOnly) {
      const [prev] = await tx
        .select({ n: sql<number>`count(*)::int` })
        .from(invoice)
        .where(and(eq(invoice.organizationId, input.organizationId), eq(invoice.patientId, inv.patientId), sql`${invoice.status} <> 'void'`, sql`${invoice.id} <> ${inv.id}`));
      if ((prev?.n ?? 0) > 0) throw new DomainError("promo_new_only");
    }

    const subtotal = toCents(inv.subtotal);
    const oldDisc = toCents(inv.discount);
    const taxable = subtotal - oldDisc;
    const rate = taxable > 0 ? toCents(inv.tax) / taxable : 0;
    const d = promoDiscount({ kind: promo.kind, value: Number(promo.value), minSpend: Number(promo.minSpend), maxDiscount: promo.maxDiscount == null ? null : Number(promo.maxDiscount) }, taxable);
    if (d <= 0) throw new DomainError("promo_min_spend");
    const newTaxable = taxable - d;
    const tax = Math.round(newTaxable * rate);
    const total = newTaxable + tax;
    const paid = toCents(inv.paid);
    if (paid > total) throw new DomainError("promo_after_payment");
    await tx
      .update(invoice)
      .set({ discount: fromCents(oldDisc + d), tax: fromCents(tax), total: fromCents(total), status: paid <= 0 ? (total === 0 ? "paid" : "issued") : paid >= total ? "paid" : "partial" })
      .where(eq(invoice.id, inv.id));
    await tx.insert(promoRedemption).values({ id: newId("prr"), organizationId: input.organizationId, promoId: promo.id, invoiceId: inv.id, patientId: inv.patientId, amount: fromCents(d), createdByUserId: input.userId });
    await tx.update(promoCode).set({ usedCount: sql`${promoCode.usedCount} + 1` }).where(eq(promoCode.id, promo.id));
    return { discount: d / 100 };
  });
}

/* ============================================================== insurance */

/** What the insurer is asked to pay: its share of the total, capped, never more than what is still due. */
export function claimShare(totalCents: number, dueCents: number, coveragePercent: number, maxPerClaim?: number | null): number {
  let share = Math.round((totalCents * Math.min(100, Math.max(0, coveragePercent))) / 100);
  if (maxPerClaim != null && maxPerClaim > 0) share = Math.min(share, toCents(maxPerClaim));
  return Math.max(0, Math.min(share, dueCents));
}

export async function createClaim(db: DB, input: { organizationId: string; userId: string | null; invoiceId: string; patientInsuranceId: string; amount?: number; reference?: string | null }) {
  return db.transaction(async (tx) => {
    const [inv] = await tx
      .select()
      .from(invoice)
      .where(and(eq(invoice.id, input.invoiceId), eq(invoice.organizationId, input.organizationId)))
      .for("update");
    if (!inv) throw new DomainError("invoice_not_found");
    if (inv.status === "void") throw new DomainError("invoice_void");
    const [pol] = await tx
      .select({ pi: patientInsurance, ins: insurer })
      .from(patientInsurance)
      .innerJoin(insurer, eq(insurer.id, patientInsurance.insurerId))
      .where(and(eq(patientInsurance.id, input.patientInsuranceId), eq(patientInsurance.organizationId, input.organizationId), eq(patientInsurance.patientId, inv.patientId)));
    if (!pol || !pol.pi.active) throw new DomainError("policy_not_found");
    const [open] = await tx
      .select({ n: sql<number>`count(*)::int` })
      .from(insuranceClaim)
      .where(and(eq(insuranceClaim.invoiceId, inv.id), sql`${insuranceClaim.status} in ('submitted','approved')`));
    if ((open?.n ?? 0) > 0) throw new DomainError("claim_open");
    const due = toCents(inv.total) - toCents(inv.paid);
    const coverage = Number(pol.pi.coveragePercent ?? pol.ins.coveragePercent);
    const amount = input.amount ? Math.min(toCents(input.amount), due) : claimShare(toCents(inv.total), due, coverage, pol.ins.maxPerClaim == null ? null : Number(pol.ins.maxPerClaim));
    if (amount <= 0) throw new DomainError("invalid_amount");
    const id = newId("clm");
    const number = await nextNumber(tx, input.organizationId, "claim");
    await tx.insert(insuranceClaim).values({
      id,
      organizationId: input.organizationId,
      number,
      invoiceId: inv.id,
      patientId: inv.patientId,
      insurerId: pol.ins.id,
      patientInsuranceId: pol.pi.id,
      amount: fromCents(amount),
      reference: input.reference ?? null,
      createdByUserId: input.userId,
    });
    return { id, number, amount: amount / 100 };
  });
}

/** Approve (with the amount the insurer accepted), reject (with the reason), or record the insurer's payment on the invoice. */
export async function updateClaim(
  db: DB,
  input: { organizationId: string; userId: string | null; claimId: string; action: "approve" | "reject" | "pay"; amount?: number; reason?: string | null; method?: PaymentMethod; reference?: string | null },
) {
  return db.transaction(async (tx) => {
    const [c] = await tx
      .select()
      .from(insuranceClaim)
      .where(and(eq(insuranceClaim.id, input.claimId), eq(insuranceClaim.organizationId, input.organizationId)))
      .for("update");
    if (!c) throw new DomainError("not_found");
    if (c.status === "paid" || c.status === "rejected") throw new DomainError("claim_closed");
    const now = new Date();
    if (input.action === "reject") {
      if (!input.reason?.trim()) throw new DomainError("reason_required");
      await tx.update(insuranceClaim).set({ status: "rejected", decidedAt: now, rejectionReason: input.reason.trim() }).where(eq(insuranceClaim.id, c.id));
      return;
    }
    if (input.action === "approve") {
      const approved = input.amount != null ? toCents(input.amount) : toCents(c.amount);
      if (approved <= 0 || approved > toCents(c.amount)) throw new DomainError("invalid_amount");
      await tx.update(insuranceClaim).set({ status: "approved", decidedAt: now, approvedAmount: fromCents(approved) }).where(eq(insuranceClaim.id, c.id));
      return;
    }
    const expected = toCents(c.approvedAmount ?? c.amount);
    const amount = input.amount != null ? toCents(input.amount) : expected;
    if (amount <= 0 || amount > expected) throw new DomainError("invalid_amount");
    const paymentId = await recordPayment(tx, {
      organizationId: input.organizationId,
      userId: input.userId,
      invoiceId: c.invoiceId,
      amount: amount / 100,
      method: input.method ?? "transfer",
      reference: input.reference || `claim #${c.number}`,
    });
    await tx
      .update(insuranceClaim)
      .set({ status: "paid", paidAt: now, decidedAt: c.decidedAt ?? now, approvedAmount: c.approvedAmount ?? fromCents(amount), paymentId })
      .where(eq(insuranceClaim.id, c.id));
  });
}

/** The insurer-side money on an invoice: still being claimed, so it is not the patient's to pay. */
export async function pendingClaimsFor(db: Conn, organizationId: string, invoiceId: string): Promise<number> {
  const [r] = await db
    .select({ v: sql<string>`coalesce(sum(coalesce(${insuranceClaim.approvedAmount}, ${insuranceClaim.amount})), 0)` })
    .from(insuranceClaim)
    .where(and(eq(insuranceClaim.organizationId, organizationId), eq(insuranceClaim.invoiceId, invoiceId), sql`${insuranceClaim.status} in ('submitted','approved')`));
  return Number(r?.v ?? 0);
}
