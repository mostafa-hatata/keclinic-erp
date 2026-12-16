/**
 * Ten modules learned from competitors (Jane, Cliniko, Zenoti, Pabau, Dentolize, Clinicy):
 * waitlist, repeat bookings, consent forms, insurance claims, treatment plans, promo codes,
 * loyalty and referrals, patient credit (wallet), lab orders and patient documents.
 *
 * Status columns are plain text typed in TypeScript (no pg enums) so a new status
 * never needs an ALTER TYPE.
 */
import { boolean, customType, date, index, integer, jsonb, numeric, pgTable, primaryKey, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { appointment, cashSession, expense, invoice, organization, patient, payment, service, user } from "./schema";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());
const org = () => text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" });
const money = (name: string) => numeric(name, { precision: 12, scale: 2 });
const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "bytea" });

/* ============================================================== waitlist */

export type WaitlistStatus = "waiting" | "booked" | "removed";
export type TimeOfDay = "any" | "morning" | "afternoon" | "evening";

/** A patient who wants an earlier or a specific slot. Freed slots are matched against this list. */
export const waitlistEntry = pgTable(
  "waitlist_entry",
  {
    id: text("id").primaryKey(),
    organizationId: org(),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "cascade" }),
    serviceId: text("service_id").references(() => service.id, { onDelete: "set null" }),
    providerUserId: text("provider_user_id").references(() => user.id, { onDelete: "set null" }),
    fromDate: date("from_date").notNull(),
    toDate: date("to_date"),
    timeOfDay: text("time_of_day").$type<TimeOfDay>().notNull().default("any"),
    notes: text("notes"),
    status: text("status").$type<WaitlistStatus>().notNull().default("waiting"),
    appointmentId: text("appointment_id").references(() => appointment.id, { onDelete: "set null" }),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("waitlist_org_status_idx").on(t.organizationId, t.status, t.fromDate)],
);

/* ====================================================== repeat bookings */

/** A course of visits booked in one go (physio twice a week, laser every 4 weeks...). */
export const appointmentSeries = pgTable("appointment_series", {
  id: text("id").primaryKey(),
  organizationId: org(),
  patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "cascade" }),
  everyDays: integer("every_days").notNull(),
  count: integer("count").notNull(),
  createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});

