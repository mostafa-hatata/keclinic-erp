import type { Locale } from "@/lib/locale";
import "server-only";
import { createHash } from "node:crypto";
import { and, desc, eq, sql } from "drizzle-orm";
import { db, patientBalance, schema } from "@keclinic/db";
import { buildDeskInput } from "@/lib/ai/desk-input";
import { stableJson } from "@/lib/medical/ai-input";
import { can } from "@/lib/permissions";
import { todayIn } from "@/lib/time";
import type { ClinicContext } from "./tenant";

export type SummaryAudience = "doctor" | "reception";

/** Who may make or read each kind of AI patient summary. */
export function summaryAccess(ctx: ClinicContext) {
  return {
    doctor: can(ctx.role, "medical", "read"),
    // The desk brief carries money when billing is on, so only people who can see money get it.
    reception: can(ctx.role, "patient", "read") && (!ctx.features.has("billing") || can(ctx.role, "billing", "read")),
  };
}

/** The exact payload the reception brief sends to the AI, and its hash. */
export async function deskPayload(ctx: ClinicContext, patientId: string, locale: Locale) {
  const org = ctx.orgId;
  const [p] = await db.select().from(schema.patient).where(and(eq(schema.patient.id, patientId), eq(schema.patient.organizationId, org))).limit(1);
  if (!p) return null;
  const withMoney = ctx.features.has("billing");
  const [visits, packages, owes, [paid]] = await Promise.all([
    db
      .select({ startsAt: schema.appointment.startsAt, status: schema.appointment.status, ar: schema.service.nameAr, en: schema.service.nameEn })
      .from(schema.appointment)
      .leftJoin(schema.service, eq(schema.service.id, schema.appointment.serviceId))
      .where(and(eq(schema.appointment.patientId, patientId), eq(schema.appointment.organizationId, org)))
      .orderBy(desc(schema.appointment.startsAt))
      .limit(60),
    db
      .select({ name: schema.patientPackage.name, sessionsTotal: schema.patientPackage.sessionsTotal, sessionsUsed: schema.patientPackage.sessionsUsed, expiresAt: schema.patientPackage.expiresAt, status: schema.patientPackage.status })
      .from(schema.patientPackage)
      .where(and(eq(schema.patientPackage.patientId, patientId), eq(schema.patientPackage.organizationId, org))),
    withMoney ? patientBalance(db, org, patientId) : Promise.resolve(0),
    withMoney
      ? db
          .select({ v: sql<string>`coalesce(sum(${schema.payment.amount}), 0)` })
          .from(schema.payment)
          .where(and(eq(schema.payment.patientId, patientId), eq(schema.payment.organizationId, org)))
      : Promise.resolve([{ v: "0" }]),
  ]);
  const today = todayIn(ctx.settings.timezone);
  const input = buildDeskInput(
    {
      birthDate: p.birthDate,
      gender: p.gender,
      source: p.source,
      since: p.createdAt,
      alert: p.alert,
      tags: p.tags,
      visits: visits.map((v) => ({ startsAt: v.startsAt, status: v.status, service: (locale === "ar" ? v.ar : v.en) ?? v.en ?? v.ar })),
      packages: packages.map((x) => ({ ...x, status: String(x.status) })),
      money: withMoney ? { currency: ctx.settings.currency, owes: Number(owes), totalPaid: Number(paid?.v ?? 0) } : undefined,
    },
    { today, now: new Date() },
  );
  // Like the doctor brief, `today` stays out of the hash. Bookings moving from "upcoming" to "past"
  // change the payload, which is right: the brief is then out of date.
  const { today: _today, ...stable } = input;
  const hash = createHash("sha256").update("reception").update(locale).update(stableJson(stable)).digest("hex").slice(0, 32);
  return { patient: p, input, hash };
}
