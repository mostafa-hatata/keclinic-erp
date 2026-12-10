import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildBrief, type BriefEntry } from "./brief";
import { chartModes, recallDays, splitList } from "./chart";

const e = (over: Partial<BriefEntry>): BriefEntry => ({
  id: Math.random().toString(36),
  specialty: "general",
  kind: "note",
  title: "x",
  notes: null,
  data: {},
  occurredAt: new Date("2026-06-01T10:00:00Z"),
  nextDueOn: null,
  ...over,
});

describe("chart helpers", () => {
  it("maps clinic specialties to chart modes, general always last", () => {
    assert.deepEqual(chartModes(["dermatology", "aesthetics", "pediatrics"]), ["aesthetics", "general"]);
    assert.deepEqual(chartModes(["dental"]), ["dental", "general"]);
    assert.deepEqual(chartModes([]), ["general"]);
  });
  it("suggests recall intervals in Arabic and English", () => {
    assert.equal(recallDays("Botox forehead"), 120);
    assert.equal(recallDays("فيلر شفايف"), 270);
    assert.equal(recallDays("Consultation"), null);
  });
  it("splits lists on Arabic and Latin commas", () => {
    assert.deepEqual(splitList("Penicillin، Latex,  penicillin\nNuts"), ["Penicillin", "Latex", "penicillin", "Nuts"]);
  });
});

describe("buildBrief", () => {
  it("groups aesthetic sessions and keeps the last detail and due date", () => {
    const b = buildBrief(
      [
        e({ kind: "aesthetic", title: "Botox", data: { units: 20, areas: ["forehead"] }, occurredAt: new Date("2026-02-01T10:00:00Z"), nextDueOn: "2026-06-01" }),
        e({ kind: "aesthetic", title: "botox", data: { units: 30, areas: ["forehead", "glabella"] }, occurredAt: new Date("2026-08-01T10:00:00Z"), nextDueOn: "2026-12-01" }),
      ],
      [],
      "2026-12-10",
      ["aesthetics", "general"],
    );
    assert.equal(b.treatments.length, 1);
    assert.equal(b.treatments[0]!.count, 2);
    assert.equal(b.treatments[0]!.last.units, 30);
    assert.deepEqual(b.due, [{ title: "botox", on: "2026-12-01", overdue: true }]);
    assert.equal(b.isReturning, true);
  });

  it("keeps planned tooth work open until it is done", () => {
    const b = buildBrief(
      [
        e({ kind: "tooth", title: "RCT", data: { teeth: [16, 99], condition: "rct", status: "planned" }, occurredAt: new Date("2026-01-01T10:00:00Z") }),
        e({ kind: "tooth", title: "Filling", data: { teeth: [24], condition: "filling", status: "planned" }, occurredAt: new Date("2026-01-01T10:00:00Z") }),
        e({ kind: "tooth", title: "Filling", data: { teeth: [24], condition: "filling", status: "done" }, occurredAt: new Date("2026-02-01T10:00:00Z") }),
      ],
      [],
      "2026-12-10",
      ["dental", "general"],
    );
    assert.deepEqual(b.openPlan.map((t) => t.tooth), [16]);
    assert.equal(b.teeth.has(99), false);
    assert.equal(b.teeth.get(24)!.length, 2);
  });

  it("picks the latest day as last visit and merges visit services with entries", () => {
    const b = buildBrief(
      [e({ kind: "diagnosis", title: "Hypertension", occurredAt: new Date("2026-03-05T09:00:00Z") }), e({ kind: "vitals", title: "Vitals", data: { bp: "140/90" }, occurredAt: new Date("2026-03-05T09:05:00Z") })],
      [
        { startsAt: new Date("2026-03-05T08:30:00Z"), status: "completed", service: "Consultation" },
        { startsAt: new Date("2026-04-05T08:30:00Z"), status: "no_show", service: "Follow-up" },
      ],
      "2026-12-10",
      ["general"],
    );
    assert.deepEqual(b.lastVisit?.items, ["Consultation", "Hypertension"]);
    assert.equal(b.vitals?.latest.bp, "140/90");
    assert.deepEqual(b.diagnoses, ["Hypertension"]);
  });

  it("is empty for a new patient", () => {
    const b = buildBrief([], [], "2026-12-10", ["general"]);
    assert.equal(b.isReturning, false);
    assert.equal(b.lastVisit, null);
  });
});

describe("AI input", async () => {
  const { buildAiInput, ageOn, stableJson } = await import("./ai-input");
  it("never carries identifying fields and uses age instead of birth date", () => {
    const input = buildAiInput(
      {
        birthDate: "1990-12-11",
        gender: "female",
        profile: { allergies: ["Penicillin"], conditions: [], medications: [], bloodType: null, skinType: "III", notes: null },
        entries: [e({ kind: "aesthetic", title: "Botox", data: { units: 20 } })],
        visits: [],
      },
      { today: "2026-12-10", modes: ["aesthetics", "general"] },
    );
    const json = JSON.stringify(input);
    assert.equal(input.patient.age, 35);
    assert.ok(!json.includes("1990"));
    assert.ok(!/phone|fullName|email/i.test(json));
    assert.equal(input.history[0]!.title, "Botox");
  });
  it("computes age around the birthday", () => {
    assert.equal(ageOn("2000-06-15", "2026-06-14"), 25);
    assert.equal(ageOn("2000-06-15", "2026-06-15"), 26);
    assert.equal(ageOn(null, "2026-06-15"), undefined);
  });
  it("hashes the same content the same way whatever the key order", () => {
    assert.equal(stableJson({ b: 1, a: [1, { d: 2, c: undefined }] }), stableJson({ a: [1, { d: 2 }], b: 1 }));
  });
});
