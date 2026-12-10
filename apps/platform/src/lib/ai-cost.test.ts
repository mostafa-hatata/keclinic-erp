import { test } from "node:test";
import assert from "node:assert/strict";
import { costMicroUsd, usd } from "./ai-cost";
import { AI_USD_CAP, PRICES } from "./pricing";

test("a typical summary on Haiku costs well under a tenth of a cent", () => {
  const micro = costMicroUsd(4000, 900, 0.1, 0.5);
  assert.equal(micro, 850);
  assert.ok(usd(micro) < 0.001);
});

test("AI caps keep the add-on above 95% margin and under the $0.5 per doctor ceiling", () => {
  const usdPer = { EG: 1 / 50, SA: 1 / 3.75 }; // conservative exchange rates
  for (const c of ["EG", "SA"] as const) {
    const priceUsd = PRICES[c].aiPerDoctor * usdPer[c];
    assert.ok(AI_USD_CAP[c] <= 0.5, c);
    assert.ok(1 - AI_USD_CAP[c] / priceUsd >= 0.95, `${c} margin ${1 - AI_USD_CAP[c] / priceUsd}`);
  }
});

test("the full fixed plan is cheaper than picking every add-on", () => {
  for (const c of ["EG", "SA"] as const) {
    const p = PRICES[c];
    const all = p.flexCore + Object.values(p.modules).reduce((a, b) => a + b, 0);
    assert.ok(p.fixed < all, c);
  }
});
