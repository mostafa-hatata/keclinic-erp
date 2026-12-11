/**
 * Patient credit, loyalty, referrals, promo codes and insurance claims.
 * Pure rules always run; the integration part needs DATABASE_URL.
 */
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { db, sql } from "../client";
import { newId } from "../ids";
import { insurer, loyaltyProgram, organization, patient, patientInsurance, promoCode, service } from "../schema";
import {
  addPayment,
  addReferral,
  applyPromoCode,
  cashSessionSummary,
  claimShare,
  closeCashSession,
  createClaim,
  createInvoice,
  loyaltyBalance,
  openCashSession,
  payFromWallet,
  pointsFor,
  promoDiscount,
  redeemPoints,
  updateClaim,
  walletBalance,
  walletDeposit,
  walletRefund,
} from "./index";

describe("pure rules", () => {
  it("earns whole points only", () => {
    assert.equal(pointsFor(99_99, 5), 4);
    assert.equal(pointsFor(1000_00, 5), 50);
    assert.equal(pointsFor(0, 5), 0);
    assert.equal(pointsFor(1000_00, 0), 0);
  });
  it("caps promo discounts and respects the minimum spend", () => {
    assert.equal(promoDiscount({ kind: "percent", value: 20 }, 1000_00), 200_00);
    assert.equal(promoDiscount({ kind: "percent", value: 20, maxDiscount: 150 }, 1000_00), 150_00);
    assert.equal(promoDiscount({ kind: "amount", value: 300 }, 200_00), 200_00);
    assert.equal(promoDiscount({ kind: "amount", value: 100, minSpend: 500 }, 400_00), 0);
  });
  it("asks the insurer for its share, capped and never more than due", () => {
    assert.equal(claimShare(1000_00, 1000_00, 80), 800_00);
    assert.equal(claimShare(1000_00, 1000_00, 80, 500), 500_00);
    assert.equal(claimShare(1000_00, 300_00, 80), 300_00);
  });
});

const enabled = !!process.env.DATABASE_URL;
const orgId = newId("org");
let a = "";
let b = "";
let svc = "";

