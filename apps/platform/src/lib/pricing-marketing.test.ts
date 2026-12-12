import { test } from "node:test";
import assert from "node:assert/strict";
import { marketingCost, marketingDiscountPct, marketingQuote } from "./pricing";

test("discount tiers by number of marketing tools", () => {
  assert.equal(marketingDiscountPct(1), 0);
  assert.equal(marketingDiscountPct(2), 0);
  assert.equal(marketingDiscountPct(3), 15);
  assert.equal(marketingDiscountPct(4), 15);
  assert.equal(marketingDiscountPct(5), 25);
  assert.equal(marketingDiscountPct(10), 25);
});

test("two tools pay list price", () => {
  assert.equal(marketingCost("EG", ["mkt_website", "mkt_reviews"]), 448);
});

test("three tools get 15% off", () => {
  // 349 + 99 + 69 = 517 → 439.45 → 439
  assert.deepEqual(marketingQuote("EG", ["mkt_website", "mkt_reviews", "mkt_links"]), { sum: 517, pct: 15, total: 439, saved: 78 });
});

test("five tools get 25% off, never above the bundle", () => {
  // 69 + 69 + 79 + 79 + 69 = 365 → 273.75 → 274
  assert.equal(marketingCost("EG", ["mkt_links", "mkt_forms", "mkt_acquisition", "mkt_retention", "mkt_traffic"]), 274);
  const nine = ["mkt_website", "mkt_reviews", "mkt_links", "mkt_forms", "mkt_social", "mkt_occasions", "mkt_winback", "mkt_acquisition", "mkt_retention"] as const;
  assert.equal(marketingCost("EG", nine), 699);
  assert.equal(marketingCost("SA", [...nine, "mkt_traffic"]), 249);
});
