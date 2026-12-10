"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { db, doctorWorkspaces, newId, ownPractice, schema } from "@keclinic/db";
import { auth } from "@/lib/auth";
import { roleHas, SHARE_DAYS } from "@/lib/freelance";
import { parseHhmm } from "@/lib/slots";
import { audit } from "@/server/audit";
import { requireDoctorHub } from "@/server/doctor";
import { PLAN_LIMITS } from "@/server/plans";
import { requireClinic, requirePermission } from "@/server/tenant";
import type { ActionResult } from "./clinic";

const fail = (error: string): ActionResult => ({ ok: false, error });
const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || null);

/* --------------------------------------------------------- workspaces */

/** Opens another KeClinic workspace the user belongs to (a clinic, or their own practice). */
export async function switchWorkspace(form: FormData): Promise<void> {
  const ctx = await requireClinic();
  const orgId = String(form.get("orgId") ?? "");
  if (!ctx.memberships.some((m) => m.orgId === orgId)) return;
  await auth.api.setActiveOrganization({ headers: await headers(), body: { organizationId: orgId } });
  redirect(String(form.get("to") ?? "") === "hub" ? "/doctor" : "/dashboard");
}

/* ------------------------------------------------------------ invites */

/** The doctor answers a clinic's invitation from their own hub. Accepting adds them to the team. */
export async function respondInvite(form: FormData): Promise<void> {
  const { ctx } = await requireDoctorHub();
  const id = String(form.get("id") ?? "");
  const accept = form.get("answer") === "accept";
  const [inv] = await db
    .select()
    .from(schema.clinicInvite)
    .where(and(eq(schema.clinicInvite.id, id), eq(schema.clinicInvite.doctorUserId, ctx.user.id), eq(schema.clinicInvite.status, "pending")))
    .limit(1);
  if (!inv) return;
  if (accept) {
    const [plan] = await db.select({ plan: schema.clinicSettings.plan }).from(schema.clinicSettings).where(eq(schema.clinicSettings.organizationId, inv.organizationId)).limit(1);
    const members = await db.select({ id: schema.member.id, userId: schema.member.userId }).from(schema.member).where(eq(schema.member.organizationId, inv.organizationId));
    const limit = PLAN_LIMITS[(plan?.plan ?? "trial") as keyof typeof PLAN_LIMITS].members;
    const already = members.some((m) => m.userId === ctx.user.id);
    if (!already && members.length >= limit) return; // the clinic is full: the invite stays pending
    await db.transaction(async (tx) => {
      if (!already) {
        await tx.insert(schema.member).values({ id: newId("mem"), organizationId: inv.organizationId, userId: ctx.user.id, role: inv.role });
      }
      const profile = { title: inv.title, commissionPercent: inv.commissionPercent, bookable: true, bookableOnline: true };
      await tx
        .insert(schema.staffProfile)
        .values({ organizationId: inv.organizationId, userId: ctx.user.id, ...profile })
        .onConflictDoUpdate({ target: [schema.staffProfile.organizationId, schema.staffProfile.userId], set: profile });
      await tx.update(schema.clinicInvite).set({ status: "accepted", respondedAt: new Date() }).where(eq(schema.clinicInvite.id, inv.id));
    });
  } else {
    await db.update(schema.clinicInvite).set({ status: "declined", respondedAt: new Date() }).where(eq(schema.clinicInvite.id, inv.id));
  }
  await audit({ organizationId: inv.organizationId, userId: ctx.user.id, action: accept ? "team.invite_accepted" : "team.invite_declined", entity: "member", entityId: ctx.user.id });
  revalidatePath("/doctor");
}

/** Clinic side: cancel an invitation that the doctor has not answered yet. */
export async function cancelInvite(form: FormData): Promise<void> {
  const ctx = await requirePermission("team", "manage");
  const id = String(form.get("id") ?? "");
  await db
    .update(schema.clinicInvite)
    .set({ status: "cancelled", respondedAt: new Date() })
    .where(and(eq(schema.clinicInvite.id, id), eq(schema.clinicInvite.organizationId, ctx.orgId), eq(schema.clinicInvite.status, "pending")));
  revalidatePath("/team");
}

/**
 * The doctor leaves a clinic. Their access to its patients stops at once; the clinic keeps every
 * record (it owns them). The owner of a workspace cannot leave it.
 */
