import { test } from "node:test";
import assert from "node:assert/strict";
import { clinicBaseRate, noShowRisk, standbyMatches } from "./no-show";

const base = { baseRate: 0.12, completed: 0, noShows: 0, lateCancels: 0, leadDays: 2, source: "dashboard", confirmed: false, hour: 12 };

test("clinic base rate leans on the market average until there is history", () => {
  assert.ok(Math.abs(clinicBaseRate(0, 0) - 0.12) < 1e-9);
  assert.ok(Math.abs(clinicBaseRate(900, 100) - 0.1) < 0.005);
});

test("a reliable regular who confirmed is low risk", () => {
  const r = noShowRisk({ ...base, completed: 8, confirmed: true });
  assert.equal(r.level, "low");
  assert.ok(r.score < 10);
  assert.ok(r.reasons.includes("reliable"));
});

test("repeat no-shows booked online weeks ahead are high risk, with reasons", () => {
  const r = noShowRisk({ ...base, completed: 1, noShows: 2, leadDays: 20, source: "online" });
  assert.equal(r.level, "high");
  assert.deepEqual(r.reasons.slice(0, 2), ["history", "long_lead"]);
});

test("a new patient is riskier than the clinic average, a confirmed one less", () => {
  const nu = noShowRisk(base);
  assert.ok(nu.score > 12 && nu.reasons.includes("first_visit"));
  assert.ok(noShowRisk({ ...base, confirmed: true }).score < nu.score);
});

test("one miss out of one is not 100%", () => {
  const r = noShowRisk({ ...base, noShows: 1 });
  assert.ok(r.score < 70 && r.score >= 25 && r.level !== "low", String(r.score));
});

test("waitlist standby matches the slot", () => {
  const e = [
    { patientId: "a", serviceId: null, providerUserId: null, fromDate: "2026-12-01", toDate: null, timeOfDay: "any" },
    { patientId: "b", serviceId: "s2", providerUserId: null, fromDate: "2026-12-01", toDate: null, timeOfDay: "any" },
    { patientId: "c", serviceId: null, providerUserId: null, fromDate: "2026-12-01", toDate: null, timeOfDay: "evening" },
    { patientId: "x", serviceId: null, providerUserId: null, fromDate: "2026-12-01", toDate: null, timeOfDay: "any" },
  ];
  const m = standbyMatches(e, { patientId: "x", serviceId: "s1", providerUserId: "d", day: "2026-12-14", minutes: 10 * 60 });
  assert.deepEqual(m.map((x) => x.patientId), ["a"]);
});
