import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db, ensurePrescription, newId, queueMessage, schema } from "@keclinic/db";
import { noShowRxDict } from "@/lib/dict-noshow-rx";
import { reminderSchedule } from "@/lib/rx-schedule";
import { todayIn } from "@/lib/time";
import { env } from "@/lib/env";
import { keChatReady } from "./no-show";
import { ensurePortalToken } from "./portal";

const base = () => env.appUrl.replace(/\/+$/, "");
export const verifyUrl = (code: string) => `${base()}/v/${code}`;

type Clinic = { orgId: string; clinicName: string; timezone: string; locale: string };
const loc = (l: string) => (l === "en" ? "en" : "ar");

export async function prescriptionFor(orgId: string, patientId: string, rxId: string) {
  return ensurePrescription(db, orgId, patientId, rxId);
}

export async function pendingReminders(prescriptionId: string) {
  const [r] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.rxReminder)
    .where(and(eq(schema.rxReminder.prescriptionId, prescriptionId), eq(schema.rxReminder.status, "pending")));
  return r?.n ?? 0;
}

async function patientOf(patientId: string) {
  const [p] = await db.select({ name: schema.patient.fullName, phone: schema.patient.phone }).from(schema.patient).where(eq(schema.patient.id, patientId)).limit(1);
  return p ?? null;
}

/** The WhatsApp text with the patient's portal link to the prescription (the QR is on that page). */
export async function rxMessage(c: Clinic, rx: { patientId: string; rxId: string }) {
  const p = await patientOf(rx.patientId);
  if (!p) return null;
  const token = await ensurePortalToken(rx.patientId);
  const text = noShowRxDict[loc(c.locale)].rx.msgRx(p.name.split(/\s+/)[0]!, c.clinicName, `${base()}/p/${token}/rx/${rx.rxId}`);
  return { text, phone: p.phone };
}

/** Sends the prescription to the patient through KeChat. Returns false when KeChat is not connected or no phone. */
export async function sendRxOnWhatsApp(c: Clinic, rx: { id: string; patientId: string; rxId: string }, userId: string | null) {
  if (!(await keChatReady(c.orgId))) return false;
  const m = await rxMessage(c, rx);
  if (!m?.phone) return false;
  await queueMessage(db, { organizationId: c.orgId, toPhone: m.phone, body: m.text, patientId: rx.patientId, userId });
  await db.update(schema.prescription).set({ sentAt: new Date() }).where(eq(schema.prescription.id, rx.id));
  return true;
}

/** (Re)plans the medicine reminders from today. Returns how many will be sent (0 = nothing to remind about). */
export async function startRxReminders(c: Clinic, rx: typeof schema.prescription.$inferSelect) {
  await stopRxReminders(rx.id);
  const plan = reminderSchedule(rx.items, todayIn(c.timezone), c.timezone);
  if (!plan.length) return 0;
  await db.insert(schema.rxReminder).values(plan.map((p) => ({ id: newId("rxr"), organizationId: rx.organizationId, prescriptionId: rx.id, patientId: rx.patientId, sendAt: p.sendAt, drugs: p.drugs })));
  await db.update(schema.prescription).set({ remindersOn: true }).where(eq(schema.prescription.id, rx.id));
  return plan.length;
}

export async function stopRxReminders(prescriptionId: string) {
  await db.update(schema.rxReminder).set({ status: "cancelled" }).where(and(eq(schema.rxReminder.prescriptionId, prescriptionId), eq(schema.rxReminder.status, "pending")));
  await db.update(schema.prescription).set({ remindersOn: false }).where(eq(schema.prescription.id, prescriptionId));
}

/**
 * Runs every minute: due reminders go to the WhatsApp outbox (sent by KeChat).
 * A reminder more than an hour late (app was down, KeChat disconnected) is dropped, never sent late.
 */
