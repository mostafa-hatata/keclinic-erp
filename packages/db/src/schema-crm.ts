/**
 * CRM module tables (leads, follow-up tasks, recalls, campaigns, segments, outbox).
 * Kept apart from schema.ts so the CRM can evolve without touching core tables.
 * Everything is scoped by `organizationId`, like the rest of the schema.
 */
import { boolean, index, integer, jsonb, numeric, pgEnum, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { appointment, organization, patient, service, user } from "./schema";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

export const leadStageEnum = pgEnum("crm_lead_stage", ["new", "contacted", "interested", "booked", "converted", "lost"]);

/** Campaigns: paid ads (spend for ROI) and outreach blasts to a segment. */
export const crmCampaign = pgTable(
  "crm_campaign",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    /** meta_ads | google_ads | tiktok_ads | snapchat_ads | whatsapp | sms | offline | referral | other */
    channel: text("channel").notNull(),
    /** Optional specialty this campaign targets (aesthetics, dental...) */
    specialty: text("specialty"),
    serviceId: text("service_id").references(() => service.id, { onDelete: "set null" }),
    segmentId: text("segment_id"),
    /** utm_campaign value that links website / ad leads to this campaign automatically */
    utmCampaign: text("utm_campaign"),
    spend: numeric("spend", { precision: 12, scale: 2 }).notNull().default("0"),
    message: text("message"),
    startsOn: timestamp("starts_on", { withTimezone: true }),
    endsOn: timestamp("ends_on", { withTimezone: true }),
    active: boolean("active").notNull().default(true),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("crm_campaign_org_idx").on(t.organizationId), index("crm_campaign_utm_idx").on(t.organizationId, t.utmCampaign)],
);

/** A prospective patient, from an ad, WhatsApp, the website, a call or a walk-in. */
export const crmLead = pgTable(
  "crm_lead",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    fullName: text("full_name").notNull(),
    phone: text("phone").notNull(),
    email: text("email"),
    gender: text("gender"),
    /** meta_ads | google_ads | tiktok_ads | snapchat_ads | instagram | facebook | whatsapp | website | walk_in | phone_call | referral | other */
    source: text("source").notNull().default("other"),
    campaignId: text("campaign_id").references(() => crmCampaign.id, { onDelete: "set null" }),
    utm: jsonb("utm"),
    /** Specialty the lead asked about, and the service if known */
    specialty: text("specialty"),
    serviceId: text("service_id").references(() => service.id, { onDelete: "set null" }),
    stage: leadStageEnum("stage").notNull().default("new"),
    lostReason: text("lost_reason"),
    /** Expected value, for pipeline totals */
    value: numeric("value", { precision: 12, scale: 2 }),
    ownerUserId: text("owner_user_id").references(() => user.id, { onDelete: "set null" }),
    patientId: text("patient_id").references(() => patient.id, { onDelete: "set null" }),
    nextFollowUpAt: timestamp("next_follow_up_at", { withTimezone: true }),
    lastContactAt: timestamp("last_contact_at", { withTimezone: true }),
    convertedAt: timestamp("converted_at", { withTimezone: true }),
    firstMessage: text("first_message"),
    notes: text("notes"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("crm_lead_org_stage_idx").on(t.organizationId, t.stage),
    index("crm_lead_org_phone_idx").on(t.organizationId, t.phone),
    index("crm_lead_org_created_idx").on(t.organizationId, t.createdAt),
    index("crm_lead_campaign_idx").on(t.campaignId),
  ],
);

/** Timeline of everything that happened with a lead or a patient (calls, messages, notes, stage changes). */
export const crmActivity = pgTable(
  "crm_activity",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    leadId: text("lead_id").references(() => crmLead.id, { onDelete: "cascade" }),
    patientId: text("patient_id").references(() => patient.id, { onDelete: "cascade" }),
    /** note | call | whatsapp | sms | visit | stage | task | system */
    type: text("type").notNull(),
    /** For calls/messages: answered | no_answer | interested | not_interested | booked | callback */
    outcome: text("outcome"),
    body: text("body"),
    data: jsonb("data"),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("crm_activity_lead_idx").on(t.leadId), index("crm_activity_patient_idx").on(t.patientId), index("crm_activity_org_created_idx").on(t.organizationId, t.createdAt)],
);

export const taskStatusEnum = pgEnum("crm_task_status", ["open", "done", "cancelled"]);

/** A follow-up someone has to do: call back a lead, check on a patient after a procedure... */
export const crmTask = pgTable(
  "crm_task",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    leadId: text("lead_id").references(() => crmLead.id, { onDelete: "cascade" }),
    patientId: text("patient_id").references(() => patient.id, { onDelete: "cascade" }),
    recallId: text("recall_id"),
    title: text("title").notNull(),
    /** call | whatsapp | follow_up | review | other */
    type: text("type").notNull().default("call"),
    dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
    assignedUserId: text("assigned_user_id").references(() => user.id, { onDelete: "set null" }),
    status: taskStatusEnum("status").notNull().default("open"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    outcome: text("outcome"),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("crm_task_org_due_idx").on(t.organizationId, t.status, t.dueAt), index("crm_task_lead_idx").on(t.leadId), index("crm_task_patient_idx").on(t.patientId)],
);