describe("credit, loyalty, promos and claims (integration)", { skip: !enabled }, () => {
  before(async () => {
    await db.insert(organization).values({ id: orgId, name: "Extra clinic", slug: orgId });
    a = newId("pat");
    b = newId("pat");
    await db.insert(patient).values([
      { id: a, organizationId: orgId, fullName: "Mona", phone: "011" + Date.now() },
      { id: b, organizationId: orgId, fullName: "Hany", phone: "012" + Date.now() },
    ]);
    svc = newId("svc");
    await db.insert(service).values({ id: svc, organizationId: orgId, nameAr: "كشف", nameEn: "Consultation", price: "1000" });
    await db.insert(loyaltyProgram).values({ organizationId: orgId, enabled: true, pointsPer100: 5, pointValue: "1", minRedeem: 10, referralBonus: 50, referredBonus: 20 });
  });

  after(async () => {
    await sql`delete from organization where id = ${orgId}`.catch(() => {});
    await sql.end();
  });

  it("takes a cash deposit into the drawer, pays an invoice from credit and refunds the rest", async () => {
    const session = await openCashSession(db, { organizationId: orgId, userId: null, openingCash: 0 });
    await walletDeposit(db, { organizationId: orgId, userId: null, patientId: a, amount: 1500, method: "cash" });
    assert.equal(await walletBalance(db, orgId, a), 1500);
    const inv = await createInvoice(db, { organizationId: orgId, userId: null, patientId: a, items: [{ kind: "service", refId: svc }] });
    const r = await payFromWallet(db, { organizationId: orgId, userId: null, invoiceId: inv.id });
    assert.equal(r.paid, 1000);
    assert.equal(await walletBalance(db, orgId, a), 500);
    await assert.rejects(walletRefund(db, { organizationId: orgId, userId: null, patientId: a, amount: 600, method: "cash" }), /insufficient_credit/);
    await walletRefund(db, { organizationId: orgId, userId: null, patientId: a, amount: 200, method: "cash" });
    const s = await cashSessionSummary(db, orgId, session);
    assert.equal(s.expectedCash, 1300);
    // paying from credit earns no points
    assert.equal(await loyaltyBalance(db, orgId, a), 0);
    await closeCashSession(db, { organizationId: orgId, userId: null, sessionId: session, countedCash: 1300 });
  });

  it("earns points, rewards a referral once and turns points into credit", async () => {
    await addReferral(db, { organizationId: orgId, referrerPatientId: a, referredPatientId: b });
    const inv = await createInvoice(db, { organizationId: orgId, userId: null, patientId: b, items: [{ kind: "service", refId: svc }] });
    await addPayment(db, { organizationId: orgId, userId: null, invoiceId: inv.id, amount: 500, method: "card" });
    await addPayment(db, { organizationId: orgId, userId: null, invoiceId: inv.id, amount: 500, method: "cash" });
    assert.equal(await loyaltyBalance(db, orgId, b), 25 + 25 + 20);
    assert.equal(await loyaltyBalance(db, orgId, a), 50);
    await assert.rejects(redeemPoints(db, { organizationId: orgId, userId: null, patientId: a, points: 5 }), /below_min_redeem/);
    const before = await walletBalance(db, orgId, a);
    await redeemPoints(db, { organizationId: orgId, userId: null, patientId: a, points: 40 });
    assert.equal(await loyaltyBalance(db, orgId, a), 10);
    assert.equal(await walletBalance(db, orgId, a), before + 40);
  });

  it("applies a promo code once, keeps the tax rate and refuses a second use by the same patient", async () => {
    await db.insert(promoCode).values({ id: newId("prm"), organizationId: orgId, code: "EID20", kind: "percent", value: "20", maxDiscount: "150" });
    const inv = await createInvoice(db, { organizationId: orgId, userId: null, patientId: b, items: [{ kind: "service", refId: svc }], taxRate: 10 });
    const r = await applyPromoCode(db, { organizationId: orgId, userId: null, invoiceId: inv.id, code: " eid20 ", today: "2026-12-10" });
    assert.equal(r.discount, 150);
    const [row] = await sql<{ total: number; tax: number }[]>`select total::float, tax::float from invoice where id = ${inv.id}`;
    assert.deepEqual([row!.tax, row!.total], [85, 935]);
    const inv2 = await createInvoice(db, { organizationId: orgId, userId: null, patientId: b, items: [{ kind: "service", refId: svc }] });
    await assert.rejects(applyPromoCode(db, { organizationId: orgId, userId: null, invoiceId: inv2.id, code: "EID20", today: "2026-12-10" }), /promo_used_by_patient/);
  });

  it("claims the insurer share, approves less and records the insurer payment on the invoice", async () => {
    const insId = newId("ins");
    await db.insert(insurer).values({ id: insId, organizationId: orgId, name: "Bupa", coveragePercent: "80" });
    const polId = newId("pol");
    await db.insert(patientInsurance).values({ id: polId, organizationId: orgId, patientId: a, insurerId: insId, policyNumber: "P-1" });
    const inv = await createInvoice(db, { organizationId: orgId, userId: null, patientId: a, items: [{ kind: "service", refId: svc }] });
    const c = await createClaim(db, { organizationId: orgId, userId: null, invoiceId: inv.id, patientInsuranceId: polId });
    assert.equal(c.amount, 800);
    await assert.rejects(createClaim(db, { organizationId: orgId, userId: null, invoiceId: inv.id, patientInsuranceId: polId }), /claim_open/);
    await updateClaim(db, { organizationId: orgId, userId: null, claimId: c.id, action: "approve", amount: 700 });
    await updateClaim(db, { organizationId: orgId, userId: null, claimId: c.id, action: "pay" });
    const [row] = await sql<{ paid: number; status: string }[]>`select paid::float, status from invoice where id = ${inv.id}`;
    assert.deepEqual([row!.paid, row!.status], [700, "partial"]);
    await assert.rejects(updateClaim(db, { organizationId: orgId, userId: null, claimId: c.id, action: "pay" }), /claim_closed/);
  });
});
