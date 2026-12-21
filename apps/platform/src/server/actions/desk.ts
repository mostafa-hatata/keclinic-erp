"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { DomainError, addPayment, changeAppointmentStatus, createInvoice, db, findConflicts, newId, schema } from "@keclinic/db";
import { can } from "@/lib/permissions";
import { todayIn, zonedToUtc } from "@/lib/time";
import { env } from "@/lib/env";
import { audit } from "@/server/audit";
import { lookupProviders } from "@/server/lookups";
import { ensurePortalToken, findOrCreatePatient, normalizePhone } from "@/server/portal";
import { requirePermission, type ClinicContext } from "@/server/tenant";
import type { ActionResult } from "./clinic";

const fail = (error: string): ActionResult => ({ ok: false, error });
const STATUSES = ["booked", "confirmed", "arrived", "in_session", "completed", "cancelled", "no_show"] as const;
const PHONE = /^\+?[\d\s-]{6,20}$/;

function refreshDesk() {
  revalidatePath("/reception");
  revalidatePath("/appointments");
  revalidatePath("/dashboard");
  revalidatePath("/queue-screen");
}

/** A doctor without read_all may only touch their own visits. */
async function loadVisit(ctx: ClinicContext, id: string) {
  const [a] = await db
    .select()
    .from(schema.appointment)
    .where(and(eq(schema.appointment.id, id), eq(schema.appointment.organizationId, ctx.orgId)))
    .limit(1);
  if (!a) return null;
  if (!can(ctx.role, "appointment", "read_all") && a.providerUserId !== ctx.user.id) return null;
  return a;
}

/** One-tap status buttons on the front desk board (confirm, check in, call in, finish, no-show). */
export async function deskStatus(form: FormData): Promise<void> {
  const ctx = await requirePermission("appointment", "update");
  const parsed = z.object({ id: z.string().min(1).max(64), status: z.enum(STATUSES), reason: z.string().max(60).optional() }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return;
  const a = await loadVisit(ctx, parsed.data.id);
  if (!a) return;
  const reason = parsed.data.status === "no_show" || parsed.data.status === "cancelled" ? parsed.data.reason || "no_reply" : null;
  try {
    await changeAppointmentStatus(db, { organizationId: ctx.orgId, userId: ctx.user.id, appointmentId: a.id, status: parsed.data.status, reason, timeZone: ctx.settings.timezone });
  } catch (e) {
    if (e instanceof DomainError) return;
    throw e;
  }
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "appointment.status", entity: "appointment", entityId: a.id, data: { status: parsed.data.status, via: "desk" } });
  refreshDesk();
}

/**
 * "Start visit" from the calendar, front desk, patient page or dashboard: opens the doctor screen
 * (/visit/<appointment id>; the appointment is the visit, nothing else to create). A booking for
 * today that hasn't started yet is moved to "In session" first, so the desk board follows along.
 */
export async function startVisit(form: FormData): Promise<void> {
  const ctx = await requirePermission("medical", "read");
  const id = z.string().min(1).max(64).safeParse(form.get("id"));
  if (!id.success) return;
  const a = await loadVisit(ctx, id.data);
  if (!a) return;
  const tz = ctx.settings.timezone;
  const startable = (a.status === "booked" || a.status === "confirmed" || a.status === "arrived") && todayIn(tz, a.startsAt) === todayIn(tz);
  if (startable && can(ctx.role, "appointment", "update")) {
    try {
      await changeAppointmentStatus(db, { organizationId: ctx.orgId, userId: ctx.user.id, appointmentId: a.id, status: "in_session", reason: null, timeZone: tz });
      await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "appointment.status", entity: "appointment", entityId: a.id, data: { status: "in_session", via: "start_visit" } });
      refreshDesk();
    } catch (e) {
      if (!(e instanceof DomainError)) throw e;
    }
  }
  redirect(`/visit/${a.id}`);
}

/**
 * Walk-in or quick booking from one small form: name + phone + service (+ doctor, + time).
 * A walk-in starts now and goes straight into the waiting queue with a number.
 */
