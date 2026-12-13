import "server-only";
import { and, eq, inArray, lt, lte, sql } from "drizzle-orm";
import { db, markMessage, pendingMessages, schema } from "@keclinic/db";
import { nextAttempt, toKePixelEvent } from "@/lib/kepixel-map";
import { e164 } from "@/lib/integration-sign";
import { todayIn } from "@/lib/time";
import { kechat, kepixel } from "./config";
import { DEFAULT_MESSAGES, updateConnection, type Connection, type KeChatSettings, type KePixelSettings } from "./connections";
import { decrypt } from "./crypto";
import { refreshKeChat, sendKeChatMessage } from "./kechat";
import { pullKePixelSpend, sendKePixelBatch } from "./kepixel";
import { postSigned, type WebhookSettings } from "./webhooks";
import { wantsEvent } from "@/lib/webhook-url";
import { PartnerError } from "./oauth";
import { kepixelInput, webhookData } from "./payloads";
import { expireLinks } from "@/server/payments/links";
import { answerMissed } from "@/server/secretary/inbox";
import { aiFollowUpsOn, followupsTick } from "@/server/secretary/followups";

/**
 * Runs every minute inside the app (see instrumentation.ts). Each step claims its rows
 * first, so two app instances never send the same thing twice.
 *  1. KeChat: send our signed appointment/invoice webhooks, and queued CRM WhatsApp messages.
 *  2. KePixel: send events in batches of up to 100, and pull campaign spend once a day.
 *  3. The clinic's own webhook endpoints (Zapier, Make, n8n...), signed like KeChat's.
 *  4. Check pending KeChat workspaces (number not linked yet) every 5 minutes.
 */
type Ev = typeof schema.integrationEvent.$inferSelect;

async function claimEvents(connectionId: string, limit: number): Promise<Ev[]> {
  const rows = await db.execute(sql`
    update integration_event set next_attempt_at = now() + interval '5 minutes'
    where id in (
      select id from integration_event
      where connection_id = ${connectionId} and status in ('pending', 'failed') and next_attempt_at <= now()
      order by created_at limit ${limit} for update skip locked
    ) returning id`);
  const ids = (rows as unknown as { id: string }[]).map((r) => r.id);
  if (!ids.length) return [];
  return db.select().from(schema.integrationEvent).where(inArray(schema.integrationEvent.id, ids)).orderBy(schema.integrationEvent.createdAt);
}

const done = (id: string, status: "sent" | "skipped") => db.update(schema.integrationEvent).set({ status, sentAt: new Date(), lastError: null }).where(eq(schema.integrationEvent.id, id));

async function failed(ev: Ev, error: string, retryAfterSec?: number) {
  const attempts = ev.attempts + 1;
  const next = retryAfterSec ? new Date(Date.now() + retryAfterSec * 1000) : nextAttempt(attempts);
  await db
    .update(schema.integrationEvent)
    .set({ attempts, status: next ? "failed" : "dead", nextAttemptAt: next ?? new Date(), lastError: error.slice(0, 500) })
    .where(eq(schema.integrationEvent.id, ev.id));
}

async function activeConnections() {
  return db
    .select({ c: schema.integrationConnection, country: schema.clinicSettings.country, tz: schema.clinicSettings.timezone })
    .from(schema.integrationConnection)
    .innerJoin(schema.clinicSettings, eq(schema.clinicSettings.organizationId, schema.integrationConnection.organizationId))
    .where(inArray(schema.integrationConnection.status, ["active", "pending"]));
}

/* ------------------------------------------------------------------ KeChat */

