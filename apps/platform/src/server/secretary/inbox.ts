import "server-only";
// registers the payments adapter (payment links, InstaPay) with the secretary
import "@/server/payments/links";
import { and, asc, desc, eq, gt, inArray, isNull, lt, or, sql } from "drizzle-orm";
import { createTask, db, newId, schema } from "@keclinic/db";
import { MAX_REPLIES_PER_CONVERSATION } from "@/lib/pricing-secretary";
import { aiConfigured } from "@/lib/env";
import { kechat } from "@/server/integrations/config";
import type { Connection, KeChatSettings } from "@/server/integrations/connections";
import { sendKeChatMessage } from "@/server/integrations/kechat";
import { lookupProviders } from "@/server/lookups";
import { runAgent, type AgentTurn } from "./agent";
import { payments } from "./payments";
import { leadFor, toolHandler } from "./tools";
import { addSpend, clinicFeatures, countConversation, monthKey, secretarySettings, usage } from "./usage";

/**
 * The WhatsApp inbox behind the AI secretary.
 *  - KeChat's message.received webhook calls `recordInbound`, which stores the message and
 *    answers a few seconds later (patients often send 2-3 messages in a row).
 *  - The worker calls `secretaryTick` every minute as a safety net for anything missed.
 *  - A person can take over a chat (mode "human") and hand it back; after 12 h without a
 *    staff message the AI takes it again.
 */
type Conversation = typeof schema.waConversation.$inferSelect;

const DEBOUNCE_MS = 4_000;
const HUMAN_TIMEOUT_MS = 12 * 3_600_000;
const WINDOW_MS = 24 * 3_600_000;

export const isTestPhone = (phone: string) => phone.startsWith("test:");

async function clinicOf(orgId: string) {
  const [r] = await db
    .select({ s: schema.clinicSettings, name: schema.organization.name })
    .from(schema.clinicSettings)
    .innerJoin(schema.organization, eq(schema.organization.id, schema.clinicSettings.organizationId))
    .where(eq(schema.clinicSettings.organizationId, orgId))
    .limit(1);
  return r ?? null;
}

async function patientIdByPhone(orgId: string, phone: string) {
  const local = phone.startsWith("+20") ? "0" + phone.slice(3) : phone.startsWith("+966") ? "0" + phone.slice(4) : phone;
  const [p] = await db
    .select({ id: schema.patient.id, name: schema.patient.fullName })
    .from(schema.patient)
    .where(and(eq(schema.patient.organizationId, orgId), inArray(schema.patient.phone, [...new Set([phone, local, phone.replace("+", "")])])))
    .limit(1);
  return p ?? null;
}

export async function conversationFor(orgId: string, phone: string, connectionId: string | null, contactName: string | null) {
  const p = isTestPhone(phone) ? null : await patientIdByPhone(orgId, phone);
  const [c] = await db
    .insert(schema.waConversation)
    .values({ id: newId("wac"), organizationId: orgId, connectionId, phone, contactName, patientId: p?.id ?? null })
    .onConflictDoUpdate({
      target: [schema.waConversation.organizationId, schema.waConversation.phone],
      set: {
        connectionId: connectionId ? sql`${connectionId}` : sql`${schema.waConversation.connectionId}`,
        contactName: contactName ? sql`${contactName}` : sql`${schema.waConversation.contactName}`,
        patientId: p?.id ? sql`${p.id}` : sql`${schema.waConversation.patientId}`,
      },
    })
    .returning();
  return c!;
}

/** Stores a patient's WhatsApp message and schedules the AI answer. Never throws to the webhook. */
export async function recordInbound(input: { orgId: string; connectionId: string | null; phone: string; text: string; contactName: string | null; externalId: string | null; mediaUrl?: string | null }) {
  const conv = await conversationFor(input.orgId, input.phone, input.connectionId, input.contactName);
  const id = newId("wam");
  const body = input.mediaUrl ? `${input.text ? input.text + "\n" : ""}[image id=${id}] ${input.mediaUrl}` : input.text;
  const inserted = await db
    .insert(schema.waMessage)
    .values({ id, organizationId: input.orgId, conversationId: conv.id, direction: "in", author: "patient", body: body.slice(0, 4000), status: "pending", externalId: input.externalId })
    .onConflictDoNothing()
    .returning({ id: schema.waMessage.id });
  if (!inserted.length) return conv;
  await db
    .update(schema.waConversation)
    .set({ lastInboundAt: new Date(), lastMessageAt: new Date(), unread: sql`${schema.waConversation.unread} + 1` })
    .where(eq(schema.waConversation.id, conv.id));
  if (!isTestPhone(input.phone)) setTimeout(() => void processConversation(conv.id).catch((e) => console.error("[secretary] process", e)), DEBOUNCE_MS).unref?.();
  return conv;
}

