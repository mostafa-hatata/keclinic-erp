import "server-only";
import { and, asc, eq, gte, inArray, lt, ne, notInArray } from "drizzle-orm";
import { db, schema } from "@keclinic/db";
import { DEFAULT_HOURS, freeSlots, weekdayOf, type Interval } from "@/lib/slots";
import { dayRange, minutesInZone, todayIn } from "@/lib/time";
import { resolveFeatures, type Plan } from "./plans";
import { lookupProviders } from "./lookups";

/** A clinic's public booking context, or null when the page should not be served. */
export async function publicClinic(slug: string) {
  if (!/^[a-z0-9-]{3,60}$/.test(slug)) return null;
  const [row] = await db
    .select({ id: schema.organization.id, name: schema.organization.name, slug: schema.organization.slug, settings: schema.clinicSettings })
    .from(schema.organization)
    .innerJoin(schema.clinicSettings, eq(schema.clinicSettings.organizationId, schema.organization.id))
    .where(eq(schema.organization.slug, slug))
    .limit(1);
  if (!row || row.settings.plan === "suspended") return null;
  const overrides = await db
    .select({ feature: schema.clinicFeature.feature, enabled: schema.clinicFeature.enabled })
    .from(schema.clinicFeature)
    .where(eq(schema.clinicFeature.organizationId, row.id));
  const open = row.settings.onlineBooking && resolveFeatures(row.settings.plan as Plan, overrides).has("online_booking");
  return { ...row, open };
}

export async function onlineServices(orgId: string) {
  return db
    .select({ id: schema.service.id, nameAr: schema.service.nameAr, nameEn: schema.service.nameEn, duration: schema.service.durationMinutes, price: schema.service.price })
    .from(schema.service)
    .where(and(eq(schema.service.organizationId, orgId), eq(schema.service.active, true)))
    .orderBy(asc(schema.service.specialty), asc(schema.service.nameAr));
}

export async function onlineDoctors(orgId: string) {
  return (await lookupProviders(orgId)).filter((p) => p.bookableOnline);
}

/**
 * Free start minutes per doctor on a day, from their working hours (or the default
 * week) minus their booked visits. Today hides the next 60 minutes.
 */
export async function daySlots(orgId: string, timeZone: string, date: string, duration: number, doctorIds: string[], excludeAppointmentId?: string) {
  const out = new Map<string, number[]>();
  if (doctorIds.length === 0) return out;
  const { start, end } = dayRange(date, timeZone);
  const [hours, busy] = await Promise.all([
    db
      .select()
      .from(schema.workingHours)
      .where(and(eq(schema.workingHours.organizationId, orgId), inArray(schema.workingHours.userId, doctorIds))),
    db
      .select({ userId: schema.appointment.providerUserId, startsAt: schema.appointment.startsAt, endsAt: schema.appointment.endsAt })
      .from(schema.appointment)
      .where(
        and(
          eq(schema.appointment.organizationId, orgId),
          inArray(schema.appointment.providerUserId, doctorIds),
          notInArray(schema.appointment.status, ["cancelled", "no_show"]),
          lt(schema.appointment.startsAt, end),
          gte(schema.appointment.endsAt, start),
          excludeAppointmentId ? ne(schema.appointment.id, excludeAppointmentId) : undefined,
        ),
      ),
  ]);
  const wd = weekdayOf(date);
  const today = todayIn(timeZone);
  if (date < today) return out;
  const notBefore = date === today ? minutesInZone(new Date(), timeZone) + 60 : undefined;
  for (const id of doctorIds) {
    const mine = hours.filter((h) => h.userId === id);
    const dayHours: Interval[] = mine.length
      ? mine.filter((h) => h.weekday === wd).map((h) => ({ start: h.startMinute, end: h.endMinute }))
      : DEFAULT_HOURS[wd]!;
    const taken = busy
      .filter((b) => b.userId === id)
      .map((b) => ({
        start: b.startsAt < start ? 0 : minutesInZone(b.startsAt, timeZone),
        end: b.endsAt >= end ? 24 * 60 : minutesInZone(b.endsAt, timeZone),
      }));
    out.set(id, freeSlots({ hours: dayHours, busy: taken, duration, step: 15, notBefore }));
  }
  return out;
}