export async function leaveClinic(form: FormData): Promise<void> {
  const { ctx, spaces } = await requireDoctorHub();
  const orgId = String(form.get("orgId") ?? "");
  const w = spaces.find((s) => s.orgId === orgId);
  if (!w || roleHas(w.role, "owner")) return;
  await db.transaction(async (tx) => {
    await tx.delete(schema.member).where(and(eq(schema.member.organizationId, orgId), eq(schema.member.userId, ctx.user.id)));
    await tx.delete(schema.workingHours).where(and(eq(schema.workingHours.organizationId, orgId), eq(schema.workingHours.userId, ctx.user.id)));
    await tx.update(schema.staffProfile).set({ bookable: false }).where(and(eq(schema.staffProfile.organizationId, orgId), eq(schema.staffProfile.userId, ctx.user.id)));
  });
  await audit({ organizationId: orgId, userId: ctx.user.id, action: "team.left", entity: "member", entityId: ctx.user.id });
  if (ctx.orgId === orgId) {
    const next = spaces.find((s) => s.orgId !== orgId);
    if (next) await auth.api.setActiveOrganization({ headers: await headers(), body: { organizationId: next.orgId } });
  }
  revalidatePath("/doctor/places");
  redirect("/doctor/places");
}

/* --------------------------------------------------------- workplaces */

async function requirePractice() {
  const { ctx, spaces } = await requireDoctorHub();
  const practice = ownPractice(spaces);
  return { ctx, practice };
}

const PAYS = ["percent", "per_visit", "own"] as const;

