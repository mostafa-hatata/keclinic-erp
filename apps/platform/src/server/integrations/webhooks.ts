import "server-only";
import { lookup } from "node:dns/promises";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { db, schema } from "@keclinic/db";
import { checkWebhookUrl, isPrivateIp, WEBHOOK_EVENTS } from "@/lib/webhook-url";
import { encrypt, randomToken, signBody } from "./crypto";
import type { Connection } from "./connections";

/**
 * "Webhooks & API": a clinic's own endpoints (Zapier, Make, n8n, an in-house system).
 * Each endpoint is an integration_connection with provider "webhooks", so the same
 * outbox triggers, retries and delivery log as KeChat apply. Bodies are signed the
 * same way: X-KeClinic-Signature = sha256=<hex HMAC-SHA256(secret, timestamp + "." + body)>.
 */
export type WebhookSettings = { events?: string[]; description?: string | null };

/** Local tests post to http://localhost; production only to public https. */
export const allowPrivateWebhooks = () => process.env.WEBHOOKS_ALLOW_PRIVATE === "1" || process.env.NODE_ENV !== "production";

export const MAX_ENDPOINTS = 5;

export class WebhookError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

/** Checks the URL again at send time, against what its host resolves to now. */
async function assertPublic(url: string) {
  if (allowPrivateWebhooks()) return;
  const host = new URL(url).hostname.replace(/^\[|\]$/g, "");
  const addrs = await lookup(host, { all: true }).catch(() => []);
  if (!addrs.length) throw new WebhookError("dns_failed");
  if (addrs.some((a) => isPrivateIp(a.address))) throw new WebhookError("private_url");
}

/** POSTs a signed JSON body. Redirects are not followed. Returns the HTTP status. */
export async function postSigned(opts: { url: string; secret: string; eventId: string; type: string; body: string; checkHost?: boolean }) {
  if (opts.checkHost) await assertPublic(opts.url);
  const ts = Math.floor(Date.now() / 1000);
  const res = await fetch(opts.url, {
    method: "POST",
    redirect: "manual",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": "KeClinic-Webhooks/1.0",
      "X-KeClinic-Event-Id": opts.eventId,
      "X-KeClinic-Event": opts.type,
      "X-KeClinic-Timestamp": String(ts),
      "X-KeClinic-Signature": signBody(opts.secret, ts, opts.body),
    },
    body: opts.body,
    signal: AbortSignal.timeout(10_000),
  });
  await res.body?.cancel().catch(() => null);
  return { ok: res.status >= 200 && res.status < 300, status: res.status, retryAfter: Number(res.headers.get("retry-after")) || undefined };
}

export async function webhookEndpoints(orgId: string) {
  return db
    .select()
    .from(schema.integrationConnection)
    .where(and(eq(schema.integrationConnection.organizationId, orgId), eq(schema.integrationConnection.provider, "webhooks"), inArray(schema.integrationConnection.status, ["active", "error"])))
    .orderBy(schema.integrationConnection.createdAt);
}

/** Adds an endpoint. The signing secret is returned once; only its encrypted form is kept. */
export async function createWebhookEndpoint(input: { orgId: string; userId: string; url: string; events: string[]; description?: string | null }) {
  const checked = checkWebhookUrl(input.url, { allowHttp: allowPrivateWebhooks() });
  if (!checked.ok) throw new WebhookError(checked.error);
  if ((await webhookEndpoints(input.orgId)).length >= MAX_ENDPOINTS) throw new WebhookError("too_many");
  const events = input.events.filter((e) => (WEBHOOK_EVENTS as readonly string[]).includes(e));
  const secret = `whsec_${randomToken(24)}`;
  const id = `icn_${randomToken(12)}`;
  const host = new URL(checked.url).host;
  await db.insert(schema.integrationConnection).values({
    id,
    organizationId: input.orgId,
    provider: "webhooks",
    status: "active",
    externalId: `wh_${randomToken(8)}`,
    accountName: host,
    outboundUrl: checked.url,
    outboundSecretEnc: encrypt(secret),
    settings: { events, description: input.description?.slice(0, 120) || null } satisfies WebhookSettings,
    connectedByUserId: input.userId,
  });
  return { id, secret };
}

/** Sends a "ping" right away so the clinic sees whether its endpoint answers. */
export async function pingWebhook(c: Connection, secret: string) {
  if (!c.outboundUrl) throw new WebhookError("invalid_url");
  const id = `ping_${randomToken(8)}`;
  const body = JSON.stringify({ id, type: "ping", created_at: new Date().toISOString(), clinic_id: c.organizationId, connection_id: c.id, data: { message: "KeClinic webhook test" } });
  return postSigned({ url: c.outboundUrl, secret, eventId: id, type: "ping", body, checkHost: true });
}

/** Clinic-wide API keys (not tied to a partner connection). */
export async function clinicApiKeys(orgId: string) {
  return db
    .select({ id: schema.integrationApiKey.id, name: schema.integrationApiKey.name, prefix: schema.integrationApiKey.prefix, lastUsedAt: schema.integrationApiKey.lastUsedAt, createdAt: schema.integrationApiKey.createdAt })
    .from(schema.integrationApiKey)
    .where(and(eq(schema.integrationApiKey.organizationId, orgId), isNull(schema.integrationApiKey.connectionId), isNull(schema.integrationApiKey.revokedAt)))
    .orderBy(desc(schema.integrationApiKey.createdAt));
}

export async function revokeApiKey(orgId: string, id: string) {
  await db
    .update(schema.integrationApiKey)
    .set({ revokedAt: new Date() })
    .where(and(eq(schema.integrationApiKey.id, id), eq(schema.integrationApiKey.organizationId, orgId), isNull(schema.integrationApiKey.connectionId)));
}
