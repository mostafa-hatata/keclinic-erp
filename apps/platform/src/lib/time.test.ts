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

import { layoutLanes, minutesInZone, weekStart } from "./time";

test("minutesInZone reads wall-clock minutes", () => {
  assert.equal(minutesInZone(new Date("2026-12-10T08:30:00Z"), "Africa/Cairo"), 10 * 60 + 30);
});

test("weekStart is Saturday for Egypt/KSA", () => {
  assert.equal(weekStart("2026-12-10"), "2026-12-05"); // Thursday -> Saturday before
  assert.equal(weekStart("2026-12-05"), "2026-12-05");
});

test("overlapping visits share the column", () => {
  const r = layoutLanes([{ start: 0, end: 30 }, { start: 10, end: 40 }, { start: 50, end: 60 }]);
  assert.deepEqual(r.map((x) => [x.lane, x.lanes]), [[0, 2], [1, 2], [0, 1]]);
});
