import "server-only";
import { and, asc, eq, gt, inArray } from "drizzle-orm";
import { changeAppointmentStatus, createLead, db, newId, schema } from "@keclinic/db";
import { e164 } from "@/lib/integration-sign";
import { addDays, minutesInZone, todayIn, zonedToUtc } from "@/lib/time";
import { hhmm } from "@/lib/slots";
import { audit } from "@/server/audit";
import { daySlots } from "@/server/booking";
import { lookupProviders } from "@/server/lookups";
import { findOrCreatePatient, normalizePhone } from "@/server/portal";
import { ApiError, type ApiContext } from "./api";

/**
 * What the public API (/api/v1) does, for KeChat's booking flow and other partners.
 * Same rules as the online booking page: only free slots of bookable doctors.
 */

const localDate = (at: Date, timeZone: string) => new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(at);

export async function apiDoctors(ctx: ApiContext) {
  const all = (await lookupProviders(ctx.orgId)).filter((d) => d.bookableOnline);
  return ctx.doctorIds.length ? all.filter((d) => ctx.doctorIds.includes(d.id)) : all;
}

export async function apiServices(ctx: ApiContext) {
  return db
    .select({ id: schema.service.id, nameAr: schema.service.nameAr, nameEn: schema.service.nameEn, duration: schema.service.durationMinutes, price: schema.service.price, specialty: schema.service.specialty })
    .from(schema.service)
    .where(and(eq(schema.service.organizationId, ctx.orgId), eq(schema.service.active, true)))
    .orderBy(asc(schema.service.specialty), asc(schema.service.nameAr));
}

const serviceJson = (ctx: ApiContext, s: Awaited<ReturnType<typeof apiServices>>[number]) => ({
  id: s.id,
  name_ar: s.nameAr,
  name_en: s.nameEn,
  specialty: s.specialty,
  duration_minutes: s.duration,
  price: s.price === null ? null : Number(s.price),
  currency: ctx.currency,
});

/** GET /doctors: every doctor patients can book, with the services they can book. */
export async function listDoctors(ctx: ApiContext) {
  const [docs, services] = await Promise.all([apiDoctors(ctx), apiServices(ctx)]);
  return docs.map((d) => ({ id: d.id, name: d.name, title: d.title ?? null, services: services.map((s) => serviceJson(ctx, s)) }));
}

async function service(ctx: ApiContext, id: string) {
  const [s] = await db
    .select()
    .from(schema.service)
    .where(and(eq(schema.service.id, id), eq(schema.service.organizationId, ctx.orgId), eq(schema.service.active, true)))
    .limit(1);
  if (!s) throw new ApiError("service_not_found", "Unknown service_id.", 404);
  return s;
}

async function doctorIds(ctx: ApiContext, doctorId: string | null | undefined) {
  const docs = await apiDoctors(ctx);
  if (!doctorId || doctorId === "any") return docs.map((d) => d.id);
  if (!docs.some((d) => d.id === doctorId)) throw new ApiError("doctor_not_found", "Unknown doctor_id, or the doctor does not take bookings.", 404);
  return [doctorId];
}

const slotJson = (ctx: ApiContext, doctorId: string, date: string, minute: number, duration: number) => {
  const start = zonedToUtc(`${date}T${hhmm(minute)}`, ctx.timezone);
  return { doctor_id: doctorId, starts_at: start.toISOString(), ends_at: new Date(start.getTime() + duration * 60_000).toISOString(), local_time: hhmm(minute) };
};

/** GET /availability: free slots on one day, for one doctor or "any". */
export async function availability(ctx: ApiContext, q: { doctorId?: string | null; serviceId: string; date: string }) {
  const svc = await service(ctx, q.serviceId);
  const ids = await doctorIds(ctx, q.doctorId);
  const slots = await daySlots(ctx.orgId, ctx.timezone, q.date, svc.durationMinutes, ids);
  const out = [...slots.entries()].flatMap(([doc, mins]) => mins.map((m) => slotJson(ctx, doc, q.date, m, svc.durationMinutes)));
  out.sort((a, b) => a.starts_at.localeCompare(b.starts_at) || a.doctor_id.localeCompare(b.doctor_id));
  return { date: q.date, timezone: ctx.timezone, service_id: svc.id, duration_minutes: svc.durationMinutes, slots: out };
}

