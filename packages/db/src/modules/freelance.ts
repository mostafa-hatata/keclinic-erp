/**
 * Freelance doctors: one person, many places. Everything here is read from the doctor's side:
 * the KeClinic clinics they are a member of, and their own solo practice with its outside
 * workplaces. Nothing here lets one clinic read another clinic's data.
 */
import { and, asc, eq, gt, gte, inArray, lt, ne, notInArray, sql } from "drizzle-orm";
import { appointment, clinicSettings, doctorWorkplace, member, organization, patient, service } from "../schema";
import type { Conn } from "./common";
import { doctorCommissions } from "./team";
import { toCents } from "./money";

export type WorkplacePay = "percent" | "per_visit" | "own";

/** What the doctor keeps from a place, in cents. Pure, so it is easy to test. */
export function workplaceEarning(p: { pay: WorkplacePay; sharePercent: number; perVisitFee: number }, visits: number, billedCents: number): number {
  if (p.pay === "own") return billedCents;
  if (p.pay === "per_visit") return visits * toCents(p.perVisitFee);
  return Math.round((billedCents * p.sharePercent) / 100);
}

export interface Workspace {
  orgId: string;
  name: string;
  role: string;
  kind: "clinic" | "solo";
  timezone: string;
  currency: string;
  slug: string | null;
  onlineBooking: boolean;
  phone: string | null;
}

/** Every KeClinic workspace the user belongs to (clinics + their own practice). */
export async function doctorWorkspaces(db: Conn, userId: string): Promise<Workspace[]> {
  const rows = await db
    .select({
      orgId: member.organizationId,
      name: organization.name,
      role: member.role,
      slug: organization.slug,
      kind: clinicSettings.kind,
      timezone: clinicSettings.timezone,
      currency: clinicSettings.currency,
      onlineBooking: clinicSettings.onlineBooking,
      phone: clinicSettings.phone,
    })
    .from(member)
    .innerJoin(organization, eq(organization.id, member.organizationId))
    .innerJoin(clinicSettings, eq(clinicSettings.organizationId, member.organizationId))
    .where(eq(member.userId, userId))
    .orderBy(asc(member.createdAt));
  return rows;
}

/** The user's own solo practice, if they have one (they own it). */
export function ownPractice(spaces: Workspace[]) {
  return spaces.find((w) => w.kind === "solo" && w.role.split(",").map((r) => r.trim()).includes("owner")) ?? null;
}

export interface AgendaItem {
  id: string;
  orgId: string;
  place: string;
  /** Outside workplace (solo practice only) */
  workplaceId: string | null;
  color: string | null;
  startsAt: Date;
  endsAt: Date;
  status: string;
  patientName: string;
  serviceAr: string | null;
  serviceEn: string | null;
}

/**
 * The doctor's own visits across every KeClinic clinic they belong to and their own practice.
 * Only rows where they are the provider: they already see these inside each clinic.
 */
export async function doctorAgenda(db: Conn, userId: string, orgIds: string[], from: Date, to: Date): Promise<AgendaItem[]> {
  if (orgIds.length === 0) return [];
  const rows = await db
    .select({
      id: appointment.id,
      orgId: appointment.organizationId,
      orgName: organization.name,
      workplaceId: appointment.workplaceId,
      workplaceName: doctorWorkplace.name,
      color: doctorWorkplace.color,
      startsAt: appointment.startsAt,
      endsAt: appointment.endsAt,
      status: appointment.status,
      patientName: patient.fullName,
      serviceAr: service.nameAr,
      serviceEn: service.nameEn,
    })
    .from(appointment)
    .innerJoin(organization, eq(organization.id, appointment.organizationId))
    .innerJoin(patient, eq(patient.id, appointment.patientId))
    .leftJoin(service, eq(service.id, appointment.serviceId))
    .leftJoin(doctorWorkplace, eq(doctorWorkplace.id, appointment.workplaceId))
    .where(
      and(
        eq(appointment.providerUserId, userId),
        inArray(appointment.organizationId, orgIds),
        gte(appointment.startsAt, from),
        lt(appointment.startsAt, to),
        notInArray(appointment.status, ["cancelled"]),
      ),
    )
    .orderBy(asc(appointment.startsAt));
  return rows.map((r) => ({
    id: r.id,
    orgId: r.orgId,
    place: r.workplaceName ?? r.orgName,
    workplaceId: r.workplaceId,
    color: r.color,
    startsAt: r.startsAt,
    endsAt: r.endsAt,
    status: r.status,
    patientName: r.patientName,
    serviceAr: r.serviceAr,
    serviceEn: r.serviceEn,
  }));
}

