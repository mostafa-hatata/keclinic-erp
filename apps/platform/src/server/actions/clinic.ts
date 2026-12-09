"use server";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, newId, schema, servicesForSpecialties, isSpecialtyKey } from "@keclinic/db";
import { zonedToUtc } from "@/lib/time";
import { audit } from "@/server/audit";
import { requirePermission } from "@/server/tenant";

export type ActionResult = { ok: true } | { ok: false; error: string };

const fail = (error: string): ActionResult => ({ ok: false, error });
const str = (max: number) => z.string().trim().max(max);
const optStr = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));

/* ------------------------------------------------------------ patients */

const PatientInput = z.object({
  fullName: str(120).min(2),
  phone: str(20).regex(/^\+?[\d\s-]{6,20}$/),
  gender: z.enum(["female", "male"]).optional().or(z.literal("").transform(() => undefined)),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("").transform(() => undefined)),
  source: optStr(60),
  notes: optStr(2000),
});

export async function createPatient(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("patient", "create");
  const parsed = PatientInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("invalid");
  const phone = parsed.data.phone.replace(/[\s-]/g, "");
  const [dupe] = await db
    .select({ id: schema.patient.id })
    .from(schema.patient)
    .where(and(eq(schema.patient.organizationId, ctx.orgId), eq(schema.patient.phone, phone)))
    .limit(1);
  if (dupe) return fail("duplicatePhone");
  const id = newId("pat");
  await db.insert(schema.patient).values({ id, organizationId: ctx.orgId, ...parsed.data, phone });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "patient.created", entity: "patient", entityId: id });
  revalidatePath("/patients");
  return { ok: true };
}

/* -------------------------------------------------------- appointments */

const AppointmentInput = z.object({
  patientId: z.string().min(1).max(64),
  serviceId: z.string().min(1).max(64),
  startsAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
  notes: optStr(1000),
});

export async function createAppointment(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("appointment", "create");
  const parsed = AppointmentInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("invalid");
  const { patientId, serviceId, startsAt, notes } = parsed.data;

  // Both rows must belong to this clinic (tenant check, not just existence).
  const [[p], [svc]] = await Promise.all([
    db.select({ id: schema.patient.id }).from(schema.patient)
      .where(and(eq(schema.patient.id, patientId), eq(schema.patient.organizationId, ctx.orgId))).limit(1),
    db.select().from(schema.service)
      .where(and(eq(schema.service.id, serviceId), eq(schema.service.organizationId, ctx.orgId))).limit(1),
  ]);
  if (!p || !svc) return fail("invalid");

  const start = zonedToUtc(startsAt, ctx.settings.timezone);
  const end = new Date(start.getTime() + svc.durationMinutes * 60_000);
  const id = newId("apt");
  await db.insert(schema.appointment).values({
    id,
    organizationId: ctx.orgId,
    patientId,
    serviceId,
    startsAt: start,
    endsAt: end,
    price: svc.price,
    notes,
    source: "dashboard",
    createdByUserId: ctx.user.id,
  });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "appointment.created", entity: "appointment", entityId: id });
  revalidatePath("/appointments");
  revalidatePath("/dashboard");
  return { ok: true };
}

const STATUSES = ["booked", "confirmed", "arrived", "in_session", "completed", "cancelled", "no_show"] as const;

export async function setAppointmentStatus(form: FormData): Promise<void> {
  const ctx = await requirePermission("appointment", "update");
  const id = String(form.get("id") ?? "");
  const status = z.enum(STATUSES).parse(form.get("status"));
  const rows = await db
    .update(schema.appointment)
    .set({ status })
    .where(and(eq(schema.appointment.id, id), eq(schema.appointment.organizationId, ctx.orgId)))
    .returning({ id: schema.appointment.id });
  if (rows.length) {
    await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "appointment.status", entity: "appointment", entityId: id, data: { status } });
  }
  revalidatePath("/appointments");
  revalidatePath("/dashboard");
}

/* ------------------------------------------------------------ services */

const ServiceInput = z.object({
  nameAr: str(120).min(2),
  nameEn: str(120).min(2),
  durationMinutes: z.coerce.number().int().min(5).max(600),
  price: z.coerce.number().min(0).max(10_000_000),
  sessions: z.coerce.number().int().min(1).max(100).default(1),
});

export async function createService(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("service", "create");
  const parsed = ServiceInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("invalid");
  const id = newId("svc");
  await db.insert(schema.service).values({
    id,
    organizationId: ctx.orgId,
    ...parsed.data,
    price: parsed.data.price.toFixed(2),
    category: "custom",
  });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "service.created", entity: "service", entityId: id });
  revalidatePath("/services");
  return { ok: true };
}

export async function updateServicePrice(form: FormData): Promise<void> {
  const ctx = await requirePermission("service", "update");
  const id = String(form.get("id") ?? "");
  const price = z.coerce.number().min(0).max(10_000_000).parse(form.get("price"));
  await db
    .update(schema.service)
    .set({ price: price.toFixed(2) })
    .where(and(eq(schema.service.id, id), eq(schema.service.organizationId, ctx.orgId)));
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "service.price", entity: "service", entityId: id, data: { price } });
  revalidatePath("/services");
}

export async function toggleService(form: FormData): Promise<void> {
  const ctx = await requirePermission("service", "update");
  const id = String(form.get("id") ?? "");
  const active = form.get("active") === "true";
  await db
    .update(schema.service)
    .set({ active })
    .where(and(eq(schema.service.id, id), eq(schema.service.organizationId, ctx.orgId)));
  revalidatePath("/services");
}

/** Adds a whole specialty (and its template services) to an existing clinic. */
export async function addSpecialty(form: FormData): Promise<void> {
  const ctx = await requirePermission("settings", "update");
  const key = String(form.get("specialty") ?? "");
  if (!isSpecialtyKey(key) || ctx.settings.specialties.includes(key)) return;
  await db.transaction(async (tx) => {
    await tx
      .update(schema.clinicSettings)
      .set({ specialties: [...ctx.settings.specialties, key] })
      .where(eq(schema.clinicSettings.organizationId, ctx.orgId));
    const rows = servicesForSpecialties([key]).map((s) => ({
      id: newId("svc"),
      organizationId: ctx.orgId,
      specialty: s.specialty,
      category: s.category,
      nameAr: s.nameAr,
      nameEn: s.nameEn,
      durationMinutes: s.durationMinutes,
      sessions: s.sessions ?? 1,
      price: "0",
    }));
    if (rows.length) await tx.insert(schema.service).values(rows);
  });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "specialty.added", entity: "organization", entityId: ctx.orgId, data: { key } });
  revalidatePath("/services");
  revalidatePath("/settings");
}

/* ------------------------------------------------------------ settings */

const SettingsInput = z.object({
  name: str(80).min(2),
  city: optStr(60),
  phone: optStr(20),
});

export async function updateClinic(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("settings", "update");
  const parsed = SettingsInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("invalid");
  await db.transaction(async (tx) => {
    await tx.update(schema.organization).set({ name: parsed.data.name }).where(eq(schema.organization.id, ctx.orgId));
    await tx
      .update(schema.clinicSettings)
      .set({ city: parsed.data.city, phone: parsed.data.phone })
      .where(eq(schema.clinicSettings.organizationId, ctx.orgId));
  });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "clinic.updated", entity: "organization", entityId: ctx.orgId });
  revalidatePath("/", "layout");
  return { ok: true };
}