/** GET /availability/days: the next days that still have free slots (for "pick a day" buttons). */
export async function availableDays(ctx: ApiContext, q: { doctorId?: string | null; serviceId: string; from?: string | null; days: number }) {
  const svc = await service(ctx, q.serviceId);
  const ids = await doctorIds(ctx, q.doctorId);
  const today = todayIn(ctx.timezone);
  const from = q.from && q.from > today ? q.from : today;
  const out: { date: string; free_slots: number }[] = [];
  for (let i = 0; i < q.days; i++) {
    const date = addDays(from, i);
    const slots = await daySlots(ctx.orgId, ctx.timezone, date, svc.durationMinutes, ids);
    const n = [...slots.values()].reduce((a, s) => a + s.length, 0);
    if (n > 0) out.push({ date, free_slots: n });
  }
  return { timezone: ctx.timezone, service_id: svc.id, days: out };
}

/** Finds a doctor among `ids` who is free at `startsAt` for the service duration. */
async function freeDoctorAt(ctx: ApiContext, ids: string[], startsAt: Date, duration: number, excludeAppointmentId?: string) {
  const date = localDate(startsAt, ctx.timezone);
  const minute = minutesInZone(startsAt, ctx.timezone);
  const slots = await daySlots(ctx.orgId, ctx.timezone, date, duration, ids, excludeAppointmentId);
  return ids.find((id) => slots.get(id)?.includes(minute)) ?? null;
}

function parseStart(v: unknown): Date {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)) throw new ApiError("invalid_starts_at", "starts_at must be an ISO 8601 time with offset, from /availability.", 400);
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) throw new ApiError("invalid_starts_at", "starts_at is not a valid time.", 400);
  return d;
}

export function normalizeApiPhone(ctx: ApiContext, v: unknown): string {
  if (typeof v !== "string" || !/^\+?[\d\s()-]{8,20}$/.test(v)) throw new ApiError("invalid_phone", "phone must be a phone number, preferably E.164 like +201001234567.", 400);
  return normalizePhone(e164(v, ctx.country));
}

/** Patient lookup that also matches the local form (01xxxxxxxxx) older records may use. */
async function patientByPhone(ctx: ApiContext, phone: string) {
  const local = ctx.country === "EG" && phone.startsWith("+20") ? "0" + phone.slice(3) : ctx.country === "SA" && phone.startsWith("+966") ? "0" + phone.slice(4) : phone;
  const [p] = await db
    .select({ id: schema.patient.id, name: schema.patient.fullName, phone: schema.patient.phone })
    .from(schema.patient)
    .where(and(eq(schema.patient.organizationId, ctx.orgId), inArray(schema.patient.phone, [...new Set([phone, local, phone.replace("+", "")])])))
    .limit(1);
  return p ?? null;
}

export async function appointmentJson(orgId: string, id: string) {
  const [r] = await db
    .select({ a: schema.appointment, p: schema.patient, s: schema.service, d: { id: schema.user.id, name: schema.user.name }, settings: schema.clinicSettings, org: schema.organization })
    .from(schema.appointment)
    .innerJoin(schema.patient, eq(schema.patient.id, schema.appointment.patientId))
    .innerJoin(schema.clinicSettings, eq(schema.clinicSettings.organizationId, schema.appointment.organizationId))
    .innerJoin(schema.organization, eq(schema.organization.id, schema.appointment.organizationId))
    .leftJoin(schema.service, eq(schema.service.id, schema.appointment.serviceId))
    .leftJoin(schema.user, eq(schema.user.id, schema.appointment.providerUserId))
    .where(and(eq(schema.appointment.id, id), eq(schema.appointment.organizationId, orgId)))
    .limit(1);
  if (!r) return null;
  return {
    id: r.a.id,
    status: r.a.status,
    starts_at: r.a.startsAt.toISOString(),
    ends_at: r.a.endsAt.toISOString(),
    local_date: localDate(r.a.startsAt, r.settings.timezone),
    local_time: hhmm(minutesInZone(r.a.startsAt, r.settings.timezone)),
    timezone: r.settings.timezone,
    doctor: r.d?.id ? { id: r.d.id, name: r.d.name } : null,
    service: r.s ? { id: r.s.id, name_ar: r.s.nameAr, name_en: r.s.nameEn, duration_minutes: r.s.durationMinutes } : null,
    price: r.a.price === null ? null : Number(r.a.price),
    currency: r.settings.currency,
    patient: { id: r.p.id, name: r.p.fullName, phone: r.p.phone },
    source: r.a.source,
    notes: r.a.notes,
    clinic: { name: r.org.name, city: r.settings.city, phone: r.settings.phone },
  };
}

