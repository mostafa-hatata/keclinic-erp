/**
 * Clinical workflow (December 2026, from Mostafa's list and a read-through of Clinicea):
 * opened vials for unit-dosed products, moving a doctor's bookings to another doctor with
 * approval, electronic case sheets from reusable templates, a lab test catalog with
 * per-test results and reference ranges, print layout and security settings.
 *
 * Status columns are plain text typed in TypeScript (no pg enums), like schema-extra.
 */
import { boolean, index, integer, jsonb, numeric, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { appointment, organization, patient, product, service, stockBatch, user, warehouse } from "./schema";
import { labOrder } from "./schema-extra";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());
const org = () => text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" });
const qty = (name: string) => numeric(name, { precision: 12, scale: 2 });

/* ======================================================= opened containers */

export type ContainerCloseReason = "used_up" | "expired" | "discarded";

/**
 * A vial, ampoule or syringe that has been opened. Its units are still counted in stock
 * (stock_batch) until used; when it expires or is thrown away the rest is booked as waste.
 */
export const openContainer = pgTable(
  "open_container",
  {
    id: text("id").primaryKey(),
    organizationId: org(),
    productId: text("product_id").notNull().references(() => product.id, { onDelete: "cascade" }),
    warehouseId: text("warehouse_id").notNull().references(() => warehouse.id, { onDelete: "cascade" }),
    batchId: text("batch_id").references(() => stockBatch.id, { onDelete: "set null" }),
    lot: text("lot").notNull().default(""),
    unitsTotal: qty("units_total").notNull(),
    unitsLeft: qty("units_left").notNull(),
    /** ml of saline the vial was reconstituted with (Botox 100 U in 2.5 ml = 40 U per ml); null = not diluted */
    dilutionMl: numeric("dilution_ml", { precision: 8, scale: 2 }),
    openedAt: timestamp("opened_at", { withTimezone: true }).notNull().defaultNow(),
    /** openedAt + product.openLifeHours (null = no limit) */
    useBy: timestamp("use_by", { withTimezone: true }),
    /** Set when the container belongs to one patient (product.sharedOpen = false) */
    patientId: text("patient_id").references(() => patient.id, { onDelete: "set null" }),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    closedReason: text("closed_reason").$type<ContainerCloseReason>(),
    openedByUserId: text("opened_by_user_id").references(() => user.id, { onDelete: "set null" }),
  },
  (t) => [index("open_container_open_idx").on(t.organizationId, t.productId, t.closedAt)],
);

/* ================================================== booking reassignment */

export type ReassignStatus = "pending" | "approved" | "rejected" | "cancelled";

