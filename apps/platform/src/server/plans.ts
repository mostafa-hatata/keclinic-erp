/**
 * Plans and feature flags. A feature is on when the plan includes it, unless a
 * per-clinic override row in `clinic_feature` says otherwise. To launch a new
 * module: add its key here, gate its pages with `hasFeature`, then turn it on
 * for a few clinics from the admin area before adding it to a plan.
 */
export const FEATURES = [
  "appointments",
  "patients",
  "services",
  "team",
  "whatsapp_reminders",
  "billing",
  "packages",
  "reports",
  "online_booking",
  "inventory",
] as const;
export type Feature = (typeof FEATURES)[number];

export type Plan = "trial" | "starter" | "pro" | "suspended";

export const PLAN_FEATURES: Record<Plan, Feature[]> = {
  trial: ["appointments", "patients", "services", "team", "billing", "packages", "reports", "inventory"],
  starter: ["appointments", "patients", "services", "team", "billing", "packages"],
  pro: ["appointments", "patients", "services", "team", "billing", "packages", "reports", "inventory", "whatsapp_reminders", "online_booking"],
  suspended: [],
};

export const PLAN_LIMITS: Record<Plan, { members: number }> = {
  trial: { members: 5 },
  starter: { members: 5 },
  pro: { members: 25 },
  suspended: { members: 0 },
};

export function resolveFeatures(plan: Plan, overrides: { feature: string; enabled: boolean }[]): Set<Feature> {
  const set = new Set<Feature>(PLAN_FEATURES[plan]);
  for (const o of overrides) {
    if (!(FEATURES as readonly string[]).includes(o.feature)) continue;
    if (o.enabled) set.add(o.feature as Feature);
    else set.delete(o.feature as Feature);
  }
  return set;
}
