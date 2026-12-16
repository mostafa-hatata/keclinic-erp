import { and, eq, gte, isNull, lt, sql, desc } from "drizzle-orm";
import type { DB } from "../client";
import { newId } from "../ids";
import {
  appointment,
  cashSession,
  expense,
  invoice,
  invoiceItem,
  patient,
  patientPackage,
  payment,
  product,
  service,
  servicePackage,
  stockBatch,
  stockMovement,
  user,
} from "../schema";
import { nextNumber, type Conn, type Tx } from "./common";
import { consumeForService, receiveStock, removeStock } from "./inventory";
import { useProductUnits } from "./units";
import { DomainError, fromCents, toCents } from "./money";
import { onPaymentRecorded, walletCashInSession } from "./extra";

export type PaymentMethod = (typeof payment.$inferInsert)["method"];

export interface InvoiceItemInput {
  kind: "service" | "product" | "package" | "custom";
  refId?: string | null;
  description?: string;
  quantity?: number;
  unitPrice?: number;
  discount?: number;
  providerUserId?: string | null;
}

export interface CreateInvoiceInput {
  organizationId: string;
  userId: string | null;
  patientId: string;
  appointmentId?: string | null;
  items: InvoiceItemInput[];
  /** Discount on the whole invoice (amount, not percent). */
  discount?: number;
  /** VAT/tax percent applied after discounts (e.g. 15 for KSA VAT, 0 in Egypt by default). */
  taxRate?: number;
  notes?: string | null;
  payments?: { amount: number; method: PaymentMethod; reference?: string | null }[];
  /** Don't take the services' materials from stock (e.g. importing old invoices) */
  skipConsumables?: boolean;
}

/** Pure totals calculation, shared by the server and the invoice form. */
export function computeTotals(items: { quantity: number; unitPrice: number; discount?: number }[], discount = 0, taxRate = 0) {
  const lines = items.map((it) => {
    const gross = Math.round(toCents(it.unitPrice) * it.quantity);
    const disc = Math.min(gross, toCents(it.discount ?? 0));
    return { gross, disc, total: gross - disc };
  });
  const subtotal = lines.reduce((s, l) => s + l.total, 0);
  const invDisc = Math.min(subtotal, toCents(discount));
  const taxable = subtotal - invDisc;
  const tax = Math.round((taxable * (taxRate || 0)) / 100);
  return { lines, subtotal, discount: invDisc, tax, total: taxable + tax };
}

function statusFor(totalC: number, paidC: number): "issued" | "partial" | "paid" {
  if (paidC <= 0) return totalC === 0 ? "paid" : "issued";
  return paidC >= totalC ? "paid" : "partial";
}

async function openSessionId(tx: Conn, organizationId: string) {
  const [s] = await tx
    .select({ id: cashSession.id })
    .from(cashSession)
    .where(and(eq(cashSession.organizationId, organizationId), isNull(cashSession.closedAt)))
    .orderBy(desc(cashSession.openedAt))
    .limit(1);
  return s?.id ?? null;
}

/**
 * Creates an invoice with its lines in one transaction:
 *  - service lines take the service price unless overridden
 *  - package lines create the patient's package (sessions to use later)
 *  - product lines take the stock out (sale)
 *  - optional payments are recorded against the open cash drawer
 */
