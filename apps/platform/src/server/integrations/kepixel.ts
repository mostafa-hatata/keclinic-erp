import "server-only";
import { and, eq } from "drizzle-orm";
import { db, newId, schema } from "@keclinic/db";
import { kepixel } from "./config";
import { updateConnection, type Connection, type KePixelSettings } from "./connections";
import { decrypt, encrypt, signBody } from "./crypto";
import { PartnerError, tokenRequest } from "./oauth";

/** KePixel client: OAuth (PKCE), the partner events endpoint, and campaign spend. */

type TokenResponse = { access_token?: string; api_key?: string; key?: string; workspace_id?: string; workspace?: { id?: string; name?: string }; signing_secret?: string; webhook_secret?: string };

export async function completeKePixelConnect(input: { orgId: string; userId: string; code: string; verifier: string }) {
  const t = (await tokenRequest(`${kepixel.base}${kepixel.tokenPath}`, {
    grant_type: "authorization_code",
    code: input.code,
    redirect_uri: kepixel.redirectUri(),
    client_id: kepixel.clientId,
    client_secret: kepixel.clientSecret,
    code_verifier: input.verifier,
  })) as TokenResponse;
  const key = t.api_key ?? t.key ?? t.access_token;
  const workspace = t.workspace_id ?? t.workspace?.id;
  if (!key || !workspace) throw new PartnerError("invalid_response", "KePixel did not return a workspace key.");
  const [existing] = await db
    .select()
    .from(schema.integrationConnection)
    .where(and(eq(schema.integrationConnection.organizationId, input.orgId), eq(schema.integrationConnection.provider, "kepixel"), eq(schema.integrationConnection.externalId, workspace)))
    .limit(1);
  const values = {
    status: "active",
    accountName: t.workspace?.name ?? null,
    accessTokenEnc: encrypt(key),
    // KePixel signs nothing to us yet; we sign our batches with its signing secret, or the key itself until one is issued.
    outboundSecretEnc: encrypt(t.signing_secret ?? t.webhook_secret ?? key),
    lastError: null,
    connectedByUserId: input.userId,
    settings: { ...((existing?.settings ?? {}) as KePixelSettings) },
  };
  const id = existing?.id ?? newId("icn");
  if (existing) await updateConnection(id, values);
  else await db.insert(schema.integrationConnection).values({ id, organizationId: input.orgId, provider: "kepixel", externalId: workspace, ...values });
  return id;
}

export type KePixelBatchResult = { accepted: number; duplicates: number; rejected: { event_id: string; error?: string; message?: string }[] };

/** Sends up to 100 events. A 503 or network error throws (retry the whole batch; KePixel dedupes by event_id). */
export async function sendKePixelBatch(c: Connection, events: unknown[]): Promise<KePixelBatchResult> {
  const key = decrypt(c.accessTokenEnc);
  const secret = decrypt(c.outboundSecretEnc) ?? key;
  if (!key || !secret) throw new PartnerError("invalid_token", "KePixel key missing. Connect again.", 401);
  const body = JSON.stringify({ events });
  const ts = Math.floor(Date.now() / 1000);
  const res = await fetch(`${kepixel.base}${kepixel.eventsPath}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "X-KePixel-Timestamp": String(ts), "X-KePixel-Signature": signBody(secret, ts, body) },
    body,
    signal: AbortSignal.timeout(20_000),
  });
  const data = (await res.json().catch(() => ({}))) as Partial<KePixelBatchResult> & { error?: string; message?: string };
  if (!res.ok) throw new PartnerError(String(data.error ?? `http_${res.status}`), String(data.message ?? ""), res.status, Number(res.headers.get("retry-after")) || undefined);
  return { accepted: data.accepted ?? 0, duplicates: data.duplicates ?? 0, rejected: data.rejected ?? [] };
}

type SpendRow = { platform: string; campaign_id: string; campaign_name?: string; date: string; spend: number | string; currency?: string; clicks?: number; impressions?: number };

/** Pulls the last 30 days of campaign spend into ad_spend (once a day per clinic). */
export async function pullKePixelSpend(c: Connection, today: string) {
  const key = decrypt(c.accessTokenEnc);
  if (!key) return 0;
  const from = new Date(Date.parse(today) - 30 * 86_400_000).toISOString().slice(0, 10);
  const url = new URL(`${kepixel.base}${kepixel.reportsPath}`);
  url.searchParams.set("from", from);
  url.searchParams.set("to", today);
  const res = await fetch(url, { headers: { Authorization: `Bearer ${key}`, Accept: "application/json" }, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new PartnerError(`http_${res.status}`, "KePixel report failed", res.status);
  const data = (await res.json()) as SpendRow[] | { campaigns?: SpendRow[]; data?: SpendRow[] };
  const rows = Array.isArray(data) ? data : (data.campaigns ?? data.data ?? []);
  for (const r of rows) {
    if (!r.platform || !r.campaign_id || !/^\d{4}-\d{2}-\d{2}$/.test(r.date ?? "")) continue;
    const v = { spend: String(Number(r.spend) || 0), currency: r.currency ?? null, clicks: Math.round(Number(r.clicks) || 0), impressions: Math.round(Number(r.impressions) || 0), campaignName: r.campaign_name ?? null };
    await db
      .insert(schema.adSpend)
      .values({ id: newId("ads"), organizationId: c.organizationId, platform: r.platform, campaignId: String(r.campaign_id), day: r.date, ...v })
      .onConflictDoUpdate({ target: [schema.adSpend.organizationId, schema.adSpend.platform, schema.adSpend.campaignId, schema.adSpend.day], set: v });
  }
  await updateConnection(c.id, { settings: { ...(c.settings as KePixelSettings), lastSpendPullAt: new Date().toISOString() }, lastSyncAt: new Date() });
  return rows.length;
}

export async function disconnectKePixel(c: Connection) {
  await updateConnection(c.id, { status: "disconnected", accessTokenEnc: null, outboundSecretEnc: null });
}