export const appointmentSeriesItem = pgTable(
  "appointment_series_item",
  {
    seriesId: text("series_id").notNull().references(() => appointmentSeries.id, { onDelete: "cascade" }),
    appointmentId: text("appointment_id").notNull().references(() => appointment.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
  },
  (t) => [primaryKey({ columns: [t.seriesId, t.appointmentId] }), uniqueIndex("series_item_appointment_uq").on(t.appointmentId)],
);

/* ======================================================== consent forms */

export const consentTemplate = pgTable(
  "consent_template",
  {
    id: text("id").primaryKey(),
    organizationId: org(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    specialty: text("specialty"),
    active: boolean("active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("consent_template_org_idx").on(t.organizationId)],
);

export type ConsentStatus = "pending" | "signed" | "void";

/** A copy of the template text the patient signs. The text is frozen so later template edits never change a signed form. */
export const consentForm = pgTable(
  "consent_form",
  {
    id: text("id").primaryKey(),
    organizationId: org(),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "cascade" }),
    templateId: text("template_id").references(() => consentTemplate.id, { onDelete: "set null" }),
    appointmentId: text("appointment_id").references(() => appointment.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    body: text("body").notNull(),
    /** Secret for the patient's signing link (/s/<token>) */
    token: text("token").notNull().unique(),
    status: text("status").$type<ConsentStatus>().notNull().default("pending"),
    signerName: text("signer_name"),
    /** PNG data URL of the drawn signature */
    signature: text("signature"),
    signedAt: timestamp("signed_at", { withTimezone: true }),
    signedVia: text("signed_via").$type<"clinic" | "link">(),
    signedIp: text("signed_ip"),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("consent_form_patient_idx").on(t.patientId, t.createdAt), index("consent_form_org_idx").on(t.organizationId, t.status)],
);

/* ============================================================ insurance */

export const insurer = pgTable(
  "insurer",
  {
    id: text("id").primaryKey(),
    organizationId: org(),
    name: text("name").notNull(),
    phone: text("phone"),
    email: text("email"),
    /** Share the insurer pays by default, in percent */
    coveragePercent: numeric("coverage_percent", { precision: 5, scale: 2 }).notNull().default("80"),
    /** Most the insurer pays for one invoice (null = no cap) */
    maxPerClaim: money("max_per_claim"),
    /** Days the insurer usually takes to pay, to flag late claims */
    paymentTermsDays: integer("payment_terms_days").notNull().default(30),
    active: boolean("active").notNull().default(true),
    notes: text("notes"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("insurer_org_name_uq").on(t.organizationId, t.name)],
);

export const patientInsurance = pgTable(
  "patient_insurance",
  {
    id: text("id").primaryKey(),
    organizationId: org(),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "cascade" }),
    insurerId: text("insurer_id").notNull().references(() => insurer.id, { onDelete: "restrict" }),
    policyNumber: text("policy_number"),
    memberId: text("member_id"),
    /** Overrides the insurer's default share for this patient's plan */
    coveragePercent: numeric("coverage_percent", { precision: 5, scale: 2 }),
    validUntil: date("valid_until"),
    active: boolean("active").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [index("patient_insurance_patient_idx").on(t.patientId)],
);

export type ClaimStatus = "submitted" | "approved" | "rejected" | "paid";

export const insuranceClaim = pgTable(
  "insurance_claim",
  {
    id: text("id").primaryKey(),
    organizationId: org(),
    number: integer("number").notNull(),
    invoiceId: text("invoice_id").notNull().references(() => invoice.id, { onDelete: "restrict" }),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "restrict" }),
    insurerId: text("insurer_id").notNull().references(() => insurer.id, { onDelete: "restrict" }),
    patientInsuranceId: text("patient_insurance_id").references(() => patientInsurance.id, { onDelete: "set null" }),
    amount: money("amount").notNull(),
    approvedAmount: money("approved_amount"),
    status: text("status").$type<ClaimStatus>().notNull().default("submitted"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    paymentId: text("payment_id").references(() => payment.id, { onDelete: "set null" }),
    reference: text("reference"),
    rejectionReason: text("rejection_reason"),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("insurance_claim_org_number_uq").on(t.organizationId, t.number),
    index("insurance_claim_org_status_idx").on(t.organizationId, t.status),
    index("insurance_claim_invoice_idx").on(t.invoiceId),
  ],
);

/* ====================================================== treatment plans */

export type PlanStatus = "draft" | "proposed" | "accepted" | "declined" | "done" | "cancelled";
export type PlanItemStatus = "planned" | "done" | "cancelled";

/** A quote of several treatments the patient approves before work starts (dental, aesthetics, physio courses...). */
export const treatmentPlan = pgTable(
  "treatment_plan",
  {
    id: text("id").primaryKey(),
    organizationId: org(),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    notes: text("notes"),
    status: text("status").$type<PlanStatus>().notNull().default("draft"),
    /** Discount on the whole plan (amount) */
    discount: money("discount").notNull().default("0"),
    validUntil: date("valid_until"),
    token: text("token").notNull().unique(),
    providerUserId: text("provider_user_id").references(() => user.id, { onDelete: "set null" }),
    signerName: text("signer_name"),
    signature: text("signature"),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    declineReason: text("decline_reason"),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("treatment_plan_patient_idx").on(t.patientId), index("treatment_plan_org_status_idx").on(t.organizationId, t.status)],
);

export const treatmentPlanItem = pgTable(
  "treatment_plan_item",
  {
    id: text("id").primaryKey(),
    organizationId: org(),
    planId: text("plan_id").notNull().references(() => treatmentPlan.id, { onDelete: "cascade" }),
    serviceId: text("service_id").references(() => service.id, { onDelete: "set null" }),
    description: text("description").notNull(),
    /** Tooth number, body area or session label */
    area: text("area"),
    phase: integer("phase").notNull().default(1),
    quantity: integer("quantity").notNull().default(1),
    unitPrice: money("unit_price").notNull(),
    status: text("status").$type<PlanItemStatus>().notNull().default("planned"),
    invoiceId: text("invoice_id").references(() => invoice.id, { onDelete: "set null" }),
    position: integer("position").notNull().default(0),
  },
  (t) => [index("treatment_plan_item_plan_idx").on(t.planId)],
);

/* ===================================================== promo codes */

export type PromoKind = "percent" | "amount";

export const promoCode = pgTable(
  "promo_code",
  {
    id: text("id").primaryKey(),
    organizationId: org(),
    code: text("code").notNull(),
    description: text("description"),
    kind: text("kind").$type<PromoKind>().notNull(),
    value: numeric("value", { precision: 12, scale: 2 }).notNull(),
    minSpend: money("min_spend").notNull().default("0"),
    maxDiscount: money("max_discount"),
    maxUses: integer("max_uses"),
    usedCount: integer("used_count").notNull().default(0),
    oncePerPatient: boolean("once_per_patient").notNull().default(true),
    newPatientsOnly: boolean("new_patients_only").notNull().default(false),
    startsOn: date("starts_on"),
    endsOn: date("ends_on"),
    active: boolean("active").notNull().default(true),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("promo_code_org_code_uq").on(t.organizationId, t.code)],
);

export const promoRedemption = pgTable(
  "promo_redemption",
  {
    id: text("id").primaryKey(),
    organizationId: org(),
    promoId: text("promo_id").notNull().references(() => promoCode.id, { onDelete: "restrict" }),
    invoiceId: text("invoice_id").notNull().references(() => invoice.id, { onDelete: "cascade" }),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "cascade" }),
    amount: money("amount").notNull(),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("promo_redemption_invoice_uq").on(t.invoiceId), index("promo_redemption_promo_idx").on(t.promoId)],
);

