/**
 * Cases for moving bookings between doctors, case sheets, lab flags and cancellation history.
 */
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { eq } from "drizzle-orm";
import { db, sql } from "../client";
import { newId } from "../ids";
import { CASE_SHEET_TEMPLATES, LAB_TESTS, templateForService } from "../clinical-templates";
import { appointment, member, organization, patient, user } from "../schema";
import { doctorTimeOff } from "../schema-care";
import { appointmentReassign } from "../schema-workflow";
import {
  cancellationStats,
  cleanCaseValues,
  compareCaseValues,
  decideReassign,
  labFlag,
  labTrend,
  movableBookings,
  rangeFor,
  rankTargets,
  repeatCancellers,
  requestReassign,
} from "./index";

const botox = CASE_SHEET_TEMPLATES.find((t) => t.key === "botox")!;
const laser = CASE_SHEET_TEMPLATES.find((t) => t.key === "laser_hair")!;

describe("built-in case sheets and lab catalog", () => {
  it("every template has unique field keys and labels in both languages", () => {
    const names = new Set<string>();
    for (const t of CASE_SHEET_TEMPLATES) {
      assert.ok(!names.has(t.key), `duplicate template ${t.key}`);
      names.add(t.key);
      const keys = t.sections.flatMap((s) => s.fields.map((f) => f.key));
      assert.equal(new Set(keys).size, keys.length, `duplicate field in ${t.key}`);
      for (const s of t.sections) for (const f of s.fields) assert.ok(f.label.ar && f.label.en, `${t.key}.${f.key} label`);
    }
  });

  it("covers every specialty a clinic can pick", () => {
    const specs = new Set(CASE_SHEET_TEMPLATES.map((t) => t.specialty));
    for (const s of ["general", "aesthetics", "dermatology", "dental", "obgyn", "pediatrics", "physiotherapy", "ophthalmology", "nutrition", "psychology"]) assert.ok(specs.has(s as never), s);
  });

  it("opens the right sheet from the service name, in Arabic or English", () => {
    assert.equal(templateForService("حقن بوتوكس جبهة"), "botox");
    assert.equal(templateForService("Dysport full face"), "botox");
    assert.equal(templateForService("Ascorbic booster"), "skin_booster");
    assert.equal(templateForService("ليزر إزالة شعر"), "laser_hair");
    assert.equal(templateForService("Something new"), null);
  });

  it("lab catalog: unique codes, numeric ranges in order", () => {
    const codes = LAB_TESTS.map((t) => t.code);
    assert.equal(new Set(codes).size, codes.length);
    for (const t of LAB_TESTS) if (t.low !== undefined && t.high !== undefined) assert.ok(t.low <= t.high, t.code);
  });
});

describe("case sheet values", () => {
  it("sums Botox units per area for the stock deduction and keeps numbers as numbers", () => {
    const r = cleanCaseValues(botox.sections, { consent: "on", areas: { Forehead: "12", Glabella: 20, Bogus: 50 }, dilution: "2.5", brand: "Botox (Allergan)" });
    assert.deepEqual(r.errors, []);
    assert.equal(r.productUnits, 32);
    assert.deepEqual(r.values.areas, { Forehead: 12, Glabella: 20 });
    assert.equal(r.values.dilution, 2.5);
    assert.equal(r.values.consent, true);
  });

  it("reports missing required fields (no consent, no units)", () => {
    const r = cleanCaseValues(botox.sections, {});
    assert.deepEqual(r.errors.map((e) => e.key).sort(), ["areas", "consent"]);
  });

  it("refuses an option that is not on the list and text in a number field", () => {
    const r = cleanCaseValues(botox.sections, { consent: true, areas: { Forehead: 10 }, brand: "Fake brand", dilution: "abc" });
    assert.deepEqual(r.errors.map((e) => e.problem).sort(), ["not_a_number", "unknown_option"]);
  });

  it("warns (but saves) a laser fluence outside the usual range", () => {
    const r = cleanCaseValues(laser.sections, { fluence: "75", laserType: "Diode" });
    assert.equal(r.values.fluence, 75);
    assert.deepEqual(r.warnings, [{ key: "fluence", problem: "out_of_range" }]);
  });

  it("accepts Arabic option labels and decimal commas", () => {
    const r = cleanCaseValues(laser.sections, { laserType: "دايود", fluence: "18,5" });
    assert.equal(r.values.laserType, "دايود");
    assert.equal(r.values.fluence, 18.5);
  });

  it("compares two laser sessions field by field", () => {
    const diff = compareCaseValues(laser.sections, { fluence: 17, shots: 1650, laserType: "Alexandrite" }, { fluence: 19, shots: 1650, laserType: "Alexandrite", session: 4 });
    assert.deepEqual(diff, [
      { key: "fluence", before: 17, after: 19 },
      { key: "session", before: null, after: 4 },
    ]);
  });
});

