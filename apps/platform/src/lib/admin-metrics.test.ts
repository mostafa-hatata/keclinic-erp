import { test } from "node:test";
import assert from "node:assert/strict";
import { activityLevel, asAdminLocale, monthlyListPrice, pickText, sumByCurrency, weekStart, weeklyCounts } from "./admin-metrics";

const base = { country: "EG" as const, kind: "clinic" as const, plan: "trial" as const, planType: "fixed" as const, modules: [], aiOn: false, doctors: 1 };

test("fixed plan uses the fixed price", () => {
  assert.deepEqual(monthlyListPrice(base), { plan: 899, ai: 0, marketing: 0, total: 899, currency: "EGP" });
});

test("flex plan adds only the modules that are on", () => {
  const p = monthlyListPrice({ ...base, planType: "flex", modules: ["billing", "crm", "appointments"] });
  assert.equal(p.plan, 299 + 149 + 199);
});

test("AI is per doctor, and solo practices use the freelance price", () => {
  assert.equal(monthlyListPrice({ ...base, country: "SA", aiOn: true, doctors: 3 }).total, 349 + 29 * 3);
  assert.equal(monthlyListPrice({ ...base, kind: "solo", aiOn: true, doctors: 4 }).total, 199 + 149);
});

test("suspended clinics count as zero", () => {
  assert.equal(monthlyListPrice({ ...base, plan: "suspended" }).total, 0);
});

test("marketing add-ons are added at list price under 3 tools, capped at the bundle price", () => {
  assert.equal(monthlyListPrice({ ...base, features: ["mkt_website", "mkt_reviews", "crm"] }).total, 899 + 349 + 99);
  const all = ["mkt_website", "mkt_reviews", "mkt_links", "mkt_forms", "mkt_social", "mkt_occasions", "mkt_winback", "mkt_acquisition", "mkt_retention", "mkt_traffic"];
  assert.equal(monthlyListPrice({ ...base, features: all }).marketing, 699);
  assert.equal(monthlyListPrice({ ...base, country: "SA", features: all }).marketing, 249);
});

test("sums per currency", () => {
  assert.deepEqual(sumByCurrency([{ currency: "EGP", total: 10 }, { currency: "SAR", total: 5 }, { currency: "EGP", total: 1 }]), { EGP: 11, SAR: 5 });
});

test("weeks start on Monday and empty weeks are kept", () => {
  assert.equal(weekStart(new Date("2026-12-11T10:00:00Z")).toISOString(), "2026-12-07T00:00:00.000Z");
  const now = new Date("2026-12-11T10:00:00Z");
  const w = weeklyCounts([new Date("2026-12-08"), new Date("2026-12-10"), new Date("2026-11-30"), new Date("2025-01-01")], 3, now);
  assert.deepEqual(w.map((x) => x.count), [0, 1, 2]);
});

test("activity levels", () => {
  const now = new Date("2026-12-11");
  assert.equal(activityLevel(null, now), "never");
  assert.equal(activityLevel(new Date("2026-12-09"), now), "active");
  assert.equal(activityLevel(new Date("2026-11-20"), now), "quiet");
  assert.equal(activityLevel(new Date("2026-09-01"), now), "dormant");
});

test("locale and text fallback", () => {
  assert.equal(asAdminLocale("de"), "de");
  assert.equal(asAdminLocale("fr"), "ar");
  assert.equal(pickText({ ar: "مرحبا", en: "Hi" }, "ru"), "Hi");
  assert.equal(pickText({ ar: "مرحبا" }, "de"), "مرحبا");
});
