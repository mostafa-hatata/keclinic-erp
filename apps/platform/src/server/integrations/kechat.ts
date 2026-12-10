import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { db, newId, schema } from "@keclinic/db";
import { createApiKey } from "./api";
import { kechat, apiBase } from "./config";
import { DEFAULT_MESSAGES, updateConnection, type Connection, type KeChatSettings } from "./connections";
import { decrypt, encrypt } from "./crypto";
import { PartnerError, tokenRequest } from "./oauth";
import { env } from "@/lib/env";

/** KeChat client: OAuth tokens, the public API v1, and the connect steps. */

export const KECHAT_WEBHOOK_EVENTS = ["message.received", "message.sent", "message.delivered", "message.read", "message.failed", "button.clicked", "contact.opted_out"];

type TokenResponse = {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
  workspace_id: string;
  workspace?: { name?: string; domain?: string };
  phone_numbers?: KeChatSettings["phoneNumbers"];
  setup_url?: string | null;
  keclinic?: { webhook_url?: string; webhook_secret?: string };
};

const hasNumber = (s: KeChatSettings) => (s.phoneNumbers ?? []).some((n) => n.status === "connected");

async function accessToken(c: Connection): Promise<string> {
  const token = decrypt(c.accessTokenEnc);
  if (token && (!c.tokenExpiresAt || c.tokenExpiresAt.getTime() - Date.now() > 120_000)) return token;
  const refresh = decrypt(c.refreshTokenEnc);
  if (!refresh) throw new PartnerError("invalid_token", "KeChat sign-in expired. Connect again.", 401);
  const t = (await tokenRequest(`${kechat.base}/oauth/token`, { grant_type: "refresh_token", refresh_token: refresh, client_id: kechat.clientId, client_secret: kechat.clientSecret })) as unknown as TokenResponse;
  await updateConnection(c.id, {
    accessTokenEnc: encrypt(t.access_token),
    refreshTokenEnc: t.refresh_token ? encrypt(t.refresh_token) : c.refreshTokenEnc,
    tokenExpiresAt: new Date(Date.now() + (t.expires_in ?? 3600) * 1000),
  });
  return t.access_token;
}

