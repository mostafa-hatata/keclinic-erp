import "server-only";
import { and, eq } from "drizzle-orm";
import { db, newId, schema } from "@keclinic/db";
import type { PaymentAccountConfig, PaymentProvider, PaymentRules } from "@keclinic/db/schema";
import { depositFor, PROVIDERS_BY_COUNTRY, type Country } from "@/lib/payments";
import { decrypt, encrypt, randomToken } from "@/server/integrations/crypto";

/** A clinic's payment accounts (its own merchant accounts; money never passes through KeClinic). */

export type Secrets = { secretKey?: string; hmacSecret?: string; secureKey?: string };
export type Account = { id: string; orgId: string; provider: PaymentProvider; enabled: boolean; config: PaymentAccountConfig; secrets: Secrets; hookToken: string; lastError: string | null };

export async function paymentAccounts(orgId: string): Promise<Account[]> {
  const rows = await db.select().from(schema.paymentAccount).where(eq(schema.paymentAccount.organizationId, orgId));
  return rows.map((r) => {
    let secrets: Secrets = {};
    try {
      secrets = JSON.parse(decrypt(r.secretsEnc) ?? "{}");
    } catch {}
    return { id: r.id, orgId: r.organizationId, provider: r.provider, enabled: r.enabled, config: r.config ?? {}, secrets, hookToken: r.hookToken, lastError: r.lastError };
  });
}

/** True when the provider has what it needs to take a payment. */
export function ready(a: Account | undefined): a is Account {
  if (!a?.enabled) return false;
  if (a.provider === "paymob") return !!(a.secrets.secretKey && a.secrets.hmacSecret && a.config.publicKey && a.config.integrationIds?.length);
  if (a.provider === "fawry") return !!(a.secrets.secureKey && a.config.merchantCode);
  return !!(a.config.ipa || a.config.phone || a.config.link);
}

/** Providers a patient can use right now at this clinic, in display order. */
export async function activeProviders(orgId: string, country: Country) {
  const all = await paymentAccounts(orgId);
  return PROVIDERS_BY_COUNTRY[country].map((p) => all.find((a) => a.provider === p)).filter(ready);
}

export async function accountByHook(provider: PaymentProvider, hookToken: string) {
  if (!/^[A-Za-z0-9_-]{20,80}$/.test(hookToken)) return null;
  const [r] = await db
    .select({ orgId: schema.paymentAccount.organizationId })
    .from(schema.paymentAccount)
    .where(and(eq(schema.paymentAccount.hookToken, hookToken), eq(schema.paymentAccount.provider, provider)))
    .limit(1);
  if (!r) return null;
  return (await paymentAccounts(r.orgId)).find((a) => a.provider === provider) ?? null;
}

/** Saves a provider's settings. Blank secret fields keep the saved value. */
export async function saveAccount(input: { orgId: string; userId: string; provider: PaymentProvider; enabled: boolean; config: PaymentAccountConfig; secrets: Secrets }) {
  const current = (await paymentAccounts(input.orgId)).find((a) => a.provider === input.provider);
  const secrets: Secrets = { ...current?.secrets };
  for (const [k, v] of Object.entries(input.secrets)) if (v) secrets[k as keyof Secrets] = v;
  const values = {
    enabled: input.enabled,
    config: input.config,
    secretsEnc: Object.keys(secrets).length ? encrypt(JSON.stringify(secrets)) : null,
    lastError: null,
    updatedByUserId: input.userId,
  };
  if (current) await db.update(schema.paymentAccount).set(values).where(eq(schema.paymentAccount.id, current.id));
  else await db.insert(schema.paymentAccount).values({ id: newId("pac"), organizationId: input.orgId, provider: input.provider, hookToken: randomToken(24), ...values });
}

export async function setAccountError(orgId: string, provider: PaymentProvider, error: string | null) {
  await db
    .update(schema.paymentAccount)
    .set({ lastError: error?.slice(0, 300) ?? null })
    .where(and(eq(schema.paymentAccount.organizationId, orgId), eq(schema.paymentAccount.provider, provider)));
}

export async function paymentRules(orgId: string): Promise<PaymentRules> {
  const [r] = await db.select({ rules: schema.paymentSettings.rules }).from(schema.paymentSettings).where(eq(schema.paymentSettings.organizationId, orgId)).limit(1);
  return r?.rules ?? {};
}

export async function savePaymentRules(orgId: string, rules: PaymentRules) {
  await db.insert(schema.paymentSettings).values({ organizationId: orgId, rules }).onConflictDoUpdate({ target: schema.paymentSettings.organizationId, set: { rules } });
}

/** Deposit an online booking must pay (0 = none, or no way to pay online is set up). */
export async function bookingDeposit(orgId: string, country: Country, servicePrice: number) {
  const rules = await paymentRules(orgId);
  const amount = depositFor(rules, servicePrice);
  if (amount <= 0) return 0;
  return (await activeProviders(orgId, country)).length ? amount : 0;
}
