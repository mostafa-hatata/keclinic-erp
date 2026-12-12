"use server";
import { toLocale } from "@/lib/locale";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db, isSpecialtyKey, newId, schema } from "@keclinic/db";
import type { ClinicProfile } from "@keclinic/db/schema";
import { WEEKDAYS } from "@/lib/clinic-profile";
import { auth } from "@/lib/auth";
import { audit } from "@/server/audit";
import { requireClinic, requirePermission } from "@/server/tenant";
import type { ActionResult } from "./clinic";

const fail = (error: string): ActionResult => ({ ok: false, error });
const opt = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));
const url = (max: number) => opt(max).refine((v) => !v || /^https?:\/\/\S+$/i.test(v), "url");
const phone = opt(20).refine((v) => !v || /^\+?[\d\s-]{6,20}$/.test(v), "phone");

/* ------------------------------------------------------------ clinic profile */

const ProfileInput = z.object({
  name: z.string().trim().min(2).max(80),
  city: opt(60),
  phone,
  whatsapp: phone,
  email: opt(120).refine((v) => !v || z.email().safeParse(v).success, "email"),
  website: url(200),
  address: opt(240),
  mapsUrl: url(500),
  about: opt(600),
  taxNumber: opt(40),
  crNumber: opt(40),
});

export async function updateClinicProfile(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("settings", "update");
  const parsed = ProfileInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(String(parsed.error.issues[0]?.path[0] ?? "invalid"));
  const { name, city, phone: tel, ...rest } = parsed.data;
  const profile: ClinicProfile = { ...ctx.settings.profile, ...rest };
  for (const k of Object.keys(rest) as (keyof typeof rest)[]) if (!rest[k]) delete profile[k];
  await db.transaction(async (tx) => {
    await tx.update(schema.organization).set({ name }).where(eq(schema.organization.id, ctx.orgId));
    await tx
      .update(schema.clinicSettings)
      .set({ city: city ?? null, phone: tel?.replace(/[\s-]/g, "") ?? null, profile })
      .where(eq(schema.clinicSettings.organizationId, ctx.orgId));
  });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "clinic.updated", entity: "organization", entityId: ctx.orgId });
  revalidatePath("/", "layout");
  return { ok: true };
}

const time = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function updateHours(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("settings", "update");
  const hours: ClinicProfile["hours"] = {};
  for (const d of WEEKDAYS) {
    if (form.get(`${d}.on`) !== "1") continue;
    const open = String(form.get(`${d}.open`) ?? "");
    const close = String(form.get(`${d}.close`) ?? "");
    if (!time.test(open) || !time.test(close)) return fail("invalid");
    hours[d] = { open, close };
  }
  await db
    .update(schema.clinicSettings)
    .set({ profile: { ...ctx.settings.profile, hours } })
    .where(eq(schema.clinicSettings.organizationId, ctx.orgId));
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "clinic.hours", entity: "organization", entityId: ctx.orgId });
  revalidatePath("/clinic");
  return { ok: true };
}

/* ------------------------------------------------------------ branches */

const BranchInput = z.object({
  name: z.string().trim().min(2).max(80),
  city: opt(60),
  address: opt(240),
  phone,
  mapsUrl: url(500),
});

export async function saveBranch(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await requirePermission("settings", "update");
  const parsed = BranchInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(String(parsed.error.issues[0]?.path[0] ?? "invalid"));
  const v = {
    name: parsed.data.name,
    city: parsed.data.city ?? null,
    address: parsed.data.address ?? null,
    phone: parsed.data.phone?.replace(/[\s-]/g, "") ?? null,
    mapsUrl: parsed.data.mapsUrl ?? null,
  };
  const id = String(form.get("id") ?? "");
  if (id) {
    await db.update(schema.branch).set(v).where(and(eq(schema.branch.id, id), eq(schema.branch.organizationId, ctx.orgId)));
  } else {
    const [first] = await db.select({ id: schema.branch.id }).from(schema.branch).where(eq(schema.branch.organizationId, ctx.orgId)).limit(1);
    await db.insert(schema.branch).values({ id: newId("br"), organizationId: ctx.orgId, ...v, isMain: !first });
  }
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: id ? "branch.updated" : "branch.created", entity: "branch", entityId: id || undefined });
  revalidatePath("/clinic");
  return { ok: true };
}