/** Adds or edits a place outside KeClinic where the doctor works. */
export async function saveWorkplace(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const { ctx, practice } = await requirePractice();
  if (!practice) return fail("forbidden");
  const parsed = z
    .object({
      id: z.string().max(64).optional(),
      name: z.string().trim().min(2).max(80),
      address: optText(160),
      phone: optText(20),
      pay: z.enum(PAYS),
      sharePercent: z.coerce.number().min(0).max(100).default(50),
      perVisitFee: z.coerce.number().min(0).max(1_000_000).default(0),
      color: z.enum(["teal", "sky", "violet", "rose", "amber", "emerald", "indigo", "orange"]).default("sky"),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("invalid");
  const { id, ...d } = parsed.data;
  const values = { ...d, sharePercent: d.sharePercent.toFixed(2), perVisitFee: d.perVisitFee.toFixed(2) };
  if (id) {
    const res = await db
      .update(schema.doctorWorkplace)
      .set(values)
      .where(and(eq(schema.doctorWorkplace.id, id), eq(schema.doctorWorkplace.organizationId, practice.orgId)))
      .returning({ id: schema.doctorWorkplace.id });
    if (res.length === 0) return fail("invalid");
  } else {
    await db.insert(schema.doctorWorkplace).values({ id: newId("wpl"), organizationId: practice.orgId, ...values });
  }
  await audit({ organizationId: practice.orgId, userId: ctx.user.id, action: id ? "workplace.updated" : "workplace.created", entity: "doctor_workplace", entityId: id ?? null });
  revalidatePath("/doctor/places");
  return { ok: true };
}

/** Stops a place: it disappears from booking, its hours are cleared, past visits keep their place. */
export async function archiveWorkplace(form: FormData): Promise<void> {
  const { practice } = await requirePractice();
  if (!practice) return;
  const id = String(form.get("id") ?? "");
  await db.transaction(async (tx) => {
    await tx.update(schema.doctorWorkplace).set({ active: false }).where(and(eq(schema.doctorWorkplace.id, id), eq(schema.doctorWorkplace.organizationId, practice.orgId)));
    await tx.delete(schema.workingHours).where(and(eq(schema.workingHours.organizationId, practice.orgId), eq(schema.workingHours.workplaceId, id)));
  });
  revalidatePath("/doctor/places");
}

/** Saves the doctor's week at one place of their practice ("home" = their own place). */
export async function saveWorkplaceHours(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const { ctx, practice } = await requirePractice();
  if (!practice) return fail("forbidden");
  const place = String(form.get("workplaceId") ?? "home");
  let workplaceId: string | null = null;
  if (place !== "home") {
    const [w] = await db
      .select({ id: schema.doctorWorkplace.id })
      .from(schema.doctorWorkplace)
      .where(and(eq(schema.doctorWorkplace.id, place), eq(schema.doctorWorkplace.organizationId, practice.orgId), eq(schema.doctorWorkplace.active, true)))
      .limit(1);
    if (!w) return fail("invalid");
    workplaceId = w.id;
  }
  const rows: { weekday: number; startMinute: number; endMinute: number }[] = [];
  for (let d = 0; d < 7; d++) {
    const raw = String(form.get(`d${d}`) ?? "").trim();
    if (!raw) continue;
    for (const part of raw.split(/[,،]/)) {
      const [a, b] = part.split(/[-–]/).map((x) => parseHhmm(x ?? ""));
      if (a == null || b == null || b <= a) return fail("bad_hours");
      rows.push({ weekday: d, startMinute: a, endMinute: b });
    }
  }
  await db.transaction(async (tx) => {
    await tx
      .delete(schema.workingHours)
      .where(
        and(
          eq(schema.workingHours.organizationId, practice.orgId),
          eq(schema.workingHours.userId, ctx.user.id),
          workplaceId ? eq(schema.workingHours.workplaceId, workplaceId) : isNull(schema.workingHours.workplaceId),
        ),
      );
    if (rows.length) await tx.insert(schema.workingHours).values(rows.map((r) => ({ id: newId("wkh"), organizationId: practice.orgId, userId: ctx.user.id, workplaceId, ...r })));
  });
  revalidatePath("/doctor/places");
  return { ok: true };
}

/* ------------------------------------------------------ record sharing */

/**
 * Clinic side: lets one KeClinic doctor read one patient's medical history, with the patient's
 * consent recorded. Read only, ends on a date, can be revoked, and every open is audited.
 */
export async function grantRecordShare(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("medical", "write");
  const parsed = z
    .object({
      patientId: z.string().min(1).max(64),
      email: z.string().trim().toLowerCase().email().max(120),
      consentMethod: z.enum(["signed_form", "verbal_witnessed", "patient_request"]),
      consentNote: optText(300),
      days: z.coerce.number().refine((n) => (SHARE_DAYS as readonly number[]).includes(n)),
      confirm: z.literal("on").optional(),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("invalid");
  const d = parsed.data;
  if (!d.confirm) return fail("consent_required");
  const [p] = await db
    .select({ id: schema.patient.id })
    .from(schema.patient)
    .where(and(eq(schema.patient.id, d.patientId), eq(schema.patient.organizationId, ctx.orgId)))
    .limit(1);
  if (!p) return fail("invalid");
  const [u] = await db.select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.email, d.email)).limit(1);
  if (!u) return fail("doctor_not_found");
  const spaces = await doctorWorkspaces(db, u.id);
  if (!spaces.some((w) => roleHas(w.role, "doctor") || w.kind === "solo")) return fail("not_a_doctor");
  const expiresAt = new Date(Date.now() + d.days * 86_400_000);
  await db.transaction(async (tx) => {
    // one open share per doctor and patient: a new grant replaces the old one
    await tx
      .update(schema.recordShare)
      .set({ revokedAt: new Date() })
      .where(and(eq(schema.recordShare.organizationId, ctx.orgId), eq(schema.recordShare.patientId, p.id), eq(schema.recordShare.doctorUserId, u.id), isNull(schema.recordShare.revokedAt)));
    await tx.insert(schema.recordShare).values({
      id: newId("rsh"),
      organizationId: ctx.orgId,
      patientId: p.id,
      doctorUserId: u.id,
      consentMethod: d.consentMethod,
      consentNote: d.consentNote,
      grantedByUserId: ctx.user.id,
      expiresAt,
    });
  });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "record_share.granted", entity: "patient", entityId: p.id, data: { doctor: u.id, consent: d.consentMethod, days: d.days } });
  revalidatePath(`/patients/${p.id}`);
  return { ok: true };
}

export async function revokeRecordShare(form: FormData): Promise<void> {
  const ctx = await requirePermission("medical", "write");
  const id = String(form.get("id") ?? "");
  const res = await db
    .update(schema.recordShare)
    .set({ revokedAt: new Date() })
    .where(and(eq(schema.recordShare.id, id), eq(schema.recordShare.organizationId, ctx.orgId), isNull(schema.recordShare.revokedAt)))
    .returning({ patientId: schema.recordShare.patientId });
  if (res[0]) {
    await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "record_share.revoked", entity: "patient", entityId: res[0].patientId, data: { shareId: id } });
    revalidatePath(`/patients/${res[0].patientId}`);
  }
}
