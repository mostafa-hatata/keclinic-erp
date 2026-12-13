/**
 * AI assistant add-on: the weekly financial report the "AI financial manager" writes for a clinic,
 * and a usage log so every AI action (voice note, question, report, summary) is priced at its real cost.
 * The add-on is switched on per clinic through clinic_feature (key ai_assistant).
 */
import { date, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { organization, user } from "./schema";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export type AiReportContent = {
  headline: string;
  wins: string[];
  watch: string[];
  actions: string[];
};

/** One finished week (Saturday to Friday, clinic time) per clinic and language. */
export const aiReport = pgTable(
  "ai_report",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    weekStart: date("week_start").notNull(),
    locale: text("locale").notNull(),
    /** The numbers the text was written from (computed, not AI) */
    metrics: jsonb("metrics").notNull(),
    content: jsonb("content").$type<AiReportContent>().notNull(),
    model: text("model").notNull(),
    inputTokens: integer("input_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("ai_report_org_week_locale_uq").on(t.organizationId, t.weekStart, t.locale)],
);

/** Every paid AI call: what it was, who ran it, tokens and cost in micro-dollars (1e-6 USD). */
export const aiUsage = pgTable(
  "ai_usage",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    /** summary | dictation | ask | report */
    kind: text("kind").notNull(),
    model: text("model").notNull(),
    inputTokens: integer("input_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
    costMicroUsd: integer("cost_micro_usd").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index("ai_usage_org_created_idx").on(t.organizationId, t.createdAt)],
);
