import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, dayRange, todayIn, zonedToUtc } from "./time";

test("Riyadh is UTC+3", () => {
  assert.equal(zonedToUtc("2026-12-09T14:30", "Asia/Riyadh").toISOString(), "2026-12-09T11:30:00.000Z");
});

test("Cairo winter is UTC+2", () => {
  assert.equal(zonedToUtc("2026-12-09T09:00", "Africa/Cairo").toISOString(), "2026-12-09T07:00:00.000Z");
});

test("Cairo summer (DST) is UTC+3", () => {
  assert.equal(zonedToUtc("2026-07-01T09:00", "Africa/Cairo").toISOString(), "2026-07-01T06:00:00.000Z");
});

test("day range spans 24h", () => {
  const r = dayRange("2026-12-09", "Africa/Cairo");
  assert.equal(r.end.getTime() - r.start.getTime(), 86_400_000);
});

test("todayIn and addDays", () => {
  assert.equal(todayIn("Asia/Riyadh", new Date("2026-12-09T22:00:00Z")), "2026-12-10");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});
