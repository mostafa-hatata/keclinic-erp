/**
 * Integrations with partner apps (KeChat WhatsApp, KePixel analytics).
 * Kept apart from schema.ts like the CRM. Everything is scoped by `organizationId`.
 *
 * - integration_connection: one row per connected partner account (a KeChat workspace,
 *   a KePixel workspace). Tokens and secrets are stored encrypted by the app.
 * - integration_api_key: keys partners use to call KeClinic's public API (/api/v1). Only a hash is kept.
 * - integration_event: outbox of events to deliver to partners. Rows are added by database
 *   triggers (see the migration), so every code path that books, cancels or gets paid is covered.
 * - integration_inbound: ids of partner webhook events already handled (dedupe).
 * - ad_spend: daily campaign spend pulled from KePixel, for cost per patient.
 */
import { date, index, integer, jsonb, numeric, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { organization, user } from "./schema";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

export const integrationConnection = pgTable(
  "integration_connection",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    /** kechat | kepixel */
    provider: text("provider").notNull(),
    /** pending (number or ad accounts not set up yet) | active | error | disconnected */
    status: text("status").notNull().default("pending"),
    /** Partner workspace id */
    externalId: text("external_id").notNull(),
    accountName: text("account_name"),
    accessTokenEnc: text("access_token_enc"),
    refreshTokenEnc: text("refresh_token_enc"),
    tokenExpiresAt: timestamp("token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    /** Secret the partner signs its webhooks to us with (encrypted) */
    inboundSecretEnc: text("inbound_secret_enc"),
    /** Where we send our webhooks and the secret we sign them with (encrypted), when the partner gives them */
    outboundUrl: text("outbound_url"),
    outboundSecretEnc: text("outbound_secret_enc"),
    /** Provider details: phone numbers, chosen doctors, message switches, setup link... */
    settings: jsonb("settings").notNull().default({}),
    lastError: text("last_error"),
    lastSyncAt: timestamp("last_sync_at", { withTimezone: true }),
    connectedByUserId: text("connected_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("integration_connection_ext_uq").on(t.organizationId, t.provider, t.externalId),
    index("integration_connection_org_idx").on(t.organizationId, t.provider),
  ],
);

export const integrationApiKey = pgTable(
  "integration_api_key",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    connectionId: text("connection_id").references(() => integrationConnection.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    /** First characters, to recognise a key in lists */
    prefix: text("prefix").notNull(),
    /** sha256 hex of the full key */
    hash: text("hash").notNull(),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("integration_api_key_hash_uq").on(t.hash), index("integration_api_key_org_idx").on(t.organizationId)],
);

export const integrationEvent = pgTable(
  "integration_event",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    connectionId: text("connection_id").notNull().references(() => integrationConnection.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    /** appointment.created | appointment.updated | appointment.cancelled | appointment.completed | appointment.no_show | invoice.paid | lead.created */
    type: text("type").notNull(),
    entityId: text("entity_id").notNull(),
    /** pending | sent | failed (retrying) | dead | skipped */
    status: text("status").notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    nextAttemptAt: timestamp("next_attempt_at", { withTimezone: true }).notNull().defaultNow(),
    lastError: text("last_error"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("integration_event_due_idx").on(t.status, t.nextAttemptAt), index("integration_event_conn_idx").on(t.connectionId, t.createdAt)],
);

export const integrationInbound = pgTable("integration_inbound", {
  /** provider:event id */
  id: text("id").primaryKey(),
  connectionId: text("connection_id").references(() => integrationConnection.id, { onDelete: "cascade" }),
  type: text("type"),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
});

export const adSpend = pgTable(
  "ad_spend",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    /** meta | google | tiktok | snap */
    platform: text("platform").notNull(),
    campaignId: text("campaign_id").notNull(),
    campaignName: text("campaign_name"),
    day: date("day").notNull(),
    spend: numeric("spend", { precision: 14, scale: 2 }).notNull().default("0"),
    currency: text("currency"),
    clicks: integer("clicks").notNull().default(0),
    impressions: integer("impressions").notNull().default(0),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("ad_spend_uq").on(t.organizationId, t.platform, t.campaignId, t.day)],
);