export interface EarningRow {
  key: string;
  place: string;
  kind: "clinic" | "own" | "workplace";
  currency: string;
  visits: number;
  billed: number;
  earned: number;
  /** How the number is worked out: "commission 30%", "50%", "per visit 300", "all" */
  rule: { type: "commission" | WorkplacePay; value: number };
}

/**
 * What the doctor earned in a period, per place:
 * - KeClinic clinics: the clinic's own commission figure for them (same as the clinic's commissions page).
 * - Own practice: completed visits at their own place (all of it) and at each outside workplace (its pay rule).
 */
export async function doctorEarnings(db: Conn, userId: string, spaces: Workspace[], from: Date, to: Date): Promise<EarningRow[]> {
  const out: EarningRow[] = [];
  for (const w of spaces) {
    if (w.kind === "solo") continue;
    const mine = (await doctorCommissions(db, w.orgId, from, to)).find((r) => r.userId === userId);
    if (!mine) continue;
    out.push({
      key: w.orgId,
      place: w.name,
      kind: "clinic",
      currency: w.currency,
      visits: mine.visits,
      billed: mine.base,
      earned: mine.commission,
      rule: { type: "commission", value: mine.percent },
    });
  }
  const own = ownPractice(spaces);
  if (own) {
    const places = await db.select().from(doctorWorkplace).where(eq(doctorWorkplace.organizationId, own.orgId));
    const sums = await db
      .select({
        workplaceId: appointment.workplaceId,
        visits: sql<number>`count(*)::int`,
        billed: sql<string>`coalesce(sum(${appointment.price}), 0)`,
      })
      .from(appointment)
      .where(
        and(
          eq(appointment.organizationId, own.orgId),
          eq(appointment.providerUserId, userId),
          eq(appointment.status, "completed"),
          gte(appointment.startsAt, from),
          lt(appointment.startsAt, to),
        ),
      )
      .groupBy(appointment.workplaceId);
    const home = sums.find((s) => s.workplaceId === null);
    if (home) {
      const b = toCents(home.billed);
      out.push({ key: own.orgId, place: own.name, kind: "own", currency: own.currency, visits: home.visits, billed: b / 100, earned: b / 100, rule: { type: "own", value: 100 } });
    }
    for (const p of places) {
      const s = sums.find((x) => x.workplaceId === p.id);
      if (!s && !p.active) continue;
      const b = toCents(s?.billed ?? 0);
      const rule = { pay: p.pay as WorkplacePay, sharePercent: Number(p.sharePercent), perVisitFee: Number(p.perVisitFee) };
      out.push({
        key: p.id,
        place: p.name,
        kind: "workplace",
        currency: own.currency,
        visits: s?.visits ?? 0,
        billed: b / 100,
        earned: workplaceEarning(rule, s?.visits ?? 0, b) / 100,
        rule: { type: rule.pay, value: rule.pay === "per_visit" ? rule.perVisitFee : rule.pay === "own" ? 100 : rule.sharePercent },
      });
    }
  }
  return out;
}


/**
 * True when the doctor already has a visit at another KeClinic workspace in this window.
 * Answers yes/no only: the other clinic's patient, service and notes never leave it.
 */
export async function busyElsewhere(db: Conn, q: { userId: string; organizationId: string; startsAt: Date; endsAt: Date }): Promise<boolean> {
  const [row] = await db
    .select({ id: appointment.id })
    .from(appointment)
    .where(
      and(
        eq(appointment.providerUserId, q.userId),
        ne(appointment.organizationId, q.organizationId),
        notInArray(appointment.status, ["cancelled", "no_show"]),
        lt(appointment.startsAt, q.endsAt),
        gt(appointment.endsAt, q.startsAt),
      ),
    )
    .limit(1);
  return !!row;
}
