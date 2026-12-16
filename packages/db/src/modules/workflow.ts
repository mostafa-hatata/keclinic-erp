/**
 * Clinical workflow rules (December 2026): moving bookings to another doctor with approval,
 * case sheet values, lab result flags and per-patient cancellation history.
 * The pure helpers are tested without a database (workflow.test.ts).
 */
import { and, eq, gte, inArray, lte, sql } from "drizzle-orm";
import type { DB } from "../client";
import { newId } from "../ids";
import { appointment, auditLog, member } from "../schema";
import { doctorTimeOff } from "../schema-care";
import { appointmentReassign, type CaseSection, type LabFlag } from "../schema-workflow";
import type { Conn } from "./common";
import { DomainError } from "./money";
import { findConflicts } from "./scheduling";

/* ============================================================ reassignment */

export const REASSIGN_REASONS = ["doctor_left", "unavailable", "sick", "patient_request", "other"] as const;
export type ReassignReason = (typeof REASSIGN_REASONS)[number];

/** Bookings that can still move: not started, not finished, not cancelled. */
const MOVABLE = ["booked", "confirmed"] as const;

/**
 * Asks to move bookings to another doctor. Nothing changes until reception or a manager
 * approves; a booking with a request already waiting is skipped.
 */
export async function requestReassign(
  db: DB,
  input: { organizationId: string; appointmentIds: string[]; toUserId: string; reason: ReassignReason; note?: string | null; userId: string | null },
) {
  if (!input.appointmentIds.length) throw new DomainError("nothing_selected");
  return db.transaction(async (tx) => {
    const [m] = await tx.select({ id: member.id }).from(member).where(and(eq(member.organizationId, input.organizationId), eq(member.userId, input.toUserId))).limit(1);
    if (!m) throw new DomainError("doctor_not_found");
    const rows = await tx
      .select({ id: appointment.id, providerUserId: appointment.providerUserId, status: appointment.status })
      .from(appointment)
      .where(and(eq(appointment.organizationId, input.organizationId), inArray(appointment.id, input.appointmentIds)))
      .for("update");
    const waiting = new Set(
      (
        await tx
          .select({ a: appointmentReassign.appointmentId })
          .from(appointmentReassign)
          .where(and(eq(appointmentReassign.organizationId, input.organizationId), eq(appointmentReassign.status, "pending"), inArray(appointmentReassign.appointmentId, input.appointmentIds)))
      ).map((r) => r.a),
    );
    const created: string[] = [];
    const skipped: { appointmentId: string; why: "not_movable" | "same_doctor" | "already_requested" }[] = [];
    for (const a of rows) {
      if (!(MOVABLE as readonly string[]).includes(a.status)) skipped.push({ appointmentId: a.id, why: "not_movable" });
      else if (a.providerUserId === input.toUserId) skipped.push({ appointmentId: a.id, why: "same_doctor" });
      else if (waiting.has(a.id)) skipped.push({ appointmentId: a.id, why: "already_requested" });
      else {
        const id = newId("rsg");
        await tx.insert(appointmentReassign).values({
          id,
          organizationId: input.organizationId,
          appointmentId: a.id,
          fromUserId: a.providerUserId,
          toUserId: input.toUserId,
          reason: input.reason,
          note: input.note?.trim() || null,
          requestedByUserId: input.userId,
        });
        created.push(id);
      }
    }
    return { created, skipped };
  });
}

/**
 * Approves or turns down a request. Approving checks again that the booking can still move,
 * that the new doctor is free at that time and not on leave, then moves it and logs it.
 */
