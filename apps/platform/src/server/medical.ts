import type { Locale } from "@/lib/locale";
import "server-only";
import { createHash } from "node:crypto";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db, schema } from "@keclinic/db";
import { buildAiInput, stableJson } from "@/lib/medical/ai-input";
import { chartModes, type ChartMode } from "@/lib/medical/chart";
import { todayIn } from "@/lib/time";
import type { ClinicContext } from "./tenant";

/** Everything the medical record section needs for one patient, scoped to the clinic. */
export async function loadMedicalRecord(ctx: ClinicContext, patientId: string) {
  const org = ctx.orgId;
  const [[patient], [profile], entries, photos, visits, summaries] = await Promise.all([
    db.select().from(schema.patient).where(and(eq(schema.patient.id, patientId), eq(schema.patient.organizationId, org))).limit(1),
    db.select().from(schema.medicalProfile).where(and(eq(schema.medicalProfile.patientId, patientId), eq(schema.medicalProfile.organizationId, org))).limit(1),
    db
      .select({ e: schema.medicalEntry, provider: schema.user.name })
      .from(schema.medicalEntry)
      .leftJoin(schema.user, eq(schema.user.id, schema.medicalEntry.providerUserId))
      .where(and(eq(schema.medicalEntry.patientId, patientId), eq(schema.medicalEntry.organizationId, org), isNull(schema.medicalEntry.voidedAt)))
      .orderBy(desc(schema.medicalEntry.occurredAt))
      .limit(300),
    db
      .select({
        id: schema.patientPhoto.id,
        phase: schema.patientPhoto.phase,
        area: schema.patientPhoto.area,
        caption: schema.patientPhoto.caption,
        takenAt: schema.patientPhoto.takenAt,
        entryId: schema.patientPhoto.entryId,
      })
      .from(schema.patientPhoto)
      .where(and(eq(schema.patientPhoto.patientId, patientId), eq(schema.patientPhoto.organizationId, org)))
      .orderBy(desc(schema.patientPhoto.takenAt))
      .limit(120),
    db
      .select({ startsAt: schema.appointment.startsAt, status: schema.appointment.status, ar: schema.service.nameAr, en: schema.service.nameEn })
      .from(schema.appointment)
      .leftJoin(schema.service, eq(schema.service.id, schema.appointment.serviceId))
      .where(and(eq(schema.appointment.patientId, patientId), eq(schema.appointment.organizationId, org)))
      .orderBy(desc(schema.appointment.startsAt))
      .limit(60),
    db.select().from(schema.aiSummary).where(and(eq(schema.aiSummary.patientId, patientId), eq(schema.aiSummary.organizationId, org), eq(schema.aiSummary.audience, "doctor"))),
  ]);
  if (!patient) return null;
  const modes = chartModes(ctx.settings.specialties);
  const today = todayIn(ctx.settings.timezone);
  return { patient, profile: profile ?? null, entries, photos, visits, summaries, modes, today };
}

export type MedicalRecord = NonNullable<Awaited<ReturnType<typeof loadMedicalRecord>>>;

/** The exact payload the AI would receive for this record, and its hash. */
export function aiPayload(rec: MedicalRecord, locale: Locale, modes: ChartMode[] = rec.modes) {
  const input = buildAiInput(
    {
      birthDate: rec.patient.birthDate,
      gender: rec.patient.gender,
      profile: rec.profile,
      entries: rec.entries.map(({ e }) => e),
      visits: rec.visits.map((v) => ({ startsAt: v.startsAt, status: v.status, service: v.en ?? v.ar })),
    },
    { today: rec.today, modes },
  );
  // `today` is left out of the hash: a summary stays valid until the record itself changes.
  const { today: _today, ...stable } = input;
  const hash = createHash("sha256").update(locale).update(stableJson(stable)).digest("hex").slice(0, 32);
  return { input, hash };
}