export async function createInvoice(db: DB, input: CreateInvoiceInput) {
  if (input.items.length === 0) throw new DomainError("empty_invoice");
  return db.transaction(async (tx) => {
    const [p] = await tx
      .select({ id: patient.id })
      .from(patient)
      .where(and(eq(patient.id, input.patientId), eq(patient.organizationId, input.organizationId)))
      .limit(1);
    if (!p) throw new DomainError("patient_not_found");

    let prepaid = false;
    if (input.appointmentId) {
      const [a] = await tx
        .select({ id: appointment.id, status: appointment.status })
        .from(appointment)
        .where(and(eq(appointment.id, input.appointmentId), eq(appointment.organizationId, input.organizationId)))
        .limit(1);
      if (!a) throw new DomainError("appointment_not_found");
      // paid before the visit happened: materials are taken when the visit is completed instead
      prepaid = a.status === "booked" || a.status === "confirmed";
    }

    // resolve each line against the clinic's own catalog
    const resolved: (InvoiceItemInput & { description: string; quantity: number; unitPrice: number; pkg?: typeof servicePackage.$inferSelect })[] = [];
    for (const it of input.items) {
      const quantity = it.quantity ?? 1;
      if (!(quantity > 0)) throw new DomainError("invalid_quantity");
      if (it.kind === "service") {
        const [s] = await tx.select().from(service).where(and(eq(service.id, it.refId ?? ""), eq(service.organizationId, input.organizationId))).limit(1);
        if (!s) throw new DomainError("service_not_found");
        resolved.push({ ...it, quantity, description: it.description ?? s.nameAr, unitPrice: it.unitPrice ?? Number(s.price) });
      } else if (it.kind === "product") {
        const [pr] = await tx.select().from(product).where(and(eq(product.id, it.refId ?? ""), eq(product.organizationId, input.organizationId))).limit(1);
        if (!pr) throw new DomainError("product_not_found");
        resolved.push({ ...it, quantity, description: it.description ?? pr.name, unitPrice: it.unitPrice ?? Number(pr.salePrice) });
      } else if (it.kind === "package") {
        const [pk] = await tx.select().from(servicePackage).where(and(eq(servicePackage.id, it.refId ?? ""), eq(servicePackage.organizationId, input.organizationId))).limit(1);
        if (!pk) throw new DomainError("package_not_found");
        resolved.push({ ...it, quantity, description: it.description ?? pk.name, unitPrice: it.unitPrice ?? Number(pk.price), pkg: pk });
      } else {
        if (!it.description || it.unitPrice === undefined) throw new DomainError("invalid_item");
        resolved.push({ ...it, quantity, description: it.description, unitPrice: it.unitPrice });
      }
      if (resolved.at(-1)!.unitPrice < 0) throw new DomainError("invalid_price");
    }

    const totals = computeTotals(resolved, input.discount ?? 0, input.taxRate ?? 0);
    const id = newId("inv");
    const number = await nextNumber(tx, input.organizationId, "invoice");
    await tx.insert(invoice).values({
      id,
      organizationId: input.organizationId,
      number,
      patientId: input.patientId,
      appointmentId: input.appointmentId ?? null,
      status: "issued",
      subtotal: fromCents(totals.subtotal),
      discount: fromCents(totals.discount),
      tax: fromCents(totals.tax),
      total: fromCents(totals.total),
      paid: "0",
      notes: input.notes ?? null,
      createdByUserId: input.userId,
    });
    await tx.insert(invoiceItem).values(
      resolved.map((it, i) => ({
        id: newId("ini"),
        organizationId: input.organizationId,
        invoiceId: id,
        kind: it.kind,
        refId: it.refId ?? null,
        description: it.description,
        quantity: it.quantity.toFixed(2),
        unitPrice: fromCents(toCents(it.unitPrice)),
        discount: fromCents(totals.lines[i]!.disc),
        total: fromCents(totals.lines[i]!.total),
        providerUserId: it.providerUserId ?? null,
      })),
    );

    for (const it of resolved) {
      if (it.kind === "package" && it.pkg) {
        for (let n = 0; n < it.quantity; n++) {
          await tx.insert(patientPackage).values({
            id: newId("ppk"),
            organizationId: input.organizationId,
            patientId: input.patientId,
            packageId: it.pkg.id,
            serviceId: it.pkg.serviceId,
            name: it.pkg.name,
            sessionsTotal: it.pkg.sessions,
            price: fromCents(toCents(it.unitPrice)),
            expiresAt: it.pkg.validityDays ? new Date(Date.now() + it.pkg.validityDays * 86_400_000) : null,
            invoiceId: id,
          });
        }
      }
      if (it.kind === "product" && it.refId) {
        const [pr] = await tx.select({ packSize: product.packSize }).from(product).where(eq(product.id, it.refId)).limit(1);
        if (pr?.packSize) {
          // billed per unit (Botox units, ml of booster): taken through the open vial, never blocks the visit
          await useProductUnits(tx, { organizationId: input.organizationId, productId: it.refId, units: it.quantity, patientId: input.patientId, type: "sale", refType: "invoice", refId: id, userId: input.userId });
        } else {
          await removeStock(tx, {
            organizationId: input.organizationId,
            productId: it.refId,
            quantity: it.quantity,
            type: "sale",
            refType: "invoice",
            refId: id,
            userId: input.userId,
          });
        }
      }
      if (it.kind === "service" && it.refId && !input.skipConsumables && !prepaid) {
        // selling a service also takes its materials (skipped per product if the visit already took them)
        await consumeForService(tx, {
          organizationId: input.organizationId,
          serviceId: it.refId,
          appointmentId: input.appointmentId ?? null,
          invoiceId: id,
          patientId: input.patientId,
          userId: input.userId,
          times: it.quantity,
        });
      }
    }

    for (const pay of input.payments ?? []) {
      if (pay.amount > 0) await recordPayment(tx, { organizationId: input.organizationId, userId: input.userId, invoiceId: id, ...pay });
    }
    if (!input.payments?.length) {
      await tx.update(invoice).set({ status: statusFor(totals.total, 0) }).where(eq(invoice.id, id));
    }
    return { id, number, total: totals.total / 100 };
  });
}

