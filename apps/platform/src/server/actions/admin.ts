"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db, newId, schema } from "@keclinic/db";
import { ADMIN_LOCALES, ADMIN_TZ } from "@/lib/admin-metrics";
import { zonedToUtc } from "@/lib/time";
import { audit } from "@/server/audit";
import { FEATURES, FLEX_KEY, OPT_IN_FEATURES } from "@/server/plans";
import { isSuperAdmin } from "@/lib/env";
import { requireSuperAdmin } from "@/server/tenant";

const orgId = z.string().min(1).max(64);
const done = (orgIdValue?: string) => {
  revalidatePath("/admin", "layout");
  if (orgIdValue) revalidatePath(`/admin/clinics/${orgIdValue}`);
};

export async function adminSetPlan(form: FormData) {
  const s = await requireSuperAdmin("admin");
  const id = orgId.parse(form.get("orgId"));
  const plan = z.enum(["trial", "starter", "pro", "suspended"]).parse(form.get("plan"));
  await db.update(schema.clinicSettings).set({ plan }).where(eq(schema.clinicSettings.organizationId, id));
  await audit({ organizationId: id, userId: s.user.id, action: "admin.plan", entity: "organization", entityId: id, data: { plan } });
  done(id);
}

export async function adminSetPlanType(form: FormData) {
  const s = await requireSuperAdmin("admin");
  const id = orgId.parse(form.get("orgId"));
  const type = z.enum(["fixed", "flex"]).parse(form.get("planType"));
  await db
    .insert(schema.clinicFeature)
    .values({ organizationId: id, feature: FLEX_KEY, enabled: type === "flex" })
    .onConflictDoUpdate({ target: [schema.clinicFeature.organizationId, schema.clinicFeature.feature], set: { enabled: type === "flex" } });
  await audit({ organizationId: id, userId: s.user.id, action: "admin.plan_type", entity: "organization", entityId: id, data: { type } });
  done(id);
}

export async function adminExtendTrial(form: FormData) {
  const s = await requireSuperAdmin("admin");
  const id = orgId.parse(form.get("orgId"));
  await db
    .update(schema.clinicSettings)
    .set({ plan: "trial", trialEndsAt: sql`greatest(coalesce(${schema.clinicSettings.trialEndsAt}, now()), now()) + interval '14 days'` })
    .where(eq(schema.clinicSettings.organizationId, id));
  await audit({ organizationId: id, userId: s.user.id, action: "admin.trial_extended", entity: "organization", entityId: id });
  done(id);
}

export async function adminSetFeature(form: FormData) {
  const s = await requireSuperAdmin("admin");
  const id = orgId.parse(form.get("orgId"));
  const feature = z.enum(FEATURES).parse(form.get("feature"));
  const enabled = form.get("enabled") === "true";
  await db
    .insert(schema.clinicFeature)
    .values({ organizationId: id, feature, enabled })
    .onConflictDoUpdate({ target: [schema.clinicFeature.organizationId, schema.clinicFeature.feature], set: { enabled } });
  await audit({ organizationId: id, userId: s.user.id, action: "admin.feature", entity: "organization", entityId: id, data: { feature, enabled } });
  done(id);
}

/** Removes the admin's per-clinic feature switches (keeps the plan type marker). */
export async function adminResetFeatures(form: FormData) {
  const s = await requireSuperAdmin("admin");
  const id = orgId.parse(form.get("orgId"));
  await db
    .delete(schema.clinicFeature)
    .where(and(eq(schema.clinicFeature.organizationId, id), inArray(schema.clinicFeature.feature, [...FEATURES].filter((f) => !(OPT_IN_FEATURES as readonly string[]).includes(f)))));
  await audit({ organizationId: id, userId: s.user.id, action: "admin.features_reset", entity: "organization", entityId: id });
  done(id);
}

/** Turn a feature on or off for every clinic, or reset everyone to their plan ("reset"). */
export async function adminBulkFeature(form: FormData) {
  const s = await requireSuperAdmin("admin");
  const feature = z.enum(FEATURES).parse(form.get("feature"));
  const mode = z.enum(["on", "off", "reset"]).parse(form.get("mode"));
  if (mode !== "reset" && ["appointments", "patients", "services", "team", "ai_assistant"].includes(feature)) return;
  if (mode === "reset") {
    await db.delete(schema.clinicFeature).where(eq(schema.clinicFeature.feature, feature));
  } else {
    const enabled = mode === "on";
    await db.execute(sql`
      insert into clinic_feature (organization_id, feature, enabled)
      select id, ${feature}, ${enabled} from organization
      on conflict (organization_id, feature) do update set enabled = excluded.enabled
    `);
  }
  await audit({ organizationId: null, userId: s.user.id, action: "admin.feature_bulk", entity: "feature", entityId: feature, data: { mode } });
  done();
}

export async function adminAddNote(form: FormData) {
  const s = await requireSuperAdmin("admin");
  const id = orgId.parse(form.get("orgId"));
  const body = z.string().trim().min(1).max(4000).parse(form.get("body"));
  await db.insert(schema.adminNote).values({ id: newId("anote"), organizationId: id, authorEmail: s.user.email, body });
  await audit({ organizationId: id, userId: s.user.id, action: "admin.note", entity: "organization", entityId: id });
  done(id);
}

