/**
 * CRM tests. Pure helpers always run; the flow against Postgres runs when DATABASE_URL is set.
 */
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { and, eq } from "drizzle-orm";
import { db, sql } from "../client";
import { newId } from "../ids";
import { member, treatmentPlan, treatmentPlanItem, user, appointment, clinicSettings, crmCampaign, crmLead, crmMessage, crmRecall, crmRecallRule, crmTask, organization, patient, payment, invoice, service } from "../schema";
import {
  RECALL_TEMPLATES,
  autoSendRecalls,
  completeTask,
  plansToFollow,
  saveCrmSettings,
  teamPerformance,
  convertLead,
  createLead,
  ensureCrmDefaults,
  lapseDaysFor,
  leadRoi,
  lostReasonsFor,
  markMessage,
  pendingMessages,
  refreshRecalls,
  renderTemplate,
  segmentPatients,
  sendToSegment,
  setLeadStage,
  syncLeadsWithBookings,
  waNumber,
} from "./index";
import { SPECIALTIES } from "../templates";

describe("crm templates", () => {
  it("fills placeholders and drops unknown ones", () => {
    assert.equal(renderTemplate("Hi {name} at {clinic} {x}", { name: "Sara", clinic: "Ke" }), "Hi Sara at Ke");
  });
  it("builds wa.me numbers for Egypt and KSA", () => {
    assert.equal(waNumber("010 1234 5678", "EG"), "201012345678");
    assert.equal(waNumber("0551234567", "SA"), "966551234567");
    assert.equal(waNumber("+966551234567", "SA"), "966551234567");
  });
  it("has unique rule keys that point at real template services", () => {
    const keys = RECALL_TEMPLATES.map((r) => r.key);
    assert.equal(new Set(keys).size, keys.length);
    for (const r of RECALL_TEMPLATES) {
      const sp = SPECIALTIES.find((s) => s.key === r.specialty)!;
      const hit = sp.services.some(
        (s) => (r.serviceCategory && s.category === r.serviceCategory) || (r.serviceKeyword && s.nameEn.toLowerCase().includes(r.serviceKeyword)),
      );
      assert.ok(hit, `${r.key} matches no ${r.specialty} service`);
    }
  });
  it("adds specialty lost reasons and picks the shortest lapse window", () => {
    assert.ok(lostReasonsFor(["dental"]).includes("fear"));
    assert.equal(lostReasonsFor(["dental"]).at(-1), "other");
    assert.equal(lapseDaysFor(["aesthetics", "dental"]), 120);
  });
});

const enabled = !!process.env.DATABASE_URL;
const orgId = newId("org");

