import "server-only";
import { and, eq, gt, inArray, isNull, lte, or, sql } from "drizzle-orm";
import { db, newId, schema } from "@keclinic/db";
import { e164 } from "@/lib/integration-sign";
import { followupDue, followupTemplatesFor, renderFollowup } from "@/lib/secretary/followups";
import { zonedToUtc } from "@/lib/time";
import { kechat } from "@/server/integrations/config";
import { conversationFor, sendOut } from "./inbox";
import { clinicFeatures, secretarySettings } from "./usage";

/**
 * Post-visit follow-ups: N days after a completed visit, at 11:00 clinic time, a WhatsApp
 * message by specialty goes out through KeChat. The AI reads the answer (server/secretary/inbox.ts)
 * and flags patients who are not doing well to their doctor.
 */

/** Loads the default rules for the clinic's specialties once (by key). */
export async function ensureFollowupRules(orgId: string) {
  const [s] = await db.select({ specialties: schema.clinicSettings.specialties, locale: schema.clinicSettings.defaultLocale }).from(schema.clinicSettings).where(eq(schema.clinicSettings.organizationId, orgId)).limit(1);
  if (!s) return;
  const tpls = followupTemplatesFor(s.specialties);
  if (!tpls.length) return;
  await db
    .insert(schema.followupRule)
    .values(tpls.map((t) => ({ id: newId("fur"), organizationId: orgId, key: t.key, specialty: t.specialty, afterDays: t.afterDays, message: s.locale === "en" ? t.en : t.ar })))
    .onConflictDoNothing();
}

/** Clinics where follow-ups run: add-on on, follow-ups switched on, a live KeChat number. */
async function followupClinics() {
  if (!kechat.live) return [];
  const conns = await db
    .select({ orgId: schema.integrationConnection.organizationId, connectionId: schema.integrationConnection.id, tz: schema.clinicSettings.timezone, country: schema.clinicSettings.country, name: schema.organization.name })
    .from(schema.integrationConnection)
    .innerJoin(schema.clinicSettings, eq(schema.clinicSettings.organizationId, schema.integrationConnection.organizationId))
    .innerJoin(schema.organization, eq(schema.organization.id, schema.integrationConnection.organizationId))
    .where(and(eq(schema.integrationConnection.provider, "kechat"), eq(schema.integrationConnection.status, "active")));
  const out: typeof conns = [];
  const seen = new Set<string>();
  for (const c of conns) {
    if (seen.has(c.orgId)) continue;
    seen.add(c.orgId);
    const [f, s] = await Promise.all([clinicFeatures(c.orgId), secretarySettings(c.orgId)]);
    if (f.has("ai_secretary") && s.followUps) out.push(c);
  }
  return out;
}

const localDate = (at: Date, timeZone: string) => new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(at);

/** Plans follow-ups for visits completed in the last 14 days that don't have one yet. */
export async function planFollowups(orgId: string, timeZone: string) {
  await ensureFollowupRules(orgId);
  const rules = await db.select().from(schema.followupRule).where(and(eq(schema.followupRule.organizationId, orgId), eq(schema.followupRule.active, true)));
  if (!rules.length) return 0;
  const visits = await db
    .select({ id: schema.appointment.id, patientId: schema.appointment.patientId, doctor: schema.appointment.providerUserId, startsAt: schema.appointment.startsAt, specialty: schema.service.specialty })
    .from(schema.appointment)
    .leftJoin(schema.service, eq(schema.service.id, schema.appointment.serviceId))
    .where(and(eq(schema.appointment.organizationId, orgId), eq(schema.appointment.status, "completed"), gt(schema.appointment.startsAt, new Date(Date.now() - 14 * 86_400_000))))
    .limit(500);
  let n = 0;
  for (const v of visits) {
    // the most specific rules win: the visit's specialty, else the "every visit" rules
    const own = rules.filter((r) => r.specialty && r.specialty === v.specialty);
    const use = own.length ? own : rules.filter((r) => !r.specialty);
    for (const r of use) {
      const due = followupDue(localDate(v.startsAt, timeZone), r.afterDays);
      const dueAt = zonedToUtc(`${due.date}T${due.time}`, timeZone);
      const stale = dueAt.getTime() < Date.now() - 86_400_000;
      const res = await db
        .insert(schema.followupSend)
        .values({ id: newId("fus"), organizationId: orgId, ruleId: r.id, appointmentId: v.id, patientId: v.patientId, doctorUserId: v.doctor, dueAt, status: stale ? "skipped" : "scheduled" })
        .onConflictDoNothing()
        .returning({ id: schema.followupSend.id });
      n += res.length;
    }
  }
  return n;
}