export async function decideReassign(
  db: DB,
  input: { organizationId: string; requestId: string; approve: boolean; userId: string | null; note?: string | null; timeZone?: string },
) {
  return db.transaction(async (tx) => {
    const [r] = await tx
      .select()
      .from(appointmentReassign)
      .where(and(eq(appointmentReassign.id, input.requestId), eq(appointmentReassign.organizationId, input.organizationId)))
      .for("update");
    if (!r) throw new DomainError("not_found");
    if (r.status !== "pending") throw new DomainError("already_decided");
    const decided = { decidedByUserId: input.userId, decidedAt: new Date() };
    if (!input.approve) {
      await tx.update(appointmentReassign).set({ status: "rejected", decisionNote: input.note?.trim() || null, ...decided }).where(eq(appointmentReassign.id, r.id));
      return { status: "rejected" as const };
    }
    const [a] = await tx.select().from(appointment).where(eq(appointment.id, r.appointmentId)).for("update");
    if (!a || !(MOVABLE as readonly string[]).includes(a.status)) {
      await tx.update(appointmentReassign).set({ status: "cancelled", decisionNote: "not_movable", ...decided }).where(eq(appointmentReassign.id, r.id));
      throw new DomainError("not_movable");
    }
    const clash = await findConflicts(tx, { organizationId: input.organizationId, startsAt: a.startsAt, endsAt: a.endsAt, providerUserId: r.toUserId, excludeAppointmentId: a.id });
    if (clash.length) throw new DomainError("doctor_busy");
    const day = dayIn(a.startsAt, input.timeZone);
    const [off] = await tx
      .select({ id: doctorTimeOff.id })
      .from(doctorTimeOff)
      .where(and(eq(doctorTimeOff.organizationId, input.organizationId), eq(doctorTimeOff.userId, r.toUserId), lte(doctorTimeOff.startsOn, day), gte(doctorTimeOff.endsOn, day)))
      .limit(1);
    if (off) throw new DomainError("doctor_on_leave");
    await tx.update(appointment).set({ providerUserId: r.toUserId }).where(eq(appointment.id, a.id));
    await tx.update(appointmentReassign).set({ status: "approved", decisionNote: input.note?.trim() || null, ...decided }).where(eq(appointmentReassign.id, r.id));
    await tx.insert(auditLog).values({
      id: newId("aud"),
      organizationId: input.organizationId,
      userId: input.userId,
      action: "appointment.reassigned",
      entity: "appointment",
      entityId: a.id,
      data: { from: r.fromUserId, to: r.toUserId, reason: r.reason, requestId: r.id },
    });
    return { status: "approved" as const, appointmentId: a.id };
  });
}

/** Upcoming movable bookings of a doctor between two instants (for "move all of Dr. X's bookings"). */
export async function movableBookings(db: Conn, organizationId: string, providerUserId: string, from: Date, to: Date) {
  return db
    .select({ id: appointment.id, startsAt: appointment.startsAt, endsAt: appointment.endsAt, patientId: appointment.patientId, serviceId: appointment.serviceId, status: appointment.status })
    .from(appointment)
    .where(
      and(
        eq(appointment.organizationId, organizationId),
        eq(appointment.providerUserId, providerUserId),
        inArray(appointment.status, [...MOVABLE]),
        gte(appointment.startsAt, from),
        lte(appointment.startsAt, to),
      ),
    )
    .orderBy(appointment.startsAt);
}

