"use server";
import { revalidatePath } from "next/cache";
import { db, schema } from "@keclinic/db";
import { BENCHMARK_OPTOUT_KEY } from "@/lib/benchmarks";
import { audit } from "@/server/audit";
import { forgetBenchmarks } from "@/server/benchmarks";
import { requirePermission } from "@/server/tenant";

/** Share (or stop sharing) the clinic's anonymous numbers. A clinic that doesn't share doesn't see benchmarks. */
export async function setBenchmarkSharing(form: FormData): Promise<void> {
  const ctx = await requirePermission("settings", "update");
  const share = form.get("share") === "1";
  await db
    .insert(schema.clinicFeature)
    .values({ organizationId: ctx.orgId, feature: BENCHMARK_OPTOUT_KEY, enabled: !share })
    .onConflictDoUpdate({ target: [schema.clinicFeature.organizationId, schema.clinicFeature.feature], set: { enabled: !share } });
  forgetBenchmarks();
  await audit({ organizationId: ctx.orgId, userId: ctx.user.id, action: share ? "benchmarks.share_on" : "benchmarks.share_off", entity: "organization", entityId: ctx.orgId });
  revalidatePath("/benchmarks");
}