async function keChatWebhooks(c: Connection) {
  const events = await claimEvents(c.id, 50);
  if (!events.length) return;
  const s = c.settings as KeChatSettings;
  const secret = decrypt(c.outboundSecretEnc);
  // our AI follow-ups replace KeChat's plain one
  const ownFollowUps = await aiFollowUpsOn(c.organizationId).catch(() => false);
  for (const ev of events) {
    // KeChat is the source of leads; and until KeChat gives us its webhook URL there is nobody to send to.
    if (ev.type === "lead.created" || !c.outboundUrl || !secret) {
      await done(ev.id, "skipped");
      continue;
    }
    const data = await webhookData(ev.organizationId, ev.type, ev.entityId);
    if (!data) {
      await done(ev.id, "skipped");
      continue;
    }
    const doctorId = (data as { doctor?: { id: string } | null }).doctor?.id;
    if (s.doctorIds?.length && doctorId && !s.doctorIds.includes(doctorId)) {
      await done(ev.id, "skipped");
      continue;
    }
    const body = JSON.stringify({ id: ev.id, type: ev.type, created_at: ev.createdAt.toISOString(), clinic_id: ev.organizationId, connection_id: c.id, notify: { ...DEFAULT_MESSAGES, ...s.messages, ...(ownFollowUps ? { followUp: false } : {}) }, data });
    try {
      const r = await postSigned({ url: c.outboundUrl, secret, eventId: ev.id, type: ev.type, body });
      if (r.ok) await done(ev.id, "sent");
      else await failed(ev, `http_${r.status}`, r.retryAfter);
    } catch (e) {
      await failed(ev, (e as Error).message);
    }
  }
}

/* ------------------------------------------------- the clinic's own webhooks */

async function clinicWebhooks(c: Connection) {
  const events = await claimEvents(c.id, 50);
  if (!events.length) return;
  const s = c.settings as WebhookSettings;
  const secret = decrypt(c.outboundSecretEnc);
  let lastError: string | null = c.lastError;
  for (const ev of events) {
    if (!c.outboundUrl || !secret || !wantsEvent(s.events, ev.type)) {
      await done(ev.id, "skipped");
      continue;
    }
    const data = await webhookData(ev.organizationId, ev.type, ev.entityId);
    if (!data) {
      await done(ev.id, "skipped");
      continue;
    }
    const body = JSON.stringify({ id: ev.id, type: ev.type, created_at: ev.createdAt.toISOString(), clinic_id: ev.organizationId, connection_id: c.id, data });
    try {
      const r = await postSigned({ url: c.outboundUrl, secret, eventId: ev.id, type: ev.type, body, checkHost: true });
      if (r.ok) {
        await done(ev.id, "sent");
        lastError = null;
      } else {
        lastError = `http_${r.status}`;
        await failed(ev, lastError, r.retryAfter);
      }
    } catch (e) {
      lastError = (e as Error).message.slice(0, 200);
      await failed(ev, lastError);
    }
  }
  if (lastError !== c.lastError) await updateConnection(c.id, { lastError, lastSyncAt: new Date() });
}

async function keChatMessages(c: Connection, country: "EG" | "SA") {
  const msgs = (await pendingMessages(db, 25, c.organizationId)).filter((m) => m.channel === "whatsapp");
  for (const m of msgs) {
    // No claim needed: the message id is the Idempotency-Key, so KeChat drops a repeat send.
    try {
      const r = await sendKeChatMessage(c, { to: e164(m.toPhone, country), text: m.body, reference: m.id });
      await markMessage(db, m.id, "sent", { providerMessageId: r.id });
    } catch (e) {
      const err = e as PartnerError;
      if (err.code === "rate_limited" || err.code === "daily_limit" || err.status >= 500 || !err.status) {
        await db.update(schema.crmMessage).set({ error: `${err.code}: retrying` }).where(eq(schema.crmMessage.id, m.id));
        return;  // stop this workspace for now; the next tick retries
      }
      if (err.code === "no_number" || err.code === "number_not_connected") {
        await updateConnection(c.id, { status: "pending", lastError: err.code });
        return;
      }
      await markMessage(db, m.id, "failed", { error: `${err.code}: ${err.message}`.slice(0, 300) });
    }
  }
}

/* ----------------------------------------------------------------- KePixel */