describe("crm flow (integration)", { skip: !enabled }, () => {
  let botox = "";
  let cleaning = "";
  before(async () => {
    await db.insert(organization).values({ id: orgId, name: "CRM clinic", slug: orgId });
    await db.insert(clinicSettings).values({ organizationId: orgId, country: "EG", currency: "EGP", timezone: "Africa/Cairo", specialties: ["aesthetics", "dental"] });
    botox = newId("svc");
    cleaning = newId("svc");
    await db.insert(service).values([
      { id: botox, organizationId: orgId, specialty: "aesthetics", category: "injectables", nameAr: "بوتوكس", nameEn: "Botox", price: "3000" },
      { id: cleaning, organizationId: orgId, specialty: "dental", category: "hygiene", nameAr: "تنظيف", nameEn: "Scaling", price: "500" },
    ]);
  });
  after(async () => {
    await sql`delete from organization where id = ${orgId}`.catch(() => {});
  });

  it("creates a lead from a campaign utm, dedupes by phone, and converts it", async () => {
    const campaignId = newId("cmp");
    await db.insert(crmCampaign).values({ id: campaignId, organizationId: orgId, name: "Botox Dec", channel: "meta_ads", utmCampaign: "botox-dec", spend: "2000" });
    const phone = "+2010" + String(Date.now()).slice(-8);
    const a = await createLead(db, { organizationId: orgId, fullName: "Mona", phone, source: "meta_ads", utm: { utm_campaign: "botox-dec" } });
    assert.equal(a.created, true);
    const b = await createLead(db, { organizationId: orgId, fullName: "Mona A", phone: phone.replace("+20", "+20 "), source: "whatsapp" });
    assert.equal(b.created, false);
    assert.equal(b.id, a.id);
    const [lead] = await db.select().from(crmLead).where(eq(crmLead.id, a.id));
    assert.equal(lead!.campaignId, campaignId);
    const tasks = await db.select().from(crmTask).where(eq(crmTask.leadId, a.id));
    assert.equal(tasks.length, 1);

    await assert.rejects(setLeadStage(db, { organizationId: orgId, leadId: a.id, stage: "lost" }), /reason_required/);
    await setLeadStage(db, { organizationId: orgId, leadId: a.id, stage: "interested" });
    await completeTask(db, { organizationId: orgId, taskId: tasks[0]!.id, outcome: "interested" });
    const { patientId } = await convertLead(db, { organizationId: orgId, leadId: a.id });
    const [p] = await db.select().from(patient).where(eq(patient.id, patientId));
    assert.equal(p!.phone, phone);
    assert.equal(p!.source, "meta_ads");

    // Revenue from the converted patient counts for the campaign.
    const invId = newId("inv");
    await db.insert(invoice).values({ id: invId, organizationId: orgId, number: 1, patientId, total: "3000", paid: "3000", status: "paid" });
    await db.insert(payment).values({ id: newId("pay"), organizationId: orgId, invoiceId: invId, patientId, amount: "3000", method: "cash" });
    const roi = await leadRoi(db, orgId, new Date(Date.now() - 86_400_000));
    const row = roi.find((r) => r.campaignId === campaignId)!;
    assert.equal(row.leads, 1);
    assert.equal(row.converted, 1);
    assert.equal(row.revenue, 3000);
    assert.equal(row.spend, 2000);
  });

  it("marks an open lead as booked when reception books the same phone", async () => {
    const phone = "+2011" + String(Date.now()).slice(-8);
    const { id } = await createLead(db, { organizationId: orgId, fullName: "Hala", phone, source: "website", followUpInMinutes: null });
    const pid = newId("pat");
    await db.insert(patient).values({ id: pid, organizationId: orgId, fullName: "Hala", phone });
    const start = new Date(Date.now() + 86_400_000);
    await db.insert(appointment).values({ id: newId("apt"), organizationId: orgId, patientId: pid, serviceId: botox, startsAt: start, endsAt: new Date(start.getTime() + 1_800_000) });
    await syncLeadsWithBookings(db, orgId);
    const [lead] = await db.select().from(crmLead).where(eq(crmLead.id, id));
    assert.equal(lead!.stage, "booked");
    assert.equal(lead!.patientId, pid);
  });

  it("loads specialty recall rules and creates recalls from completed visits", async () => {
    await ensureCrmDefaults(db, orgId, ["aesthetics", "dental"], "en");
    await ensureCrmDefaults(db, orgId, ["aesthetics", "dental"], "en");
    const rules = await db.select().from(crmRecallRule).where(eq(crmRecallRule.organizationId, orgId));
    assert.equal(rules.length, RECALL_TEMPLATES.filter((t) => t.specialty === "aesthetics" || t.specialty === "dental").length);

    const pid = newId("pat");
    await db.insert(patient).values({ id: pid, organizationId: orgId, fullName: "Nour", phone: "+2012" + String(Date.now()).slice(-8), gender: "female" });
    const old = new Date(Date.now() - 130 * 86_400_000);
    const aptId = newId("apt");
    await db.insert(appointment).values({ id: aptId, organizationId: orgId, patientId: pid, serviceId: botox, startsAt: old, endsAt: new Date(old.getTime() + 1_800_000), status: "completed" });
    await refreshRecalls(db, orgId);
    await refreshRecalls(db, orgId);
    const recalls = await db.select({ r: crmRecall, key: crmRecallRule.key }).from(crmRecall).innerJoin(crmRecallRule, eq(crmRecallRule.id, crmRecall.ruleId)).where(eq(crmRecall.patientId, pid));
    const keys = recalls.map((x) => x.key).sort();
    // The aftercare check-in is skipped: the visit was months ago.
    assert.deepEqual(keys, ["aesthetics.botox"]);
    const botoxRecall = recalls.find((x) => x.key === "aesthetics.botox")!.r;
    assert.equal(botoxRecall.status, "due");
    assert.ok(botoxRecall.dueAt < new Date());

    // Segment: botox patients lapsed 110+ days.
    const seg = await segmentPatients(db, orgId, { serviceKeyword: "botox", lastVisitMinDays: 110, noUpcoming: true });
    assert.deepEqual(seg.map((s) => s.id), [pid]);

    // Booking again closes the recall.
    const next = new Date(Date.now() + 2 * 86_400_000);
    await db.insert(appointment).values({ id: newId("apt"), organizationId: orgId, patientId: pid, serviceId: botox, startsAt: next, endsAt: new Date(next.getTime() + 1_800_000) });
    await refreshRecalls(db, orgId);
    const [after] = await db.select().from(crmRecall).where(eq(crmRecall.id, botoxRecall.id));
    assert.equal(after!.status, "booked");
  });

  it("queues campaign messages once per patient and lets integrations mark them", async () => {
    const campaignId = newId("cmp");
    await db.insert(crmCampaign).values({ id: campaignId, organizationId: orgId, name: "Women", channel: "whatsapp" });
    const first = await sendToSegment(db, { organizationId: orgId, campaignId, filters: { gender: "female" }, message: "Hi {name} from {clinic}", clinicName: "Ke" });
    assert.ok(first.queued >= 1);
    const again = await sendToSegment(db, { organizationId: orgId, campaignId, filters: { gender: "female" }, message: "Hi {name}", clinicName: "Ke" });
    assert.equal(again.queued, 0);
    const queued = await pendingMessages(db, 10, orgId);
    const msg = queued.find((q) => q.campaignId === campaignId)!;
    assert.equal(msg.body, "Hi Nour from Ke");
    await markMessage(db, msg.id, "sent", { providerMessageId: "wamid.1" });
    const [m] = await db.select().from(crmMessage).where(and(eq(crmMessage.id, msg.id), eq(crmMessage.organizationId, orgId)));
    assert.equal(m!.status, "sent");
    assert.ok(m!.sentAt);
  });
});

