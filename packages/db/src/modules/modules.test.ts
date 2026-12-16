/**
 * Integration tests for finance, inventory and scheduling against a real Postgres.
 * Skipped when DATABASE_URL is not set.
 */
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { and, eq } from "drizzle-orm";
import { db, sql } from "../client";
import { newId } from "../ids";
import {
  appointment,
  organization,
  patient,
  patientPackage,
  product,
  resource,
  service,
  serviceConsumable,
  servicePackage,
} from "../schema";
import {
  addExpense,
  addPayment,
  adjustVisitMaterials,
  changeAppointmentStatus,
  closeCashSession,
  computeTotals,
  createInvoice,
  financeReport,
  findConflicts,
  openCashSession,
  patientBalance,
  receiveStock,
  stockLevels,
  visitMaterials,
  voidInvoice,
} from "./index";

const enabled = !!process.env.DATABASE_URL;
const orgId = newId("org");
let patientId = "";
let serviceId = "";
let productId = "";
let packageId = "";
let resourceId = "";

describe("computeTotals", () => {
  it("applies line discount, invoice discount and tax in cents", () => {
    const t = computeTotals([{ quantity: 3, unitPrice: 33.33, discount: 0.99 }], 9, 15);
    assert.equal(t.subtotal, 9900);
    assert.equal(t.discount, 900);
    assert.equal(t.tax, 1350);
    assert.equal(t.total, 10350);
  });
});