/** Claims a conversation for 90 s so two instances (or webhook + worker) never answer twice. */
async function claim(id: string) {
  const rows = await db
    .update(schema.waConversation)
    .set({ lockedUntil: new Date(Date.now() + 90_000) })
    .where(and(eq(schema.waConversation.id, id), or(isNull(schema.waConversation.lockedUntil), lt(schema.waConversation.lockedUntil, new Date()))))
    .returning();
  return rows[0] ?? null;
}
const release = (id: string) => db.update(schema.waConversation).set({ lockedUntil: null }).where(eq(schema.waConversation.id, id));

async function pendingInbound(convId: string) {
  return db
    .select({ id: schema.waMessage.id, createdAt: schema.waMessage.createdAt })
    .from(schema.waMessage)
    .where(and(eq(schema.waMessage.conversationId, convId), eq(schema.waMessage.direction, "in"), eq(schema.waMessage.status, "pending")))
    .orderBy(asc(schema.waMessage.createdAt));
}
const markInbound = (ids: string[], status: "answered" | "skipped") =>
  ids.length ? db.update(schema.waMessage).set({ status }).where(inArray(schema.waMessage.id, ids)) : Promise.resolve();

/** The open follow-up this patient may be answering (sent in the last 4 days, not answered yet). */
async function openFollowup(orgId: string, patientId: string | null) {
  if (!patientId) return null;
  const [f] = await db
    .select({ f: schema.followupSend, service: schema.service.nameAr })
    .from(schema.followupSend)
    .innerJoin(schema.appointment, eq(schema.appointment.id, schema.followupSend.appointmentId))
    .leftJoin(schema.service, eq(schema.service.id, schema.appointment.serviceId))
    .where(
      and(
        eq(schema.followupSend.organizationId, orgId),
        eq(schema.followupSend.patientId, patientId),
        eq(schema.followupSend.status, "sent"),
        isNull(schema.followupSend.replyFlag),
        gt(schema.followupSend.sentAt, new Date(Date.now() - 4 * 86_400_000)),
      ),
    )
    .orderBy(desc(schema.followupSend.sentAt))
    .limit(1);
  return f ?? null;
}

/** Hands a chat to the front desk: mode human, a CRM task, and the lead for unknown numbers. */
export async function handOff(conv: Conversation, reason: string, urgent: boolean, opts: { test?: boolean; assignTo?: string | null } = {}) {
  await db
    .update(schema.waConversation)
    .set({ mode: "human", handoffReason: reason.slice(0, 300), handoffAt: new Date(), urgent })
    .where(eq(schema.waConversation.id, conv.id));
  if (opts.test || isTestPhone(conv.phone)) return;
  const leadId = conv.patientId ? null : (await leadFor(conv.organizationId, conv.phone, conv.contactName, reason)).id;
  await createTask(db, {
    organizationId: conv.organizationId,
    title: `${urgent ? "🔴 " : ""}WhatsApp: ${reason}`.slice(0, 200),
    dueAt: new Date(),
    type: "whatsapp",
    patientId: conv.patientId,
    leadId,
    assignedUserId: opts.assignTo ?? null,
  });
}

/** Sends one outgoing message (AI, staff or follow-up) through KeChat and stores it. */
export async function sendOut(conv: Conversation, text: string, author: "ai" | "staff" | "followup" | "system", userId: string | null = null) {
  const id = newId("wam");
  await db.insert(schema.waMessage).values({ id, organizationId: conv.organizationId, conversationId: conv.id, direction: "out", author, body: text.slice(0, 4000), status: "queued", userId });
  await db.update(schema.waConversation).set({ lastMessageAt: new Date() }).where(eq(schema.waConversation.id, conv.id));
  if (isTestPhone(conv.phone)) {
    await db.update(schema.waMessage).set({ status: "sent" }).where(eq(schema.waMessage.id, id));
    return id;
  }
  const conn = conv.connectionId ? (await db.select().from(schema.integrationConnection).where(eq(schema.integrationConnection.id, conv.connectionId)).limit(1))[0] : null;
  if (!conn || !kechat.live || conn.status !== "active") {
    await db.update(schema.waMessage).set({ status: "failed", error: "kechat_not_connected" }).where(eq(schema.waMessage.id, id));
    return id;
  }
  try {
    const r = await sendKeChatMessage(conn as Connection, { to: conv.phone, text, reference: id });
    await db.update(schema.waMessage).set({ status: "sent", externalId: r.id ?? null }).where(eq(schema.waMessage.id, id));
  } catch (e) {
    await db.update(schema.waMessage).set({ status: "failed", error: (e as Error).message.slice(0, 300) }).where(eq(schema.waMessage.id, id));
  }
  return id;
}