export async function rxReminderTick() {
  const now = new Date();
  const claimed = (await db.execute(sql`
    update rx_reminder set status = 'queued'
    where id in (
      select id from rx_reminder where status = 'pending' and send_at <= ${now.toISOString()}::timestamptz
      order by send_at limit 200 for update skip locked
    ) returning id`)) as unknown as { id: string }[];
  const ids = claimed.map((r) => r.id);
  if (!ids.length) return;
  const rows = await db
    .select({
      r: schema.rxReminder,
      name: schema.patient.fullName,
      phone: schema.patient.phone,
      token: schema.patient.portalToken,
      rxId: schema.prescription.rxId,
      locale: schema.clinicSettings.defaultLocale,
    })
    .from(schema.rxReminder)
    .innerJoin(schema.patient, eq(schema.patient.id, schema.rxReminder.patientId))
    .innerJoin(schema.prescription, eq(schema.prescription.id, schema.rxReminder.prescriptionId))
    .innerJoin(schema.clinicSettings, eq(schema.clinicSettings.organizationId, schema.rxReminder.organizationId))
    .where(inArray(schema.rxReminder.id, ids));
  const ready = new Map<string, boolean>();
  for (const { r, name, phone, token, rxId, locale } of rows) {
    if (!ready.has(r.organizationId)) ready.set(r.organizationId, await keChatReady(r.organizationId));
    if (!ready.get(r.organizationId) || !phone || now.getTime() - r.sendAt.getTime() > 3_600_000) {
      await db.update(schema.rxReminder).set({ status: "cancelled" }).where(eq(schema.rxReminder.id, r.id));
      continue;
    }
    const d = noShowRxDict[loc(locale)].rx;
    const stop = token ? `\n${d.msgReminderStop(`${base()}/p/${token}/rx/${rxId}`)}` : "";
    const messageId = await queueMessage(db, { organizationId: r.organizationId, toPhone: phone, body: d.msgReminder(name.split(/\s+/)[0]!, r.drugs.join("، ")) + stop, patientId: r.patientId });
    await db.update(schema.rxReminder).set({ messageId }).where(eq(schema.rxReminder.id, r.id));
  }
  // Prescriptions whose last reminder went out are no longer "on".
  await db.execute(sql`
    update prescription p set reminders_on = false
    where p.reminders_on and not exists (select 1 from rx_reminder r where r.prescription_id = p.id and r.status = 'pending')`);
}

/** Public check page data: what the pharmacy may see (first name only, no phone, no notes). */
export async function verifyLookup(code: string) {
  if (!/^[a-z0-9]{8,24}$/.test(code)) return null;
  const [row] = await db
    .select({
      rx: schema.prescription,
      patient: schema.patient.fullName,
      birthDate: schema.patient.birthDate,
      clinic: schema.organization.name,
      city: schema.clinicSettings.city,
      timezone: schema.clinicSettings.timezone,
      doctor: schema.user.name,
    })
    .from(schema.prescription)
    .innerJoin(schema.patient, eq(schema.patient.id, schema.prescription.patientId))
    .innerJoin(schema.organization, eq(schema.organization.id, schema.prescription.organizationId))
    .innerJoin(schema.clinicSettings, eq(schema.clinicSettings.organizationId, schema.prescription.organizationId))
    .leftJoin(schema.user, eq(schema.user.id, schema.prescription.issuedByUserId))
    .where(eq(schema.prescription.code, code))
    .limit(1);
  if (!row) return null;
  // A line struck out of the record after issuing voids the whole sheet for the pharmacy.
  const [{ live }] = (await db
    .select({ live: sql<number>`count(*)::int` })
    .from(schema.medicalEntry)
    .where(and(eq(schema.medicalEntry.organizationId, row.rx.organizationId), eq(schema.medicalEntry.kind, "prescription"), sql`${schema.medicalEntry.data}->>'rxId' = ${row.rx.rxId}`, sql`${schema.medicalEntry.voidedAt} is null`))) as [{ live: number }];
  const voided = Boolean(row.rx.voidedAt) || live === 0;
  return { ...row, voided };
}

export async function markDispensed(code: string, by: string) {
  const r = await db
    .update(schema.prescription)
    .set({ dispensedAt: new Date(), dispensedBy: by })
    .where(and(eq(schema.prescription.code, code), sql`${schema.prescription.dispensedAt} is null`, sql`${schema.prescription.voidedAt} is null`))
    .returning({ id: schema.prescription.id, orgId: schema.prescription.organizationId, patientId: schema.prescription.patientId });
  return r[0] ?? null;
}

