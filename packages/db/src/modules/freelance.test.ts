/**
 * Freelance doctors against a real Postgres (skipped without DATABASE_URL), plus the pure pay rule.
 */
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { eq, inArray } from "drizzle-orm";
import { db, sql } from "../client";
import { newId } from "../ids";
import { appointment, doctorWorkplace, member, organization, patient, staffProfile, user } from "../schema";
import { createClinicWithTemplates } from "../onboarding";
import { busyElsewhere, doctorAgenda, doctorEarnings, doctorWorkspaces, ownPractice, workplaceEarning } from "./index";

describe("workplace pay rule", () => {
  it("percent, per visit and own", () => {
    assert.equal(workplaceEarning({ pay: "percent", sharePercent: 40, perVisitFee: 0 }, 3, 100_000), 40_000);
    assert.equal(workplaceEarning({ pay: "per_visit", sharePercent: 0, perVisitFee: 250 }, 3, 100_000), 75_000);
    assert.equal(workplaceEarning({ pay: "own", sharePercent: 0, perVisitFee: 0 }, 3, 100_000), 100_000);
  });
});

const enabled = !!process.env.DATABASE_URL;
const docId = newId("usr");
const clinicId = newId("org");
let practiceId = "";

describe("freelance doctor (integration)", { skip: !enabled }, () => {
  before(async () => {
    await db.insert(user).values({ id: docId, name: "Dr Free", email: `${docId}@test.local` });
    // a clinic the doctor works at, with a 20% commission
    await db.insert(organization).values({ id: clinicId, name: "Partner clinic", slug: clinicId });
    await sql`insert into clinic_settings (organization_id, country, currency, timezone) values (${clinicId}, 'EG', 'EGP', 'Africa/Cairo')`;
    await db.insert(member).values({ id: newId("mem"), organizationId: clinicId, userId: docId, role: "doctor" });
    await db.insert(staffProfile).values({ organizationId: clinicId, userId: docId, bookable: true, commissionPercent: "20" });
    // their own practice
    practiceId = await createClinicWithTemplates(db, { userId: docId, name: "Dr Free", country: "EG", specialties: ["dermatology"], kind: "solo", phone: "01012345678" });
  });

  after(async () => {
    await db.delete(appointment).where(inArray(appointment.organizationId, [clinicId, practiceId]));
    await db.delete(patient).where(inArray(patient.organizationId, [clinicId, practiceId]));
    await db.delete(organization).where(inArray(organization.id, [clinicId, practiceId]));
    await db.delete(user).where(eq(user.id, docId));
    await sql.end();
  });

  it("opens a solo practice as owner and doctor with the booking link on", async () => {
    const spaces = await doctorWorkspaces(db, docId);
    assert.equal(spaces.length, 2);
    const own = ownPractice(spaces);
    assert.equal(own?.orgId, practiceId);
    assert.equal(own?.onlineBooking, true);
  });

  it("puts visits from every place in one agenda, counts earnings, and blocks double booking", async () => {
    const wpl = newId("wpl");
    await db.insert(doctorWorkplace).values({ id: wpl, organizationId: practiceId, name: "City hospital", pay: "percent", sharePercent: "50" });
    const p1 = newId("pat");
    const p2 = newId("pat");
    await db.insert(patient).values([
      { id: p1, organizationId: clinicId, fullName: "Clinic patient", phone: "0100" + Date.now() },
      { id: p2, organizationId: practiceId, fullName: "Own patient", phone: "0111" + Date.now() },
    ]);
    const at = (h: number) => new Date(Date.UTC(2031, 0, 5, h));
    await db.insert(appointment).values([
      { id: newId("apt"), organizationId: clinicId, patientId: p1, providerUserId: docId, startsAt: at(9), endsAt: at(10), status: "completed" },
      { id: newId("apt"), organizationId: practiceId, patientId: p2, providerUserId: docId, startsAt: at(12), endsAt: at(13), status: "completed", price: "800", workplaceId: wpl },
      { id: newId("apt"), organizationId: practiceId, patientId: p2, providerUserId: docId, startsAt: at(15), endsAt: at(16), status: "completed", price: "500" },
    ]);
    const spaces = await doctorWorkspaces(db, docId);
    const agenda = await doctorAgenda(db, docId, spaces.map((s) => s.orgId), at(0), at(23));
    assert.deepEqual(agenda.map((a) => a.place), ["Partner clinic", "City hospital", "Dr Free"]);

    const earn = await doctorEarnings(db, docId, spaces, at(0), at(23));
    const hospital = earn.find((e) => e.key === wpl)!;
    assert.equal(hospital.earned, 400);
    const own = earn.find((e) => e.kind === "own")!;
    assert.equal(own.earned, 500);
    const clinic = earn.find((e) => e.kind === "clinic")!;
    assert.equal(clinic.visits, 1);
    assert.equal(clinic.rule.value, 20);

    // the partner clinic visit at 9:00 blocks the doctor's own practice at 9:30, not at 10:00
    assert.equal(await busyElsewhere(db, { userId: docId, organizationId: practiceId, startsAt: new Date(at(9).getTime() + 30 * 60_000), endsAt: at(10) }), true);
    assert.equal(await busyElsewhere(db, { userId: docId, organizationId: practiceId, startsAt: at(10), endsAt: at(11) }), false);
  });
});
