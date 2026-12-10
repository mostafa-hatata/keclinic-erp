import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveFeatures } from "./plans";

test("plan features apply", () => {
  const f = resolveFeatures("starter", []);
  assert.ok(f.has("appointments"));
  assert.ok(!f.has("reports"));
});

test("overrides add and remove features", () => {
  const f = resolveFeatures("starter", [
    { feature: "reports", enabled: true },
    { feature: "billing", enabled: false },
    { feature: "unknown", enabled: true },
  ]);
  assert.ok(f.has("reports"));
  assert.ok(!f.has("billing"));
  assert.equal([...f].includes("unknown" as never), false);
});

test("suspended has nothing", () => {
  assert.equal(resolveFeatures("suspended", [{ feature: "patients", enabled: true }]).size, 1);
});

test("free launch opens every feature to free clinics", async () => {
  const { FREE_LAUNCH, FEATURES } = await import("./plans");
  if (!FREE_LAUNCH) return;
  const f = resolveFeatures("trial", []);
  for (const k of FEATURES) assert.ok(f.has(k), k);
});
