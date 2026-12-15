import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDeskInput, deskInputEmpty, type DeskInputSource } from "./desk-input";

const now = new Date("2026-12-15T08:00:00Z");
const base: DeskInputSource = { birthDate: "1990-06-01", gender: "female", source: "instagram", since: new Date("2026-12-13T10:00:00Z"), alert: null, tags: [], visits: [], packages: [] };

test("a brand-new patient with nothing booked is empty (no AI call, no cost)", () => {
  const i = buildDeskInput(base, { today: "2026-12-15", now });
  assert.equal(deskInputEmpty(i), true);
  assert.equal(i.patient.age, 36);
});

test("splits past and upcoming visits and counts attendance", () => {
  const i = buildDeskInput(
    {
      ...base,
      visits: [
        { startsAt: new Date("2026-12-20T09:00:00Z"), status: "booked", service: "Botox" },
        { startsAt: new Date("2026-12-01T09:00:00Z"), status: "completed", service: "Consult" },
        { startsAt: new Date("2026-11-01T09:00:00Z"), status: "no_show", service: "Consult" },
        { startsAt: new Date("2026-12-22T09:00:00Z"), status: "cancelled", service: "Peel" },
      ],
      money: { currency: "EGP", owes: 500, totalPaid: 1200 },
    },
    { today: "2026-12-15", now },
  );
  assert.equal(deskInputEmpty(i), false);
  assert.deepEqual(i.attendance, { completed: 1, noShows: 1, cancelled: 0 });
  assert.deepEqual(i.upcomingBookings.map((v) => v.service), ["Botox"]);
  assert.deepEqual(i.pastVisits.map((v) => v.date), ["2026-12-01", "2026-11-01"]);
  assert.equal(i.money?.owes, 500);
});

test("never carries identity fields", () => {
  const i = buildDeskInput({ ...base, alert: "x".repeat(500), tags: ["VIP"] }, { today: "2026-12-15", now });
  const json = JSON.stringify(i);
  assert.ok(!/name|phone|email/i.test(Object.keys(i.patient).join(",")));
  assert.equal(i.patient.teamAlert?.length, 200);
  assert.ok(json.includes("VIP"));
});
