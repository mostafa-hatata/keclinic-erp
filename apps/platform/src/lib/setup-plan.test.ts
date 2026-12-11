import { test } from "node:test";
import assert from "node:assert/strict";
import { planSetup } from "./setup-plan";

test("a solo dentist gets one chair and their own calendar", () => {
  const p = planSetup({ kind: "clinic", specialties: ["dental"], team: "solo", preset: "evening", locale: "en" });
  assert.equal(p.ownerIsDoctor, true);
  assert.deepEqual(p.resources, [{ kind: "room", name: "Chair 1" }]);
  assert.equal(p.ownerHours.length, 6);
  assert.deepEqual(p.ownerHours[0], { weekday: 6, startMinute: 960, endMinute: 1380 });
  assert.equal(p.hours.fri, undefined);
  assert.deepEqual(p.hours.sat, { open: "16:00", close: "23:00" });
});

test("a mid-size aesthetics clinic gets rooms and two lasers, owner not on the calendar", () => {
  const p = planSetup({ kind: "clinic", specialties: ["aesthetics", "dermatology"], team: "medium", preset: "allday", locale: "ar" });
  assert.equal(p.ownerIsDoctor, false);
  assert.equal(p.rooms, 4);
  assert.equal(p.devices, 2);
  assert.equal(p.resources[0]!.name, "غرفة 1");
  assert.equal(p.ownerHours.length, 0);
});

test("a freelance doctor gets no rooms or devices", () => {
  const p = planSetup({ kind: "solo", specialties: ["aesthetics"], preset: "morning", locale: "en" });
  assert.equal(p.ownerIsDoctor, true);
  assert.equal(p.resources.length, 0);
  assert.equal(p.ownerHours[0]!.startMinute, 540);
});
