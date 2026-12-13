/**
 * No-show prediction: what the clinic did about a visit that will likely be missed
 * (extra confirmation, deposit request, waitlist standby), and the clinic's automation settings.
 * The risk score itself is computed live from history (apps/platform/src/lib/no-show.ts).
 */
import { boolean, index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { appointment, organization, user } from "./schema";

export type NoShowActionKind = "confirm_sent" | "deposit_requested" | "standby_offered";

export const noShowAction = pgTable(
  "no_show_action",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    appointmentId: text("appointment_id").notNull().references(() => appointment.id, { onDelete: "cascade" }),
    kind: text("kind").$type<NoShowActionKind>().notNull(),
    /** Risk score (0-100) when the action was taken, to measure later whether it helped */
    score: integer("score").notNull(),
    /** Null = sent automatically */
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    /** whatsapp_kechat | whatsapp_link */
    channel: text("channel"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("no_show_action_appt_idx").on(t.appointmentId), index("no_show_action_org_idx").on(t.organizationId, t.createdAt)],
);

export const noShowSetting = pgTable("no_show_setting", {
  organizationId: text("organization_id").primaryKey().references(() => organization.id, { onDelete: "cascade" }),
  /** Send an extra WhatsApp confirmation (through KeChat) the day before to high-risk visits */
  autoConfirm: boolean("auto_confirm").notNull().default(true),
  /** Score from which a visit counts as high risk */
  highFrom: integer("high_from").notNull().default(40),
  /** Score from which the desk is told to ask for a deposit */
  depositFrom: integer("deposit_from").notNull().default(55),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
