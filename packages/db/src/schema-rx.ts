/**
 * Digital prescriptions: a record per prescription sheet with a public QR code
 * the pharmacy scans to check it, and medicine reminders sent on WhatsApp (KeChat).
 * The medicine lines stay `medical_entry` rows of kind `prescription` sharing `data.rxId`.
 */
import { boolean, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { appointment, organization, patient, user } from "./schema";
import type { RxLine } from "./schema-care";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const prescription = pgTable(
  "prescription",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "restrict" }),
    /** Shared by its medical_entry lines (data.rxId) */
    rxId: text("rx_id").notNull(),
    /** Numbered per clinic (counter key `prescription`) */
    number: integer("number").notNull(),
    /** Secret in the QR: /v/<code> shows the prescription to whoever holds the paper or the WhatsApp message */
    code: text("code").notNull(),
    appointmentId: text("appointment_id").references(() => appointment.id, { onDelete: "set null" }),
    issuedByUserId: text("issued_by_user_id").references(() => user.id, { onDelete: "set null" }),
    /** Copy of the lines when issued, so the pharmacy check never changes afterwards */
    items: jsonb("items").$type<RxLine[]>().notNull().default([]),
    /** manual | voice | ai | api */
    source: text("source").notNull().default("manual"),
    issuedAt: timestamp("issued_at", { withTimezone: true }).notNull().defaultNow(),
    /** A pharmacy marked it dispensed from the QR page */
    dispensedAt: timestamp("dispensed_at", { withTimezone: true }),
    dispensedBy: text("dispensed_by"),
    voidedAt: timestamp("voided_at", { withTimezone: true }),
    /** Last time it was sent to the patient on WhatsApp */
    sentAt: timestamp("sent_at", { withTimezone: true }),
    remindersOn: boolean("reminders_on").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("prescription_rx_uq").on(t.organizationId, t.rxId),
    uniqueIndex("prescription_code_uq").on(t.code),
    uniqueIndex("prescription_org_number_uq").on(t.organizationId, t.number),
    index("prescription_patient_idx").on(t.patientId, t.issuedAt),
  ],
);

export type RxReminderStatus = "pending" | "queued" | "cancelled";

/** One WhatsApp reminder ("time for your medicine"), queued to the KeChat outbox when due. */
export const rxReminder = pgTable(
  "rx_reminder",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    prescriptionId: text("prescription_id").notNull().references(() => prescription.id, { onDelete: "cascade" }),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "cascade" }),
    sendAt: timestamp("send_at", { withTimezone: true }).notNull(),
    /** Medicine names due at this time */
    drugs: text("drugs").array().notNull().default([]),
    status: text("status").$type<RxReminderStatus>().notNull().default("pending"),
    messageId: text("message_id"),
    createdAt: createdAt(),
  },
  (t) => [index("rx_reminder_due_idx").on(t.status, t.sendAt), index("rx_reminder_rx_idx").on(t.prescriptionId)],
);
