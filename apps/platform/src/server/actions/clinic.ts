"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { DomainError, bookingStockCheck, changeAppointmentStatus, db, busyElsewhere, findConflicts, newId, schema, servicesForSpecialties, isSpecialtyKey } from "@keclinic/db";
import { can } from "@/lib/permissions";
import { addDays, zonedToUtc } from "@/lib/time";
import { audit } from "@/server/audit";
import { FLEX_KEY, OPTIONAL_MODULES } from "@/server/plans";
import { requirePermission } from "@/server/tenant";

/** `notice` carries a non-blocking warning code for the form to show (e.g. "shortage:2"). */
export type ActionResult = { ok: true; notice?: string } | { ok: false; error: string };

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
  providerUserId: optStr(64),
  resourceId: optStr(64),
  patientPackageId: optStr(64),
  workplaceId: optStr(64),
  notes: optStr(1000),
  /** Repeat bookings: every N days, M times in total (1 = no repeat) */
  repeatEvery: z.coerce.number().int().min(0).max(90).optional().default(0),
  repeatCount: z.coerce.number().int().min(1).max(30).optional().default(1),
});

export async function createAppointment(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("appointment", "create");
  const parsed = AppointmentInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("invalid");
  const { patientId, serviceId, startsAt, notes, providerUserId, resourceId, patientPackageId, workplaceId, repeatEvery } = parsed.data;
  const repeatCount = repeatEvery > 0 ? parsed.data.repeatCount : 1;

  // Every referenced row must belong to this clinic (tenant check, not just existence).
  const [[p], [svc], prov, res, pkg] = await Promise.all([
    db.select({ id: schema.patient.id }).from(schema.patient)
      .where(and(eq(schema.patient.id, patientId), eq(schema.patient.organizationId, ctx.orgId))).limit(1),
    db.select().from(schema.service)
      .where(and(eq(schema.service.id, serviceId), eq(schema.service.organizationId, ctx.orgId))).limit(1),
    providerUserId
      ? db.select({ id: schema.member.userId }).from(schema.member)
          .where(and(eq(schema.member.userId, providerUserId), eq(schema.member.organizationId, ctx.orgId))).limit(1)
      : Promise.resolve([{ id: null }]),
    resourceId
      ? db.select({ id: schema.resource.id }).from(schema.resource)
          .where(and(eq(schema.resource.id, resourceId), eq(schema.resource.organizationId, ctx.orgId))).limit(1)
      : Promise.resolve([{ id: null }]),
    patientPackageId
      ? db.select({ id: schema.patientPackage.id }).from(schema.patientPackage)
          .where(and(eq(schema.patientPackage.id, patientPackageId), eq(schema.patientPackage.organizationId, ctx.orgId), eq(schema.patientPackage.patientId, patientId))).limit(1)
      : Promise.resolve([{ id: null }]),
  ]);
  if (!p || !svc || prov.length === 0 || res.length === 0 || pkg.length === 0) return fail("invalid");
  if (workplaceId) {
    const [w] = await db
      .select({ id: schema.doctorWorkplace.id })
      .from(schema.doctorWorkplace)
      .where(and(eq(schema.doctorWorkplace.id, workplaceId), eq(schema.doctorWorkplace.organizationId, ctx.orgId)))
      .limit(1);
    if (!w) return fail("invalid");
  }

  // one visit, or a series at the same time of day every N days (checked in full before anything is booked)
  const [d0, t0] = startsAt.split("T") as [string, string];
  const starts = Array.from({ length: repeatCount }, (_, i) => zonedToUtc(`${addDays(d0, i * repeatEvery)}T${t0}`, ctx.settings.timezone));
  for (const start of starts) {
    const end = new Date(start.getTime() + svc.durationMinutes * 60_000);
    const clashes = await findConflicts(db, { organizationId: ctx.orgId, startsAt: start, endsAt: end, providerUserId, resourceId });
    if (clashes.length > 0) return fail(repeatCount > 1 ? "series_conflict" : "conflict");
    // the doctor may work at other KeClinic clinics too: never book them in two places at once
    if (providerUserId && (await busyElsewhere(db, { userId: providerUserId, organizationId: ctx.orgId, startsAt: start, endsAt: end }))) return fail("busy_elsewhere");
  }

  const ids = starts.map(() => newId("apt"));
  await db.transaction(async (tx) => {
    await tx.insert(schema.appointment).values(
      starts.map((start, i) => ({
        id: ids[i]!,
        organizationId: ctx.orgId,
        patientId,
        serviceId,
        providerUserId,
        resourceId,
        patientPackageId,
        workplaceId,
        startsAt: start,
        endsAt: new Date(start.getTime() + svc.durationMinutes * 60_000),
        price: patientPackageId ? "0" : svc.price,
        notes,
        source: "dashboard",
        createdByUserId: ctx.user.id,
      })),
    );
    if (repeatCount > 1) {
      const seriesId = newId("ser");
      await tx.insert(schema.appointmentSeries).values({ id: seriesId, organizationId: ctx.orgId, patientId, everyDays: repeatEvery, count: repeatCount, createdByUserId: ctx.user.id });
      await tx.insert(schema.appointmentSeriesItem).values(ids.map((appointmentId, i) => ({ seriesId, appointmentId, position: i + 1 })));
    }
  });
  for (const id of ids) await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "appointment.created", entity: "appointment", entityId: id });
  revalidatePath("/appointments");
  revalidatePath("/dashboard");
  // the booking holds its service materials: warn the desk when stock no longer covers every open booking
  const short = await bookingStockCheck(db, ctx.orgId, serviceId, repeatCount).catch(() => []);
  if (short.length) return { ok: true, notice: `stock_low:${short.map((x) => `${x.name} (${-Math.round(x.free * 100) / 100} ${x.unit})`).join(", ")}` };
  return { ok: true };
}