async function kePixelEvents(c: Connection, country: "EG" | "SA") {
  const events = await claimEvents(c.id, 100);
  if (!events.length) return;
  const consent = Boolean((c.settings as KePixelSettings).adConsent);
  const batch: { ev: Ev; body: NonNullable<ReturnType<typeof toKePixelEvent>> }[] = [];
  for (const ev of events) {
    const input = await kepixelInput(ev, country, consent);
    const body = input && toKePixelEvent(input);
    if (body) batch.push({ ev, body });
    else await done(ev.id, "skipped");
  }
  if (!batch.length) return;
  try {
    const r = await sendKePixelBatch(c, batch.map((b) => b.body));
    const rejected = new Map(r.rejected.map((x) => [x.event_id, x.reason ?? "rejected"]));
    const note = r.workspaceActive ? null : "workspace_inactive: KePixel plan not active, events kept for reports only";
    if ((note ?? null) !== (c.lastError ?? null)) await updateConnection(c.id, { lastError: note });
    for (const { ev } of batch) {
      if (rejected.has(ev.id)) await db.update(schema.integrationEvent).set({ status: "dead", attempts: ev.attempts + 1, lastError: rejected.get(ev.id)!.slice(0, 500) }).where(eq(schema.integrationEvent.id, ev.id));
      else await done(ev.id, "sent");
    }
  } catch (e) {
    const err = e as PartnerError;
    // 401 invalid_api_key: disconnected on KePixel's side (show Reconnect). 403 partner_workspace_not_allowed: not enabled yet.
    if (err.status === 401 || err.status === 403) await updateConnection(c.id, { status: "error", lastError: err.code });
    for (const { ev } of batch) await failed(ev, `${err.code}: ${err.message}`, err.retryAfter);
  }
}

/* -------------------------------------------------------------------- tick */

let running = false;
let lastPendingCheck = 0;

export async function integrationsTick() {
  if (running) return;
  running = true;
  try {
    const conns = await activeConnections();
    const checkPending = Date.now() - lastPendingCheck > 5 * 60_000;
    if (checkPending) lastPendingCheck = Date.now();
    for (const { c, country, tz } of conns) {
      try {
        if (c.provider === "kechat" && kechat.live) {
          if (c.status === "pending") {
            if (checkPending) await refreshKeChat(c);
            continue;
          }
          await keChatWebhooks(c);
          await keChatMessages(c, country);
        } else if (c.provider === "webhooks" && c.status === "active") {
          await clinicWebhooks(c);
        } else if (c.provider === "kepixel" && kepixel.live && c.status === "active") {
          await kePixelEvents(c, country);
          const last = (c.settings as KePixelSettings).lastSpendPullAt;
          if (!last || Date.now() - Date.parse(last) > 20 * 3_600_000) await pullKePixelSpend(c, todayIn(tz)).catch((e) => updateConnection(c.id, { lastError: `spend: ${(e as Error).message}` }));
        }
      } catch (e) {
        console.error(`[integrations] ${c.provider} ${c.id}`, e);
        await updateConnection(c.id, { lastError: (e as Error).message.slice(0, 300) }).catch(() => null);
      }
    }
    // online payments: close expired links (and cancel bookings whose deposit never came)
    await expireLinks().catch((e) => console.error("[payments] expire", e));
    // AI secretary: answers missed WhatsApp messages and sends post-visit follow-ups
    await answerMissed().catch((e) => console.error("[secretary] tick", e));
    await followupsTick().catch((e) => console.error("[followups] tick", e));
    // housekeeping, cheap
    if (Math.random() < 0.02) {
      await db.delete(schema.integrationInbound).where(lt(schema.integrationInbound.receivedAt, new Date(Date.now() - 30 * 86_400_000)));
      await db.delete(schema.integrationEvent).where(and(inArray(schema.integrationEvent.status, ["sent", "skipped"]), lte(schema.integrationEvent.createdAt, new Date(Date.now() - 90 * 86_400_000))));
    }
  } finally {
    running = false;
  }
}
