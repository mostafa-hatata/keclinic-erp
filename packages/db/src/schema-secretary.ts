/**
 * AI WhatsApp secretary and post-visit follow-ups (both run through KeChat).
 *
 * - secretary_settings: one row per clinic: switches, what the AI should know, monthly cap.
 * - wa_conversation: one row per patient phone per clinic. `mode` says who answers: the AI or a person.
 * - wa_message: every message in and out, so the AI keeps context and staff see the chat.
 * - followup_rule: "message the patient N days after a visit", per specialty (defaults by specialty, editable).
 * - followup_send: one planned/sent follow-up per rule per visit, with how the patient answered.
 *
 * AI usage is counted in the shared `counter` table (keys sec:conv:<YYYY-MM>, sec$:<YYYY-MM>).
 */
import { boolean, index, integer, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { appointment, organization, patient, user } from "./schema";
import { integrationConnection } from "./schema-integrations";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

export const secretarySettings = pgTable("secretary_settings", {
  organizationId: text("organization_id")
    .primaryKey()
    .references(() => organization.id, { onDelete: "cascade" }),
  /** The AI answers WhatsApp messages (needs the ai_secretary add-on and a KeChat number) */
  replies: boolean("replies").notNull().default(true),
  /** Post-visit follow-up messages, with the AI reading the answers */
  followUps: boolean("follow_ups").notNull().default(true),
  /** Free text the clinic wants the AI to know: address, parking, payment, policies */
  notes: text("notes"),
  /** Most AI conversations per month, included ones counted (protects the bill) */
  monthlyCap: integer("monthly_cap").notNull().default(1000),
  /** Who gets the hand-off tasks (empty = unassigned, the whole front desk sees them) */
  handoffUserId: text("handoff_user_id").references(() => user.id, { onDelete: "set null" }),
  updatedAt: updatedAt(),
});

export const waConversation = pgTable(
  "wa_conversation",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    connectionId: text("connection_id").references(() => integrationConnection.id, { onDelete: "set null" }),
    /** E.164, or "test:<userId>" for the in-app tester */
    phone: text("phone").notNull(),
    contactName: text("contact_name"),
    patientId: text("patient_id").references(() => patient.id, { onDelete: "set null" }),
    /** ai | human */
    mode: text("mode").notNull().default("ai"),
    handoffReason: text("handoff_reason"),
    handoffAt: timestamp("handoff_at", { withTimezone: true }),
    urgent: boolean("urgent").notNull().default(false),
    lastInboundAt: timestamp("last_inbound_at", { withTimezone: true }),
    lastMessageAt: timestamp("last_message_at", { withTimezone: true }),
    /** Start of the current 24 h billing window (one window = one conversation) */
    windowStartedAt: timestamp("window_started_at", { withTimezone: true }),
    /** AI replies in the current window (capped so one chat can't run up the bill) */
    windowReplies: integer("window_replies").notNull().default(0),
    /** Claimed by a worker until this time (two app instances never answer twice) */
    lockedUntil: timestamp("locked_until", { withTimezone: true }),
    unread: integer("unread").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("wa_conversation_phone_uq").on(t.organizationId, t.phone), index("wa_conversation_org_idx").on(t.organizationId, t.lastMessageAt)],
);

export const waMessage = pgTable(
  "wa_message",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    conversationId: text("conversation_id")
      .notNull()
      .references(() => waConversation.id, { onDelete: "cascade" }),
    /** in | out */
    direction: text("direction").notNull(),
    /** patient | ai | staff | followup | system */
    author: text("author").notNull(),
    body: text("body").notNull(),
    /** in: pending | answered | skipped. out: queued | sent | failed */
    status: text("status").notNull().default("pending"),
    externalId: text("external_id"),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    error: text("error"),
    createdAt: createdAt(),
  },
  (t) => [index("wa_message_conv_idx").on(t.conversationId, t.createdAt), uniqueIndex("wa_message_ext_uq").on(t.organizationId, t.externalId)],
);

export const followupRule = pgTable(
  "followup_rule",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    /** Template key ("dental.d1") so defaults load once; null for the clinic's own */
    key: text("key"),
    /** Specialty of the visit's service; null = every visit */
    specialty: text("specialty"),
    afterDays: integer("after_days").notNull(),
    message: text("message").notNull(),
    active: boolean("active").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("followup_rule_key_uq").on(t.organizationId, t.key), index("followup_rule_org_idx").on(t.organizationId)],
);

export const followupSend = pgTable(
  "followup_send",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    ruleId: text("rule_id")
      .notNull()
      .references(() => followupRule.id, { onDelete: "cascade" }),
    appointmentId: text("appointment_id")
      .notNull()
      .references(() => appointment.id, { onDelete: "cascade" }),
    patientId: text("patient_id")
      .notNull()
      .references(() => patient.id, { onDelete: "cascade" }),
    doctorUserId: text("doctor_user_id").references(() => user.id, { onDelete: "set null" }),
    dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
    /** scheduled | sent | skipped */
    status: text("status").notNull().default("scheduled"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    body: text("body"),
    /** How the patient answered, as the AI read it: ok | concern | urgent */
    replyFlag: text("reply_flag"),
    replySummary: text("reply_summary"),
    repliedAt: timestamp("replied_at", { withTimezone: true }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewedByUserId: text("reviewed_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("followup_send_uq").on(t.ruleId, t.appointmentId),
    index("followup_send_due_idx").on(t.status, t.dueAt),
    index("followup_send_flag_idx").on(t.organizationId, t.replyFlag, t.reviewedAt),
  ],
);
