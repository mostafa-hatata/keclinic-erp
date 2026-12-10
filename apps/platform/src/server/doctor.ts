import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { db, doctorWorkspaces, ownPractice, schema } from "@keclinic/db";
import { roleHas } from "@/lib/freelance";
import { can } from "@/lib/permissions";
import { requireClinic } from "./tenant";

/** Is this person a doctor somewhere (a clinic's doctor, or owner of their own practice)? */
export function isDoctorAnywhere(spaces: { role: string; kind: string }[]) {
  return spaces.some((w) => roleHas(w.role, "doctor") || w.kind === "solo");
}

/**
 * The doctor hub boundary. The hub only reads the signed-in person's own rows: their own
 * visits and commission at each clinic they belong to, and their own practice. It never
 * lists another doctor's data or a clinic's patients beyond the doctor's own visits.
 */
export const requireDoctorHub = cache(async () => {
  const ctx = await requireClinic();
  const spaces = await doctorWorkspaces(db, ctx.user.id);
  if (!isDoctorAnywhere(spaces) && (await pendingInvites(ctx.user.id)).length === 0) redirect("/dashboard");
  return { ctx, spaces, practice: ownPractice(spaces) };
});

export async function pendingInvites(userId: string) {
  return db
    .select({
      id: schema.clinicInvite.id,
      clinic: schema.organization.name,
      title: schema.clinicInvite.title,
      commission: schema.clinicInvite.commissionPercent,
      createdAt: schema.clinicInvite.createdAt,
    })
    .from(schema.clinicInvite)
    .innerJoin(schema.organization, eq(schema.organization.id, schema.clinicInvite.organizationId))
    .where(and(eq(schema.clinicInvite.doctorUserId, userId), eq(schema.clinicInvite.status, "pending")))
    .orderBy(desc(schema.clinicInvite.createdAt));
}

/** Shares given to this doctor that are still open. */
export async function activeSharesFor(userId: string) {
  return db
    .select({
      id: schema.recordShare.id,
      clinic: schema.organization.name,
      patient: schema.patient.fullName,
      expiresAt: schema.recordShare.expiresAt,
      createdAt: schema.recordShare.createdAt,
    })
    .from(schema.recordShare)
    .innerJoin(schema.organization, eq(schema.organization.id, schema.recordShare.organizationId))
    .innerJoin(schema.patient, eq(schema.patient.id, schema.recordShare.patientId))
    .where(and(eq(schema.recordShare.doctorUserId, userId), isNull(schema.recordShare.revokedAt), gt(schema.recordShare.expiresAt, new Date())))
    .orderBy(desc(schema.recordShare.createdAt));
}

/**
 * Opens one shared record for reading. Checks the share is this doctor's, not revoked and not
 * expired, then writes the open to the owning clinic's audit log.
 */
export async function openSharedRecord(userId: string, shareId: string) {
  const [share] = await db
    .select()
    .from(schema.recordShare)
    .where(and(eq(schema.recordShare.id, shareId), eq(schema.recordShare.doctorUserId, userId), isNull(schema.recordShare.revokedAt), gt(schema.recordShare.expiresAt, new Date())))
    .limit(1);
  if (!share) return null;
  const org = share.organizationId;
  const [[clinic], [patient], [profile], entries] = await Promise.all([
    db.select({ name: schema.organization.name }).from(schema.organization).where(eq(schema.organization.id, org)).limit(1),
    db
      .select({ fullName: schema.patient.fullName, gender: schema.patient.gender, birthDate: schema.patient.birthDate })
      .from(schema.patient)
      .where(and(eq(schema.patient.id, share.patientId), eq(schema.patient.organizationId, org)))
      .limit(1),
    db.select().from(schema.medicalProfile).where(and(eq(schema.medicalProfile.patientId, share.patientId), eq(schema.medicalProfile.organizationId, org))).limit(1),
    db
      .select({ e: schema.medicalEntry, provider: schema.user.name })
      .from(schema.medicalEntry)
      .leftJoin(schema.user, eq(schema.user.id, schema.medicalEntry.providerUserId))
      .where(and(eq(schema.medicalEntry.patientId, share.patientId), eq(schema.medicalEntry.organizationId, org), isNull(schema.medicalEntry.voidedAt)))
      .orderBy(desc(schema.medicalEntry.occurredAt))
      .limit(300),
  ]);
  if (!patient) return null;
  await db.insert(schema.auditLog).values({
    id: `aud_${crypto.randomUUID().replaceAll("-", "")}`,
    organizationId: org,
    userId,
    action: "record_share.opened",
    entity: "patient",
    entityId: share.patientId,
    data: { shareId },
  });
  return { share, clinic: clinic?.name ?? "", patient, profile: profile ?? null, entries };
}

/** Active shares of one patient, for the clinic's patient page (clinical staff only). */
export async function listPatientShares(patientId: string) {
  const ctx = await requireClinic();
  if (!can(ctx.role, "medical", "read")) return [];
  return db
    .select({ id: schema.recordShare.id, doctor: schema.user.name, email: schema.user.email, consent: schema.recordShare.consentMethod, expiresAt: schema.recordShare.expiresAt })
    .from(schema.recordShare)
    .innerJoin(schema.user, eq(schema.user.id, schema.recordShare.doctorUserId))
    .where(
      and(
        eq(schema.recordShare.organizationId, ctx.orgId),
        eq(schema.recordShare.patientId, patientId),
        isNull(schema.recordShare.revokedAt),
        gt(schema.recordShare.expiresAt, new Date()),
      ),
    );
}
