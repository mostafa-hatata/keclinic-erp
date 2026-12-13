import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@keclinic/db";
import type { MapInput } from "@/lib/kepixel-map";
import { appointmentJson } from "./booking-api";
import { linkJson } from "@/server/payments/links";

/** What partners receive for an outbox event, read fresh from the database at send time. */

export async function invoiceJson(orgId: string, id: string) {
  const [r] = await db
    .select({ i: schema.invoice, p: schema.patient, s: schema.clinicSettings })
    .from(schema.invoice)
    .innerJoin(schema.patient, eq(schema.patient.id, schema.invoice.patientId))
    .innerJoin(schema.clinicSettings, eq(schema.clinicSettings.organizationId, schema.invoice.organizationId))
    .where(and(eq(schema.invoice.id, id), eq(schema.invoice.organizationId, orgId)))
    .limit(1);
  if (!r) return null;
  return {
    id: r.i.id,
    number: r.i.number,
    status: r.i.status,
    total: Number(r.i.total),
    paid: Number(r.i.paid),
    currency: r.s.currency,
    appointment_id: r.i.appointmentId,
    patient: { id: r.p.id, name: r.p.fullName, phone: r.p.phone },
    issued_at: r.i.issuedAt.toISOString(),
    paid_at: r.i.updatedAt.toISOString(),
  };
}

export async function leadJson(orgId: string, id: string) {
  const [l] = await db.select().from(schema.crmLead).where(and(eq(schema.crmLead.id, id), eq(schema.crmLead.organizationId, orgId))).limit(1);
  if (!l) return null;
  return { id: l.id, name: l.fullName, phone: l.phone, source: l.source, stage: l.stage, patient_id: l.patientId, created_at: l.createdAt.toISOString() };
}

/** Event body for KeChat (and any partner that takes our webhooks). */
export async function webhookData(orgId: string, type: string, entityId: string) {
  if (type.startsWith("appointment.")) return appointmentJson(orgId, entityId);
  if (type === "invoice.paid") return invoiceJson(orgId, entityId);
  if (type === "lead.created") return leadJson(orgId, entityId);
  if (type === "payment.paid") return linkJson(orgId, entityId);
  return null;
}

/** The newest lead tied to a patient (by link or by phone), for attribution. */
async function leadForPatient(orgId: string, patientId: string, phone: string) {
  const [byLink] = await db
    .select()
    .from(schema.crmLead)
    .where(and(eq(schema.crmLead.organizationId, orgId), eq(schema.crmLead.patientId, patientId)))
    .orderBy(desc(schema.crmLead.createdAt))
    .limit(1);
  if (byLink) return byLink;
  const [byPhone] = await db
    .select()
    .from(schema.crmLead)
    .where(and(eq(schema.crmLead.organizationId, orgId), eq(schema.crmLead.phone, phone)))
    .orderBy(desc(schema.crmLead.createdAt))
    .limit(1);
  return byPhone ?? null;
}

/** Facts KePixel needs for one event; null when the record is gone. */
export async function kepixelInput(ev: { id: string; organizationId: string; type: string; entityId: string; createdAt: Date }, country: "EG" | "SA", consent: boolean): Promise<MapInput | null> {
  const base = { eventId: ev.id, type: ev.type, occurredAt: ev.createdAt, country, consent };
  if (ev.type === "lead.created") {
    const [l] = await db.select().from(schema.crmLead).where(eq(schema.crmLead.id, ev.entityId)).limit(1);
    if (!l) return null;
    return { ...base, phone: l.phone, email: l.email, leadId: l.id, patientId: l.patientId, source: l.source, value: l.value === null ? null : Number(l.value), utm: l.utm as Record<string, unknown> | null };
  }
  if (ev.type.startsWith("appointment.")) {
    const a = await appointmentJson(ev.organizationId, ev.entityId);
    if (!a) return null;
    const [p] = await db.select({ email: schema.patient.email }).from(schema.patient).where(eq(schema.patient.id, a.patient.id)).limit(1);
    const lead = await leadForPatient(ev.organizationId, a.patient.id, a.patient.phone);
    return { ...base, phone: a.patient.phone, email: p?.email, patientId: a.patient.id, leadId: lead?.id, appointmentId: a.id, value: a.price, currency: a.currency, service: a.service?.name_en ?? null, doctor: a.doctor?.name ?? null, source: a.source, utm: (lead?.utm as Record<string, unknown>) ?? null };
  }
  if (ev.type === "invoice.paid") {
    const i = await invoiceJson(ev.organizationId, ev.entityId);
    if (!i) return null;
    const [p] = await db.select({ email: schema.patient.email }).from(schema.patient).where(eq(schema.patient.id, i.patient.id)).limit(1);
    const lead = await leadForPatient(ev.organizationId, i.patient.id, i.patient.phone);
    return { ...base, phone: i.patient.phone, email: p?.email, patientId: i.patient.id, leadId: lead?.id, invoiceId: i.id, appointmentId: i.appointment_id, value: i.total, currency: i.currency, utm: (lead?.utm as Record<string, unknown>) ?? null };
  }
  return null;
}
