import { test } from "node:test";
import assert from "node:assert/strict";
import { CITIES, foldText, guessCity } from "./directory/cities";
import { listPath, clinicPath, DIRECTORY_PATH } from "./directory/paths";
import { matchesQuery, rankScore } from "./directory/rank";

test("city keys are unique URL slugs", () => {
  const keys = CITIES.map((c) => c.key);
  assert.equal(new Set(keys).size, keys.length);
  for (const k of keys) assert.match(k, /^[a-z0-9-]+$/);
});

test("free-text cities from sign-up map to directory cities", () => {
  assert.equal(guessCity("القاهره"), "cairo");
  assert.equal(guessCity("مدينة نصر"), "cairo");
  assert.equal(guessCity("  Alex "), "alexandria");
  assert.equal(guessCity("الاسكندرية"), "alexandria");
  assert.equal(guessCity("جده", "SA"), "jeddah");
  assert.equal(guessCity("Riyadh"), "riyadh");
  assert.equal(guessCity("الشيخ زايد"), "6th-of-october");
  assert.equal(guessCity(""), undefined);
  assert.equal(guessCity("Atlantis"), undefined);
});

test("Arabic spelling variants fold together", () => {
  assert.equal(foldText("أسنان"), foldText("اسنان"));
  assert.equal(foldText("عيادة"), foldText("عياده"));
});

test("ranking trusts many good ratings over one perfect one, new clinics sit in between", () => {
  const many = rankScore({ rating: 4.8, ratings: 40 });
  const one = rankScore({ rating: 5, ratings: 1 });
  const none = rankScore({ rating: null, ratings: 0 });
  const bad = rankScore({ rating: 2.5, ratings: 20 });
  assert.ok(many > one);
  assert.ok(one > none);
  assert.ok(none > bad);
});

test("search matches name, area and tagline, every word", () => {
  const c = { name: "عيادة د. سارة للأسنان", area: "المعادي", tagline: "Evening hours" };
  assert.ok(matchesQuery(c, "اسنان المعادى"));
  assert.ok(matchesQuery(c, "evening"));
  assert.ok(!matchesQuery(c, "اسنان الزمالك"));
});

test("directory paths", () => {
  assert.equal(listPath("ar"), "/ar/clinics");
  assert.equal(listPath("en", { specialty: "dental" }), "/en/clinics/dental");
  assert.equal(listPath("de", { city: "cairo" }), "/de/clinics/all/cairo");
  assert.equal(listPath("ru", { specialty: "dental", city: "riyadh" }), "/ru/clinics/dental/riyadh");
  assert.equal(clinicPath("ar", "smile"), "/ar/clinic/smile");
  assert.ok(DIRECTORY_PATH.test("/en/clinics"));
  assert.ok(DIRECTORY_PATH.test("/ar/clinic/smile"));
  assert.ok(!DIRECTORY_PATH.test("/fr/clinics"));
  assert.ok(!DIRECTORY_PATH.test("/en/clinicsx"));
});