/** Records a payment on an invoice inside an open transaction (also used by patient credit and insurance claims). */
export async function recordPayment(
  tx: Tx,
  input: { organizationId: string; userId: string | null; invoiceId: string; amount: number; method: PaymentMethod; reference?: string | null },
) {
  const [inv] = await tx
    .select()
    .from(invoice)
    .where(and(eq(invoice.id, input.invoiceId), eq(invoice.organizationId, input.organizationId)))
    .for("update");
  if (!inv) throw new DomainError("invoice_not_found");
  if (inv.status === "void") throw new DomainError("invoice_void");
  const amountC = toCents(input.amount);
  if (amountC <= 0) throw new DomainError("invalid_amount");
  const balance = toCents(inv.total) - toCents(inv.paid);
  if (amountC > balance) throw new DomainError("overpayment");
  const id = newId("pay");
  await tx.insert(payment).values({
    id,
    organizationId: input.organizationId,
    invoiceId: inv.id,
    patientId: inv.patientId,
    amount: fromCents(amountC),
    method: input.method,
    reference: input.reference ?? null,
    cashSessionId: await openSessionId(tx, input.organizationId),
    receivedByUserId: input.userId,
  });
  const paidC = toCents(inv.paid) + amountC;
  await tx
    .update(invoice)
    .set({ paid: fromCents(paidC), status: statusFor(toCents(inv.total), paidC) })
    .where(eq(invoice.id, inv.id));
  await onPaymentRecorded(tx, { organizationId: input.organizationId, patientId: inv.patientId, paymentId: id, amountCents: amountC, reference: input.reference, userId: input.userId });
  return id;
}

export async function addPayment(db: DB, input: { organizationId: string; userId: string | null; invoiceId: string; amount: number; method: PaymentMethod; reference?: string | null }) {
  return db.transaction((tx) => recordPayment(tx, input));
}

export async function voidInvoice(db: DB, input: { organizationId: string; userId: string | null; invoiceId: string; reason: string }) {
  return db.transaction(async (tx) => {
    const [inv] = await tx
      .select()
      .from(invoice)
      .where(and(eq(invoice.id, input.invoiceId), eq(invoice.organizationId, input.organizationId)))
      .for("update");
    if (!inv) throw new DomainError("invoice_not_found");
    if (inv.status === "void") return;
    if (toCents(inv.paid) > 0) throw new DomainError("invoice_has_payments");
    await tx.update(invoice).set({ status: "void", voidedAt: new Date(), voidReason: input.reason }).where(eq(invoice.id, inv.id));
    // products sold on this invoice go back to the lot they came from
    const taken = await tx
      .select({ productId: stockMovement.productId, warehouseId: stockMovement.warehouseId, batchId: stockMovement.batchId, quantity: stockMovement.quantity, unitCost: stockMovement.unitCost })
      .from(stockMovement)
      .where(and(eq(stockMovement.organizationId, input.organizationId), eq(stockMovement.refType, "invoice"), eq(stockMovement.refId, inv.id), eq(stockMovement.type, "sale")));
    for (const m of taken) {
      const [b] = m.batchId ? await tx.select({ lot: stockBatch.lot, expiresAt: stockBatch.expiresAt }).from(stockBatch).where(eq(stockBatch.id, m.batchId)).limit(1) : [];
      await receiveStock(tx, {
        organizationId: input.organizationId,
        productId: m.productId,
        warehouseId: m.warehouseId,
        quantity: -Number(m.quantity),
        unitCost: m.unitCost === null ? undefined : Number(m.unitCost),
        lot: b?.lot ?? "",
        expiresAt: b?.expiresAt ?? null,
        type: "return",
        refType: "invoice",
        refId: inv.id,
        note: "invoice voided",
        userId: input.userId,
      });
    }
    await tx
      .update(patientPackage)
      .set({ status: "refunded" })
      .where(and(eq(patientPackage.invoiceId, inv.id), eq(patientPackage.sessionsUsed, 0)));
  });
}

