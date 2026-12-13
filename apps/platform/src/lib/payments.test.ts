import assert from "node:assert/strict";
import { createHash, createHmac } from "node:crypto";
import { test } from "node:test";
import { depositFor, fawryChargeSignature, instapayIssues, linkExpiry, normalizeHandle, paymobHmacString, paymobIntentionBody, verifyFawryNotification, verifyPaymobHmac } from "./payments";

const tx = {
  id: 192036465,
  pending: false,
  amount_cents: 15000,
  success: true,
  is_auth: false,
  is_capture: false,
  is_standalone_payment: true,
  is_voided: false,
  is_refunded: false,
  is_3d_secure: true,
  integration_id: 4588880,
  has_parent_transaction: false,
  order: { id: 217503754, merchant_order_id: "pl_abc.x1" },
  created_at: "2024-06-13T11:33:44.592345",
  currency: "EGP",
  error_occured: false,
  owner: 1600302,
  source_data: { type: "card", pan: "2346", sub_type: "MasterCard" },
};

test("Paymob HMAC string follows the documented field order", () => {
  assert.equal(paymobHmacString(tx), "150002024-06-13T11:33:44.592345EGPfalsefalse1920364654588880truefalsefalsefalsetruefalse217503754" + "1600302false2346MasterCardcardtrue");
});

test("Paymob HMAC: right secret passes, wrong secret or edited amount fails", () => {
  const hmac = createHmac("sha512", "s3cret").update(paymobHmacString(tx)).digest("hex");
  assert.ok(verifyPaymobHmac(tx, hmac, "s3cret"));
  assert.ok(verifyPaymobHmac(tx, hmac.toUpperCase(), "s3cret"));
  assert.ok(!verifyPaymobHmac(tx, hmac, "other"));
  assert.ok(!verifyPaymobHmac({ ...tx, amount_cents: 1 }, hmac, "s3cret"));
  assert.ok(!verifyPaymobHmac(tx, null, "s3cret"));
});

test("Paymob intention body: cents, reference, both URLs", () => {
  const b = paymobIntentionBody({ amount: 150.5, currency: "EGP", integrationIds: [1, 2], description: "Deposit", reference: "pl_1.ab", patient: { name: "Sara Ahmed Ali", phone: "+201000000001" }, notificationUrl: "https://x/n", redirectionUrl: "https://x/r" });
  assert.equal(b.amount, 15050);
  assert.equal(b.items[0]!.amount, 15050);
  assert.deepEqual(b.payment_methods, [1, 2]);
  assert.equal(b.billing_data.first_name, "Sara");
  assert.equal(b.billing_data.last_name, "Ahmed Ali");
  assert.equal(b.special_reference, "pl_1.ab");
});

test("Fawry signatures", () => {
  const sha = (s: string) => createHash("sha256").update(s).digest("hex");
  assert.equal(fawryChargeSignature({ merchantCode: "M", merchantRefNum: "R", paymentMethod: "PAYATFAWRY", amount: 100, secureKey: "K" }), sha("MRPAYATFAWRY100.00K"));
  const n = { fawryRefNumber: "9990", merchantRefNumber: "R", paymentAmount: 100, orderAmount: 100, orderStatus: "PAID", paymentMethod: "PAYATFAWRY", paymentRefrenceNumber: "" };
  const sig = sha("9990R100.00100.00PAIDPAYATFAWRYK");
  assert.ok(verifyFawryNotification({ ...n, messageSignature: sig }, "K"));
  assert.ok(!verifyFawryNotification({ ...n, orderStatus: "UNPAID", messageSignature: sig }, "K"));
});

test("deposit rule", () => {
  assert.equal(depositFor({ depositMode: "none", depositValue: 100 }, 500), 0);
  assert.equal(depositFor({ depositMode: "fixed", depositValue: 200 }, 500), 200);
  assert.equal(depositFor({ depositMode: "percent", depositValue: 30 }, 450), 135);
  assert.equal(depositFor({ depositMode: "percent", depositValue: 0 }, 450), 0);
});

test("link expiry is bounded", () => {
  const now = 1_000_000;
  assert.equal(linkExpiry(undefined, 2, now).getTime(), now + 2 * 3_600_000);
  assert.equal(linkExpiry(0.01, 2, now).getTime(), now + 0.25 * 3_600_000);
});

test("InstaPay handles compare across formats", () => {
  assert.equal(normalizeHandle(" Clinic@InstaPay "), "clinic@instapay");
  assert.equal(normalizeHandle("010 1234 5678"), "1012345678");
  assert.equal(normalizeHandle("+20 101 234 5678"), "1012345678");
});

test("InstaPay check flags low amount, wrong receiver, reused reference", () => {
  const expect = { amount: 300, handles: ["clinic@instapay", "01012345678"], notBefore: new Date("2026-12-13T10:00:00Z"), seenReferences: ["111"] };
  assert.deepEqual(instapayIssues({ isInstapay: true, amount: 300, receiver: "clinic@instapay", reference: "222", date: "2026-12-13T11:00:00Z" }, expect), []);
  assert.deepEqual(instapayIssues({ isInstapay: true, amount: 300, receiver: "+201012345678", reference: "223" }, expect), []);
  const bad = instapayIssues({ isInstapay: true, amount: 200, receiver: "other@instapay", reference: "111", date: "2026-11-01T10:00:00Z", looksEdited: true }, expect);
  assert.deepEqual(bad.sort(), ["amount_low", "duplicate_reference", "looks_edited", "old_date", "wrong_receiver"]);
  assert.deepEqual(instapayIssues({ isInstapay: false, amount: null }, expect).sort(), ["not_instapay", "unreadable", "wrong_receiver"]);
});
