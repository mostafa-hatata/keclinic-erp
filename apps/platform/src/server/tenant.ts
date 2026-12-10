import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "@keclinic/db";
import { auth } from "@/lib/auth";
import { isSuperAdmin } from "@/lib/env";
import { can, type Action, type Resource } from "@/lib/permissions";
import { FLEX_KEY, FREE_LAUNCH, resolveFeatures, type PlanType, type Feature, type Plan } from "./plans";

export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

export async function requireUser() {
  const s = await getSession();
  if (!s) redirect("/sign-in");
  return s;
}

/**
 * The tenant boundary. Every clinic page and action starts here: it proves the
 * signed-in user is a member of the clinic, and returns the clinic id that
 * every query must filter by.
 */
export const requireClinic = cache(async () => {
  const s = await requireUser();
  const memberships = await db
    .select({ orgId: schema.member.organizationId, role: schema.member.role, name: schema.organization.name })
    .from(schema.member)
    .innerJoin(schema.organization, eq(schema.organization.id, schema.member.organizationId))
    .where(eq(schema.member.userId, s.user.id))
    .orderBy(asc(schema.member.createdAt));
  if (memberships.length === 0) redirect("/onboarding");

  const active = memberships.find((m) => m.orgId === s.session.activeOrganizationId) ?? memberships[0]!;
  const [settings] = await db
    .select()
    .from(schema.clinicSettings)
    .where(eq(schema.clinicSettings.organizationId, active.orgId))
    .limit(1);
  if (!settings) redirect("/onboarding");

  let plan = settings.plan as Plan;
  if (!FREE_LAUNCH && plan === "trial" && settings.trialEndsAt && settings.trialEndsAt < new Date()) plan = "suspended";
  if (plan === "suspended") redirect("/suspended");

  const overrides = await db
    .select({ feature: schema.clinicFeature.feature, enabled: schema.clinicFeature.enabled })
    .from(schema.clinicFeature)
    .where(eq(schema.clinicFeature.organizationId, active.orgId));

  return {
    user: s.user,
    orgId: active.orgId,
    clinicName: active.name,
    role: active.role,
    settings,
    plan,
    planType: (overrides.some((o) => o.feature === FLEX_KEY && o.enabled) ? "flex" : "fixed") as PlanType,
    features: resolveFeatures(plan, overrides),
    memberships,
  };
});

export type ClinicContext = Awaited<ReturnType<typeof requireClinic>>;

export class ForbiddenError extends Error {}

/** Use inside server actions: throws when the role lacks the permission. */
export async function requirePermission<R extends Resource>(resource: R, action: Action<R>) {
  const ctx = await requireClinic();
  if (!can(ctx.role, resource, action)) throw new ForbiddenError(`${resource}:${action}`);
  return ctx;
}

export async function requireFeature(feature: Feature) {
  const ctx = await requireClinic();
  if (!ctx.features.has(feature)) redirect("/dashboard?upgrade=" + feature);
  return ctx;
}

/** Admin area gate. Reads the session fresh from the database (no cookie cache) and 404s for everyone else. */
export async function requireSuperAdmin() {
  const s = await auth.api.getSession({ headers: await headers(), query: { disableCookieCache: true } });
  if (!s) redirect("/sign-in");
  if (!isSuperAdmin(s.user.email) || !s.user.emailVerified) notFound();
  return s;
}

export async function userHasClinic(userId: string) {
  const [m] = await db
    .select({ id: schema.member.id })
    .from(schema.member)
    .where(and(eq(schema.member.userId, userId)))
    .limit(1);
  return !!m;
}
