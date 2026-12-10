import { test } from "node:test";
import assert from "node:assert/strict";
import { ageOn, allergyClashes, daysBetween, isOff, mergeItems, ratingSummary, splitItems } from "./care";

test("time off is inclusive on both ends", () => {
  const r = [{ startsOn: "2026-12-20", endsOn: "2026-12-22" }];
  assert.equal(isOff("2026-12-19", r), false);
  assert.equal(isOff("2026-12-20", r), true);
  assert.equal(isOff("2026-12-22", r), true);
  assert.equal(isOff("2026-12-23", r), false);
  assert.equal(daysBetween("2026-12-20", "2026-12-22"), 3);
});

test("allergy check finds direct names and drug families", () => {
  assert.deepEqual(allergyClashes(["Augmentin 1g", "Panadol"], ["Penicillin"]), [{ drug: "Augmentin 1g", allergy: "Penicillin" }]);
  assert.deepEqual(allergyClashes(["اوجمنتين ١ جم"], ["بنسلين"]).length, 1);
  assert.deepEqual(allergyClashes(["Brufen 400"], ["brufen"]).length, 1);
  assert.deepEqual(allergyClashes(["Cataflam 50"], ["NSAIDs"]).length, 1);
  assert.deepEqual(allergyClashes(["Panadol extra", "Zyrtec"], ["Penicillin", "dust"]), []);
});

test("age on a date", () => {
  assert.equal(ageOn("1990-12-11", "2026-12-10"), 35);
  assert.equal(ageOn("1990-12-10", "2026-12-10"), 36);
  assert.equal(ageOn(null, "2026-12-10"), null);
});

test("rating summary", () => {
  const s = ratingSummary([5, 5, 4, 2]);
  assert.equal(s.n, 4);
  assert.equal(s.avg, 4);
  assert.deepEqual(s.counts, [0, 1, 0, 1, 2]);
  assert.equal(s.promoters, 25);
  assert.equal(ratingSummary([]).avg, 0);
});

test("lists split and merge without duplicates", () => {
  assert.deepEqual(splitItems("سكر، ضغط, سكر\nربو"), ["سكر", "ضغط", "ربو"]);
  assert.deepEqual(mergeItems(["Penicillin", "أسبرين"], ["penicillin", "اسبرين", "Sulfa"]), ["Penicillin", "أسبرين", "Sulfa"]);
});
