import { test } from "node:test";
import assert from "node:assert/strict";
import { computeTotalsClient } from "./totals";

test("client totals match the server rule", () => {
  const t = computeTotalsClient([{ quantity: 3, unitPrice: 33.33, discount: 0.99 }], 9, 15);
  assert.deepEqual(t, { subtotal: 9900, discount: 900, tax: 1350, total: 10350 });
});

test("discounts never go below zero", () => {
  const t = computeTotalsClient([{ quantity: 1, unitPrice: 10, discount: 50 }], 100, 0);
  assert.equal(t.total, 0);
});
