import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db, newId, schema } from "@keclinic/db";
import { costMicroUsd, doctorSpendKey, usd } from "@/lib/ai-cost";
import type { AiKind } from "@/lib/ai-plan";
import { env } from "@/lib/env";
import { AI_USD_CAP } from "@/lib/pricing";
import { todayIn } from "@/lib/time";
import type { ClinicContext } from "./tenant";

/**
 * One place for the AI spend rule: each person's AI calls in a month may cost at most
 * AI_USD_CAP (10% of the add-on price, so the add-on keeps a 90% margin).
 */
const monthOf = (ctx: ClinicContext) => todayIn(ctx.settings.timezone).slice(0, 7);

export function aiCapUsd(ctx: ClinicContext): number {
  return env.aiUsdCapPerDoctor ?? AI_USD_CAP[ctx.settings.country];
}

/** USD this person has spent on AI in this clinic this month. */
export async function aiSpentUsd(ctx: ClinicContext): Promise<number> {
  const [row] = await db
    .select({ value: schema.counter.value })
    .from(schema.counter)
    .where(and(eq(schema.counter.organizationId, ctx.orgId), eq(schema.counter.key, doctorSpendKey(ctx.user.id, monthOf(ctx)))));
  return usd(row?.value ?? 0);
}

export async function aiBudgetLeft(ctx: ClinicContext): Promise<boolean> {
  return (await aiSpentUsd(ctx)) < aiCapUsd(ctx);
}

/** Logs one AI call and adds its cost to this person's monthly spend. Returns the cost in USD. */
export async function recordAiUsage(ctx: ClinicContext, kind: AiKind, model: string, inputTokens: number, outputTokens: number): Promise<number> {
  const micro = costMicroUsd(inputTokens, outputTokens, env.aiPriceInPerMTok, env.aiPriceOutPerMTok);
  const key = doctorSpendKey(ctx.user.id, monthOf(ctx));
  await db
    .insert(schema.counter)
    .values({ organizationId: ctx.orgId, key, value: micro })
    .onConflictDoUpdate({ target: [schema.counter.organizationId, schema.counter.key], set: { value: sql`${schema.counter.value} + ${micro}` } });
  await db.insert(schema.aiUsage).values({ id: newId("aiu"), organizationId: ctx.orgId, userId: ctx.user.id, kind, model, inputTokens, outputTokens, costMicroUsd: micro });
  return usd(micro);
}

/** This month's AI calls in the clinic, by kind (for the settings card). */
export async function aiUsageThisMonth(ctx: ClinicContext) {
  const start = `${monthOf(ctx)}-01`;
  const rows = await db
    .select({ kind: schema.aiUsage.kind, n: sql<number>`count(*)::int`, micro: sql<number>`coalesce(sum(${schema.aiUsage.costMicroUsd}), 0)::int` })
    .from(schema.aiUsage)
    .where(and(eq(schema.aiUsage.organizationId, ctx.orgId), sql`${schema.aiUsage.createdAt} >= (${start}::date at time zone ${ctx.settings.timezone})`))
    .groupBy(schema.aiUsage.kind);
  return Object.fromEntries(rows.map((r) => [r.kind, { n: r.n, usd: usd(r.micro) }])) as Partial<Record<AiKind, { n: number; usd: number }>>;
}
