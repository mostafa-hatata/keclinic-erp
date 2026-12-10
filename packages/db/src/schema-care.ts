/**
 * What patients, doctors and nurses need around a visit:
 * doctor time off, patient intake before the visit, visit ratings,
 * prescription favorites and printable medical documents.
 */
import { boolean, date, index, integer, jsonb, pgEnum, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { appointment, organization, patient, user } from "./schema";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

/** Days a doctor does not work (holiday, conference, sick). Online booking and rescheduling skip them. */
export const doctorTimeOff = pgTable(
  "doctor_time_off",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    startsOn: date("starts_on").notNull(),
    /** Inclusive */
    endsOn: date("ends_on").notNull(),
    reason: text("reason"),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("doctor_time_off_org_user_idx").on(t.organizationId, t.userId, t.endsOn)],
);

/** The patient fills this from their portal before the visit; the doctor reviews it and copies it into the record. */
export const intakeForm = pgTable(
  "intake_form",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "cascade" }),
    complaint: text("complaint"),
    allergies: text("allergies").array().notNull().default([]),
    conditions: text("conditions").array().notNull().default([]),
    medications: text("medications").array().notNull().default([]),
    pregnant: boolean("pregnant"),
    smoker: boolean("smoker"),
    notes: text("notes"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewedByUserId: text("reviewed_by_user_id").references(() => user.id, { onDelete: "set null" }),
  },
  (t) => [index("intake_form_patient_idx").on(t.patientId, t.submittedAt), index("intake_form_org_idx").on(t.organizationId, t.reviewedAt)],
);

/** One rating per completed visit, left by the patient from the portal. */
export const visitFeedback = pgTable(
  "visit_feedback",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    appointmentId: text("appointment_id").notNull().references(() => appointment.id, { onDelete: "cascade" }),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "cascade" }),
    providerUserId: text("provider_user_id").references(() => user.id, { onDelete: "set null" }),
    /** 1..5 */
    rating: integer("rating").notNull(),
    comment: text("comment"),
    /** Someone at the clinic followed up (called the unhappy patient) */
    handledAt: timestamp("handled_at", { withTimezone: true }),
    handledByUserId: text("handled_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("visit_feedback_appointment_uq").on(t.appointmentId), index("visit_feedback_org_created_idx").on(t.organizationId, t.createdAt)],
);

export type RxLine = { drug: string; dose?: string; frequency?: string; duration?: string };

/** A doctor's saved prescription (e.g. "Acne starter", "After extraction"), one click to reuse. */
export const rxFavorite = pgTable(
  "rx_favorite",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    items: jsonb("items").$type<RxLine[]>().notNull().default([]),
    createdAt: createdAt(),
  },
  (t) => [index("rx_favorite_user_idx").on(t.organizationId, t.userId)],
);

export const medicalDocumentKindEnum = pgEnum("medical_document_kind", ["sick_leave", "report", "referral"]);

/**
 * Printable papers a doctor issues: sick leave, medical report, referral letter.
 * Numbered per clinic, never deleted (voided instead), and visible to the patient in the portal.
 */
export const medicalDocument = pgTable(
  "medical_document",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "restrict" }),
    kind: medicalDocumentKindEnum("kind").notNull(),
    number: integer("number").notNull(),
    diagnosis: text("diagnosis"),
    body: text("body"),
    /** sick_leave: from/to dates; referral: to whom */
    fromDate: date("from_date"),
    toDate: date("to_date"),
    referTo: text("refer_to"),
    issuedByUserId: text("issued_by_user_id").references(() => user.id, { onDelete: "set null" }),
    voidedAt: timestamp("voided_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("medical_document_patient_idx").on(t.patientId, t.createdAt), uniqueIndex("medical_document_org_number_uq").on(t.organizationId, t.number)],
);