async function own(ctx: ApiContext, id: string) {
  const [a] = await db.select().from(schema.appointment).where(and(eq(schema.appointment.id, id), eq(schema.appointment.organizationId, ctx.orgId))).limit(1);
  if (!a) throw new ApiError("appointment_not_found", "Unknown appointment id.", 404);
  return a;
}

/** POST /appointments: books a free slot; the patient is found or created by phone. */
export async function createAppointment(ctx: ApiContext, b: Record<string, unknown>) {
  const phone = normalizeApiPhone(ctx, b.phone);
  const name = typeof b.name === "string" && b.name.trim().length >= 2 ? b.name.trim().slice(0, 120) : null;
  const svc = await service(ctx, String(b.service_id ?? ""));
  const startsAt = parseStart(b.starts_at);
  if (startsAt.getTime() < Date.now()) throw new ApiError("slot_taken", "That time has passed. Pick a slot from /availability.", 409);
  const ids = await doctorIds(ctx, typeof b.doctor_id === "string" ? b.doctor_id : "any");
  const source = typeof b.source === "string" && /^[a-z_]{2,20}$/.test(b.source) ? b.source : "whatsapp";

  const existing = await patientByPhone(ctx, phone);
  if (existing) {
    const upcoming = await db
      .select({ id: schema.appointment.id })
      .from(schema.appointment)
      .where(and(eq(schema.appointment.patientId, existing.id), inArray(schema.appointment.status, ["booked", "confirmed"]), gt(schema.appointment.startsAt, new Date())))
      .limit(6);
    if (upcoming.length >= 5) throw new ApiError("too_many_bookings", "This number already has 5 upcoming bookings.", 409);
  }
  const doctorId = await freeDoctorAt(ctx, ids, startsAt, svc.durationMinutes);
  if (!doctorId) throw new ApiError("slot_taken", "That slot was just taken. Ask /availability again.", 409);

  const patientId = existing?.id ?? (await findOrCreatePatient(ctx.orgId, name ?? phone, phone, source)).id;
  const id = newId("apt");
  await db.insert(schema.appointment).values({
    id,
    organizationId: ctx.orgId,
    patientId,
    serviceId: svc.id,
    providerUserId: doctorId,
    startsAt,
    endsAt: new Date(startsAt.getTime() + svc.durationMinutes * 60_000),
    price: svc.price,
    source,
    notes: typeof b.notes === "string" ? b.notes.slice(0, 500) : null,
  });
  await audit({ organizationId: ctx.orgId, userId: null, action: "appointment.api", entity: "appointment", entityId: id, data: { keyId: ctx.keyId, source, newPatient: !existing } });
  return (await appointmentJson(ctx.orgId, id))!;
}

/** GET /appointments?phone=: the patient's upcoming bookings ("my bookings" in chat). */
export async function upcomingForPhone(ctx: ApiContext, rawPhone: string) {
  const p = await patientByPhone(ctx, normalizeApiPhone(ctx, rawPhone));
  if (!p) return [];
  const rows = await db
    .select({ id: schema.appointment.id })
    .from(schema.appointment)
    .where(and(eq(schema.appointment.organizationId, ctx.orgId), eq(schema.appointment.patientId, p.id), inArray(schema.appointment.status, ["booked", "confirmed"]), gt(schema.appointment.startsAt, new Date())))
    .orderBy(asc(schema.appointment.startsAt))
    .limit(10);
  return (await Promise.all(rows.map((r) => appointmentJson(ctx.orgId, r.id)))).filter(Boolean);
}

const openStatuses = ["booked", "confirmed"];

export async function confirmAppointment(ctx: ApiContext, id: string) {
  const a = await own(ctx, id);
  if (a.status === "booked") await changeAppointmentStatus(db, { organizationId: ctx.orgId, userId: null, appointmentId: id, status: "confirmed", timeZone: ctx.timezone });
  else if (a.status !== "confirmed") throw new ApiError("not_open", `The appointment is ${a.status}.`, 409);
  await audit({ organizationId: ctx.orgId, userId: null, action: "appointment.confirmed_by_patient", entity: "appointment", entityId: id, data: { via: "api" } });
  return (await appointmentJson(ctx.orgId, id))!;
}

