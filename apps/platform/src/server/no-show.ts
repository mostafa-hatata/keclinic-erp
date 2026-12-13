import "server-only";
import { and, asc, eq, gte, inArray, lt, lte, sql } from "drizzle-orm";
import { db, newId, queueMessage, schema } from "@keclinic/db";
import { noShowRxDict } from "@/lib/dict-noshow-rx";
import { clinicBaseRate, noShowRisk, type Risk } from "@/lib/no-show";
import { minutesInZone } from "@/lib/time";
import { formatDateTime } from "@/lib/utils";
import { env } from "@/lib/env";
import { kechat } from "./integrations/config";
import { ensurePortalToken } from "./portal";
import { createPaymentLink } from "./payments/links";

export type NoShowSettings = { autoConfirm: boolean; highFrom: number; depositFrom: number };
const DEFAULTS: NoShowSettings = { autoConfirm: true, highFrom: 40, depositFrom: 55 };

export async function noShowSettings(orgId: string): Promise<NoShowSettings> {
  const [s] = await db.select().from(schema.noShowSetting).where(eq(schema.noShowSetting.organizationId, orgId)).limit(1);
  return s ? { autoConfirm: s.autoConfirm, highFrom: s.highFrom, depositFrom: s.depositFrom } : DEFAULTS;
}

/** True when the clinic's WhatsApp goes out through a connected KeChat number. */
export async function keChatReady(orgId: string): Promise<boolean> {
  if (!kechat.live) return false;
  const [c] = await db
    .select({ id: schema.integrationConnection.id })
    .from(schema.integrationConnection)
    .where(and(eq(schema.integrationConnection.organizationId, orgId), eq(schema.integrationConnection.provider, "kechat"), eq(schema.integrationConnection.status, "active")))
    .limit(1);
  return Boolean(c);
}

/** The clinic's no-show rate over the last year (smoothed). */
export async function clinicRate(orgId: string) {
  const [r] = await db
    .select({
      completed: sql<number>`count(*) filter (where ${schema.appointment.status} = 'completed')::int`,
      noShows: sql<number>`count(*) filter (where ${schema.appointment.status} = 'no_show')::int`,
    })
    .from(schema.appointment)
    .where(and(eq(schema.appointment.organizationId, orgId), gte(schema.appointment.startsAt, new Date(Date.now() - 365 * 86_400_000)), lt(schema.appointment.startsAt, new Date())));
  return { ...r!, rate: clinicBaseRate(r!.completed, r!.noShows) };
}

/** Past attendance of these patients: completed, no-shows, and cancellations in the last 24 h before the visit. */
async function histories(orgId: string, patientIds: string[]) {
  if (!patientIds.length) return new Map<string, { completed: number; noShows: number; lateCancels: number }>();
  const a = schema.appointment;
  const rows = await db
    .select({
      patientId: a.patientId,
      completed: sql<number>`count(*) filter (where ${a.status} = 'completed')::int`,
      noShows: sql<number>`count(*) filter (where ${a.status} = 'no_show')::int`,
      lateCancels: sql<number>`count(*) filter (where ${a.status} = 'cancelled' and ${a.updatedAt} > ${a.startsAt} - interval '24 hours')::int`,
    })
    .from(a)
    .where(and(eq(a.organizationId, orgId), inArray(a.patientId, patientIds), lt(a.startsAt, new Date())))
    .groupBy(a.patientId);
  return new Map(rows.map((r) => [r.patientId, r]));
}

export type RiskRow = Awaited<ReturnType<typeof upcomingRisk>>["rows"][number];

/** Booked or confirmed visits between `from` and `to`, each with its risk and what was already done about it. */
export async function upcomingRisk(orgId: string, timeZone: string, range: { from: Date; to: Date; ids?: string[] }) {
  const [settings, base] = await Promise.all([noShowSettings(orgId), clinicRate(orgId)]);
  const a = schema.appointment;
  const appts = await db
    .select({
      a,
      patient: schema.patient.fullName,
      phone: schema.patient.phone,
      serviceAr: schema.service.nameAr,
      serviceEn: schema.service.nameEn,
      doctor: schema.user.name,
    })
    .from(a)
    .innerJoin(schema.patient, eq(schema.patient.id, a.patientId))
    .leftJoin(schema.service, eq(schema.service.id, a.serviceId))
    .leftJoin(schema.user, eq(schema.user.id, a.providerUserId))
    .where(
      and(
        eq(a.organizationId, orgId),
        inArray(a.status, ["booked", "confirmed"]),
        gte(a.startsAt, range.from),
        lte(a.startsAt, range.to),
        range.ids ? inArray(a.id, range.ids.length ? range.ids : ["-"]) : undefined,
      ),
    )
    .orderBy(asc(a.startsAt))
    .limit(500);
  const [hist, actions] = await Promise.all([
    histories(orgId, [...new Set(appts.map((x) => x.a.patientId))]),
    appts.length
      ? db.select().from(schema.noShowAction).where(and(eq(schema.noShowAction.organizationId, orgId), inArray(schema.noShowAction.appointmentId, appts.map((x) => x.a.id))))
      : Promise.resolve([]),
  ]);
  const rows = appts.map((x) => {
    const h = hist.get(x.a.patientId) ?? { completed: 0, noShows: 0, lateCancels: 0 };
    const risk: Risk = noShowRisk(
      {
        baseRate: base.rate,
        ...h,
        leadDays: (x.a.startsAt.getTime() - x.a.createdAt.getTime()) / 86_400_000,
        source: x.a.source,
        confirmed: x.a.status === "confirmed",
        hour: Math.floor(minutesInZone(x.a.startsAt, timeZone) / 60),
      },
      { highFrom: settings.highFrom },
    );
    const done = actions.filter((y) => y.appointmentId === x.a.id);
    return { ...x, risk, history: h, deposit: risk.score >= settings.depositFrom, done: { confirm: done.some((y) => y.kind === "confirm_sent"), deposit: done.some((y) => y.kind === "deposit_requested") } };
  });
  return { rows, settings, base };
}

