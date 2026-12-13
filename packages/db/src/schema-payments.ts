/**
 * Online payments: deposits, packages and invoice balances that patients pay from a link
 * (booking page, WhatsApp, the AI secretary). Kept apart from schema.ts like the CRM.
 *
 * - payment_account: a clinic's own merchant account at a provider (Paymob, Fawry) or its
 *   InstaPay address. Money goes straight to the clinic; KeClinic never holds it.
 *   Secrets are stored encrypted by the app (see apps/platform/src/server/integrations/crypto.ts).
 * - payment_link: one amount a patient should pay, opened at /pay/<token>.
 * - payment_attempt: each try at a provider (Paymob intention, Fawry reference) or an
 *   InstaPay screenshot the patient sent; the link is paid when one attempt succeeds.
 */
import { boolean, customType, index, jsonb, numeric, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { appointment, invoice, organization, patient, servicePackage, user } from "./schema";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());
const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "bytea" });
const org = () => text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" });

export type PaymentProvider = "paymob" | "fawry" | "instapay";
export type PaymentPurpose = "deposit" | "package" | "balance" | "custom";
export type PaymentLinkStatus = "pending" | "pending_review" | "paid" | "expired" | "cancelled";
export type PaymentAttemptStatus = "pending" | "pending_review" | "paid" | "failed" | "rejected";

/** Public, non-secret part of a clinic's payment setup (shown in settings). */
export type PaymentAccountConfig = {
  /** Paymob: integration ids to offer (card, wallet, kiosk, valU, Souhoola, Tabby, Tamara...) */
  integrationIds?: number[];
  /** Paymob public key (pk_...), used in the checkout URL */
  publicKey?: string;
  /** Fawry: merchant code; true while testing on Fawry's staging server */
  merchantCode?: string;
  sandbox?: boolean;
  /** InstaPay: where patients send money */
  ipa?: string;
  phone?: string;
  accountName?: string;
  /** InstaPay payment link (ipn.eg/...) the clinic copies from its bank app */
  link?: string;
  /** Confirm by itself when the AI reads a clean match (amount, receiver, fresh date, new reference) */
  autoConfirm?: boolean;
};

export const paymentAccount = pgTable(
  "payment_account",
  {
    id: text("id").primaryKey(),
    organizationId: org(),
    provider: text("provider").$type<PaymentProvider>().notNull(),
    enabled: boolean("enabled").notNull().default(true),
    config: jsonb("config").$type<PaymentAccountConfig>().notNull().default({}),
    /** Encrypted JSON: Paymob { secretKey, hmacSecret }, Fawry { secureKey } */
    secretsEnc: text("secrets_enc"),
    /** Unguessable part of the webhook URL we give the provider */
    hookToken: text("hook_token").notNull(),
    lastError: text("last_error"),
    updatedByUserId: text("updated_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("payment_account_org_provider_uq").on(t.organizationId, t.provider), uniqueIndex("payment_account_hook_uq").on(t.hookToken)],
);

/** Deposit and link rules, one row per clinic. */
export type PaymentRules = {
  /** Online bookings ask for a deposit: none, a fixed amount, or a percent of the service price */
  depositMode?: "none" | "fixed" | "percent";
  depositValue?: number;
  /** Hours a link stays open (default 24; booking deposits default 2) */
  linkHours?: number;
  bookingLinkHours?: number;
  /** Cancel an online booking whose deposit was not paid in time */
  cancelUnpaid?: boolean;
  /** Show the clinic's packages on the booking page so patients can buy one */
  sellPackagesOnline?: boolean;
};

export const paymentLink = pgTable(
  "payment_link",
  {
    id: text("id").primaryKey(),
    organizationId: org(),
    /** Secret in the public URL /pay/<token> */
    token: text("token").notNull(),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "restrict" }),
    purpose: text("purpose").$type<PaymentPurpose>().notNull(),
    appointmentId: text("appointment_id").references(() => appointment.id, { onDelete: "set null" }),
    invoiceId: text("invoice_id").references(() => invoice.id, { onDelete: "set null" }),
    packageId: text("package_id").references(() => servicePackage.id, { onDelete: "set null" }),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    currency: text("currency").notNull(),
    description: text("description").notNull(),
    status: text("status").$type<PaymentLinkStatus>().notNull().default("pending"),
    /** Providers this link offers; empty = every one the clinic has on */
    providers: text("providers").array().notNull().default([]),
    /** staff | booking | kechat | api */
    source: text("source").notNull().default("staff"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    /** Cancel the appointment when the link expires unpaid (booking deposits) */
    cancelOnExpiry: boolean("cancel_on_expiry").notNull().default(false),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    paidVia: text("paid_via").$type<PaymentProvider>(),
    /** What paying created: wallet_txn (deposit), invoice (package) or payment (balance) */
    resultRef: text("result_ref"),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("payment_link_token_uq").on(t.token),
    index("payment_link_org_created_idx").on(t.organizationId, t.createdAt),
    index("payment_link_status_exp_idx").on(t.status, t.expiresAt),
    index("payment_link_appointment_idx").on(t.appointmentId),
  ],
);

/** What the AI read from an InstaPay screenshot. */
export type InstapayCheck = {
  amount?: number | null;
  receiver?: string | null;
  sender?: string | null;
  reference?: string | null;
  date?: string | null;
  looksEdited?: boolean;
  /** Problems found: amount_low, wrong_receiver, old_date, duplicate_reference, unreadable, not_instapay */
  issues: string[];
  model?: string;
};

export const paymentAttempt = pgTable(
  "payment_attempt",
  {
    id: text("id").primaryKey(),
    organizationId: org(),
    linkId: text("link_id").notNull().references(() => paymentLink.id, { onDelete: "cascade" }),
    provider: text("provider").$type<PaymentProvider>().notNull(),
    status: text("status").$type<PaymentAttemptStatus>().notNull().default("pending"),
    /** Paymob intention id / order id, Fawry reference number, InstaPay transaction reference */
    externalId: text("external_id"),
    /** Paymob card/wallet/valU..., Fawry PAYATFAWRY... */
    method: text("method"),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    /** InstaPay: the address or phone the patient says they paid from */
    senderHandle: text("sender_handle"),
    proofType: text("proof_type"),
    proofBytes: bytea("proof_bytes"),
    check: jsonb("check").$type<InstapayCheck>(),
    reviewedByUserId: text("reviewed_by_user_id").references(() => user.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    rejectReason: text("reject_reason"),
    raw: jsonb("raw"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("payment_attempt_link_idx").on(t.linkId),
    index("payment_attempt_org_status_idx").on(t.organizationId, t.status),
    uniqueIndex("payment_attempt_ext_uq").on(t.organizationId, t.provider, t.externalId),
  ],
);

export const paymentSettings = pgTable("payment_settings", {
  organizationId: text("organization_id").primaryKey().references(() => organization.id, { onDelete: "cascade" }),
  rules: jsonb("rules").$type<PaymentRules>().notNull().default({}),
  updatedAt: updatedAt(),
});