export async function addExpense(
  db: DB,
  input: { organizationId: string; userId: string | null; category: string; description?: string | null; amount: number; method?: PaymentMethod; supplierId?: string | null; paidAt?: Date },
) {
  const amountC = toCents(input.amount);
  if (amountC <= 0) throw new DomainError("invalid_amount");
  const id = newId("exp");
  await db.insert(expense).values({
    id,
    organizationId: input.organizationId,
    category: input.category,
    description: input.description ?? null,
    amount: fromCents(amountC),
    method: input.method ?? "cash",
    supplierId: input.supplierId ?? null,
    paidAt: input.paidAt ?? new Date(),
    cashSessionId: (input.method ?? "cash") === "cash" ? await openSessionId(db, input.organizationId) : null,
    createdByUserId: input.userId,
  });
  return id;
}

/* ---------------------------------------------------------------- cash drawer */

export async function getOpenCashSession(db: Conn, organizationId: string) {
  const [s] = await db
    .select()
    .from(cashSession)
    .where(and(eq(cashSession.organizationId, organizationId), isNull(cashSession.closedAt)))
    .orderBy(desc(cashSession.openedAt))
    .limit(1);
  return s ?? null;
}

export async function openCashSession(db: DB, input: { organizationId: string; userId: string | null; openingCash: number }) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${"cash:" + input.organizationId}))`);
    if (await getOpenCashSession(tx, input.organizationId)) throw new DomainError("session_already_open");
    const id = newId("csh");
    await tx.insert(cashSession).values({
      id,
      organizationId: input.organizationId,
      openedByUserId: input.userId,
      openingCash: fromCents(Math.max(0, toCents(input.openingCash))),
    });
    return id;
  });
}

/** Totals of a drawer session so far (used live and at closing). */
export async function cashSessionSummary(db: Conn, organizationId: string, sessionId: string) {
  const byMethod = await db
    .select({ method: payment.method, total: sql<string>`coalesce(sum(${payment.amount}), 0)`, count: sql<number>`count(*)::int` })
    .from(payment)
    .where(and(eq(payment.organizationId, organizationId), eq(payment.cashSessionId, sessionId)))
    .groupBy(payment.method);
  const [exp] = await db
    .select({ total: sql<string>`coalesce(sum(${expense.amount}), 0)` })
    .from(expense)
    .where(and(eq(expense.organizationId, organizationId), eq(expense.cashSessionId, sessionId), eq(expense.method, "cash")));
  const [s] = await db.select().from(cashSession).where(eq(cashSession.id, sessionId));
  const wallet = await walletCashInSession(db, organizationId, sessionId);
  const cashIn = toCents(byMethod.find((m) => m.method === "cash")?.total);
  const cashOut = toCents(exp?.total);
  const expected = toCents(s?.openingCash) + cashIn - cashOut + wallet.deposits - wallet.refunds;
  return {
    opening: toCents(s?.openingCash) / 100,
    /** Patient credit taken in cash (deposits) and given back in cash (refunds) */
    creditDeposits: wallet.deposits / 100,
    creditRefunds: wallet.refunds / 100,
    byMethod: byMethod.map((m) => ({ method: m.method, total: Number(m.total), count: m.count })),
    cashExpenses: cashOut / 100,
    expectedCash: expected / 100,
    totalCollected: byMethod.reduce((sum, m) => sum + toCents(m.total), 0) / 100,
  };
}

export async function closeCashSession(db: DB, input: { organizationId: string; userId: string | null; sessionId: string; countedCash: number; notes?: string | null }) {
  return db.transaction(async (tx) => {
    const [s] = await tx
      .select()
      .from(cashSession)
      .where(and(eq(cashSession.id, input.sessionId), eq(cashSession.organizationId, input.organizationId)))
      .for("update");
    if (!s) throw new DomainError("not_found");
    if (s.closedAt) throw new DomainError("already_closed");
    const summary = await cashSessionSummary(tx, input.organizationId, s.id);
    const counted = toCents(input.countedCash);
    const diff = counted - toCents(summary.expectedCash);
    await tx
      .update(cashSession)
      .set({
        closedAt: new Date(),
        closedByUserId: input.userId,
        expectedCash: fromCents(toCents(summary.expectedCash)),
        countedCash: fromCents(counted),
        difference: fromCents(diff),
        summary,
        notes: input.notes ?? null,
      })
      .where(eq(cashSession.id, s.id));
    return { ...summary, countedCash: counted / 100, difference: diff / 100 };
  });
}

/* ---------------------------------------------------------------- reports */

export async function patientBalance(db: Conn, organizationId: string, patientId: string) {
  const [r] = await db
    .select({ due: sql<string>`coalesce(sum(${invoice.total} - ${invoice.paid}), 0)` })
    .from(invoice)
    .where(and(eq(invoice.organizationId, organizationId), eq(invoice.patientId, patientId), sql`${invoice.status} in ('issued','partial')`));
  return Number(r?.due ?? 0);
}

/** Revenue, collections and expenses for a period, broken down the ways a clinic owner asks about. */
export async function financeReport(db: Conn, organizationId: string, from: Date, to: Date, timeZone = "UTC") {
  const inRange = (col: typeof invoice.issuedAt | typeof payment.receivedAt | typeof expense.paidAt) => and(gte(col, from), lt(col, to));
  const notVoid = sql`${invoice.status} <> 'void'`;

  const [inv] = await db
    .select({
      count: sql<number>`count(*)::int`,
      billed: sql<string>`coalesce(sum(${invoice.total}), 0)`,
      discounts: sql<string>`coalesce(sum(${invoice.discount}), 0)`,
      outstanding: sql<string>`coalesce(sum(${invoice.total} - ${invoice.paid}), 0)`,
    })
    .from(invoice)
    .where(and(eq(invoice.organizationId, organizationId), inRange(invoice.issuedAt), notVoid));

  const collections = await db
    .select({ method: payment.method, total: sql<string>`coalesce(sum(${payment.amount}), 0)` })
    .from(payment)
    .where(and(eq(payment.organizationId, organizationId), inRange(payment.receivedAt)))
    .groupBy(payment.method);

  const expenses = await db
    .select({ category: expense.category, total: sql<string>`coalesce(sum(${expense.amount}), 0)` })
    .from(expense)
    .where(and(eq(expense.organizationId, organizationId), inRange(expense.paidAt)))
    .groupBy(expense.category);

  const byService = await db
    .select({ name: invoiceItem.description, kind: invoiceItem.kind, total: sql<string>`sum(${invoiceItem.total})`, qty: sql<string>`sum(${invoiceItem.quantity})` })
    .from(invoiceItem)
    .innerJoin(invoice, eq(invoice.id, invoiceItem.invoiceId))
    .where(and(eq(invoice.organizationId, organizationId), inRange(invoice.issuedAt), notVoid))
    .groupBy(invoiceItem.description, invoiceItem.kind)
    .orderBy(sql`sum(${invoiceItem.total}) desc`)
    .limit(15);

  const byProvider = await db
    .select({ name: sql<string>`coalesce(${user.name}, '-')`, total: sql<string>`sum(${invoiceItem.total})` })
    .from(invoiceItem)
    .innerJoin(invoice, eq(invoice.id, invoiceItem.invoiceId))
    .leftJoin(user, eq(user.id, invoiceItem.providerUserId))
    .where(and(eq(invoice.organizationId, organizationId), inRange(invoice.issuedAt), notVoid))
    .groupBy(user.name)
    .orderBy(sql`sum(${invoiceItem.total}) desc`);

  const bySource = await db
    .select({ source: sql<string>`coalesce(nullif(${patient.source}, ''), 'unknown')`, total: sql<string>`sum(${invoice.total})` })
    .from(invoice)
    .innerJoin(patient, eq(patient.id, invoice.patientId))
    .where(and(eq(invoice.organizationId, organizationId), inRange(invoice.issuedAt), notVoid))
    .groupBy(sql`1`)
    .orderBy(sql`sum(${invoice.total}) desc`);

  const daily = await db
    .select({ day: sql<string>`to_char(${payment.receivedAt} at time zone ${timeZone}, 'YYYY-MM-DD')`, total: sql<string>`sum(${payment.amount})` })
    .from(payment)
    .where(and(eq(payment.organizationId, organizationId), inRange(payment.receivedAt)))
    .groupBy(sql`1`)
    .orderBy(sql`1`);

  const collected = collections.reduce((s, c) => s + toCents(c.total), 0);
  const spent = expenses.reduce((s, e) => s + toCents(e.total), 0);
  return {
    invoices: inv?.count ?? 0,
    billed: Number(inv?.billed ?? 0),
    discounts: Number(inv?.discounts ?? 0),
    outstanding: Number(inv?.outstanding ?? 0),
    collected: collected / 100,
    expenses: spent / 100,
    net: (collected - spent) / 100,
    collections: collections.map((c) => ({ method: c.method, total: Number(c.total) })),
    expensesByCategory: expenses.map((e) => ({ category: e.category, total: Number(e.total) })),
    byService: byService.map((s) => ({ name: s.name, kind: s.kind, total: Number(s.total), qty: Number(s.qty) })),
    byProvider: byProvider.map((p) => ({ name: p.name, total: Number(p.total) })),
    bySource: bySource.map((s) => ({ source: s.source, total: Number(s.total) })),
    daily: daily.map((d) => ({ day: d.day, total: Number(d.total) })),
  };
}
