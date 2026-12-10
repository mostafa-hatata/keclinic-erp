/**
 * Freelance doctors: links between a doctor's own account and the clinics they work at.
 *
 * Data ownership: a clinic stays the owner of its patients and their records. A doctor
 * sees a clinic's records only while they are a member of that clinic, or through a
 * record_share that the clinic grants with the patient's consent (read only, can expire,
 * can be revoked, every open is written to the clinic's audit log).
 */
import { sql } from "drizzle-orm";
import { index, numeric, pgEnum, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { organization, patient, user } from "./schema";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const clinicInviteStatusEnum = pgEnum("clinic_invite_status", ["pending", "accepted", "declined", "cancelled"]);

/**
 * A clinic asks a doctor who already has a KeClinic account to join its team. Nothing is
 * shared until the doctor accepts from their own hub (so no clinic can add a doctor to its
 * calendar, or see their schedule, without them agreeing).
 */
export const clinicInvite = pgTable(
  "clinic_invite",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    doctorUserId: text("doctor_user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("doctor"),
    title: text("title"),
    commissionPercent: numeric("commission_percent", { precision: 5, scale: 2 }).notNull().default("0"),
    status: clinicInviteStatusEnum("status").notNull().default("pending"),
    invitedByUserId: text("invited_by_user_id").references(() => user.id, { onDelete: "set null" }),
    respondedAt: timestamp("responded_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("clinic_invite_doctor_idx").on(t.doctorUserId, t.status), index("clinic_invite_org_idx").on(t.organizationId)],
);

export const consentMethodEnum = pgEnum("consent_method", ["signed_form", "verbal_witnessed", "patient_request"]);

/**
 * Read-only access for one doctor to one patient's medical history at one clinic, given by
 * the clinic with the patient's consent. Used when a patient follows their doctor to another
 * place. The clinic can revoke it at any time; it ends on `expiresAt`.
 */
export const recordShare = pgTable(
  "record_share",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "cascade" }),
    doctorUserId: text("doctor_user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    consentMethod: consentMethodEnum("consent_method").notNull(),
    consentNote: text("consent_note"),
    grantedByUserId: text("granted_by_user_id").references(() => user.id, { onDelete: "set null" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index("record_share_doctor_idx").on(t.doctorUserId, t.expiresAt),
    index("record_share_patient_idx").on(t.organizationId, t.patientId),
    uniqueIndex("record_share_active_uq").on(t.organizationId, t.patientId, t.doctorUserId).where(sql`revoked_at is null`),
  ],
);