/** Sends the follow-ups that are due, one clinic at a time. */
export async function sendDueFollowups(c: { orgId: string; connectionId: string; country: "EG" | "SA"; name: string }) {
  const due = await db
    .select({ f: schema.followupSend, rule: schema.followupRule.message, phone: schema.patient.phone, name: schema.patient.fullName, aptStatus: schema.appointment.status, serviceAr: schema.service.nameAr, doctor: schema.user.name })
    .from(schema.followupSend)
    .innerJoin(schema.followupRule, eq(schema.followupRule.id, schema.followupSend.ruleId))
    .innerJoin(schema.patient, eq(schema.patient.id, schema.followupSend.patientId))
    .innerJoin(schema.appointment, eq(schema.appointment.id, schema.followupSend.appointmentId))
    .leftJoin(schema.service, eq(schema.service.id, schema.appointment.serviceId))
    .leftJoin(schema.user, eq(schema.user.id, schema.followupSend.doctorUserId))
    .where(and(eq(schema.followupSend.organizationId, c.orgId), eq(schema.followupSend.status, "scheduled"), lte(schema.followupSend.dueAt, new Date())))
    .limit(30);
  for (const d of due) {
    // claim the row first so a second instance skips it
    const [mine] = await db
      .update(schema.followupSend)
      .set({ status: "sending" })
      .where(and(eq(schema.followupSend.id, d.f.id), eq(schema.followupSend.status, "scheduled")))
      .returning({ id: schema.followupSend.id });
    if (!mine) continue;
    if (!d.phone || d.aptStatus !== "completed" || d.f.dueAt.getTime() < Date.now() - 86_400_000) {
      await db.update(schema.followupSend).set({ status: "skipped" }).where(eq(schema.followupSend.id, d.f.id));
      continue;
    }
    const body = renderFollowup(d.rule, { name: d.name, clinic: c.name, service: d.serviceAr, doctor: d.doctor });
    const conv = await conversationFor(c.orgId, e164(d.phone, c.country), c.connectionId, null);
    await sendOut(conv, body, "followup");
    await db.update(schema.followupSend).set({ status: "sent", sentAt: new Date(), body }).where(eq(schema.followupSend.id, d.f.id));
  }
}

/** True when this clinic's follow-ups come from us (so KeChat's own follow-up stays off). */
export async function aiFollowUpsOn(orgId: string) {
  const [f, s] = await Promise.all([clinicFeatures(orgId), secretarySettings(orgId)]);
  return f.has("ai_secretary") && s.followUps;
}

let lastPlan = 0;

/** Called by the integrations worker every minute; planning runs every 10 minutes. */
export async function followupsTick() {
  const clinics = await followupClinics();
  const plan = Date.now() - lastPlan > 10 * 60_000;
  if (plan) lastPlan = Date.now();
  for (const c of clinics) {
    try {
      if (plan) await planFollowups(c.orgId, c.tz);
      await sendDueFollowups(c);
    } catch (e) {
      console.error("[followups]", c.orgId, e);
    }
  }
}

/** Flagged answers the doctor hasn't looked at (for the dashboard badge). */
export async function flaggedCount(orgId: string, doctorUserId?: string) {
  const [r] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.followupSend)
    .where(
      and(
        eq(schema.followupSend.organizationId, orgId),
        inArray(schema.followupSend.replyFlag, ["concern", "urgent"]),
        isNull(schema.followupSend.reviewedAt),
        doctorUserId ? or(eq(schema.followupSend.doctorUserId, doctorUserId), isNull(schema.followupSend.doctorUserId)) : undefined,
      ),
    );
  return r?.n ?? 0;
}

