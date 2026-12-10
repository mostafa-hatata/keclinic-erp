import "server-only";
import { and, asc, count, desc, eq, gte, inArray, isNull, lt, sql } from "drizzle-orm";
import { db, schema } from "@keclinic/db";
import { addDays, zonedToUtc } from "@/lib/time";

/** Booked visits that fall inside a doctor's time off (so the desk can move them). */
export async function clashingVisits(orgId: string, userId: string, startsOn: string, endsOn: string, timeZone: string) {
  const [{ n }] = (await db
    .select({ n: count() })
    .from(schema.appointment)
    .where(
      and(
        eq(schema.appointment.organizationId, orgId),
        eq(schema.appointment.providerUserId, userId),
        inArray(schema.appointment.status, ["booked", "confirmed"]),
        gte(schema.appointment.startsAt, zonedToUtc(startsOn, timeZone)),
        lt(schema.appointment.startsAt, zonedToUtc(addDays(endsOn, 1), timeZone)),
      ),
    )) as [{ n: number }];
  return n;
}


/** Clinic letterhead: name, phone, city. */
export async function letterhead(orgId: string) {
  const [row] = await db
    .select({ name: schema.organization.name, logo: schema.organization.logo, phone: schema.clinicSettings.phone, city: schema.clinicSettings.city, timezone: schema.clinicSettings.timezone })
    .from(schema.organization)
    .innerJoin(schema.clinicSettings, eq(schema.clinicSettings.organizationId, schema.organization.id))
    .where(eq(schema.organization.id, orgId))
    .limit(1);
  return row!;
}

async function doctorOf(orgId: string, userId: string | null) {
  if (!userId) return null;
  const [d] = await db
    .select({ name: schema.user.name, title: schema.staffProfile.title })
    .from(schema.user)
    .leftJoin(schema.staffProfile, and(eq(schema.staffProfile.userId, schema.user.id), eq(schema.staffProfile.organizationId, orgId)))
    .where(eq(schema.user.id, userId))
    .limit(1);
  return d ?? null;
}

/** One prescription (all its lines) of a patient, with what the printed sheet needs. */
export async function loadRx(orgId: string, patientId: string, rxId: string) {
  if (!/^[A-Za-z0-9_-]{4,64}$/.test(rxId)) return null;
  const lines = await db
    .select()
    .from(schema.medicalEntry)
    .where(
      and(
        eq(schema.medicalEntry.organizationId, orgId),
        eq(schema.medicalEntry.patientId, patientId),
        eq(schema.medicalEntry.kind, "prescription"),
        isNull(schema.medicalEntry.voidedAt),
        sql`${schema.medicalEntry.data}->>'rxId' = ${rxId}`,
      ),
    )
    .orderBy(asc(sql`(${schema.medicalEntry.data}->>'line')::int`));
  if (lines.length === 0) return null;
  const [[patient], [profile], head, doctor] = await Promise.all([
    db.select().from(schema.patient).where(and(eq(schema.patient.id, patientId), eq(schema.patient.organizationId, orgId))).limit(1),
    db.select({ allergies: schema.medicalProfile.allergies }).from(schema.medicalProfile).where(eq(schema.medicalProfile.patientId, patientId)).limit(1),
    letterhead(orgId),
    doctorOf(orgId, lines[0]!.providerUserId),
  ]);
  return { lines, patient: patient!, allergies: profile?.allergies ?? [], head, doctor };
}

/** A patient's prescriptions grouped by sheet, newest first. */
export async function listRx(orgId: string, patientId: string, limit = 20) {
  return db
    .select({
      rxId: sql<string>`${schema.medicalEntry.data}->>'rxId'`,
      at: sql<Date>`max(${schema.medicalEntry.occurredAt})`.mapWith((v: string) => new Date(v)),
      drugs: sql<string[]>`array_agg(${schema.medicalEntry.title} order by (${schema.medicalEntry.data}->>'line')::int)`,
    })
    .from(schema.medicalEntry)
    .where(
      and(
        eq(schema.medicalEntry.organizationId, orgId),
        eq(schema.medicalEntry.patientId, patientId),
        eq(schema.medicalEntry.kind, "prescription"),
        isNull(schema.medicalEntry.voidedAt),
        sql`${schema.medicalEntry.data} ? 'rxId'`,
      ),
    )
    .groupBy(sql`${schema.medicalEntry.data}->>'rxId'`)
    .orderBy(desc(sql`max(${schema.medicalEntry.occurredAt})`))
    .limit(limit);
}

export async function loadDocument(orgId: string, patientId: string, docId: string) {
  const [doc] = await db
    .select()
    .from(schema.medicalDocument)
    .where(and(eq(schema.medicalDocument.id, docId), eq(schema.medicalDocument.organizationId, orgId), eq(schema.medicalDocument.patientId, patientId)))
    .limit(1);
  if (!doc) return null;
  const [[patient], head, doctor] = await Promise.all([
    db.select().from(schema.patient).where(eq(schema.patient.id, patientId)).limit(1),
    letterhead(orgId),
    doctorOf(orgId, doc.issuedByUserId),
  ]);
  return { doc, patient: patient!, head, doctor };
}

export async function listDocuments(orgId: string, patientId: string, includeVoided = true) {
  return db
    .select()
    .from(schema.medicalDocument)
    .where(and(eq(schema.medicalDocument.organizationId, orgId), eq(schema.medicalDocument.patientId, patientId), includeVoided ? undefined : isNull(schema.medicalDocument.voidedAt)))
    .orderBy(desc(schema.medicalDocument.createdAt))
    .limit(50);
}