export async function quickVisit(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("appointment", "create");
  const parsed = z
    .object({
      mode: z.enum(["walkin", "book"]),
      name: z.string().trim().min(2).max(120),
      phone: z.string().trim().regex(PHONE),
      serviceId: z.string().min(1).max(64),
      providerUserId: z.string().max(64).optional(),
      startsAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/).optional().or(z.literal("")),
      source: z.string().max(40).optional(),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("invalid");
  const d = parsed.data;
  if (d.mode === "book" && !d.startsAt) return fail("invalid");
  if (!can(ctx.role, "patient", "create")) return fail("forbidden");

  const [svc] = await db
    .select()
    .from(schema.service)
    .where(and(eq(schema.service.id, d.serviceId), eq(schema.service.organizationId, ctx.orgId)))
    .limit(1);
  if (!svc) return fail("invalid");

  const providers = await lookupProviders(ctx.orgId);
  let providerUserId: string | null = d.providerUserId && d.providerUserId !== "any" ? d.providerUserId : null;
  if (providerUserId && !providers.some((p) => p.id === providerUserId)) return fail("invalid");
  // a doctor booking for themselves
  if (!can(ctx.role, "appointment", "read_all")) providerUserId = ctx.user.id;

  const start = d.mode === "walkin" ? new Date(Math.floor(Date.now() / 60_000) * 60_000) : zonedToUtc(d.startsAt!, ctx.settings.timezone);
  const end = new Date(start.getTime() + svc.durationMinutes * 60_000);

  if (d.mode === "book") {
    if (providerUserId) {
      const clashes = await findConflicts(db, { organizationId: ctx.orgId, startsAt: start, endsAt: end, providerUserId });
      if (clashes.length) return fail("conflict");
    } else if (providers.length) {
      // "any doctor": first one who is free
      for (const p of providers) {
        const clashes = await findConflicts(db, { organizationId: ctx.orgId, startsAt: start, endsAt: end, providerUserId: p.id });
        if (clashes.length === 0) {
          providerUserId = p.id;
          break;
        }
      }
      if (!providerUserId) return fail("conflict");
    }
  }

  const phone = normalizePhone(d.phone);
  const patient = await findOrCreatePatient(ctx.orgId, d.name, phone, d.mode === "walkin" ? "walk_in" : d.source || "phone");
  const id = newId("apt");
  await db.insert(schema.appointment).values({
    id,
    organizationId: ctx.orgId,
    patientId: patient.id,
    serviceId: svc.id,
    providerUserId,
    startsAt: start,
    endsAt: end,
    price: svc.price,
    source: d.mode === "walkin" ? "walk_in" : "desk",
    createdByUserId: ctx.user.id,
  });
  if (d.mode === "walkin") {
    await changeAppointmentStatus(db, { organizationId: ctx.orgId, userId: ctx.user.id, appointmentId: id, status: "arrived", timeZone: ctx.settings.timezone });
  }
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: d.mode === "walkin" ? "appointment.walk_in" : "appointment.created", entity: "appointment", entityId: id, data: { newPatient: patient.created } });
  refreshDesk();
  revalidatePath("/patients");
  return { ok: true };
}

/**
 * Takes payment for a visit at the desk. No invoice yet: creates one for the visit's
 * service (with the doctor on the line, for commissions) and records the payment.
 * Invoice already there: adds the payment to it.
 */
export async function collectAtDesk(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("billing", "collect");
  const parsed = z
    .object({
      appointmentId: z.string().min(1).max(64),
      amount: z.coerce.number().min(0).max(10_000_000),
      method: z.enum(["cash", "card", "transfer", "instapay", "wallet", "other"]),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("invalid");
  const { appointmentId, amount, method } = parsed.data;
  const a = await loadVisit(ctx, appointmentId);
  if (!a) return fail("invalid");
  const [inv] = await db
    .select({ id: schema.invoice.id })
    .from(schema.invoice)
    .where(and(eq(schema.invoice.appointmentId, a.id), eq(schema.invoice.organizationId, ctx.orgId), ne(schema.invoice.status, "void")))
    .limit(1);
  try {
    if (inv) {
      if (amount <= 0) return fail("invalid");
      await addPayment(db, { organizationId: ctx.orgId, userId: ctx.user.id, invoiceId: inv.id, amount, method });
    } else {
      if (!a.serviceId) return fail("invalid");
      const created = await createInvoice(db, {
        organizationId: ctx.orgId,
        userId: ctx.user.id,
        patientId: a.patientId,
        appointmentId: a.id,
        taxRate: ctx.settings.country === "SA" ? 15 : 0,
        items: [{ kind: "service", refId: a.serviceId, unitPrice: Number(a.price ?? 0), providerUserId: a.providerUserId }],
        payments: amount > 0 ? [{ amount, method }] : [],
      });
      await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "invoice.created", entity: "invoice", entityId: created.id, data: { via: "desk" } });
    }
  } catch (e) {
    if (e instanceof DomainError) return fail(e.code);
    throw e;
  }
  refreshDesk();
  revalidatePath("/finance/invoices");
  revalidatePath("/finance/cash");
  return { ok: true };
}

/** Gives the patient a private portal link (created once) and opens WhatsApp with it. */
export async function sharePortal(form: FormData): Promise<void> {
  const ctx = await requirePermission("patient", "read");
  const id = String(form.get("patientId") ?? "");
  const [p] = await db
    .select()
    .from(schema.patient)
    .where(and(eq(schema.patient.id, id), eq(schema.patient.organizationId, ctx.orgId)))
    .limit(1);
  if (!p) return;
  const token = p.portalToken ?? (await ensurePortalToken(p.id));
  const link = `${env.appUrl}/p/${token}`;
  const wa = p.phone.replace(/[^\d]/g, "").replace(/^0/, ctx.settings.country === "SA" ? "966" : "20");
  const msg = (ctx.settings.defaultLocale === "en" ? `Hello ${p.fullName}, your appointments and packages at ${ctx.clinicName}: ` : `أهلاً ${p.fullName}، مواعيدك وباكدجاتك في ${ctx.clinicName} هنا: `) + link;
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "patient.portal_shared", entity: "patient", entityId: p.id });
  redirect(`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`);
}