describe("lab results", () => {
  it("flags low, high, normal and critical", () => {
    assert.equal(labFlag({ value: 9, refLow: 12, refHigh: 15.5 }), "low");
    assert.equal(labFlag({ value: 13, refLow: 12, refHigh: 15.5 }), "normal");
    assert.equal(labFlag({ value: 450, refLow: 70, refHigh: 100 }, { high: 400 }), "critical_high");
    assert.equal(labFlag({ value: 40, refLow: 70, refHigh: 100 }, { low: 50 }), "critical_low");
    assert.equal(labFlag({ value: 160, refLow: null, refHigh: 150 }), "high");
  });

  it("text results: Negative is normal, Positive is abnormal, no range means no flag", () => {
    assert.equal(labFlag({ valueText: "negative", refText: "Negative" }), "normal");
    assert.equal(labFlag({ valueText: "Positive", refText: "Negative" }), "abnormal");
    assert.equal(labFlag({ value: 5 }), null);
  });

  it("uses the women's or men's range when the test has one", () => {
    const ferritin = LAB_TESTS.find((t) => t.code === "FERR")!;
    const t = { refLow: ferritin.low ?? null, refHigh: ferritin.high ?? null, refBySex: ferritin.bySex };
    assert.deepEqual(rangeFor(t, "female"), [15, 150]);
    assert.deepEqual(rangeFor(t, "male"), [30, 400]);
    assert.deepEqual(rangeFor(t, null), [15, 400]);
    // a ferritin of 20 is fine for a woman, low for a man
    const [ml, mh] = rangeFor(t, "male");
    assert.equal(labFlag({ value: 20, refLow: ml, refHigh: mh }), "low");
  });

  it("shows the direction over time", () => {
    assert.equal(labTrend([12, 18, 26]), "up");
    assert.equal(labTrend([40, 39]), "flat");
    assert.equal(labTrend([150, 90]), "down");
    assert.equal(labTrend([5]), null);
  });
});

describe("cancellations per patient", () => {
  const at = (h: number) => new Date(Date.UTC(2026, 11, 20, 10) + h * 3_600_000);
  const visit = (status: string, cancelHoursBefore = 48, reason: string | null = "busy") => ({ status, startsAt: at(0), changedAt: at(-cancelHoursBefore), reason });

  it("one cancellation is fine", () => {
    const s = cancellationStats([visit("cancelled"), visit("completed"), visit("completed")]);
    assert.deepEqual([s.cancelled, s.late, s.level, s.missRate], [1, 0, "ok", 33]);
  });

  it("two cancellations means watch, with the most common reason", () => {
    const s = cancellationStats([visit("cancelled", 48, "travel"), visit("cancelled", 72, "travel"), visit("completed")]);
    assert.equal(s.level, "watch");
    assert.equal(s.topReason, "travel");
  });

  it("two late cancellations (less than 24 h before) is a repeat canceller", () => {
    const s = cancellationStats([visit("cancelled", 3), visit("cancelled", 1), visit("completed"), visit("completed")]);
    assert.deepEqual([s.late, s.level], [2, "repeat"]);
  });

  it("no-shows count with cancellations", () => {
    const s = cancellationStats([visit("cancelled"), visit("no_show"), visit("no_show")]);
    assert.deepEqual([s.noShows, s.level, s.missRate], [2, "repeat", 100]);
  });

  it("booked future visits don't change the rate", () => {
    assert.equal(cancellationStats([visit("booked"), visit("completed")]).missRate, 0);
  });
});