describe("modules (integration)", { skip: !enabled }, () => {
  before(async () => {
    await db.insert(organization).values({ id: orgId, name: "Test clinic", slug: orgId });
    patientId = newId("pat");
    await db.insert(patient).values({ id: patientId, organizationId: orgId, fullName: "Sara", phone: "010" + Date.now() });
    serviceId = newId("svc");
    await db.insert(service).values({ id: serviceId, organizationId: orgId, nameAr: "ليزر", nameEn: "Laser", price: "1000" });
    productId = newId("prd");
    await db.insert(product).values({ id: productId, organizationId: orgId, name: "Gel", costPrice: "10", salePrice: "50", reorderLevel: "5" });
    packageId = newId("pkg");
    await db.insert(servicePackage).values({ id: packageId, organizationId: orgId, serviceId, name: "6 Laser", sessions: 2, price: "1500" });
    resourceId = newId("res");
    await db.insert(resource).values({ id: resourceId, organizationId: orgId, kind: "device", name: "Laser 1" });
    await db.insert(serviceConsumable).values({ serviceId, productId, organizationId: orgId, quantity: "2" });
  });

  after(async () => {
    await sql`delete from organization where id = ${orgId}`.catch(() => {});
    await sql.end();
  });

  it("receives stock in FEFO batches and sells the earliest expiry first", async () => {
    await db.transaction(async (tx) => {
      await receiveStock(tx, { organizationId: orgId, productId, quantity: 4, unitCost: 10, lot: "B", expiresAt: new Date(Date.now() + 90 * 864e5).toISOString().slice(0, 10) });
      await receiveStock(tx, { organizationId: orgId, productId, quantity: 3, unitCost: 10, lot: "A", expiresAt: new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10) });
    });
    const inv = await createInvoice(db, {
      organizationId: orgId,
      userId: null,
      patientId,
      items: [{ kind: "product", refId: productId, quantity: 2 }],
    });
    assert.ok(inv);
    const rows = await sql`select lot, quantity::float as q from stock_batch where product_id = ${productId} order by lot`;
    assert.deepEqual(rows.map((r) => [r.lot, r.q]), [["A", 1], ["B", 4]]);
  });

  it("rejects selling more than in stock", async () => {
    await assert.rejects(
      createInvoice(db, { organizationId: orgId, userId: null, patientId, items: [{ kind: "product", refId: productId, quantity: 99 }] }),
      /insufficient_stock/,
    );
  });

  it("tracks partial payments, refuses overpayment and closes the drawer with a difference", async () => {
    const sessionId = await openCashSession(db, { organizationId: orgId, userId: null, openingCash: 200 });
    await assert.rejects(openCashSession(db, { organizationId: orgId, userId: null, openingCash: 0 }), /already_open|cash_session/);
    const inv = await createInvoice(db, {
      organizationId: orgId,
      userId: null,
      patientId,
      items: [{ kind: "service", refId: serviceId }],
      discount: 100,
      payments: [{ amount: 400, method: "cash" }],
    });
    const invoiceId = (inv as { id: string }).id;
    // a walk-in service sale takes the service's materials too: 5 gel -> 3
    const [gelNow] = await sql<{ q: number }[]>`select sum(quantity)::float as q from stock_batch where product_id = ${productId}`;
    assert.equal(gelNow!.q, 3);
    let [row] = await sql<{ status: string; total: number; paid: number }[]>`select status, total::float, paid::float from invoice where id = ${invoiceId}`;
    assert.deepEqual([row!.status, row!.total, row!.paid], ["partial", 900, 400]);
    await assert.rejects(addPayment(db, { organizationId: orgId, userId: null, invoiceId, amount: 600, method: "card" }), /overpay/);
    await addPayment(db, { organizationId: orgId, userId: null, invoiceId, amount: 300, method: "card" });
    [row] = await sql<{ status: string; total: number; paid: number }[]>`select status, total::float, paid::float from invoice where id = ${invoiceId}`;
    assert.equal(row!.status, "partial");
    // 100 still owed on the product invoice from the first test + 200 here
    assert.equal(await patientBalance(db, orgId, patientId), 300);
    await assert.rejects(voidInvoice(db, { organizationId: orgId, userId: null, invoiceId, reason: "x" }), /invoice_has_payments/);

    await addExpense(db, { organizationId: orgId, userId: null, category: "supplies", amount: 50, method: "cash", description: "مناديل" });
    const closed = await closeCashSession(db, { organizationId: orgId, userId: null, sessionId: sessionId, countedCash: 540 });
    // opening 200 + cash 400 - cash expense 50 = 550 expected, counted 540 => -10
    const [cs] = await sql<{ expected: number; counted: number; difference: number }[]>`select expected_cash::float as expected, counted_cash::float as counted, difference::float from cash_session where id = ${sessionId}`;
    assert.deepEqual([cs!.expected, cs!.counted, cs!.difference], [550, 540, -10]);
    assert.ok(closed);
  });

  it("sells a package and uses sessions on completed visits, deducting consumables", async () => {
    // put back the 2 gel the walk-in service sale used, so 5 are on hand again
    await db.transaction((tx) => receiveStock(tx, { organizationId: orgId, productId, quantity: 2, unitCost: 10, lot: "A" }));
    await createInvoice(db, { organizationId: orgId, userId: null, patientId, items: [{ kind: "package", refId: packageId }] });
    const [pp] = await db.select().from(patientPackage).where(eq(patientPackage.patientId, patientId));
    assert.equal(pp!.sessionsTotal, 2);
    const start = new Date(Date.now() + 864e5);
    const mk = async (offsetMin: number) => {
      const id = newId("apt");
      await db.insert(appointment).values({
        id,
        organizationId: orgId,
        patientId,
        serviceId,
        patientPackageId: pp!.id,
        resourceId,
        startsAt: new Date(start.getTime() + offsetMin * 6e4),
        endsAt: new Date(start.getTime() + (offsetMin + 30) * 6e4),
      });
      return id;
    };
    const a1 = await mk(0);
    const a2 = await mk(60);
    const a3 = await mk(120);
    await changeAppointmentStatus(db, { organizationId: orgId, userId: null, appointmentId: a1, status: "completed" });
    const r2 = await changeAppointmentStatus(db, { organizationId: orgId, userId: null, appointmentId: a2, status: "completed" });
    // 5 gel left before, 2 per visit => 1 left after two visits, so no shortage yet
    assert.deepEqual(r2.shortages, []);
    const [after2] = await db.select().from(patientPackage).where(eq(patientPackage.id, pp!.id));
    assert.deepEqual([after2!.sessionsUsed, after2!.status], [2, "completed"]);
    await assert.rejects(changeAppointmentStatus(db, { organizationId: orgId, userId: null, appointmentId: a3, status: "completed" }), /package_not_active/);
    await assert.rejects(changeAppointmentStatus(db, { organizationId: orgId, userId: null, appointmentId: a3, status: "no_show" }), /reason_required/);
    await changeAppointmentStatus(db, { organizationId: orgId, userId: null, appointmentId: a3, status: "no_show", reason: "no_reply" });

    const levels = await stockLevels(db, orgId);
    const gel = levels.find((l) => l.productId === productId);
    assert.equal(Number(gel?.onHand), 1);
    assert.equal(gel?.low, true);

    // overlap check: a booking 10 min into a1 conflicts (a1 is completed, still counts), a3 no-show doesn't
    const c1 = await findConflicts(db, { organizationId: orgId, resourceId, startsAt: new Date(start.getTime() + 10 * 6e4), endsAt: new Date(start.getTime() + 20 * 6e4) });
    const c3 = await findConflicts(db, { organizationId: orgId, resourceId, startsAt: new Date(start.getTime() + 125 * 6e4), endsAt: new Date(start.getTime() + 140 * 6e4) });
    assert.equal(c1.length, 1);
    assert.equal(c3.length, 0);
  });

  it("corrects what a completed visit used, warning when stock runs out and returning the rest", async () => {
    const [done] = await db.select({ id: appointment.id }).from(appointment).where(and(eq(appointment.organizationId, orgId), eq(appointment.status, "completed"))).limit(1);
    const before = await visitMaterials(db, orgId, done!.id);
    assert.deepEqual(before.map((m) => [m.productId, m.used, m.short]), [[productId, 2, 0]]);
    // the doctor used 2 more gel than planned; only 1 is on hand
    const more = await adjustVisitMaterials(db, { organizationId: orgId, appointmentId: done!.id, items: [{ productId, quantity: 4 }] });
    assert.deepEqual(more.shortages, [{ productId, shortage: 1 }]);
    assert.deepEqual((await visitMaterials(db, orgId, done!.id)).map((m) => [m.used, m.short]), [[4, 1]]);
    assert.equal((await stockLevels(db, orgId)).find((l) => l.productId === productId)?.onHand, -1);
    // then it turns out only 1 was used: 3 go back and the shortage is cleared
    const less = await adjustVisitMaterials(db, { organizationId: orgId, appointmentId: done!.id, items: [{ productId, quantity: 1 }] });
    assert.deepEqual(less.shortages, []);
    assert.deepEqual((await visitMaterials(db, orgId, done!.id)).map((m) => [m.used, m.short]), [[1, 0]]);
    assert.equal((await stockLevels(db, orgId)).find((l) => l.productId === productId)?.onHand, 2);
    // only completed visits can be corrected
    const [open] = await db.select({ id: appointment.id }).from(appointment).where(and(eq(appointment.organizationId, orgId), eq(appointment.status, "no_show"))).limit(1);
    await assert.rejects(adjustVisitMaterials(db, { organizationId: orgId, appointmentId: open!.id, items: [{ productId, quantity: 1 }] }), /not_completed/);
  });

  it("builds a finance report", async () => {
    const rep = await financeReport(db, orgId, new Date(Date.now() - 864e5), new Date(Date.now() + 864e5));
    assert.ok(rep);
    assert.ok(JSON.stringify(rep).length > 10);
  });
});
