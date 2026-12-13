import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@keclinic/db";
import { costMicroUsd } from "@/lib/ai-cost";
import { env } from "@/lib/env";
import { resolveFeatures, type Plan } from "@/server/plans";

/** AI usage of the secretary per clinic and month, in the shared `counter` table. */
export const monthKey = (timeZone: string, now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit" }).format(now).slice(0, 7);
export const convKey = (month: string) => `sec:conv:${month}`;
export const spendKey = (month: string) => `sec$:${month}`;

async function bump(orgId: string, key: string, by: number) {
  await db
    .insert(schema.counter)
    .values({ organizationId: orgId, key, value: by })
    .onConflictDoUpdate({ target: [schema.counter.organizationId, schema.counter.key], set: { value: sql`${schema.counter.value} + ${by}` } });
}

export async function usage(orgId: string, month: string) {
  const rows = await db
    .select({ key: schema.counter.key, value: schema.counter.value })
    .from(schema.counter)
    .where(and(eq(schema.counter.organizationId, orgId), sql`${schema.counter.key} in (${convKey(month)}, ${spendKey(month)})`));
  const get = (k: string) => rows.find((r) => r.key === k)?.value ?? 0;
  return { conversations: get(convKey(month)), spendMicroUsd: get(spendKey(month)) };
}

export const countConversation = (orgId: string, month: string) => bump(orgId, convKey(month), 1);

export async function addSpend(orgId: string, month: string, inputTokens: number, outputTokens: number) {
  const micro = costMicroUsd(inputTokens, outputTokens, env.aiPriceInPerMTok, env.aiPriceOutPerMTok);
  if (micro > 0) await bump(orgId, spendKey(month), micro);
  return micro;
}

/** Features of a clinic outside a request (worker, webhooks). */
export async function clinicFeatures(orgId: string) {
  const [s] = await db.select({ plan: schema.clinicSettings.plan }).from(schema.clinicSettings).where(eq(schema.clinicSettings.organizationId, orgId)).limit(1);
  if (!s) return new Set<string>();
  const overrides = await db
    .select({ feature: schema.clinicFeature.feature, enabled: schema.clinicFeature.enabled })
    .from(schema.clinicFeature)
    .where(eq(schema.clinicFeature.organizationId, orgId));
  return resolveFeatures(s.plan as Plan, overrides) as Set<string>;
}

export async function secretarySettings(orgId: string) {
  const [s] = await db.select().from(schema.secretarySettings).where(eq(schema.secretarySettings.organizationId, orgId)).limit(1);
  return s ?? { organizationId: orgId, replies: true, followUps: true, notes: null, monthlyCap: 1000, handoffUserId: null, updatedAt: new Date() };
}
