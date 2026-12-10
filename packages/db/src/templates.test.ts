import { test } from "node:test";
import assert from "node:assert/strict";
import { SPECIALTIES, servicesForSpecialties, isSpecialtyKey, COUNTRIES } from "./templates";

test("featured specialties are aesthetics and dental", () => {
  assert.deepEqual(SPECIALTIES.filter((s) => s.featured).map((s) => s.key), ["aesthetics", "dental"]);
});

test("every specialty has unique service names", () => {
  for (const s of SPECIALTIES) {
    const names = s.services.map((x) => x.nameEn);
    assert.equal(new Set(names).size, names.length, s.key);
  }
});

test("servicesForSpecialties merges and tags specialty", () => {
  const rows = servicesForSpecialties(["aesthetics", "dental", "nope"]);
  assert.ok(rows.length > 10);
  assert.ok(rows.every((r) => r.specialty === "aesthetics" || r.specialty === "dental"));
});

test("country config", () => {
  assert.equal(COUNTRIES.EG.currency, "EGP");
  assert.equal(COUNTRIES.SA.timezone, "Asia/Riyadh");
  assert.equal(isSpecialtyKey("dental"), true);
  assert.equal(isSpecialtyKey("x"), false);
});
