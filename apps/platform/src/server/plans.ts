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
  /** AI summaries of the medical history. Off unless the clinic turns it on (costs per use). */
  "ai_assistant",
  /** AI WhatsApp secretary and AI-read follow-ups through KeChat. Paid add-on (lib/pricing-secretary.ts). */
  "ai_secretary",
  "crm",
  /* Marketing add-ons (the "Marketing" menu). Paid per tool; no plan includes them. See lib/marketing/tools.ts. */
  "mkt_website",
  "mkt_reviews",
  "mkt_links",
  "mkt_forms",
  "mkt_social",
  "mkt_occasions",
  "mkt_winback",
  "mkt_acquisition",
  "mkt_retention",
  "mkt_traffic",
] as const;
export type Feature = (typeof FEATURES)[number];

/** Features no plan turns on by itself: the clinic switches them on in settings (they cost per use). */
export const MARKETING_FEATURES = [
  "mkt_website",
  "mkt_reviews",
  "mkt_links",
  "mkt_forms",
  "mkt_social",
  "mkt_occasions",
  "mkt_winback",
  "mkt_acquisition",
  "mkt_retention",
  "mkt_traffic",
] as const satisfies readonly Feature[];
export type MarketingFeature = (typeof MARKETING_FEATURES)[number];

/** Features no plan turns on by itself: the clinic switches them on itself (they cost per use or are add-ons). */
export const OPT_IN_FEATURES = ["ai_assistant", "ai_secretary", ...MARKETING_FEATURES] as const satisfies readonly Feature[];

/** Modules a clinic on the flexible plan can switch on or off. The rest are always on. */
export const OPTIONAL_MODULES = ["billing", "packages", "inventory", "reports", "crm"] as const satisfies readonly Feature[];
export type OptionalModule = (typeof OPTIONAL_MODULES)[number];
/** clinic_feature row that marks a clinic as being on the flexible plan (ignored by resolveFeatures). */
export const FLEX_KEY = "plan_flex";
export type PlanType = "fixed" | "flex";

export type Plan = "trial" | "starter" | "pro" | "suspended";

/**
 * Free launch: while true, every clinic on the free plan ("trial") gets every
 * feature and the Pro member limit, and the trial never expires. Clinics the
 * admin suspends stay suspended. Set to false when paid plans start.
 */
export const FREE_LAUNCH = true;

export const PLAN_FEATURES: Record<Plan, Feature[]> = {
  trial: FREE_LAUNCH
    ? ["appointments", "patients", "services", "team", "billing", "packages", "reports", "inventory", "crm", "whatsapp_reminders", "online_booking"]
    : ["appointments", "patients", "services", "team", "billing", "packages", "reports", "inventory", "crm"],
  starter: ["appointments", "patients", "services", "team", "billing", "packages"],
  pro: ["appointments", "patients", "services", "team", "billing", "packages", "reports", "inventory", "crm", "whatsapp_reminders", "online_booking"],
  suspended: [],
};

export const PLAN_LIMITS: Record<Plan, { members: number }> = {
  trial: { members: FREE_LAUNCH ? 25 : 5 },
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