const STATUSES = ["booked", "confirmed", "arrived", "in_session", "completed", "cancelled", "no_show"] as const;

/** Status change with the business rules: reasons for cancel/no-show, package sessions and stock on completion. */
export async function updateAppointmentStatus(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("appointment", "update");
  const parsed = z
    .object({ id: z.string().min(1).max(64), status: z.enum(STATUSES), reason: optStr(60), reasonNote: optStr(300) })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("invalid");
  const { id, status, reason, reasonNote } = parsed.data;
  const fullReason = [reason, reasonNote].filter(Boolean).join(": ") || null;
  if (!can(ctx.role, "appointment", "read_all")) {
    // a doctor changes only their own visits
    const [own] = await db
      .select({ id: schema.appointment.id })
      .from(schema.appointment)
      .where(and(eq(schema.appointment.id, id), eq(schema.appointment.organizationId, ctx.orgId), eq(schema.appointment.providerUserId, ctx.user.id)))
      .limit(1);
    if (!own) return fail("forbidden");
  }
  try {
    await changeAppointmentStatus(db, { organizationId: ctx.orgId, userId: ctx.user.id, appointmentId: id, status, reason: fullReason, timeZone: ctx.settings.timezone });
  } catch (e) {
    if (e instanceof DomainError) return fail(e.code);
    throw e;
  }
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "appointment.status", entity: "appointment", entityId: id, data: { status, reason: fullReason } });
  revalidatePath("/appointments");
  revalidatePath("/reception");
  revalidatePath("/dashboard");
  revalidatePath("/inventory");
  return { ok: true };
}

/** Kept for simple forms (e.g. quick confirm buttons). Cancel/no-show need the reason form above. */
export async function setAppointmentStatus(form: FormData): Promise<void> {
  const r = await updateAppointmentStatus(null, form);
  if (!r.ok && r.error !== "invalid") throw new Error(r.error);
}

/* ------------------------------------------------------------ services */

const ServiceInput = z.object({
  nameAr: str(120).min(2),
  nameEn: str(120).min(2),
  durationMinutes: z.coerce.number().int().min(5).max(600),
  price: z.coerce.number().min(0).max(10_000_000),
  sessions: z.coerce.number().int().min(1).max(100).default(1),
});

/** Creates a service, then opens its edit page so the clinic can link the materials it uses. */
export async function createService(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("service", "create");
  const parsed = ServiceInput.extend({ specialty: z.string().max(40).optional() }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("invalid");
  const { specialty, ...data } = parsed.data;
  if (specialty && !isSpecialtyKey(specialty)) return fail("invalid");
  const id = newId("svc");
  await db.insert(schema.service).values({
    id,
    organizationId: ctx.orgId,
    ...data,
    specialty: specialty || null,
    price: data.price.toFixed(2),
    category: "custom",
  });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "service.created", entity: "service", entityId: id });
  revalidatePath("/services");
  redirect(`/services/${id}?new=1`);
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
    // added before and removed later: turn its paused services back on instead of copying them twice
    const restored = await tx
      .update(schema.service)
      .set({ active: true })
      .where(and(eq(schema.service.organizationId, ctx.orgId), eq(schema.service.specialty, key)))
      .returning({ id: schema.service.id });
    if (restored.length) return;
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
  revalidatePath("/clinic");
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

/* ------------------------------------------------------------ plan type */

/**
 * Fixed plan: every module on (removes the clinic's own module switches).
 * Flexible plan: only the optional modules the owner ticked stay on.
 */
export async function setPlanType(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("settings", "update");
  const type = form.get("type") === "flex" ? "flex" : "fixed";
  const picked = new Set(form.getAll("module").map(String));
  await db.transaction(async (tx) => {
    const rows = [
      { organizationId: ctx.orgId, feature: FLEX_KEY, enabled: type === "flex" },
      ...OPTIONAL_MODULES.map((m) => ({ organizationId: ctx.orgId, feature: m, enabled: type === "fixed" || picked.has(m) })),
    ];
    for (const r of rows) {
      await tx
        .insert(schema.clinicFeature)
        .values(r)
        .onConflictDoUpdate({ target: [schema.clinicFeature.organizationId, schema.clinicFeature.feature], set: { enabled: r.enabled } });
    }
  });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "plan.type", entity: "organization", entityId: ctx.orgId, data: { type, modules: [...picked] } });
  revalidatePath("/", "layout");
  return { ok: true };
}

/* ------------------------------------------------------- online booking */

export async function setOnlineBooking(form: FormData): Promise<void> {
  const ctx = await requirePermission("settings", "update");
  const on = form.get("on") === "true";
  await db.update(schema.clinicSettings).set({ onlineBooking: on }).where(eq(schema.clinicSettings.organizationId, ctx.orgId));
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "settings.online_booking", entity: "organization", entityId: ctx.orgId, data: { on } });
  revalidatePath("/settings");
}
