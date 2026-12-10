import { test } from "node:test";
import assert from "node:assert/strict";
import { freeSlots, hhmm, parseHhmm, weekdayOf } from "./slots";

test("slots fit inside hours and skip busy times", () => {
  const s = freeSlots({ hours: [{ start: 600, end: 720 }], busy: [{ start: 630, end: 660 }], duration: 30, step: 15 });
  assert.deepEqual(s.map(hhmm), ["10:00", "11:00", "11:15", "11:30"]);
});

test("split shifts and notBefore", () => {
  const s = freeSlots({ hours: [{ start: 600, end: 660 }, { start: 1080, end: 1140 }], busy: [], duration: 60, notBefore: 700 });
  assert.deepEqual(s.map(hhmm), ["18:00"]);
});

test("time parsing", () => {
  assert.equal(parseHhmm("9:30"), 570);
  assert.equal(parseHhmm("25:00"), null);
  assert.equal(weekdayOf("2026-12-12"), 6);
});
