import { test } from "node:test";
import assert from "node:assert/strict";
import { aiAllowance, allowanceUsedPct } from "./ai-plan";

test("the monthly allowance covers a busy doctor's voice notes", () => {
  const eg = aiAllowance("EG");
  assert.ok(eg.dictation >= 450, `EG dictation ${eg.dictation}`);
  assert.ok(eg.ask >= 140, `EG ask ${eg.ask}`);
  assert.ok(aiAllowance("SA").dictation > eg.dictation);
});

test("allowance percentage is capped at 100", () => {
  assert.equal(allowanceUsedPct(0, "EG"), 0);
  assert.equal(allowanceUsedPct(0.145, "EG"), 50);
  assert.equal(allowanceUsedPct(9, "EG"), 100);
});