async function history(convId: string): Promise<AgentTurn[]> {
  const rows = await db
    .select({ direction: schema.waMessage.direction, author: schema.waMessage.author, body: schema.waMessage.body })
    .from(schema.waMessage)
    .where(and(eq(schema.waMessage.conversationId, convId), gt(schema.waMessage.createdAt, new Date(Date.now() - 7 * 86_400_000))))
    .orderBy(desc(schema.waMessage.createdAt))
    .limit(24);
  return rows.reverse().map((r) => ({
    role: r.direction === "in" ? ("user" as const) : ("assistant" as const),
    text: r.author === "staff" ? `[Clinic staff wrote] ${r.body}` : r.author === "followup" ? `[Clinic follow-up] ${r.body}` : r.body,
  }));
}

export type ProcessOutcome = "answered" | "skipped" | "handoff" | "locked" | "nothing" | "error";

/** Answers a conversation's pending messages if the AI is on for it. */
export async function processConversation(convId: string, opts: { force?: boolean } = {}): Promise<ProcessOutcome> {
  const conv = await claim(convId);
  if (!conv) return "locked";
  try {
    const pending = await pendingInbound(conv.id);
    if (!pending.length) return "nothing";
    // wait for the patient to finish typing a burst of messages
    if (!opts.force && Date.now() - pending[pending.length - 1]!.createdAt.getTime() < DEBOUNCE_MS - 500) return "nothing";
    const ids = pending.map((p) => p.id);
    const test = isTestPhone(conv.phone);

    let mode = conv.mode;
    if (mode === "human" && conv.handoffAt && Date.now() - conv.handoffAt.getTime() > HUMAN_TIMEOUT_MS) {
      const [staff] = await db
        .select({ n: sql<number>`count(*)::int` })
        .from(schema.waMessage)
        .where(and(eq(schema.waMessage.conversationId, conv.id), eq(schema.waMessage.author, "staff"), gt(schema.waMessage.createdAt, new Date(Date.now() - HUMAN_TIMEOUT_MS))));
      if (!staff?.n) {
        mode = "ai";
        await db.update(schema.waConversation).set({ mode: "ai", handoffReason: null, urgent: false }).where(eq(schema.waConversation.id, conv.id));
      }
    }
    if (mode === "human") return markInbound(ids, "skipped").then(() => "skipped");

    const [features, settings, clinic] = await Promise.all([clinicFeatures(conv.organizationId), secretarySettings(conv.organizationId), clinicOf(conv.organizationId)]);
    if (!clinic || !aiConfigured || !features.has("ai_secretary")) return markInbound(ids, "skipped").then(() => "skipped");
    const followup = await openFollowup(conv.organizationId, conv.patientId);
    const fullReplies = settings.replies;
    if (!fullReplies && !(settings.followUps && followup)) return markInbound(ids, "skipped").then(() => "skipped");

    // one conversation = 24 h with AI replies; check the monthly cap when a new one starts
    const month = monthKey(clinic.s.timezone);
    const newWindow = !conv.windowStartedAt || Date.now() - conv.windowStartedAt.getTime() > WINDOW_MS;
    if (newWindow && !test) {
      const u = await usage(conv.organizationId, month);
      if (u.conversations >= settings.monthlyCap) {
        await handOff(conv, "AI monthly limit reached", false, { assignTo: settings.handoffUserId });
        return markInbound(ids, "skipped").then(() => "handoff");
      }
    }
    if (!newWindow && conv.windowReplies >= MAX_REPLIES_PER_CONVERSATION) {
      await handOff(conv, "Long chat: please continue", false, { test, assignTo: settings.handoffUserId });
      return markInbound(ids, "skipped").then(() => "handoff");
    }

    const conn = conv.connectionId ? (await db.select().from(schema.integrationConnection).where(eq(schema.integrationConnection.id, conv.connectionId)).limit(1))[0] : null;
    const doctorIds = ((conn?.settings ?? {}) as KeChatSettings).doctorIds ?? [];
    const ctx = { orgId: conv.organizationId, keyId: "secretary", connectionId: conv.connectionId, clinicName: clinic.name, timezone: clinic.s.timezone, currency: clinic.s.currency, country: clinic.s.country, doctorIds };
    const [docs, services, patient] = await Promise.all([
      lookupProviders(conv.organizationId).then((all) => all.filter((d) => d.bookableOnline && (!doctorIds.length || doctorIds.includes(d.id)))),
      db
        .select({ id: schema.service.id, nameAr: schema.service.nameAr, nameEn: schema.service.nameEn, specialty: schema.service.specialty, minutes: schema.service.durationMinutes, price: schema.service.price })
        .from(schema.service)
        .where(and(eq(schema.service.organizationId, conv.organizationId), eq(schema.service.active, true)))
        .orderBy(asc(schema.service.specialty), asc(schema.service.nameAr))
        .limit(80),
      conv.patientId ? db.select({ name: schema.patient.fullName }).from(schema.patient).where(eq(schema.patient.id, conv.patientId)).limit(1).then((r) => r[0] ?? null) : Promise.resolve(null),
    ]);
    const ar = clinic.s.defaultLocale !== "en";
    const canPay = !!payments();
    const tools = fullReplies
      ? ["find_slots", "book_appointment", "my_appointments", "confirm_appointment", "cancel_appointment", "reschedule_appointment", "hand_off", ...(followup ? ["flag_followup"] : []), ...(canPay ? ["send_payment_link", "submit_instapay_proof"] : [])]
      : ["hand_off", "flag_followup"];

    let handedOff = false;
    const handle = toolHandler({
      ctx,
      conversationId: conv.id,
      phone: conv.phone,
      patientId: conv.patientId,
      test,
      handoffUserId: settings.handoffUserId,
      openFollowupId: followup?.f.id ?? null,
      onHandoff: async (reason, urgent) => {
        handedOff = true;
        await handOff(conv, reason, urgent, { test, assignTo: settings.handoffUserId });
      },
      onPatient: async (patientId) => {
        await db.update(schema.waConversation).set({ patientId }).where(eq(schema.waConversation.id, conv.id));
      },
    });

    const result = await runAgent({
      stable: {
        clinicName: clinic.name,
        country: clinic.s.country,
        city: clinic.s.city,
        clinicPhone: clinic.s.phone,
        currency: clinic.s.currency,
        services: services.map((x) => ({ id: x.id, name: ar ? x.nameAr : x.nameEn, specialty: x.specialty, minutes: x.minutes, price: x.price === null ? null : Number(x.price) })),
        doctors: docs.map((d) => ({ id: d.id, name: d.name, title: d.title ?? null })),
        notes: settings.notes,
        canBook: fullReplies && docs.length > 0,
        canPay,
      },
      volatile: {
        now: new Date(),
        timeZone: clinic.s.timezone,
        patientName: patient?.name ?? conv.contactName,
        knownPatient: !!patient,
        followup: followup?.f.sentAt ? { sentAt: followup.f.sentAt.toISOString().slice(0, 10), message: followup.f.body ?? "", service: followup.service } : null,
        testMode: test,
      },
      history: await history(conv.id),
      tools,
      handle,
    });

    if (!test) {
      await addSpend(conv.organizationId, month, result.inputTokens, result.outputTokens);
      if (newWindow && result.reply) await countConversation(conv.organizationId, month);
    }
    await db
      .update(schema.waConversation)
      .set(newWindow ? { windowStartedAt: new Date(), windowReplies: result.reply ? 1 : 0 } : { windowReplies: sql`${schema.waConversation.windowReplies} + ${result.reply ? 1 : 0}` })
      .where(eq(schema.waConversation.id, conv.id));

    if (result.reply) await sendOut(conv, result.reply, "ai");
    else if (!handedOff) {
      await handOff(conv, result.refused ? "AI could not answer this" : "AI had no answer", false, { test, assignTo: settings.handoffUserId });
      handedOff = true;
    }
    await markInbound(ids, "answered");
    return handedOff ? "handoff" : "answered";
  } catch (e) {
    console.error("[secretary]", conv.id, e);
    return "error";
  } finally {
    await release(conv.id);
  }
}

/** Safety net from the worker: answers conversations whose messages were not picked up. */
export async function answerMissed() {
  const rows = await db
    .selectDistinct({ id: schema.waMessage.conversationId })
    .from(schema.waMessage)
    .where(and(eq(schema.waMessage.direction, "in"), eq(schema.waMessage.status, "pending"), lt(schema.waMessage.createdAt, new Date(Date.now() - 15_000)), gt(schema.waMessage.createdAt, new Date(Date.now() - 6 * 3_600_000))))
    .limit(20);
  for (const r of rows) await processConversation(r.id).catch((e) => console.error("[secretary] missed", e));
}
