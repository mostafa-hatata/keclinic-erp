"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, count, eq, gt, inArray } from "drizzle-orm";
import { z } from "zod";
import { changeAppointmentStatus, db, newId, schema } from "@keclinic/db";
import { zonedToUtc } from "@/lib/time";
import { hhmm } from "@/lib/slots";
import { audit } from "@/server/audit";
import { daySlots, onlineDoctors, publicClinic } from "@/server/booking";
import { ensurePortalToken, findOrCreatePatient, normalizePhone } from "@/server/portal";
import { createPaymentLink } from "@/server/payments/links";
import { bookingDeposit } from "@/server/payments/accounts";
import type { Country } from "@/lib/payments";

export type PublicResult = { ok: false; error: string } | null;

/**
 * Online booking (no sign-in). Re-checks everything on the server: the clinic is open
 * for online booking, the slot is still free for that doctor, and the phone does not
 * already hold several upcoming online bookings.
 */
export async function bookOnline(_: PublicResult, form: FormData): Promise<PublicResult> {
  const parsed = z
    .object({
      slug: z.string().min(3).max(60),
      serviceId: z.string().min(1).max(64),
      doctor: z.string().min(1).max(64),
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      minute: z.coerce.number().int().min(0).max(24 * 60),
      name: z.string().trim().min(2).max(120),
      phone: z.string().trim().regex(/^\+?[\d\s-]{8,20}$/),
      notes: z.string().trim().max(500).optional(),
      where: z.string().max(64).optional(),
      via: z.string().max(20).optional(),
      website: z.string().max(0).optional(), // honeypot: bots fill it
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: "invalid" };
  const d = parsed.data;
  /** "directory" when the patient found the clinic on the KeClinic patient directory */
  const source = d.via === "directory" ? "directory" : "online";
  const clinic = await publicClinic(d.slug);
  if (!clinic?.open) return { ok: false, error: "closed" };
  const tz = clinic.settings.timezone;

  const [svc] = await db
    .select()
    .from(schema.service)
    .where(and(eq(schema.service.id, d.serviceId), eq(schema.service.organizationId, clinic.id), eq(schema.service.active, true)))
    .limit(1);
  if (!svc) return { ok: false, error: "invalid" };
  const doctors = await onlineDoctors(clinic.id);
  const candidates = d.doctor === "any" ? doctors.map((x) => x.id) : doctors.some((x) => x.id === d.doctor) ? [d.doctor] : [];
  if (candidates.length === 0) return { ok: false, error: "invalid" };

  const phone = normalizePhone(d.phone);
  const [existing] = await db.select({ id: schema.patient.id }).from(schema.patient).where(and(eq(schema.patient.organizationId, clinic.id), eq(schema.patient.phone, phone))).limit(1);
  if (existing) {
    const [{ n }] = (await db
      .select({ n: count() })
      .from(schema.appointment)
      .where(
        and(
          eq(schema.appointment.patientId, existing.id),
          inArray(schema.appointment.source, ["online", "directory"]),
          inArray(schema.appointment.status, ["booked", "confirmed"]),
          gt(schema.appointment.startsAt, new Date()),
        ),
      )) as [{ n: number }];
    if (n >= 3) return { ok: false, error: "too_many" };
  }

  // solo practices: the visit is at the doctor's own place or at one of their outside workplaces
  let workplace: string | null | undefined = undefined;
  if (clinic.settings.kind === "solo" && d.where && d.where !== "home") {
    const [w] = await db
      .select({ id: schema.doctorWorkplace.id })
      .from(schema.doctorWorkplace)
      .where(and(eq(schema.doctorWorkplace.id, d.where), eq(schema.doctorWorkplace.organizationId, clinic.id), eq(schema.doctorWorkplace.active, true)))
      .limit(1);
    if (!w) return { ok: false, error: "invalid" };
    workplace = w.id;
  } else if (clinic.settings.kind === "solo" && d.where === "home") workplace = null;
  const hasPlaces = workplace !== undefined && (await db.select({ id: schema.doctorWorkplace.id }).from(schema.doctorWorkplace).where(eq(schema.doctorWorkplace.organizationId, clinic.id)).limit(1)).length > 0;
  const slots = await daySlots(clinic.id, tz, d.date, svc.durationMinutes, candidates, undefined, hasPlaces ? workplace : undefined);
  const doctorId = candidates.find((id) => slots.get(id)?.includes(d.minute));
  if (!doctorId) return { ok: false, error: "slot_taken" };

  const patient = await findOrCreatePatient(clinic.id, d.name, phone, source);
  const start = zonedToUtc(`${d.date}T${hhmm(d.minute)}`, tz);
  const id = newId("apt");
  await db.insert(schema.appointment).values({
    id,
    organizationId: clinic.id,
    patientId: patient.id,
    serviceId: svc.id,
    providerUserId: doctorId,
    workplaceId: workplace ?? null,
    startsAt: start,
    endsAt: new Date(start.getTime() + svc.durationMinutes * 60_000),
    price: svc.price,
    source,
    notes: d.notes || null,
  });
  await audit({ organizationId: clinic.id, userId: null, action: "appointment.online", entity: "appointment", entityId: id, data: { newPatient: patient.created, source } });
  const token = await ensurePortalToken(patient.id);
  revalidatePath("/reception");
  revalidatePath("/appointments");
  // the clinic asks for a deposit on online bookings: send the patient to pay it
  const deposit = await bookingDeposit(clinic.id, clinic.settings.country as Country, Number(svc.price));
  if (deposit > 0) {
    const link = await createPaymentLink({ orgId: clinic.id, purpose: "deposit", appointmentId: id, amount: deposit, source: "booking" }).catch((e) => (console.error("[payments] booking deposit", e), null));
    if (link) redirect(`/pay/${link.token}`);
  }
  redirect(`/p/${token}?booked=1`);
}

/** Patient cancels from their portal, at least 2 hours ahead. */
export async function cancelFromPortal(_: PublicResult, form: FormData): Promise<PublicResult> {
  const token = String(form.get("token") ?? "");
  const id = String(form.get("appointmentId") ?? "");
  if (token.length < 20 || token.length > 64 || !id) return { ok: false, error: "invalid" };
  const [p] = await db.select({ id: schema.patient.id, orgId: schema.patient.organizationId }).from(schema.patient).where(eq(schema.patient.portalToken, token)).limit(1);
  if (!p) return { ok: false, error: "invalid" };
  const [a] = await db
    .select()
    .from(schema.appointment)
    .where(and(eq(schema.appointment.id, id), eq(schema.appointment.patientId, p.id), eq(schema.appointment.organizationId, p.orgId)))
    .limit(1);
  if (!a || (a.status !== "booked" && a.status !== "confirmed")) return { ok: false, error: "invalid" };
  if (a.startsAt.getTime() - Date.now() < 2 * 3_600_000) return { ok: false, error: "too_late" };
  await changeAppointmentStatus(db, { organizationId: p.orgId, userId: null, appointmentId: a.id, status: "cancelled", reason: "patient_request: portal" });
  await audit({ organizationId: p.orgId, userId: null, action: "appointment.cancelled_by_patient", entity: "appointment", entityId: a.id });
  revalidatePath("/reception");
  redirect(`/p/${token}?cancelled=1`);
}