describe("ranking doctors to take a booking", () => {
  it("free first, then those who do the service, then the least busy; never someone on leave", () => {
    const r = rankTargets([
      { userId: "a", name: "A", busy: true, onLeave: false, doesService: true, loadThatDay: 1 },
      { userId: "b", name: "B", busy: false, onLeave: false, doesService: false, loadThatDay: 0 },
      { userId: "c", name: "C", busy: false, onLeave: false, doesService: true, loadThatDay: 5 },
      { userId: "d", name: "D", busy: false, onLeave: false, doesService: true, loadThatDay: 2 },
      { userId: "e", name: "E", busy: false, onLeave: true, doesService: true, loadThatDay: 0 },
    ]);
    assert.deepEqual(r.map((x) => x.userId), ["d", "c", "b", "a"]);
  });
});

const enabled = !!process.env.DATABASE_URL;

describe("moving bookings to another doctor (integration)", { skip: !enabled }, () => {
  const orgId = newId("org");
  const drA = newId("usr");
  const drB = newId("usr");
  const drC = newId("usr");
  const pat = newId("pat");
  const day = new Date(Date.now() + 3 * 864e5);
  day.setUTCHours(9, 0, 0, 0);
  const slot = (h: number) => ({ startsAt: new Date(day.getTime() + h * 3_600_000), endsAt: new Date(day.getTime() + h * 3_600_000 + 1_800_000) });
  const ids: string[] = [];

  before(async () => {
    await db.insert(organization).values({ id: orgId, name: "Move clinic", slug: orgId });
    await db.insert(user).values([drA, drB, drC].map((id, i) => ({ id, name: `Dr ${"ABC"[i]}`, email: `${id}@t.test` })));
    await db.insert(member).values([drA, drB, drC].map((u) => ({ id: newId("mem"), organizationId: orgId, userId: u, role: "doctor", createdAt: new Date() })));
    await db.insert(patient).values({ id: pat, organizationId: orgId, fullName: "Nour", phone: "015" + Date.now() });
    for (const h of [0, 1, 2]) {
      const id = newId("apt");
      ids.push(id);
      await db.insert(appointment).values({ id, organizationId: orgId, patientId: pat, providerUserId: drA, ...slot(h) });
    }
    // Dr B is already busy at the second slot
    await db.insert(appointment).values({ id: newId("apt"), organizationId: orgId, patientId: pat, providerUserId: drB, ...slot(1) });
  });

  after(async () => {
    await sql`delete from organization where id = ${orgId}`.catch(() => {});
    await sql`delete from "user" where id in (${drA}, ${drB}, ${drC})`.catch(() => {});
    await sql.end();
  });

  it("lists the doctor's upcoming bookings that can move", async () => {
    const rows = await movableBookings(db, orgId, drA, new Date(), new Date(Date.now() + 30 * 864e5));
    assert.equal(rows.length, 3);
  });

  it("asks to move all of Dr A's bookings to Dr B; nothing moves before approval", async () => {
    const r = await requestReassign(db, { organizationId: orgId, appointmentIds: ids, toUserId: drB, reason: "doctor_left", userId: drA });
    assert.equal(r.created.length, 3);
    const [a] = await db.select().from(appointment).where(eq(appointment.id, ids[0]!));
    assert.equal(a!.providerUserId, drA);
  });

  it("does not ask twice for the same booking", async () => {
    const r = await requestReassign(db, { organizationId: orgId, appointmentIds: [ids[0]!], toUserId: drB, reason: "doctor_left", userId: drA });
    assert.deepEqual(r.skipped, [{ appointmentId: ids[0], why: "already_requested" }]);
  });

  it("reception approves: the booking moves and is logged", async () => {
    const [req] = await db.select().from(appointmentReassign).where(eq(appointmentReassign.appointmentId, ids[0]!));
    const r = await decideReassign(db, { organizationId: orgId, requestId: req!.id, approve: true, userId: null });
    assert.equal(r.status, "approved");
    const [a] = await db.select().from(appointment).where(eq(appointment.id, ids[0]!));
    assert.equal(a!.providerUserId, drB);
    const log = await sql`select action from audit_log where entity_id = ${ids[0]!}`;
    assert.equal(log[0]!.action, "appointment.reassigned");
  });

  it("approval is refused when the new doctor is busy at that time", async () => {
    const [req] = await db.select().from(appointmentReassign).where(eq(appointmentReassign.appointmentId, ids[1]!));
    await assert.rejects(decideReassign(db, { organizationId: orgId, requestId: req!.id, approve: true, userId: null }), /doctor_busy/);
    const r = await decideReassign(db, { organizationId: orgId, requestId: req!.id, approve: false, userId: null, note: "busy, call the patient" });
    assert.equal(r.status, "rejected");
    await assert.rejects(decideReassign(db, { organizationId: orgId, requestId: req!.id, approve: true, userId: null }), /already_decided/);
  });

  it("approval is refused when the new doctor is on leave that day", async () => {
    const d = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(day);
    await db.insert(doctorTimeOff).values({ id: newId("off"), organizationId: orgId, userId: drC, startsOn: d, endsOn: d, reason: "sick" });
    const [req] = await db.select().from(appointmentReassign).where(eq(appointmentReassign.appointmentId, ids[2]!));
    await decideReassign(db, { organizationId: orgId, requestId: req!.id, approve: false, userId: null });
    const again = await requestReassign(db, { organizationId: orgId, appointmentIds: [ids[2]!], toUserId: drC, reason: "sick", userId: null });
    await assert.rejects(decideReassign(db, { organizationId: orgId, requestId: again.created[0]!, approve: true, userId: null }), /doctor_on_leave/);
  });

  it("skips bookings already moved to that doctor, cancelled or done, and unknown doctors", async () => {
    const r = await requestReassign(db, { organizationId: orgId, appointmentIds: [ids[0]!], toUserId: drB, reason: "other", userId: null });
    assert.deepEqual(r.skipped, [{ appointmentId: ids[0], why: "same_doctor" }]);
    await db.update(appointment).set({ status: "cancelled", statusReason: "x" }).where(eq(appointment.id, ids[1]!));
    const r2 = await requestReassign(db, { organizationId: orgId, appointmentIds: [ids[1]!], toUserId: drC, reason: "other", userId: null });
    assert.deepEqual(r2.skipped, [{ appointmentId: ids[1], why: "not_movable" }]);
    await assert.rejects(requestReassign(db, { organizationId: orgId, appointmentIds: [ids[1]!], toUserId: "usr_nobody", reason: "other", userId: null }), /doctor_not_found/);
  });

  it("finds patients who cancelled more than once", async () => {
    await db.insert(appointment).values({ id: newId("apt"), organizationId: orgId, patientId: pat, providerUserId: drA, status: "cancelled", statusReason: "travel", ...slot(5) });
    const rows = await repeatCancellers(db, orgId, new Date(), new Date(Date.now() + 30 * 864e5));
    assert.equal(rows.length, 1);
    assert.equal(rows[0]!.cancelled, 2);
  });
});
