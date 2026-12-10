import "server-only";
import { and, eq } from "drizzle-orm";
import { db, newId, schema } from "@keclinic/db";
import { kepixel } from "./config";
import { updateConnection, type Connection, type KePixelSettings } from "./connections";
import { decrypt, encrypt, signBody } from "./crypto";
import { PartnerError, tokenRequest } from "./oauth";

/** KePixel client: OAuth (PKCE), the partner events endpoint, and campaign spend. */

type TokenResponse = { access_token?: string; workspace?: { id?: string; name?: string } };

/** Every KePixel call carries the clinic key and our app-wide signature (empty body for GET/DELETE). */
async function kepixelFetch(c: Connection, path: string, init: { method?: string; body?: string; timeoutMs?: number } = {}) {
  const key = decrypt(c.accessTokenEnc);
  if (!key) throw new PartnerError("invalid_api_key", "KePixel key missing. Connect again.", 401);
  const body = init.body ?? "";
  const ts = Math.floor(Date.now() / 1000);
  return fetch(`${kepixel.base}${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${key}`,
      Accept: "application/json",
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
      "X-KePixel-Timestamp": String(ts),
      "X-KePixel-Signature": signBody(kepixel.signingSecret, ts, body),
    },
    body: init.body,
    signal: AbortSignal.timeout(init.timeoutMs ?? 20_000),
  });
}

export async function completeKePixelConnect(input: { orgId: string; userId: string; code: string; verifier: string }) {
  const t = (await tokenRequest(`${kepixel.base}${kepixel.tokenPath}`, {
    grant_type: "authorization_code",
    code: input.code,
    redirect_uri: kepixel.redirectUri(),
    client_id: kepixel.clientId,
    client_secret: kepixel.clientSecret,
    code_verifier: input.verifier,
  })) as TokenResponse;
  const key = t.access_token;
  const workspace = t.workspace?.id;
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
    lastError: null,
    connectedByUserId: input.userId,
    settings: { ...((existing?.settings ?? {}) as KePixelSettings) },
  };
  const id = existing?.id ?? newId("icn");
  if (existing) await updateConnection(id, values);
  else await db.insert(schema.integrationConnection).values({ id, organizationId: input.orgId, provider: "kepixel", externalId: workspace, ...values });
  return id;
}

export type KePixelBatchResult = { accepted: number; duplicates: number; rejected: { event_id: string; reason?: string }[]; workspaceActive: boolean };

/**
 * Sends up to 100 events. A 503, a 5xx or a network error throws (retry the whole batch;
 * KePixel counts repeats as accepted). 401 invalid_api_key = the clinic disconnected in KePixel.
 */
export async function sendKePixelBatch(c: Connection, events: unknown[]): Promise<KePixelBatchResult> {
  const res = await kepixelFetch(c, kepixel.eventsPath, { method: "POST", body: JSON.stringify({ events }) });
  const data = (await res.json().catch(() => ({}))) as { accepted?: number; duplicates?: number; rejected?: { event_id: string; reason?: string }[]; workspace_active?: boolean; error?: string; message?: string };
  if (!res.ok) throw new PartnerError(String(data.error ?? `http_${res.status}`), String(data.message ?? ""), res.status, Number(res.headers.get("retry-after")) || undefined);
  return { accepted: data.accepted ?? 0, duplicates: data.duplicates ?? 0, rejected: data.rejected ?? [], workspaceActive: data.workspace_active !== false };
}

type SpendRow = { platform: string; campaign_id: string; campaign_name?: string; date: string; spend: number | string; currency?: string; clicks?: number; impressions?: number };

/** Pulls the last 30 days of campaign spend into ad_spend (once a day per clinic). */
export async function pullKePixelSpend(c: Connection, today: string) {
  const from = new Date(Date.parse(today) - 30 * 86_400_000).toISOString().slice(0, 10);
  const res = await kepixelFetch(c, `${kepixel.reportsPath}?from=${from}&to=${today}`, { timeoutMs: 30_000 });
  // 404 = KePixel has not switched the report on yet: no data, try again tomorrow.
  if (res.status === 404) {
    await updateConnection(c.id, { settings: { ...(c.settings as KePixelSettings), lastSpendPullAt: new Date().toISOString() } });
    return 0;
  }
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
  await kepixelFetch(c, kepixel.connectionPath, { method: "DELETE", timeoutMs: 10_000 }).catch(() => null);
  await updateConnection(c.id, { status: "disconnected", accessTokenEnc: null, outboundSecretEnc: null });
}