describe("crm automation (integration)", { skip: !enabled }, () => {
  const org2 = newId("org");
  const users = [newId("usr"), newId("usr"), newId("usr")].sort();
  let svc = "";
  before(async () => {
    await db.insert(organization).values({ id: org2, name: "Auto clinic", slug: org2 });
    await db.insert(clinicSettings).values({ organizationId: org2, country: "EG", currency: "EGP", timezone: "UTC", specialties: ["dental"] });
    await db.insert(user).values(users.map((id, i) => ({ id, name: "U" + i, email: `${id}@x.test` })));
    await db.insert(member).values([
      { id: newId("mem"), organizationId: org2, userId: users[0]!, role: "reception" },
      { id: newId("mem"), organizationId: org2, userId: users[1]!, role: "doctor" },
      { id: newId("mem"), organizationId: org2, userId: users[2]!, role: "reception" },
    ]);
    svc = newId("svc");
    await db.insert(service).values({ id: svc, organizationId: org2, specialty: "dental", category: "hygiene", nameAr: "تنظيف", nameEn: "Scaling", price: "500" });
  });
  after(async () => {
    await sql`delete from organization where id = ${org2}`.catch(() => {});
    await sql`delete from "user" where id in ${sql(users)}`.catch(() => {});
  });

  it("hands unowned leads to reception in turn and logs first response", async () => {
    await saveCrmSettings(db, org2, { leadAssign: "round_robin", assignRoles: "reception" });
    const owners: (string | null)[] = [];
    for (let i = 0; i < 3; i++) {
      const { id } = await createLead(db, { organizationId: org2, fullName: "L" + i, phone: "+2015" + String(Date.now() + i).slice(-8), source: "website" });
      const [l] = await db.select().from(crmLead).where(eq(crmLead.id, id));
      owners.push(l!.ownerUserId);
    }
    assert.deepEqual(owners, [users[0], users[2], users[0]]);
    const team = await teamPerformance(db, org2, new Date(Date.now() - 86_400_000));
    assert.equal(team.find((t) => t.ownerUserId === users[0])!.leads, 2);
  });

  it("sends due recalls on rules with auto-send, once, within the cap", async () => {
    await ensureCrmDefaults(db, org2, ["dental"], "ar");
    await db.update(crmRecallRule).set({ autoSend: true }).where(and(eq(crmRecallRule.organizationId, org2), eq(crmRecallRule.key, "dental.cleaning")));
    await saveCrmSettings(db, org2, { autoFromHour: 0, autoToHour: 24, autoDailyCap: 1 });
    for (let i = 0; i < 2; i++) {
      const pid = newId("pat");
      await db.insert(patient).values({ id: pid, organizationId: org2, fullName: "مريض " + i, phone: "+2016" + String(Date.now() + i).slice(-8) });
      const old = new Date(Date.now() - 185 * 86_400_000);
      await db.insert(appointment).values({ id: newId("apt"), organizationId: org2, patientId: pid, serviceId: svc, startsAt: old, endsAt: new Date(old.getTime() + 1_800_000), status: "completed" });
    }
    const a = await autoSendRecalls(db, { organizationId: org2, clinicName: "Ke", timezone: "UTC" });
    assert.equal(a.queued, 1);
    const b = await autoSendRecalls(db, { organizationId: org2, clinicName: "Ke", timezone: "UTC" });
    assert.equal(b.skipped, "cap");
    await saveCrmSettings(db, org2, { autoDailyCap: 10 });
    const c = await autoSendRecalls(db, { organizationId: org2, clinicName: "Ke", timezone: "UTC" });
    assert.equal(c.queued, 1);
    const d = await autoSendRecalls(db, { organizationId: org2, clinicName: "Ke", timezone: "UTC" });
    assert.equal(d.queued, 0);
    const msgs = await db.select().from(crmMessage).where(eq(crmMessage.organizationId, org2));
    assert.equal(msgs.length, 2);
    assert.ok(msgs.every((m) => m.recallId && m.body.includes("مريض")));
  });

  it("lists unanswered quotes and stalled accepted plans", async () => {
    const pid = newId("pat");
    await db.insert(patient).values({ id: pid, organizationId: org2, fullName: "Plan", phone: "+2017" + String(Date.now()).slice(-8), birthDate: new Date().toISOString().slice(0, 10) });
    const planId = newId("tp");
    const old = new Date(Date.now() - 5 * 86_400_000);
    await db.insert(treatmentPlan).values({ id: planId, organizationId: org2, patientId: pid, title: "Implants", status: "proposed", token: newId("tok"), createdAt: old, updatedAt: old });
    await db.insert(treatmentPlanItem).values({ id: newId("tpi"), organizationId: org2, planId, description: "Implant 36", quantity: 2, unitPrice: "10000" });
    await sql`update treatment_plan set updated_at = ${old.toISOString()} where id = ${planId}`;
    const list = await plansToFollow(db, org2);
    const hit = list.find((p) => p.id === planId)!;
    assert.equal(hit.status, "proposed");
    assert.equal(hit.leftValue, 20000);
    const bday = await segmentPatients(db, org2, { birthdayWithinDays: 0 });
    assert.deepEqual(bday.map((b) => b.id), [pid]);
  });
});

after(async () => {
  if (enabled) await sql.end();
});
