"use server";
import { revalidatePath } from "next/cache";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@keclinic/db";
import { audit } from "@/server/audit";
import { FEATURES } from "@/server/plans";
import { requireSuperAdmin } from "@/server/tenant";

const orgId = z.string().min(1).max(64);

export async function adminSetPlan(form: FormData) {
  const s = await requireSuperAdmin();
  const id = orgId.parse(form.get("orgId"));
  const plan = z.enum(["trial", "starter", "pro", "suspended"]).parse(form.get("plan"));
  await db.update(schema.clinicSettings).set({ plan }).where(eq(schema.clinicSettings.organizationId, id));
  await audit({ organizationId: id, userId: s.user.id, action: "admin.plan", entity: "organization", entityId: id, data: { plan } });
  revalidatePath("/admin");
}

export async function adminExtendTrial(form: FormData) {
  const s = await requireSuperAdmin();
  const id = orgId.parse(form.get("orgId"));
  await db
    .update(schema.clinicSettings)
    .set({ plan: "trial", trialEndsAt: sql`greatest(coalesce(${schema.clinicSettings.trialEndsAt}, now()), now()) + interval '14 days'` })
    .where(eq(schema.clinicSettings.organizationId, id));
  await audit({ organizationId: id, userId: s.user.id, action: "admin.trial_extended", entity: "organization", entityId: id });
  revalidatePath("/admin");
}

export async function adminSetFeature(form: FormData) {
  const s = await requireSuperAdmin();
  const id = orgId.parse(form.get("orgId"));
  const feature = z.enum(FEATURES).parse(form.get("feature"));
  const enabled = form.get("enabled") === "true";
  await db
    .insert(schema.clinicFeature)
    .values({ organizationId: id, feature, enabled })
    .onConflictDoUpdate({ target: [schema.clinicFeature.organizationId, schema.clinicFeature.feature], set: { enabled } });
  await audit({ organizationId: id, userId: s.user.id, action: "admin.feature", entity: "organization", entityId: id, data: { feature, enabled } });
  revalidatePath("/admin");
}