/** A request to move a booking to another doctor; reception or a manager approves it. */
export const appointmentReassign = pgTable(
  "appointment_reassign",
  {
    id: text("id").primaryKey(),
    organizationId: org(),
    appointmentId: text("appointment_id").notNull().references(() => appointment.id, { onDelete: "cascade" }),
    fromUserId: text("from_user_id").references(() => user.id, { onDelete: "set null" }),
    toUserId: text("to_user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    /** doctor_left | unavailable | sick | patient_request | other */
    reason: text("reason").notNull(),
    note: text("note"),
    status: text("status").$type<ReassignStatus>().notNull().default("pending"),
    requestedByUserId: text("requested_by_user_id").references(() => user.id, { onDelete: "set null" }),
    decidedByUserId: text("decided_by_user_id").references(() => user.id, { onDelete: "set null" }),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    /** Why it was turned down, or what blocked it on approval (e.g. "conflict") */
    decisionNote: text("decision_note"),
    createdAt: createdAt(),
  },
  (t) => [index("appointment_reassign_org_status_idx").on(t.organizationId, t.status), index("appointment_reassign_appt_idx").on(t.appointmentId)],
);

/* ============================================================ case sheets */

export type CaseFieldType = "text" | "textarea" | "number" | "select" | "multi" | "checkbox" | "date" | "areas";

export interface CaseField {
  key: string;
  label: { ar: string; en: string };
  type: CaseFieldType;
  unit?: string;
  options?: { ar: string; en: string }[];
  required?: boolean;
  /** Numbers: typical range shown as a hint, and flagged when outside */
  min?: number;
  max?: number;
  /** "areas" fields: units per treated area (Botox: forehead 10-20 U...) and total */
  areas?: { ar: string; en: string; typical?: number }[];
  /** This number is how much of the visit's product was used (deducted from stock on save) */
  usesProduct?: boolean;
}

export interface CaseSection {
  key: string;
  title: { ar: string; en: string };
  fields: CaseField[];
}

/** A reusable electronic case sheet (Botox, laser hair removal, dental exam, antenatal visit...). */
export const caseSheetTemplate = pgTable(
  "case_sheet_template",
  {
    id: text("id").primaryKey(),
    organizationId: org(),
    /** Stable key of a built-in template ("botox"), null for the clinic's own */
    builtinKey: text("builtin_key"),
    name: text("name").notNull(),
    specialty: text("specialty").notNull().default("general"),
    sections: jsonb("sections").$type<CaseSection[]>().notNull(),
    /** Services that open this sheet by default on the doctor screen */
    serviceIds: text("service_ids").array().notNull().default([]),
    /** Product deducted by a field marked usesProduct (e.g. the clinic's Botox) */
    productId: text("product_id").references(() => product.id, { onDelete: "set null" }),
    active: boolean("active").notNull().default(true),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("case_sheet_template_org_idx").on(t.organizationId), uniqueIndex("case_sheet_template_builtin_uq").on(t.organizationId, t.builtinKey)],
);

/** A filled case sheet. The template is frozen into it so later edits never change a signed sheet. */
export const caseSheet = pgTable(
  "case_sheet",
  {
    id: text("id").primaryKey(),
    organizationId: org(),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "cascade" }),
    appointmentId: text("appointment_id").references(() => appointment.id, { onDelete: "set null" }),
    templateId: text("template_id").references(() => caseSheetTemplate.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    sections: jsonb("sections").$type<CaseSection[]>().notNull(),
    values: jsonb("values").$type<Record<string, unknown>>().notNull().default({}),
    providerUserId: text("provider_user_id").references(() => user.id, { onDelete: "set null" }),
    /** Locked sheets can't be edited; corrections go in a new sheet (or an addendum) */
    signedAt: timestamp("signed_at", { withTimezone: true }),
    voidedAt: timestamp("voided_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("case_sheet_patient_idx").on(t.patientId, t.createdAt), index("case_sheet_org_idx").on(t.organizationId, t.createdAt)],
);

/* =============================================================== lab tests */

export type LabTestKind = "lab" | "imaging";

/** The clinic's test catalog: what it orders, its unit and normal range, the matching service. */
export const labTest = pgTable(
  "lab_test",
  {
    id: text("id").primaryKey(),
    organizationId: org(),
    code: text("code"),
    name: text("name").notNull(),
    kind: text("kind").$type<LabTestKind>().notNull().default("lab"),
    /** Panels it belongs to ("Hair fall", "Fertility", "Pre-op") */
    panels: text("panels").array().notNull().default([]),
    unit: text("unit"),
    refLow: numeric("ref_low", { precision: 14, scale: 4 }),
    refHigh: numeric("ref_high", { precision: 14, scale: 4 }),
    /** Free-text normal value for non-numeric tests ("Negative") */
    refText: text("ref_text"),
    /** Separate ranges for women / men when they differ (ferritin, hemoglobin...) */
    refBySex: jsonb("ref_by_sex").$type<{ female?: [number, number]; male?: [number, number] }>(),
    specimen: text("specimen"),
    patientInstructions: text("patient_instructions"),
    price: numeric("price", { precision: 12, scale: 2 }),
    cost: numeric("cost", { precision: 12, scale: 2 }),
    serviceId: text("service_id").references(() => service.id, { onDelete: "set null" }),
    active: boolean("active").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [index("lab_test_org_idx").on(t.organizationId), uniqueIndex("lab_test_org_name_uq").on(t.organizationId, t.name)],
);

export type LabFlag = "low" | "normal" | "high" | "critical_low" | "critical_high" | "abnormal";

/** One test in a lab order, with its result. Name, unit and range are copied so catalog edits never change old results. */
export const labOrderItem = pgTable(
  "lab_order_item",
  {
    id: text("id").primaryKey(),
    organizationId: org(),
    labOrderId: text("lab_order_id").notNull().references(() => labOrder.id, { onDelete: "cascade" }),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "cascade" }),
    testId: text("test_id").references(() => labTest.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    unit: text("unit"),
    refLow: numeric("ref_low", { precision: 14, scale: 4 }),
    refHigh: numeric("ref_high", { precision: 14, scale: 4 }),
    refText: text("ref_text"),
    value: numeric("value", { precision: 14, scale: 4 }),
    valueText: text("value_text"),
    flag: text("flag").$type<LabFlag>(),
    resultAt: timestamp("result_at", { withTimezone: true }),
    /** "staff" | "lab" (typed by the lab on its link) | "patient" (from an uploaded paper) */
    enteredBy: text("entered_by"),
  },
  (t) => [index("lab_order_item_order_idx").on(t.labOrderId), index("lab_order_item_patient_idx").on(t.patientId, t.name)],
);

/* ====================================================== print and security */

export type PaperSize = "A4" | "A5" | "thermal80";

/** How printed sheets look (prescriptions, case sheets, invoices, lab requests). One row per clinic. */
export const printLayout = pgTable("print_layout", {
  organizationId: text("organization_id").primaryKey().references(() => organization.id, { onDelete: "cascade" }),
  paper: text("paper").$type<PaperSize>().notNull().default("A4"),
  /** Leave the top empty for pre-printed letterhead paper */
  letterhead: boolean("letterhead").notNull().default(false),
  marginTopMm: integer("margin_top_mm").notNull().default(12),
  marginBottomMm: integer("margin_bottom_mm").notNull().default(12),
  showLogo: boolean("show_logo").notNull().default(true),
  showDoctorSignature: boolean("show_doctor_signature").notNull().default(true),
  showPatientPhone: boolean("show_patient_phone").notNull().default(false),
  fontScale: integer("font_scale").notNull().default(100),
  headerNote: text("header_note"),
  footerNote: text("footer_note"),
  updatedAt: updatedAt(),
});

/** Security safeguards each clinic can tighten (HIPAA-style technical safeguards). */
export const securitySetting = pgTable("security_setting", {
  organizationId: text("organization_id").primaryKey().references(() => organization.id, { onDelete: "cascade" }),
  /** Sign the screen out after this many idle minutes (0 = never) */
  idleMinutes: integer("idle_minutes").notNull().default(30),
  /** Log every time someone opens a patient's record */
  logRecordViews: boolean("log_record_views").notNull().default(true),
  /** Ask for a reason before exporting the patient list or a report */
  exportReason: boolean("export_reason").notNull().default(false),
  /** Patients may upload earlier results and papers from their portal link */
  patientUploads: boolean("patient_uploads").notNull().default(true),
  updatedAt: updatedAt(),
});
