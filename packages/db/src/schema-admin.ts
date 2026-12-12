/**
 * Platform owner's admin area (admin.keclinic.online): private notes on a clinic, and
 * announcements every clinic sees as a banner at the top of the app.
 */
import { boolean, index, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { organization } from "./schema";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

/** Internal note about a clinic (support calls, sales follow-ups). Only the admin sees it. */
export const adminNote = pgTable(
  "admin_note",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    authorEmail: text("author_email").notNull(),
    body: text("body").notNull(),
    pinned: boolean("pinned").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("admin_note_org_idx").on(t.organizationId, t.createdAt)],
);

export type AnnouncementText = Partial<Record<"ar" | "en" | "ru" | "de", string>>;

/** A banner shown inside every clinic's app while active and inside its time window. */
export const announcement = pgTable(
  "announcement",
  {
    id: text("id").primaryKey(),
    /** One message per language; the app falls back to English, then Arabic. */
    message: jsonb("message").$type<AnnouncementText>().notNull(),
    /** info | warn | success */
    tone: text("tone").notNull().default("info"),
    /** Optional link, e.g. a changelog entry */
    href: text("href"),
    /** null = every country */
    country: text("country"),
    active: boolean("active").notNull().default(true),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull().defaultNow(),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    createdByEmail: text("created_by_email").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("announcement_active_idx").on(t.active, t.startsAt)],
);

/**
 * People the owner lets into the admin area. Owners themselves come from SUPER_ADMIN_EMAILS
 * and are not stored here. Everyone must sign in with Google using this exact email.
 */
export const adminMember = pgTable("admin_member", {
  /** Lower-case email */
  email: text("email").primaryKey(),
  /** admin: can change things; viewer: can only look */
  role: text("role").notNull().default("viewer"),
  addedByEmail: text("added_by_email").notNull(),
  createdAt: createdAt(),
});
