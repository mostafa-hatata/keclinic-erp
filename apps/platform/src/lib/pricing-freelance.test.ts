import { test } from "node:test";
import assert from "node:assert/strict";
import { accountsToCarryHosting, CHEAPEST_SOLO_COMPETITOR, FREELANCE_PRICES, FREELANCE_VARIABLE_USD, USD_PER } from "./pricing-freelance";

test("the freelance plan keeps more than 95% margin over its variable cost", () => {
  for (const c of ["EG", "SA"] as const) {
    const priceUsd = FREELANCE_PRICES[c].monthly * USD_PER[c];
    assert.ok(1 - FREELANCE_VARIABLE_USD / priceUsd >= 0.95, `${c} ${1 - FREELANCE_VARIABLE_USD / priceUsd}`);
  }
});

test("it costs well under the cheapest single-doctor plan in each market", () => {
  for (const c of ["EG", "SA"] as const) assert.ok(FREELANCE_PRICES[c].monthly <= CHEAPEST_SOLO_COMPETITOR[c] / 2, c);
});

test("yearly is 10 months", () => {
  for (const c of ["EG", "SA"] as const) assert.equal(FREELANCE_PRICES[c].yearly, FREELANCE_PRICES[c].monthly * 10);
});

test("hosting at $20 is carried at 95% by a realistic number of accounts", () => {
  assert.equal(accountsToCarryHosting("EG"), 135);
  assert.equal(accountsToCarryHosting("SA"), 28);
});
