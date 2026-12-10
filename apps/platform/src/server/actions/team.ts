"use server";
import { revalidatePath } from "next/cache";
import { and, count, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { db, newId, schema } from "@keclinic/db";
import { auth } from "@/lib/auth";
import { ASSIGNABLE_ROLES, can, hasRole } from "@/lib/permissions";
import { parseHhmm } from "@/lib/slots";
import { audit } from "@/server/audit";
import { PLAN_LIMITS } from "@/server/plans";
import { requirePermission } from "@/server/tenant";
import type { ActionResult } from "./clinic";

const fail = (error: string): ActionResult => ({ ok: false, error });
const COLORS = ["teal", "sky", "violet", "rose", "amber", "emerald", "indigo", "orange"] as const;
const checkbox = z.preprocess((v) => v === "on" || v === "true", z.boolean());
const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || null);

const ProfileFields = {
  title: optText(80),
  phone: optText(20),
  commissionPercent: z.coerce.number().min(0).max(100).default(0),
  bookable: checkbox,
  bookableOnline: checkbox,
  color: z.enum(COLORS).default("teal"),
};

async function upsertProfile(orgId: string, userId: string, p: { title: string | null; phone: string | null; commissionPercent: number; bookable: boolean; bookableOnline: boolean; color: string }) {
  const values = { ...p, commissionPercent: p.commissionPercent.toFixed(2) };
  await db
    .insert(schema.staffProfile)
    .values({ organizationId: orgId, userId, ...values })
    .onConflictDoUpdate({ target: [schema.staffProfile.organizationId, schema.staffProfile.userId], set: values });
}

/**
 * Adds a team member. A new email gets an account with the password the owner typed
 * (they hand it over and the member signs in). An email that already has an account
 * is simply added to the clinic, and its password is not touched.
 */
export async function addStaff(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("team", "manage");
  const parsed = z
    .object({
      name: z.string().trim().min(2).max(80),
      email: z.string().trim().toLowerCase().email().max(120),
      password: z.string().max(128).optional().or(z.literal("")),
      role: z.enum(ASSIGNABLE_ROLES),
      ...ProfileFields,
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("invalid");
  const d = parsed.data;

  const [{ n }] = (await db.select({ n: count() }).from(schema.member).where(eq(schema.member.organizationId, ctx.orgId))) as [{ n: number }];
  if (n >= PLAN_LIMITS[ctx.plan].members) return fail("member_limit");

  let [u] = await db.select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.email, d.email)).limit(1);
  if (u) {
    const [already] = await db
      .select({ id: schema.member.id })
      .from(schema.member)
      .where(and(eq(schema.member.organizationId, ctx.orgId), eq(schema.member.userId, u.id)))
      .limit(1);
    if (already) return fail("already_member");
    // Someone who already works elsewhere on KeClinic (a freelance doctor, a doctor at another
    // clinic) decides for themselves: they get an invitation in their hub instead of being added.
    const [elsewhere] = await db.select({ id: schema.member.id }).from(schema.member).where(eq(schema.member.userId, u.id)).limit(1);
    if (elsewhere) {
      const [open] = await db
        .select({ id: schema.clinicInvite.id })
        .from(schema.clinicInvite)
        .where(and(eq(schema.clinicInvite.organizationId, ctx.orgId), eq(schema.clinicInvite.doctorUserId, u.id), eq(schema.clinicInvite.status, "pending")))
        .limit(1);
      if (!open) {
        await db.insert(schema.clinicInvite).values({
          id: newId("inv"),
          organizationId: ctx.orgId,
          doctorUserId: u.id,
          role: d.role,
          title: d.title,
          commissionPercent: d.commissionPercent.toFixed(2),
          invitedByUserId: ctx.user.id,
        });
        await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "team.invited", entity: "member", entityId: u.id, data: { role: d.role } });
      }
      revalidatePath("/team");
      return fail("invite_sent");
    }
  } else {
    if (!d.password || d.password.length < 10) return fail("weak_password");
    const authCtx = await auth.$context;
    const hash = await authCtx.password.hash(d.password);
    const id = newId("usr");
    await db.transaction(async (tx) => {
      await tx.insert(schema.user).values({ id, name: d.name, email: d.email, emailVerified: false });
      await tx.insert(schema.account).values({ id: newId("acc"), accountId: id, providerId: "credential", userId: id, password: hash });
    });
    u = { id };
  }
  await db.insert(schema.member).values({ id: newId("mem"), organizationId: ctx.orgId, userId: u.id, role: d.role });
  await upsertProfile(ctx.orgId, u.id, { ...d, bookable: d.bookable || d.role === "doctor" });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "team.added", entity: "member", entityId: u.id, data: { role: d.role } });
  revalidatePath("/team");
  return { ok: true };
}