/* ================================================= loyalty and referrals */

export const loyaltyProgram = pgTable("loyalty_program", {
  organizationId: text("organization_id").primaryKey().references(() => organization.id, { onDelete: "cascade" }),
  enabled: boolean("enabled").notNull().default(false),
  /** Points earned for every 100 of the currency paid */
  pointsPer100: integer("points_per_100").notNull().default(5),
  /** Value of one point when turned into credit */
  pointValue: numeric("point_value", { precision: 12, scale: 2 }).notNull().default("1"),
  /** Smallest number of points that can be turned into credit */
  minRedeem: integer("min_redeem").notNull().default(50),
  /** Points for the patient who referred a new patient, on the new patient's first payment */
  referralBonus: integer("referral_bonus").notNull().default(50),
  /** Points for the new patient who came by referral, on their first payment */
  referredBonus: integer("referred_bonus").notNull().default(25),
  updatedAt: updatedAt(),
});

export type LoyaltyKind = "earn" | "redeem" | "referral" | "adjust";

export const loyaltyTxn = pgTable(
  "loyalty_txn",
  {
    id: text("id").primaryKey(),
    organizationId: org(),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "cascade" }),
    points: integer("points").notNull(),
    kind: text("kind").$type<LoyaltyKind>().notNull(),
    paymentId: text("payment_id").references(() => payment.id, { onDelete: "set null" }),
    note: text("note"),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("loyalty_txn_patient_idx").on(t.patientId, t.createdAt), uniqueIndex("loyalty_txn_payment_uq").on(t.paymentId, t.kind, t.patientId)],
);

