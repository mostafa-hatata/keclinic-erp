import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { db, schema } from "@keclinic/db";

/** Small option lists used by forms across modules. All scoped to one clinic. */
export async function lookupPatients(orgId: string) {
  return db
    .select({ id: schema.patient.id, name: schema.patient.fullName, phone: schema.patient.phone })
    .from(schema.patient)
    .where(eq(schema.patient.organizationId, orgId))
    .orderBy(asc(schema.patient.fullName))
    .limit(1000);
}

export async function lookupServices(orgId: string, locale: string) {
  const rows = await db
    .select({ id: schema.service.id, nameAr: schema.service.nameAr, nameEn: schema.service.nameEn, price: schema.service.price, duration: schema.service.durationMinutes })
    .from(schema.service)
    .where(and(eq(schema.service.organizationId, orgId), eq(schema.service.active, true)))
    .orderBy(asc(schema.service.nameAr));
  return rows.map((r) => ({ id: r.id, name: locale === "ar" ? r.nameAr : r.nameEn, price: Number(r.price), duration: r.duration }));
}

export async function lookupProducts(orgId: string) {
  const rows = await db
    .select({
      id: schema.product.id,
      name: schema.product.name,
      unit: schema.product.unit,
      kind: schema.product.kind,
      price: schema.product.salePrice,
      cost: schema.product.costPrice,
      onHand: sql<string>`coalesce((select sum(sb.quantity) from stock_batch sb where sb.product_id = "product"."id"), 0)`,
    })
    .from(schema.product)
    .where(and(eq(schema.product.organizationId, orgId), eq(schema.product.active, true)))
    .orderBy(asc(schema.product.name));
  return rows.map((r) => ({ ...r, price: Number(r.price), cost: Number(r.cost), onHand: Number(r.onHand) }));
}

export async function lookupPackages(orgId: string) {
  const rows = await db
    .select({ id: schema.servicePackage.id, name: schema.servicePackage.name, price: schema.servicePackage.price, sessions: schema.servicePackage.sessions, serviceId: schema.servicePackage.serviceId })
    .from(schema.servicePackage)
    .where(and(eq(schema.servicePackage.organizationId, orgId), eq(schema.servicePackage.active, true)))
    .orderBy(asc(schema.servicePackage.name));
  return rows.map((r) => ({ ...r, price: Number(r.price) }));
}

/**
 * Doctors who take appointments (calendar columns, booking forms, online booking).
 * A member is bookable when their team profile says so; members without a profile
 * count when their role is doctor. A clinic that has set nobody up yet gets every member.
 */
export async function lookupProviders(orgId: string) {
  const rows = await db
    .select({
      id: schema.user.id,
      name: schema.user.name,
      role: schema.member.role,
      title: schema.staffProfile.title,
      color: schema.staffProfile.color,
      bookable: schema.staffProfile.bookable,
      bookableOnline: schema.staffProfile.bookableOnline,
    })
    .from(schema.member)
    .innerJoin(schema.user, eq(schema.user.id, schema.member.userId))
    .leftJoin(schema.staffProfile, and(eq(schema.staffProfile.userId, schema.member.userId), eq(schema.staffProfile.organizationId, schema.member.organizationId)))
    .where(eq(schema.member.organizationId, orgId))
    .orderBy(asc(schema.user.name));
  const docs = rows.filter((r) => r.bookable ?? r.role.split(",").map((x) => x.trim()).includes("doctor"));
  return (docs.length ? docs : rows).map((r) => ({ ...r, bookableOnline: r.bookableOnline ?? true }));
}

/** Working hours per doctor and weekday, in minutes since midnight. */
export async function lookupWorkingHours(orgId: string) {
  return db
    .select({ userId: schema.workingHours.userId, weekday: schema.workingHours.weekday, start: schema.workingHours.startMinute, end: schema.workingHours.endMinute })
    .from(schema.workingHours)
    .where(eq(schema.workingHours.organizationId, orgId))
    .orderBy(asc(schema.workingHours.weekday), asc(schema.workingHours.startMinute));
}

export async function lookupResources(orgId: string) {
  return db
    .select({ id: schema.resource.id, name: schema.resource.name, kind: schema.resource.kind })
    .from(schema.resource)
    .where(and(eq(schema.resource.organizationId, orgId), eq(schema.resource.active, true)))
    .orderBy(asc(schema.resource.kind), asc(schema.resource.name));
}

export async function lookupWarehouses(orgId: string) {
  return db
    .select({ id: schema.warehouse.id, name: schema.warehouse.name, isDefault: schema.warehouse.isDefault, specialty: schema.warehouse.specialty })
    .from(schema.warehouse)
    .where(eq(schema.warehouse.organizationId, orgId))
    .orderBy(sql`${schema.warehouse.isDefault} desc`, asc(schema.warehouse.name));
}
