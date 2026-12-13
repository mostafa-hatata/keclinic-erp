/**
 * Marketing add-ons (the "Marketing" menu): clinic website builder, Google review requests,
 * tracked links and QR codes, lead forms, social content planner, birthdays and occasions,
 * win-back, and the analytics that read from these tables. Each tool is a paid add-on
 * switched on per clinic through clinic_feature (keys mkt_*).
 */
import { boolean, date, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { organization, patient, user } from "./schema";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export type SiteContent = {
  /** Clinic's own words; empty = the specialty's default text */
  headline?: string;
  subheadline?: string;
  about?: string;
  /** Specialty whose texts, icons and FAQ the site uses (defaults to the clinic's first one) */
  specialty?: string;
  /** Language the site is written in */
  lang?: "ar" | "en";
  show?: { prices?: boolean; doctors?: boolean; hours?: boolean; faq?: boolean; form?: boolean; cases?: boolean };
};

/** The clinic's one-page website at /site/<slug>. */
export const clinicSite = pgTable("clinic_site", {
  organizationId: text("organization_id")
    .primaryKey()
    .references(() => organization.id, { onDelete: "cascade" }),
  /** classic | bold | soft | elegant | minimal */
  template: text("template").notNull().default("classic"),
  /** Hex colors, e.g. #0f766e */
  primaryColor: text("primary_color").notNull().default("#0f766e"),
  accentColor: text("accent_color").notNull().default("#f59e0b"),
  content: jsonb("content").$type<SiteContent>().notNull().default({}),
  published: boolean("published").notNull().default(false),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export type MarketingSettings = {
  /** Google "write a review" link of the clinic's Business Profile */
  googleReviewUrl?: string;
  /** Ratings at or above this go to Google; below it stay private with the clinic (default 4) */
  reviewThreshold?: number;
  reviewMessage?: string;
  birthdayMessage?: string;
  winbackMessage?: string;
  /** Months since the last visit after which a patient counts as lapsed (default 6) */
  winbackMonths?: number;
};

export const marketingSettings = pgTable("marketing_settings", {
  organizationId: text("organization_id")
    .primaryKey()
    .references(() => organization.id, { onDelete: "cascade" }),
  data: jsonb("data").$type<MarketingSettings>().notNull().default({}),
});

/** A short tracked link at /go/<code> (also printed as a QR code). */
export const mktLink = pgTable(
  "mkt_link",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    /** site | booking | whatsapp | review | form | custom */
    target: text("target").notNull(),
    /** custom URL, or the form id when target = form */
    url: text("url"),
    /** Where the link is used: instagram, flyer, facebook, google, tiktok... (becomes utm_source) */
    channel: text("channel").notNull().default("other"),
    clicks: integer("clicks").notNull().default(0),
    active: boolean("active").notNull().default(true),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("mkt_link_code_uq").on(t.code), index("mkt_link_org_idx").on(t.organizationId)],
);

/** An embeddable lead form at /f/<id>; every answer becomes a CRM lead. */
export const mktForm = pgTable(
  "mkt_form",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    title: text("title").notNull(),
    askEmail: boolean("ask_email").notNull().default(false),
    askService: boolean("ask_service").notNull().default(true),
    askMessage: boolean("ask_message").notNull().default(true),
    thanks: text("thanks"),
    color: text("color").notNull().default("#0f766e"),
    submissions: integer("submissions").notNull().default(0),
    active: boolean("active").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [index("mkt_form_org_idx").on(t.organizationId)],
);

/**
 * Raw marketing events for the analytics pages: site_view, link_click, form_submit,
 * site_lead, review_open, review_google, review_private, booking_view.
 */
export const mktEvent = pgTable(
  "mkt_event",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    /** link id, form id... */
    refId: text("ref_id"),
    /** utm_source, link channel, or the referring site's host */
    source: text("source"),
    createdAt: createdAt(),
  },
  (t) => [index("mkt_event_org_kind_idx").on(t.organizationId, t.kind, t.createdAt)],
);

/** Ratings left on the review page /r/<slug>. High ones are sent on to Google; low ones stay private. */
export const mktReview = pgTable(
  "mkt_review",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    patientId: text("patient_id").references(() => patient.id, { onDelete: "set null" }),
    rating: integer("rating").notNull(),
    comment: text("comment"),
    name: text("name"),
    phone: text("phone"),
    sentToGoogle: boolean("sent_to_google").notNull().default(false),
    handledAt: timestamp("handled_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("mkt_review_org_idx").on(t.organizationId, t.createdAt)],
);

/** A planned social media post (content calendar). */
export const mktPost = pgTable(
  "mkt_post",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    day: date("day").notNull(),
    /** instagram | facebook | tiktok | whatsapp_status | google */
    channel: text("channel").notNull(),
    title: text("title").notNull(),
    caption: text("caption"),
    /** planned | posted */
    status: text("status").notNull().default("planned"),
    createdAt: createdAt(),
  },
  (t) => [index("mkt_post_org_day_idx").on(t.organizationId, t.day)],
);

/** Who was contacted by which tool, so "came back" and "already greeted" can be measured. */
export const mktOutreach = pgTable(
  "mkt_outreach",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "cascade" }),
    /** birthday | occasion | winback | review */
    kind: text("kind").notNull(),
    /** whatsapp_link | queued */
    via: text("via").notNull().default("whatsapp_link"),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("mkt_outreach_org_kind_idx").on(t.organizationId, t.kind, t.createdAt), index("mkt_outreach_patient_idx").on(t.patientId)],
);