export async function cancelAppointment(ctx: ApiContext, id: string, reason: unknown) {
  const a = await own(ctx, id);
  if (a.status === "cancelled") return (await appointmentJson(ctx.orgId, id))!;
  if (!openStatuses.includes(a.status)) throw new ApiError("not_open", `The appointment is ${a.status}.`, 409);
  const note = typeof reason === "string" && reason.trim() ? reason.trim().slice(0, 200) : "whatsapp";
  await changeAppointmentStatus(db, { organizationId: ctx.orgId, userId: null, appointmentId: id, status: "cancelled", reason: `patient_request: ${note}`, timeZone: ctx.timezone });
  await audit({ organizationId: ctx.orgId, userId: null, action: "appointment.cancelled_by_patient", entity: "appointment", entityId: id, data: { via: "api" } });
  return (await appointmentJson(ctx.orgId, id))!;
}

export async function rescheduleAppointment(ctx: ApiContext, id: string, b: Record<string, unknown>) {
  const a = await own(ctx, id);
  if (!openStatuses.includes(a.status)) throw new ApiError("not_open", `The appointment is ${a.status}.`, 409);
  const startsAt = parseStart(b.starts_at);
  if (startsAt.getTime() < Date.now()) throw new ApiError("slot_taken", "That time has passed.", 409);
  const duration = Math.round((a.endsAt.getTime() - a.startsAt.getTime()) / 60_000);
  const wanted = typeof b.doctor_id === "string" ? b.doctor_id : a.providerUserId ?? "any";
  const ids = await doctorIds(ctx, wanted);
  const doctorId = await freeDoctorAt(ctx, ids, startsAt, duration, id);
  if (!doctorId) throw new ApiError("slot_taken", "That slot is not free. Ask /availability again.", 409);
  await db
    .update(schema.appointment)
    .set({ startsAt, endsAt: new Date(startsAt.getTime() + duration * 60_000), providerUserId: doctorId, status: "booked" })
    .where(and(eq(schema.appointment.id, id), eq(schema.appointment.organizationId, ctx.orgId)));
  await audit({ organizationId: ctx.orgId, userId: null, action: "appointment.rescheduled_by_patient", entity: "appointment", entityId: id, data: { via: "api", from: a.startsAt } });
  return (await appointmentJson(ctx.orgId, id))!;
}

/** POST /leads: an unknown number wrote to the clinic. Goes to the CRM (deduped by phone). */
export async function apiLead(ctx: ApiContext, b: Record<string, unknown>) {
  const phone = normalizeApiPhone(ctx, b.phone);
  const str = (v: unknown, max = 200) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
  const utm: Record<string, string> = {};
  const raw = typeof b.utm === "object" && b.utm && !Array.isArray(b.utm) ? (b.utm as Record<string, unknown>) : {};
  for (const [k, v] of Object.entries(raw)) if (/^[a-z_]{2,30}$/.test(k) && typeof v === "string") utm[k] = v.slice(0, 300);
  for (const k of ["ctwa_clid", "kp_ref", "fbclid", "gclid", "ttclid"] as const) {
    const v = str(b[k], 300);
    if (v) utm[k] = v;
  }
  const source = str(b.source, 30) ?? "whatsapp";
  const { id, created } = await createLead(db, {
    organizationId: ctx.orgId,
    fullName: str(b.name, 120) ?? phone,
    phone,
    source: /^[a-z_]{2,30}$/.test(source) ? source : "whatsapp",
    message: str(b.message, 1000),
    utm: Object.keys(utm).length ? utm : null,
  });
  return { id, created };
}

/** GET /clinic: basics a chat agent can answer from. */
export async function clinicInfo(ctx: ApiContext) {
  const [s] = await db.select().from(schema.clinicSettings).where(eq(schema.clinicSettings.organizationId, ctx.orgId)).limit(1);
  return { name: ctx.clinicName, country: ctx.country, city: s?.city ?? null, phone: s?.phone ?? null, timezone: ctx.timezone, currency: ctx.currency, today: todayIn(ctx.timezone) };
}

export const dateOk = (s: string | null): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);
