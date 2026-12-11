import assert from "node:assert/strict";
import { test } from "node:test";
import { integrationsDict } from "./dict-integrations";
import { integrations, listIntegrations } from "./integrations";

test("market filter keeps only integrations for that country", () => {
  const sa = listIntegrations({ market: "SA" }).map((i) => i.key);
  assert.ok(sa.includes("moyasar") && sa.includes("zatca"));
  assert.ok(!sa.includes("fawry") && !sa.includes("eta"));
});

test("KeFamily products come first", () => {
  const list = listIntegrations();
  const firstOther = list.findIndex((i) => !i.family);
  assert.ok(list.slice(firstOther).every((i) => !i.family));
});

test("every integration has a description in both languages", () => {
  for (const i of integrations) for (const l of ["ar", "en"] as const) assert.ok(integrationsDict[l].desc[i.key], `${l}:${i.key}`);
});

test("Webhooks & API is available everywhere and comes right after KeFamily", () => {
  const list = listIntegrations();
  const w = list.find((i) => i.key === "webhooks");
  assert.equal(w?.status, "available");
  assert.equal(list.findIndex((i) => !i.family), list.indexOf(w!));
});