/** Risk of a few visits by id (for badges on the calendar and the desk). */
export async function riskFor(orgId: string, timeZone: string, ids: string[]) {
  if (!ids.length) return new Map<string, Risk>();
  const { rows } = await upcomingRisk(orgId, timeZone, { from: new Date(0), to: new Date(Date.now() + 400 * 86_400_000), ids });
  return new Map(rows.map((r) => [r.a.id, r.risk]));
}

type Clinic = { orgId: string; clinicName: string; timezone: string; country: string; locale: string };

/** The WhatsApp text for an extra confirmation or a deposit request, with the patient's portal link. */
export async function riskMessage(c: Clinic, row: Pick<RiskRow, "a" | "patient">, kind: "confirm" | "deposit", opts: { source?: "staff" | "kechat"; userId?: string | null } = {}) {
  const loc = c.locale === "en" ? "en" : "ar";
  const d = noShowRxDict[loc].risk;
  const token = await ensurePortalToken(row.a.patientId);
  const link = `${env.appUrl.replace(/\/+$/, "")}/p/${token}`;
  const when = formatDateTime(row.a.startsAt, c.timezone, loc);
  const first = row.patient.split(/\s+/)[0]!;
  if (kind === "confirm") return d.msgConfirm(first, c.clinicName, when, link);
  // A payment link (card, wallet, Fawry, InstaPay screenshot) when online payments can make one; paying confirms the visit.
  try {
    const pay = await createPaymentLink({ orgId: c.orgId, purpose: "deposit", appointmentId: row.a.id, source: opts.source ?? "staff", userId: opts.userId ?? null });
    if (pay?.url && Number(pay.amount) > 0) return d.msgDepositPay(first, c.clinicName, when, pay.url, link);
  } catch {
    // no price, payments off, etc.: ask in the chat instead
  }
  return d.msgDeposit(first, c.clinicName, when, link);
}

export async function recordRiskAction(orgId: string, appointmentId: string, kind: "confirm_sent" | "deposit_requested" | "standby_offered", score: number, userId: string | null, channel: string) {
  await db.insert(schema.noShowAction).values({ id: newId("nsa"), organizationId: orgId, appointmentId, kind, score, userId, channel });
}

/**
 * Daily automation (runs from the minute tick, every 15 minutes): for clinics with KeChat and
 * auto-confirm on, high-risk visits 18-30 h away that are not confirmed get one extra WhatsApp confirmation.
 */
let lastAuto = 0;
export async function noShowAutoTick() {
  if (Date.now() - lastAuto < 15 * 60_000) return;
  lastAuto = Date.now();
  if (!kechat.live) return;
  const clinics = await db
    .select({ orgId: schema.organization.id, clinicName: schema.organization.name, timezone: schema.clinicSettings.timezone, country: schema.clinicSettings.country, locale: schema.clinicSettings.defaultLocale, auto: schema.noShowSetting.autoConfirm })
    .from(schema.integrationConnection)
    .innerJoin(schema.organization, eq(schema.organization.id, schema.integrationConnection.organizationId))
    .innerJoin(schema.clinicSettings, eq(schema.clinicSettings.organizationId, schema.organization.id))
    .leftJoin(schema.noShowSetting, eq(schema.noShowSetting.organizationId, schema.organization.id))
    .where(and(eq(schema.integrationConnection.provider, "kechat"), eq(schema.integrationConnection.status, "active")));
  const seen = new Set<string>();
  for (const c of clinics) {
    if (seen.has(c.orgId) || c.auto === false) continue;
    seen.add(c.orgId);
    try {
      const now = Date.now();
      const { rows } = await upcomingRisk(c.orgId, c.timezone, { from: new Date(now + 18 * 3_600_000), to: new Date(now + 30 * 3_600_000) });
      for (const r of rows) {
        if (r.risk.level !== "high" || r.a.status === "confirmed" || r.done.confirm || !r.phone) continue;
        const kind = r.deposit && !r.done.deposit ? "deposit" : "confirm";
        const body = await riskMessage(c, r, kind, { source: "kechat" });
        await queueMessage(db, { organizationId: c.orgId, toPhone: r.phone, body, patientId: r.a.patientId });
        await recordRiskAction(c.orgId, r.a.id, "confirm_sent", r.risk.score, null, "whatsapp_kechat");
        if (kind === "deposit") await recordRiskAction(c.orgId, r.a.id, "deposit_requested", r.risk.score, null, "whatsapp_kechat");
      }
    } catch (e) {
      console.error("[no-show] auto confirm", c.orgId, e);
    }
  }
}