/** Calls KeChat's API as this connection. Throws PartnerError with KeChat's error code. */
export async function kechatApi<T = Record<string, unknown>>(c: Connection, path: string, init: { method?: string; body?: unknown; idempotencyKey?: string } = {}): Promise<T> {
  const token = await accessToken(c);
  const res = await fetch(`${kechat.base}/api/v1${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(init.idempotencyKey ? { "Idempotency-Key": init.idempotencyKey } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    signal: AbortSignal.timeout(15_000),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const retry = Number(res.headers.get("retry-after")) || undefined;
    throw new PartnerError(String(data.error ?? `http_${res.status}`), String(data.message ?? ""), res.status, retry);
  }
  return data as T;
}

/** After the OAuth redirect: store the workspace, give KeChat our API key, and subscribe to its webhooks. */
export async function completeKeChatConnect(input: { orgId: string; userId: string; code: string; verifier: string }) {
  const t = (await tokenRequest(`${kechat.base}/oauth/token`, {
    grant_type: "authorization_code",
    code: input.code,
    redirect_uri: kechat.redirectUri(),
    client_id: kechat.clientId,
    client_secret: kechat.clientSecret,
    code_verifier: input.verifier,
  })) as unknown as TokenResponse;
  if (!t.access_token || !t.workspace_id) throw new PartnerError("invalid_response", "KeChat did not return a workspace.");

  const [existing] = await db
    .select()
    .from(schema.integrationConnection)
    .where(and(eq(schema.integrationConnection.organizationId, input.orgId), eq(schema.integrationConnection.provider, "kechat"), eq(schema.integrationConnection.externalId, t.workspace_id)))
    .limit(1);
  const prev = (existing?.settings ?? {}) as KeChatSettings;
  const settings: KeChatSettings = {
    ...prev,
    phoneNumbers: t.phone_numbers ?? [],
    setupUrl: t.setup_url ?? null,
    domain: t.workspace?.domain ?? null,
    doctorIds: prev.doctorIds ?? [],
    messages: prev.messages ?? DEFAULT_MESSAGES,
  };
  const values = {
    status: hasNumber(settings) ? "active" : "pending",
    accountName: t.workspace?.name ?? null,
    accessTokenEnc: encrypt(t.access_token),
    refreshTokenEnc: t.refresh_token ? encrypt(t.refresh_token) : null,
    tokenExpiresAt: new Date(Date.now() + (t.expires_in ?? 3600) * 1000),
    scope: t.scope ?? kechat.scope,
    outboundUrl: t.keclinic?.webhook_url ?? existing?.outboundUrl ?? null,
    outboundSecretEnc: t.keclinic?.webhook_secret ? encrypt(t.keclinic.webhook_secret) : (existing?.outboundSecretEnc ?? null),
    settings,
    lastError: null,
    connectedByUserId: input.userId,
  };
  const id = existing?.id ?? newId("icn");
  if (existing) await updateConnection(id, values);
  else await db.insert(schema.integrationConnection).values({ id, organizationId: input.orgId, provider: "kechat", externalId: t.workspace_id, ...values });
  const conn = (await db.select().from(schema.integrationConnection).where(eq(schema.integrationConnection.id, id)).limit(1))[0]!;

  // Our inbound webhook (KeChat -> KeClinic): KeChat returns the signing secret once.
  try {
    const w = await kechatApi<{ secret?: string; signing_secret?: string }>(conn, "/webhook", {
      method: "PUT",
      body: { url: `${env.appUrl.replace(/\/+$/, "")}/api/integrations/kechat/webhook/${id}`, events: KECHAT_WEBHOOK_EVENTS },
    });
    const secret = w.secret ?? w.signing_secret;
    if (secret) await updateConnection(id, { inboundSecretEnc: encrypt(secret) });
  } catch (e) {
    await updateConnection(id, { lastError: `webhook: ${(e as Error).message}` });
  }

  await deliverKey({ ...conn, settings });
  return id;
}

/** Gives KeChat a fresh API key for /api/v1 (older keys of this connection are revoked). */
async function deliverKey(conn: Connection) {
  const settings = conn.settings as KeChatSettings;
  await db.update(schema.integrationApiKey).set({ revokedAt: new Date() }).where(and(eq(schema.integrationApiKey.connectionId, conn.id), isNull(schema.integrationApiKey.revokedAt)));
  const key = await createApiKey({ orgId: conn.organizationId, connectionId: conn.id, name: "KeChat" });
  try {
    await kechatApi(conn, "/integrations/keclinic", { method: "POST", body: { api_base_url: apiBase(), api_key: key.key, clinic_id: conn.organizationId, connection_id: conn.id } });
    await updateConnection(conn.id, { settings: { ...settings, keyDelivered: true } });
  } catch (e) {
    // KeChat's side of the hand-over may not be live yet; we try again on the next status check.
    await updateConnection(conn.id, { settings: { ...settings, keyDelivered: false }, lastError: `key: ${(e as Error).message}` });
  }
}

/** Re-reads the workspace (after the doctor linked a number in KeChat) and switches the connection on. */
export async function refreshKeChat(c: Connection) {
  const me = await kechatApi<{ phone_numbers?: KeChatSettings["phoneNumbers"]; workspace?: { name?: string } }>(c, "/me");
  const s = { ...(c.settings as KeChatSettings), phoneNumbers: me.phone_numbers ?? [] };
  const status = hasNumber(s) ? "active" : "pending";
  await updateConnection(c.id, { settings: s, status, accountName: me.workspace?.name ?? c.accountName, lastSyncAt: new Date(), lastError: status === "active" ? null : c.lastError });
  if (!s.keyDelivered) await deliverKey({ ...c, settings: s });
  return status;
}

/** One-time link that opens the workspace's number page (plan checkout, QR or official number). */
export async function keChatSetupLink(c: Connection) {
  const r = await kechatApi<{ url?: string; setup_url?: string }>(c, "/setup-link", { method: "POST", body: {} });
  return r.url ?? r.setup_url ?? null;
}

export async function sendKeChatMessage(c: Connection, m: { to: string; text: string; reference: string }) {
  return kechatApi<{ id: string; status: string }>(c, "/messages", { method: "POST", body: { to: m.to, type: "text", text: m.text, reference: m.reference }, idempotencyKey: m.reference });
}

export async function disconnectKeChat(c: Connection) {
  const token = decrypt(c.refreshTokenEnc) ?? decrypt(c.accessTokenEnc);
  if (token) {
    await fetch(`${kechat.base}/oauth/revoke`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token, client_id: kechat.clientId, client_secret: kechat.clientSecret }),
      signal: AbortSignal.timeout(10_000),
    }).catch(() => null);
  }
  await db.update(schema.integrationApiKey).set({ revokedAt: new Date() }).where(and(eq(schema.integrationApiKey.connectionId, c.id), isNull(schema.integrationApiKey.revokedAt)));
  await updateConnection(c.id, { status: "disconnected", accessTokenEnc: null, refreshTokenEnc: null, inboundSecretEnc: null, outboundSecretEnc: null });
}
