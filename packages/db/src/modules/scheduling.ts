import { and, eq, gt, lt, ne, notInArray, or, sql } from "drizzle-orm";
import type { DB } from "../client";
import { appointment, patientPackage } from "../schema";
import { nextNumber, type Conn } from "./common";
import { consumeForService } from "./inventory";
import { DomainError } from "./money";

export interface ConflictQuery {
  organizationId: string;
  startsAt: Date;
  endsAt: Date;
  providerUserId?: string | null;
  resourceId?: string | null;
  excludeAppointmentId?: string;
}

/** Appointments that overlap the slot for the same doctor or the same room/device. */
export async function findConflicts(db: Conn, q: ConflictQuery) {
  const who = [
    q.providerUserId ? eq(appointment.providerUserId, q.providerUserId) : undefined,
    q.resourceId ? eq(appointment.resourceId, q.resourceId) : undefined,
  ].filter(Boolean);
  if (who.length === 0) return [];
  return db
    .select({ id: appointment.id, startsAt: appointment.startsAt, endsAt: appointment.endsAt, providerUserId: appointment.providerUserId, resourceId: appointment.resourceId })
    .from(appointment)
    .where(
      and(
        eq(appointment.organizationId, q.organizationId),
        notInArray(appointment.status, ["cancelled", "no_show"]),
        lt(appointment.startsAt, q.endsAt),
        gt(appointment.endsAt, q.startsAt),
        q.excludeAppointmentId ? ne(appointment.id, q.excludeAppointmentId) : undefined,
        or(...who),
      ),
    );
}

export type AppointmentStatus = (typeof appointment.$inferSelect)["status"];

/**
 * Moves an appointment to a new status. Completing it (once) uses a package session
 * when linked, and deducts the service consumables from stock.
 */
export async function changeAppointmentStatus(
  db: DB,
  input: { organizationId: string; userId: string | null; appointmentId: string; status: AppointmentStatus; reason?: string | null; timeZone?: string },
) {
  if ((input.status === "cancelled" || input.status === "no_show") && !input.reason?.trim()) throw new DomainError("reason_required");
  return db.transaction(async (tx) => {
    const [a] = await tx
      .select()
      .from(appointment)
      .where(and(eq(appointment.id, input.appointmentId), eq(appointment.organizationId, input.organizationId)))
      .for("update");
    if (!a) throw new DomainError("not_found");
    if (a.status === input.status) return { shortages: [] };
    if (a.status === "completed") throw new DomainError("already_completed");

    let shortages: { productId: string; shortage: number }[] = [];
    if (input.status === "completed") {
      if (a.patientPackageId) {
        const [pp] = await tx.select().from(patientPackage).where(eq(patientPackage.id, a.patientPackageId)).for("update");
        if (!pp || pp.status !== "active") throw new DomainError("package_not_active");
        if (pp.expiresAt && pp.expiresAt < new Date()) throw new DomainError("package_expired");
        const used = pp.sessionsUsed + 1;
        if (used > pp.sessionsTotal) throw new DomainError("package_used_up");
        await tx
          .update(patientPackage)
          .set({ sessionsUsed: used, status: used >= pp.sessionsTotal ? "completed" : "active" })
          .where(eq(patientPackage.id, pp.id));
      }
      if (a.serviceId) {
        shortages = await consumeForService(tx, { organizationId: input.organizationId, serviceId: a.serviceId, appointmentId: a.id, patientId: a.patientId, userId: input.userId });
      }
    }
    const now = new Date();
    const desk: Partial<typeof appointment.$inferInsert> = {};
    // checking in (or jumping straight to the doctor) gives the patient a queue number for the day
    if ((input.status === "arrived" || input.status === "in_session" || input.status === "completed") && !a.checkedInAt) {
      desk.checkedInAt = now;
      desk.queueNumber = await nextNumber(tx, input.organizationId, `queue:${dayKey(now, input.timeZone)}`);
    }
    if ((input.status === "in_session" || input.status === "completed") && !a.startedAt) desk.startedAt = now;
    await tx
      .update(appointment)
      .set({ status: input.status, statusReason: input.reason?.trim() || null, ...desk })
      .where(eq(appointment.id, a.id));
    return { shortages };
  });
}

/** Active packages of a patient that still have sessions for the service. */
export async function usablePackages(db: Conn, organizationId: string, patientId: string, serviceId?: string) {
  return db
    .select()
    .from(patientPackage)
    .where(
      and(
        eq(patientPackage.organizationId, organizationId),
        eq(patientPackage.patientId, patientId),
        eq(patientPackage.status, "active"),
        serviceId ? eq(patientPackage.serviceId, serviceId) : undefined,
        sql`${patientPackage.sessionsUsed} < ${patientPackage.sessionsTotal}`,
        or(sql`${patientPackage.expiresAt} is null`, gt(patientPackage.expiresAt, new Date())),
      ),
    );
}

export const CANCEL_REASONS = ["patient_request", "schedule_conflict", "price", "sick", "travel", "no_reply", "other"] as const;

/** "YYYY-MM-DD" of `at` in the clinic's zone (queue numbers restart every day). */
export function dayKey(at: Date, timeZone = "UTC"): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(at);
}
