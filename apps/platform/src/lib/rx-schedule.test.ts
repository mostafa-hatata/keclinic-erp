import { test } from "node:test";
import assert from "node:assert/strict";
import { dosesPerDay, durationDays, reminderSchedule } from "./rx-schedule";

test("reads how often in Arabic, English and Latin shorthand", () => {
  assert.equal(dosesPerDay("3 مرات يومياً"), 3);
  assert.equal(dosesPerDay("٣ مرات"), 3);
  assert.equal(dosesPerDay("تلات مرات في اليوم"), 3);
  assert.equal(dosesPerDay("مرتين يومياً"), 2);
  assert.equal(dosesPerDay("كل ٨ ساعات"), 3);
  assert.equal(dosesPerDay("every 12 hours"), 2);
  assert.equal(dosesPerDay("q6h"), 4);
  assert.equal(dosesPerDay("BID"), 2);
  assert.equal(dosesPerDay("tds after meals"), 3);
  assert.equal(dosesPerDay("once daily"), 1);
  assert.equal(dosesPerDay("قبل النوم"), 1);
  assert.equal(dosesPerDay("مرة واحدة يومياً"), 1);
  assert.equal(dosesPerDay("عند اللزوم"), null);
  assert.equal(dosesPerDay("PRN"), null);
  assert.equal(dosesPerDay(""), null);
});

test("reads how long", () => {
  assert.equal(durationDays("5 أيام"), 5);
  assert.equal(durationDays("لمدة ٧ ايام"), 7);
  assert.equal(durationDays("أسبوعين"), 14);
  assert.equal(durationDays("اسبوع"), 7);
  assert.equal(durationDays("for 10 days"), 10);
  assert.equal(durationDays("2 weeks"), 14);
  assert.equal(durationDays("3 months"), 30);
  assert.equal(durationDays("يومين"), 2);
  assert.equal(durationDays(undefined), null);
});

test("schedule merges medicines due together and skips past times", () => {
  const now = new Date("2026-12-13T10:00:00Z"); // 12:00 Cairo
  const s = reminderSchedule(
    [
      { drug: "Augmentin", frequency: "مرتين", duration: "3 ايام" },
      { drug: "Panadol", frequency: "عند اللزوم" },
      { drug: "Zyrtec", frequency: "once daily", duration: "2 days" },
    ],
    "2026-12-13",
    "Africa/Cairo",
    now,
  );
  // day 1: 09:00 passed, 21:00 Augmentin; day 2: 09:00 both, 21:00; day 3: 09:00, 21:00
  assert.equal(s.length, 5);
  assert.deepEqual(s[0]!.drugs, ["Augmentin"]);
  assert.equal(s[0]!.sendAt.toISOString(), "2026-12-13T19:00:00.000Z");
  assert.deepEqual(s[1]!.drugs, ["Augmentin", "Zyrtec"]);
});
