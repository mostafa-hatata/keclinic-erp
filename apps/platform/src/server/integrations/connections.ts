import "server-only";
import { and, eq, ne } from "drizzle-orm";
import { db, schema } from "@keclinic/db";

export type Provider = "kechat" | "kepixel" | "webhooks";
export type Connection = typeof schema.integrationConnection.$inferSelect;

export type KeChatSettings = {
  phoneNumbers?: { id: string; phone: string; kind: "qr" | "meta"; status: string }[];
  setupUrl?: string | null;
  domain?: string | null;
  /** Doctors this number books for; empty = all */
  doctorIds?: string[];
  messages?: { confirmation: boolean; reminder24h: boolean; reminder2h: boolean; followUp: boolean };
  /** Whether KeChat accepted the API key we gave it */
  keyDelivered?: boolean;
};

export type KePixelSettings = {
  /** The clinic confirms its privacy notice covers ad measurement; otherwise events go as consent "denied" (reports only) */
  adConsent?: boolean;
  lastSpendPullAt?: string | null;
};

export const DEFAULT_MESSAGES = { confirmation: true, reminder24h: true, reminder2h: true, followUp: true };

export async function connectionsFor(orgId: string, provider?: Provider) {
  return db
    .select()
    .from(schema.integrationConnection)
    .where(and(eq(schema.integrationConnection.organizationId, orgId), provider ? eq(schema.integrationConnection.provider, provider) : undefined, ne(schema.integrationConnection.status, "disconnected")))
    .orderBy(schema.integrationConnection.createdAt);
}

export async function connectionById(orgId: string, id: string) {
  const [c] = await db
    .select()
    .from(schema.integrationConnection)
    .where(and(eq(schema.integrationConnection.id, id), eq(schema.integrationConnection.organizationId, orgId)))
    .limit(1);
  return c ?? null;
}

export async function updateConnection(id: string, patch: Partial<typeof schema.integrationConnection.$inferInsert>) {
  await db.update(schema.integrationConnection).set(patch).where(eq(schema.integrationConnection.id, id));
}
