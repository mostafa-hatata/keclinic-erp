import { and, eq, gte, lt, sql } from "drizzle-orm";
import { appointment, invoice, invoiceItem, member, patientPackage, staffProfile, user } from "../schema";
import type { Conn } from "./common";
import { toCents } from "./money";

export interface CommissionRow {
  userId: string;
  name: string;
  percent: number;
  /** Services they delivered and that were billed (invoice lines after discount, void invoices excluded) */
  billed: number;
  /** Package sessions they delivered, valued at package price / sessions */
  packageSessions: number;
  packageValue: number;
  base: number;
  commission: number;
  visits: number;
}

/**
 * Doctor commissions for a period. Base = billed service lines with the doctor
 * on them + the value of package sessions the doctor completed. Commission = base x percent.
 */
export async function doctorCommissions(db: Conn, organizationId: string, from: Date, to: Date): Promise<CommissionRow[]> {
  const staff = await db
    .select({ userId: member.userId, name: user.name, percent: sql<string>`coalesce(${staffProfile.commissionPercent}, 0)` })
    .from(member)
    .innerJoin(user, eq(user.id, member.userId))
    .leftJoin(staffProfile, and(eq(staffProfile.userId, member.userId), eq(staffProfile.organizationId, member.organizationId)))
    .where(eq(member.organizationId, organizationId));

  const billed = await db
    .select({ userId: invoiceItem.providerUserId, total: sql<string>`coalesce(sum(${invoiceItem.total}), 0)` })
    .from(invoiceItem)
    .innerJoin(invoice, eq(invoice.id, invoiceItem.invoiceId))
    .where(
      and(
        eq(invoice.organizationId, organizationId),
        gte(invoice.issuedAt, from),
        lt(invoice.issuedAt, to),
        sql`${invoice.status} <> 'void'`,
        sql`${invoiceItem.kind} in ('service','custom')`,
        sql`${invoiceItem.providerUserId} is not null`,
      ),
    )
    .groupBy(invoiceItem.providerUserId);

  const pkg = await db
    .select({
      userId: appointment.providerUserId,
      n: sql<number>`count(*)::int`,
      value: sql<string>`coalesce(sum(${patientPackage.price} / nullif(${patientPackage.sessionsTotal}, 0)), 0)`,
    })
    .from(appointment)
    .innerJoin(patientPackage, eq(patientPackage.id, appointment.patientPackageId))
    .where(and(eq(appointment.organizationId, organizationId), eq(appointment.status, "completed"), gte(appointment.startsAt, from), lt(appointment.startsAt, to)))
    .groupBy(appointment.providerUserId);

  const visits = await db
    .select({ userId: appointment.providerUserId, n: sql<number>`count(*)::int` })
    .from(appointment)
    .where(and(eq(appointment.organizationId, organizationId), eq(appointment.status, "completed"), gte(appointment.startsAt, from), lt(appointment.startsAt, to)))
    .groupBy(appointment.providerUserId);

  return staff
    .map((s) => {
      const b = toCents(billed.find((x) => x.userId === s.userId)?.total ?? 0);
      const p = pkg.find((x) => x.userId === s.userId);
      const pv = toCents(p?.value ?? 0);
      const percent = Number(s.percent);
      const base = b + pv;
      return {
        userId: s.userId,
        name: s.name,
        percent,
        billed: b / 100,
        packageSessions: p?.n ?? 0,
        packageValue: pv / 100,
        base: base / 100,
        commission: Math.round((base * percent) / 100) / 100,
        visits: visits.find((x) => x.userId === s.userId)?.n ?? 0,
      };
    })
    .filter((r) => r.base > 0 || r.visits > 0 || r.percent > 0)
    .sort((a, b) => b.base - a.base);
}