export async function updateStaff(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("team", "manage");
  const parsed = z
    .object({ userId: z.string().min(1).max(64), role: z.enum(ASSIGNABLE_ROLES).optional(), ...ProfileFields })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("invalid");
  const { userId, role, ...profile } = parsed.data;
  const [m] = await db
    .select()
    .from(schema.member)
    .where(and(eq(schema.member.organizationId, ctx.orgId), eq(schema.member.userId, userId)))
    .limit(1);
  if (!m) return fail("invalid");
  // the owner's role never changes from here; an admin cannot promote or demote other admins
  if (role && !hasRole(m.role, "owner") && role !== m.role) {
    if (!hasRole(ctx.role, "owner") && (role === "admin" || hasRole(m.role, "admin"))) return fail("forbidden");
    await db.update(schema.member).set({ role }).where(eq(schema.member.id, m.id));
  }
  await upsertProfile(ctx.orgId, userId, profile);
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "team.updated", entity: "member", entityId: userId, data: { role, ...profile } });
  revalidatePath("/team");
  revalidatePath("/appointments");
  revalidatePath("/reception");
  return { ok: true };
}

export async function removeStaff(form: FormData): Promise<void> {
  const ctx = await requirePermission("team", "manage");
  const userId = String(form.get("userId") ?? "");
  if (!userId || userId === ctx.user.id) return;
  const [m] = await db
    .select()
    .from(schema.member)
    .where(and(eq(schema.member.organizationId, ctx.orgId), eq(schema.member.userId, userId)))
    .limit(1);
  if (!m || hasRole(m.role, "owner")) return;
  if (!hasRole(ctx.role, "owner") && hasRole(m.role, "admin")) return;
  await db.transaction(async (tx) => {
    await tx.delete(schema.member).where(eq(schema.member.id, m.id));
    await tx.delete(schema.workingHours).where(and(eq(schema.workingHours.organizationId, ctx.orgId), eq(schema.workingHours.userId, userId)));
    // end their sessions in this clinic so access stops right away
    await tx.delete(schema.session).where(and(eq(schema.session.userId, userId), eq(schema.session.activeOrganizationId, ctx.orgId)));
  });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "team.removed", entity: "member", entityId: userId });
  revalidatePath("/team");
}

/**
 * Sets a new password for a member who forgot theirs. Only for accounts that belong
 * to this clinic alone, so one clinic can never take over an account used elsewhere.
 */
export async function resetStaffPassword(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("team", "manage");
  const userId = String(form.get("userId") ?? "");
  const password = String(form.get("password") ?? "");
  if (password.length < 10 || password.length > 128) return fail("weak_password");
  const memberships = await db.select({ orgId: schema.member.organizationId, role: schema.member.role }).from(schema.member).where(eq(schema.member.userId, userId));
  if (memberships.length !== 1 || memberships[0]!.orgId !== ctx.orgId || hasRole(memberships[0]!.role, "owner")) return fail("forbidden");
  const authCtx = await auth.$context;
  const hash = await authCtx.password.hash(password);
  const updated = await db
    .update(schema.account)
    .set({ password: hash })
    .where(and(eq(schema.account.userId, userId), eq(schema.account.providerId, "credential")))
    .returning({ id: schema.account.id });
  if (updated.length === 0) await db.insert(schema.account).values({ id: newId("acc"), accountId: userId, providerId: "credential", userId, password: hash });
  await db.delete(schema.session).where(eq(schema.session.userId, userId));
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "team.password_reset", entity: "member", entityId: userId });
  return { ok: true };
}

/**
 * Saves a doctor's week. Each day is typed as "10:00-14:00, 17:00-22:00"; empty means day off.
 * A doctor can edit their own hours; the owner/admin can edit anyone's.
 */
export async function saveWorkingHours(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const userId = String(form.get("userId") ?? "");
  const ctx = await requirePermission("appointment", "read");
  if (userId !== ctx.user.id && !can(ctx.role, "team", "manage")) return fail("forbidden");
  const [m] = await db
    .select({ id: schema.member.id })
    .from(schema.member)
    .where(and(eq(schema.member.organizationId, ctx.orgId), eq(schema.member.userId, userId)))
    .limit(1);
  if (!m) return fail("invalid");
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
    // only the hours at this workspace itself; a solo practice's outside places are edited from the doctor hub
    await tx.delete(schema.workingHours).where(and(eq(schema.workingHours.organizationId, ctx.orgId), eq(schema.workingHours.userId, userId), isNull(schema.workingHours.workplaceId)));
    if (rows.length) await tx.insert(schema.workingHours).values(rows.map((r) => ({ id: newId("wkh"), organizationId: ctx.orgId, userId, ...r })));
  });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "team.hours", entity: "member", entityId: userId, data: { days: rows.length } });
  revalidatePath("/team");
  return { ok: true };
}