/**
 * When to bring a patient back after a service, per specialty: dental cleaning
 * every 6 months, botox every 4 months, next laser session after 5 weeks...
 * Loaded from crm-templates.ts per clinic specialty; every rule stays editable.
 */
export const crmRecallRule = pgTable(
  "crm_recall_rule",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    /** Template key ("dental.cleaning") so defaults load once; null for rules the clinic adds */
    key: text("key"),
    specialty: text("specialty"),
    name: text("name").notNull(),
    /** Matches services by category (e.g. "injectables") ... */
    serviceCategory: text("service_category"),
    /** ... or by English name keyword ("botox") ... */
    serviceKeyword: text("service_keyword"),
    /** ... or one exact service */
    serviceId: text("service_id").references(() => service.id, { onDelete: "cascade" }),
    /** recall (come back for the same treatment) | aftercare (check-in after a procedure) */
    kind: text("kind").notNull().default("recall"),
    intervalDays: integer("interval_days").notNull(),
    message: text("message"),
    active: boolean("active").notNull().default(true),
    /** Send the WhatsApp reminder on its own when the recall falls due (needs WhatsApp connected) */
    autoSend: boolean("auto_send").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("crm_recall_rule_org_idx").on(t.organizationId), uniqueIndex("crm_recall_rule_org_key_uq").on(t.organizationId, t.key)],
);

export const recallStatusEnum = pgEnum("crm_recall_status", ["due", "contacted", "booked", "dismissed"]);

/** One patient due back, created from a completed visit and a recall rule. */
export const crmRecall = pgTable(
  "crm_recall",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "cascade" }),
    ruleId: text("rule_id").notNull().references(() => crmRecallRule.id, { onDelete: "cascade" }),
    sourceAppointmentId: text("source_appointment_id").notNull().references(() => appointment.id, { onDelete: "cascade" }),
    serviceId: text("service_id").references(() => service.id, { onDelete: "set null" }),
    dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
    status: recallStatusEnum("status").notNull().default("due"),
    bookedAppointmentId: text("booked_appointment_id").references(() => appointment.id, { onDelete: "set null" }),
    contactedAt: timestamp("contacted_at", { withTimezone: true }),
    note: text("note"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("crm_recall_rule_appt_uq").on(t.ruleId, t.sourceAppointmentId),
    index("crm_recall_org_due_idx").on(t.organizationId, t.status, t.dueAt),
    index("crm_recall_patient_idx").on(t.patientId),
  ],
);

/** Saved patient filter (lapsed 6 months, botox patients, unfinished packages...). */
export const crmSegment = pgTable(
  "crm_segment",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    filters: jsonb("filters").notNull(),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("crm_segment_org_idx").on(t.organizationId)],
);

export const messageStatusEnum = pgEnum("crm_message_status", ["queued", "sent", "delivered", "failed", "cancelled"]);

/**
 * Outbox of messages the CRM wants sent. The CRM only queues rows; a messaging
 * integration (KeChat WhatsApp) picks up `queued` rows and marks them with markMessage().
 */
export const crmMessage = pgTable(
  "crm_message",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    /** whatsapp | sms */
    channel: text("channel").notNull().default("whatsapp"),
    toPhone: text("to_phone").notNull(),
    body: text("body").notNull(),
    status: messageStatusEnum("status").notNull().default("queued"),
    leadId: text("lead_id").references(() => crmLead.id, { onDelete: "set null" }),
    patientId: text("patient_id").references(() => patient.id, { onDelete: "set null" }),
    campaignId: text("campaign_id").references(() => crmCampaign.id, { onDelete: "set null" }),
    recallId: text("recall_id").references(() => crmRecall.id, { onDelete: "set null" }),
    providerMessageId: text("provider_message_id"),
    error: text("error"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("crm_message_status_idx").on(t.status, t.createdAt), index("crm_message_org_idx").on(t.organizationId, t.createdAt)],
);

/** Per-clinic CRM switches: who gets new leads, and the daily cap and hours for automatic reminders. */
export const crmSettings = pgTable("crm_settings", {
  organizationId: text("organization_id").primaryKey().references(() => organization.id, { onDelete: "cascade" }),
  /** none | round_robin: leads that arrive without an owner (WhatsApp, website, ads) go to the next team member */
  leadAssign: text("lead_assign").notNull().default("none"),
  /** Roles that receive round-robin leads (comma separated) */
  assignRoles: text("assign_roles").notNull().default("reception,admin,owner"),
  lastAssignedUserId: text("last_assigned_user_id"),
  /** Automatic recall reminders: at most this many a day, sent between these local hours */
  autoDailyCap: integer("auto_daily_cap").notNull().default(40),
  autoFromHour: integer("auto_from_hour").notNull().default(11),
  autoToHour: integer("auto_to_hour").notNull().default(20),
  updatedAt: updatedAt(),
});