export async function adminPinNote(form: FormData) {
  await requireSuperAdmin("admin");
  const id = z.string().min(1).max(64).parse(form.get("id"));
  const pinned = form.get("pinned") === "true";
  const [n] = await db.update(schema.adminNote).set({ pinned }).where(eq(schema.adminNote.id, id)).returning({ org: schema.adminNote.organizationId });
  done(n?.org);
}

export async function adminDeleteNote(form: FormData) {
  await requireSuperAdmin("admin");
  const id = z.string().min(1).max(64).parse(form.get("id"));
  const [n] = await db.delete(schema.adminNote).where(eq(schema.adminNote.id, id)).returning({ org: schema.adminNote.organizationId });
  done(n?.org);
}

/** Signs a user out on every device (deletes their sessions). The admin can't sign themself out this way. */
export async function adminRevokeSessions(form: FormData) {
  const s = await requireSuperAdmin("owner");
  const userId = z.string().min(1).max(64).parse(form.get("userId"));
  if (userId === s.user.id) return;
  await db.delete(schema.session).where(eq(schema.session.userId, userId));
  await audit({ organizationId: null, userId: s.user.id, action: "admin.sessions_revoked", entity: "user", entityId: userId });
  done();
}

const text = z.string().trim().max(400).optional().transform((v) => v || undefined);
/** datetime-local values are Cairo wall time (the admin's clock). */
const when = z
  .string()
  .optional()
  .transform((v) => (v && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v) ? zonedToUtc(v.slice(0, 16), ADMIN_TZ) : undefined))
  .refine((d) => !d || !Number.isNaN(d.getTime()));

export async function adminCreateAnnouncement(form: FormData) {
  const s = await requireSuperAdmin("admin");
  const message = Object.fromEntries(ADMIN_LOCALES.map((l) => [l, text.parse(form.get(`m_${l}`) || undefined)]).filter(([, v]) => v));
  if (Object.keys(message).length === 0) return;
  const tone = z.enum(["info", "warn", "success"]).parse(form.get("tone") || "info");
  const href = z.string().trim().url().max(500).optional().or(z.literal("")).parse(form.get("href") || "") || null;
  const country = z.enum(["EG", "SA", ""]).parse(form.get("country") || "") || null;
  const startsAt = when.parse(form.get("startsAt") || undefined) ?? new Date();
  const endsAt = when.parse(form.get("endsAt") || undefined) ?? null;
  const id = newId("ann");
  await db.insert(schema.announcement).values({ id, message, tone, href, country, startsAt, endsAt, createdByEmail: s.user.email });
  await audit({ organizationId: null, userId: s.user.id, action: "admin.announcement", entity: "announcement", entityId: id });
  revalidatePath("/", "layout");
}

export async function adminToggleAnnouncement(form: FormData) {
  await requireSuperAdmin("admin");
  const id = z.string().min(1).max(64).parse(form.get("id"));
  const active = form.get("active") === "true";
  await db.update(schema.announcement).set({ active }).where(eq(schema.announcement.id, id));
  revalidatePath("/", "layout");
}

export async function adminDeleteAnnouncement(form: FormData) {
  await requireSuperAdmin("admin");
  const id = z.string().min(1).max(64).parse(form.get("id"));
  await db.delete(schema.announcement).where(eq(schema.announcement.id, id));
  revalidatePath("/", "layout");
}

/** Admin language menu: sets the shared `lang` cookie to ar, en, ru or de. */
export async function adminSetLocale(form: FormData) {
  await requireSuperAdmin();
  const l = z.enum(ADMIN_LOCALES).parse(form.get("locale"));
  (await cookies()).set("lang", l, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
}

const email = z.string().trim().toLowerCase().email().max(254);

/** Owner only: let someone into the admin area (they must sign in with Google using this email). */
export async function adminAddMember(form: FormData) {
  const s = await requireSuperAdmin("owner");
  const e = email.parse(form.get("email"));
  const role = z.enum(["admin", "viewer"]).parse(form.get("role"));
  if (isSuperAdmin(e)) return;
  await db
    .insert(schema.adminMember)
    .values({ email: e, role, addedByEmail: s.user.email })
    .onConflictDoUpdate({ target: schema.adminMember.email, set: { role } });
  await audit({ organizationId: null, userId: s.user.id, action: "admin.member_added", entity: "admin_member", entityId: e, data: { role } });
  revalidatePath("/admin/team");
}

export async function adminSetMemberRole(form: FormData) {
  const s = await requireSuperAdmin("owner");
  const e = email.parse(form.get("email"));
  const role = z.enum(["admin", "viewer"]).parse(form.get("role"));
  await db.update(schema.adminMember).set({ role }).where(eq(schema.adminMember.email, e));
  await audit({ organizationId: null, userId: s.user.id, action: "admin.member_role", entity: "admin_member", entityId: e, data: { role } });
  revalidatePath("/admin/team");
}

/** Owner only: take someone's admin access away and sign them out of every device. */
export async function adminRemoveMember(form: FormData) {
  const s = await requireSuperAdmin("owner");
  const e = email.parse(form.get("email"));
  await db.delete(schema.adminMember).where(eq(schema.adminMember.email, e));
  const [u] = await db.select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.email, e)).limit(1);
  if (u) await db.delete(schema.session).where(eq(schema.session.userId, u.id));
  await audit({ organizationId: null, userId: s.user.id, action: "admin.member_removed", entity: "admin_member", entityId: e });
  revalidatePath("/admin/team");
}