function dayIn(d: Date, timeZone = "Africa/Cairo") {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

export interface TargetCandidate {
  userId: string;
  name: string;
  busy: boolean;
  onLeave: boolean;
  /** Does this doctor already do the booked service (has done it before or is linked to it) */
  doesService: boolean;
  /** Bookings already that day: spread the load */
  loadThatDay: number;
}

/** Best doctors to take a booking: free and not on leave first, then those who do the service, then the least busy. */
export function rankTargets(cands: TargetCandidate[]) {
  return [...cands]
    .filter((c) => !c.onLeave)
    .sort((a, b) => Number(a.busy) - Number(b.busy) || Number(b.doesService) - Number(a.doesService) || a.loadThatDay - b.loadThatDay || a.name.localeCompare(b.name));
}

/* ============================================================== case sheets */

export interface CaseIssue {
  key: string;
  problem: "required" | "not_a_number" | "out_of_range" | "unknown_option";
}

/**
 * Cleans what the doctor typed against the sheet's fields: numbers become numbers, unknown keys
 * are dropped, required fields and odd values are reported (out-of-range is a warning only).
 */
export function cleanCaseValues(sections: CaseSection[], raw: Record<string, unknown>) {
  const values: Record<string, unknown> = {};
  const errors: CaseIssue[] = [];
  const warnings: CaseIssue[] = [];
  let productUnits = 0;
  for (const s of sections)
    for (const f of s.fields) {
      const v = raw[f.key];
      const empty = v === undefined || v === null || (typeof v === "string" && v.trim() === "") || (Array.isArray(v) && v.length === 0);
      if (empty) {
        if (f.required) errors.push({ key: f.key, problem: "required" });
        continue;
      }
      if (f.type === "number") {
        const n = Number(String(v).replace(",", "."));
        if (!Number.isFinite(n)) {
          errors.push({ key: f.key, problem: "not_a_number" });
          continue;
        }
        if ((f.min !== undefined && n < f.min) || (f.max !== undefined && n > f.max)) warnings.push({ key: f.key, problem: "out_of_range" });
        values[f.key] = n;
        if (f.usesProduct) productUnits += n;
      } else if (f.type === "checkbox") {
        values[f.key] = v === true || v === "on" || v === "true" || v === "1";
      } else if (f.type === "select") {
        const ok = f.options?.some((o) => o.en === v || o.ar === v);
        if (!ok) errors.push({ key: f.key, problem: "unknown_option" });
        else values[f.key] = v;
      } else if (f.type === "multi") {
        const list = (Array.isArray(v) ? v : [v]).map(String).filter((x) => f.options?.some((o) => o.en === x || o.ar === x));
        if (list.length) values[f.key] = list;
      } else if (f.type === "areas") {
        // { forehead: 12, glabella: 20 } -> numbers only, total counted for stock
        const obj = typeof v === "object" && v ? (v as Record<string, unknown>) : {};
        const clean: Record<string, number> = {};
        for (const a of f.areas ?? []) {
          const n = Number(obj[a.en]);
          if (Number.isFinite(n) && n > 0) clean[a.en] = n;
        }
        if (Object.keys(clean).length) {
          values[f.key] = clean;
          if (f.usesProduct) productUnits += Object.values(clean).reduce((x, y) => x + y, 0);
        } else if (f.required) errors.push({ key: f.key, problem: "required" });
      } else {
        values[f.key] = String(v).trim().slice(0, 4000);
      }
    }
  return { values, errors, warnings, productUnits: Math.round(productUnits * 100) / 100 };
}

/** The fields that changed between two visits' sheets of the same kind ("compare visits"). */
export function compareCaseValues(sections: CaseSection[], before: Record<string, unknown>, after: Record<string, unknown>) {
  const out: { key: string; before: unknown; after: unknown }[] = [];
  for (const s of sections)
    for (const f of s.fields) {
      const a = before[f.key];
      const b = after[f.key];
      if (JSON.stringify(a ?? null) !== JSON.stringify(b ?? null)) out.push({ key: f.key, before: a ?? null, after: b ?? null });
    }
  return out;
}

/* =============================================================== lab flags */

/** Flags a result against its range; optional panic limits mark it critical. */
export function labFlag(
  r: { value?: number | null; valueText?: string | null; refLow?: number | null; refHigh?: number | null; refText?: string | null },
  critical?: { low?: number; high?: number },
): LabFlag | null {
  if (r.value !== null && r.value !== undefined && Number.isFinite(r.value)) {
    if (critical?.low !== undefined && r.value <= critical.low) return "critical_low";
    if (critical?.high !== undefined && r.value >= critical.high) return "critical_high";
    if (r.refLow !== null && r.refLow !== undefined && r.value < r.refLow) return "low";
    if (r.refHigh !== null && r.refHigh !== undefined && r.value > r.refHigh) return "high";
    if ((r.refLow ?? null) === null && (r.refHigh ?? null) === null) return null;
    return "normal";
  }
  if (r.valueText && r.refText) return r.valueText.trim().toLowerCase() === r.refText.trim().toLowerCase() ? "normal" : "abnormal";
  return null;
}

/** Range for this patient: separate women/men ranges win over the general one. */
export function rangeFor(
  t: { refLow: number | null; refHigh: number | null; refBySex?: { female?: [number, number]; male?: [number, number] } | null },
  sex: "female" | "male" | null,
): [number | null, number | null] {
  const s = sex ? t.refBySex?.[sex] : undefined;
  return s ? [s[0], s[1]] : [t.refLow, t.refHigh];
}

/** Direction of a test over time: up / down / flat (within 5%), oldest first. */
export function labTrend(values: number[]): "up" | "down" | "flat" | null {
  if (values.length < 2) return null;
  const first = values[0]!;
  const last = values[values.length - 1]!;
  if (first === 0) return last === 0 ? "flat" : "up";
  const change = (last - first) / Math.abs(first);
  return change > 0.05 ? "up" : change < -0.05 ? "down" : "flat";
}

/* ======================================================= cancellation history */

export interface VisitHistoryRow {
  status: string;
  startsAt: Date;
  /** When it was cancelled (updatedAt of a cancelled visit) */
  changedAt: Date;
  reason: string | null;
}

/**
 * A patient's cancellation record: how many visits they cancelled, how many of those were
 * late (less than `lateHours` before), no-shows, and a plain level for the desk.
 */
export function cancellationStats(rows: VisitHistoryRow[], lateHours = 24) {
  const cancelled = rows.filter((r) => r.status === "cancelled");
  const late = cancelled.filter((r) => r.startsAt.getTime() - r.changedAt.getTime() < lateHours * 3_600_000).length;
  const noShows = rows.filter((r) => r.status === "no_show").length;
  const kept = rows.filter((r) => r.status === "completed").length;
  const total = cancelled.length + noShows + kept;
  const reasons = new Map<string, number>();
  for (const r of cancelled) if (r.reason) reasons.set(r.reason, (reasons.get(r.reason) ?? 0) + 1);
  const missed = cancelled.length + noShows;
  const level: "ok" | "watch" | "repeat" = missed >= 3 || late >= 2 ? "repeat" : missed >= 2 ? "watch" : "ok";
  return {
    cancelled: cancelled.length,
    late,
    noShows,
    kept,
    /** Share of booked visits the patient did not come to (0-100) */
    missRate: total ? Math.round((missed / total) * 100) : 0,
    topReason: [...reasons.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
    level,
    lastCancelledAt: cancelled.map((r) => r.changedAt).sort((a, b) => b.getTime() - a.getTime())[0] ?? null,
  };
}

/** Patients who cancelled more than once in the period, worst first (for the cancellations report). */
export async function repeatCancellers(db: Conn, organizationId: string, from: Date, to: Date, min = 2) {
  return db
    .select({
      patientId: appointment.patientId,
      cancelled: sql<number>`count(*) filter (where ${appointment.status} = 'cancelled')::int`,
      late: sql<number>`count(*) filter (where ${appointment.status} = 'cancelled' and ${appointment.startsAt} - ${appointment.updatedAt} < interval '24 hours')::int`,
      noShows: sql<number>`count(*) filter (where ${appointment.status} = 'no_show')::int`,
      kept: sql<number>`count(*) filter (where ${appointment.status} = 'completed')::int`,
      last: sql<Date>`max(${appointment.updatedAt}) filter (where ${appointment.status} = 'cancelled')`,
    })
    .from(appointment)
    .where(and(eq(appointment.organizationId, organizationId), gte(appointment.startsAt, from), lte(appointment.startsAt, to)))
    .groupBy(appointment.patientId)
    .having(sql`count(*) filter (where ${appointment.status} = 'cancelled') >= ${min}`)
    .orderBy(sql`count(*) filter (where ${appointment.status} = 'cancelled') desc`)
    .limit(200);
}