export async function branchAction(form: FormData): Promise<void> {
  const ctx = await requirePermission("settings", "update");
  const id = String(form.get("id") ?? "");
  const op = String(form.get("op") ?? "");
  const mine = and(eq(schema.branch.id, id), eq(schema.branch.organizationId, ctx.orgId));
  if (op === "pause" || op === "resume") await db.update(schema.branch).set({ active: op === "resume" }).where(mine);
  else if (op === "delete") await db.delete(schema.branch).where(mine);
  else if (op === "main") {
    await db.transaction(async (tx) => {
      const [b] = await tx.select({ id: schema.branch.id }).from(schema.branch).where(mine).limit(1);
      if (!b) return;
      await tx.update(schema.branch).set({ isMain: false }).where(and(eq(schema.branch.organizationId, ctx.orgId), ne(schema.branch.id, id)));
      await tx.update(schema.branch).set({ isMain: true, active: true }).where(mine);
    });
  } else return;
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: `branch.${op}`, entity: "branch", entityId: id });
  revalidatePath("/clinic");
}

/* ------------------------------------------------------------ specialties */

/** Takes a specialty off the clinic. Its services are paused (not deleted) so history stays intact. */
export async function removeSpecialty(form: FormData): Promise<void> {
  const ctx = await requirePermission("settings", "update");
  const key = String(form.get("specialty") ?? "");
  if (!isSpecialtyKey(key) || !ctx.settings.specialties.includes(key) || ctx.settings.specialties.length < 2) return;
  await db.transaction(async (tx) => {
    await tx
      .update(schema.clinicSettings)
      .set({ specialties: ctx.settings.specialties.filter((s) => s !== key) })
      .where(eq(schema.clinicSettings.organizationId, ctx.orgId));
    await tx
      .update(schema.service)
      .set({ active: false })
      .where(and(eq(schema.service.organizationId, ctx.orgId), eq(schema.service.specialty, key)));
  });
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: "specialty.removed", entity: "organization", entityId: ctx.orgId, data: { key } });
  revalidatePath("/clinic");
  revalidatePath("/services");
}

/* ------------------------------------------------------------ language */

export async function setClinicLocale(form: FormData): Promise<void> {
  const ctx = await requirePermission("settings", "update");
  const locale = form.get("locale") === "en" ? "en" : "ar";
  await db.update(schema.clinicSettings).set({ defaultLocale: locale }).where(eq(schema.clinicSettings.organizationId, ctx.orgId));
  revalidatePath("/settings");
}

export async function setMyLocale(form: FormData): Promise<void> {
  const ctx = await requireClinic();
  const locale = toLocale(form.get("locale"));
  (await cookies()).set("lang", locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  await db.update(schema.user).set({ locale }).where(eq(schema.user.id, ctx.user.id));
  revalidatePath("/", "layout");
}

/* ------------------------------------------------------------ my account */

export async function updateMyName(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  await requireClinic();
  const name = z.string().trim().min(2).max(80).safeParse(form.get("name"));
  if (!name.success) return fail("invalid");
  await auth.api.updateUser({ body: { name: name.data }, headers: await headers() });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function changeMyPassword(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  await requireClinic();
  const currentPassword = String(form.get("current") ?? "");
  const newPassword = String(form.get("next") ?? "");
  if (newPassword.length < 10 || newPassword.length > 128) return fail("weakPassword");
  try {
    await auth.api.changePassword({ body: { currentPassword, newPassword, revokeOtherSessions: true }, headers: await headers() });
  } catch {
    return fail("wrongPassword");
  }
  return { ok: true };
}

export async function signOutOtherDevices(_: ActionResult | null): Promise<ActionResult> {
  await requireClinic();
  await auth.api.revokeOtherSessions({ headers: await headers() });
  revalidatePath("/profile");
  return { ok: true };
}