export const patientReferral = pgTable(
  "patient_referral",
  {
    id: text("id").primaryKey(),
    organizationId: org(),
    referrerPatientId: text("referrer_patient_id").notNull().references(() => patient.id, { onDelete: "cascade" }),
    referredPatientId: text("referred_patient_id").notNull().references(() => patient.id, { onDelete: "cascade" }),
    rewardedAt: timestamp("rewarded_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("patient_referral_referred_uq").on(t.referredPatientId), index("patient_referral_referrer_idx").on(t.referrerPatientId)],
);

/* ===================================================== patient credit */

export type WalletKind = "deposit" | "refund" | "payment" | "loyalty" | "adjust";

/** Money a patient has with the clinic: deposits, advance payments, loyalty credit. Balance = sum(amount). */
export const walletTxn = pgTable(
  "wallet_txn",
  {
    id: text("id").primaryKey(),
    organizationId: org(),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "restrict" }),
    /** Positive adds credit, negative uses or refunds it */
    amount: money("amount").notNull(),
    kind: text("kind").$type<WalletKind>().notNull(),
    /** How money came in or went out (cash, card...) for deposits and refunds */
    method: text("method"),
    cashSessionId: text("cash_session_id").references(() => cashSession.id, { onDelete: "set null" }),
    paymentId: text("payment_id").references(() => payment.id, { onDelete: "set null" }),
    invoiceId: text("invoice_id").references(() => invoice.id, { onDelete: "set null" }),
    note: text("note"),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("wallet_txn_patient_idx").on(t.patientId, t.createdAt), index("wallet_txn_session_idx").on(t.cashSessionId)],
);

/* ========================================================= lab orders */

export type LabKind = "dental" | "medical" | "imaging" | "other";
export type LabStatus = "sent" | "received" | "delivered" | "cancelled";

/** Work sent to an outside lab: crowns and aligners, blood tests, scans... */
export const labOrder = pgTable(
  "lab_order",
  {
    id: text("id").primaryKey(),
    organizationId: org(),
    number: integer("number").notNull(),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "cascade" }),
    labName: text("lab_name").notNull(),
    kind: text("kind").$type<LabKind>().notNull(),
    work: text("work").notNull(),
    /** dental: { teeth?, shade?, material? } */
    details: jsonb("details").$type<Record<string, string>>().notNull().default({}),
    providerUserId: text("provider_user_id").references(() => user.id, { onDelete: "set null" }),
    status: text("status").$type<LabStatus>().notNull().default("sent"),
    sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
    dueOn: date("due_on"),
    receivedAt: timestamp("received_at", { withTimezone: true }),
    cost: money("cost"),
    expenseId: text("expense_id").references(() => expense.id, { onDelete: "set null" }),
    resultNotes: text("result_notes"),
    /** Sample tracking: the code written on the tube, what was taken and when */
    sampleCode: text("sample_code"),
    specimen: text("specimen"),
    collectedAt: timestamp("collected_at", { withTimezone: true }),
    /** Secret link the outside lab uses to type results without an account (/lab/<token>); null = not shared */
    labToken: text("lab_token"),
    /** The lab's own reference for this request */
    externalRef: text("external_ref"),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("lab_order_org_number_uq").on(t.organizationId, t.number), index("lab_order_org_status_idx").on(t.organizationId, t.status, t.dueOn)],
);

/* ===================================================== patient documents */

export type DocumentCategory = "lab" | "imaging" | "report" | "referral" | "id" | "insurance" | "other";

/** Files on the patient's record: lab results, scans, referral letters, ID and insurance cards. Capped in size by the app. */
export const patientDocument = pgTable(
  "patient_document",
  {
    id: text("id").primaryKey(),
    organizationId: org(),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "cascade" }),
    category: text("category").$type<DocumentCategory>().notNull(),
    title: text("title").notNull(),
    fileName: text("file_name").notNull(),
    contentType: text("content_type").notNull(),
    size: integer("size").notNull(),
    bytes: bytea("bytes").notNull(),
    labOrderId: text("lab_order_id").references(() => labOrder.id, { onDelete: "set null" }),
    /** "staff" or "patient" (uploaded from the portal: earlier results, reports, papers) */
    source: text("source").$type<"staff" | "patient">().notNull().default("staff"),
    /** Patient uploads wait for a clinician to look at them */
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewedByUserId: text("reviewed_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("patient_document_patient_idx").on(t.patientId, t.createdAt)],
);
