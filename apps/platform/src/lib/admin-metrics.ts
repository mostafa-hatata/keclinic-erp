/** Pure helpers for the admin area: list-price MRR per clinic, locale formatting and time buckets. */
import { SECRETARY_PRICES } from "./pricing-secretary";
import { MARKETING_FEATURES } from "@/server/plans";
import { PRICES, marketingCost, type Country } from "./pricing";
import { FREELANCE_PRICES } from "./pricing-freelance";

/** The owner works on Cairo time: scheduling inputs in the admin area use it. */
export const ADMIN_TZ = "Africa/Cairo";

export const ADMIN_LOCALES = ["ar", "en", "ru", "de"] as const;
export type AdminLocale = (typeof ADMIN_LOCALES)[number];

export function asAdminLocale(v: string | undefined | null): AdminLocale {
  return (ADMIN_LOCALES as readonly string[]).includes(v ?? "") ? (v as AdminLocale) : "ar";
}

/** Intl tag for numbers and dates. */
export function intlTag(locale: string): string {
  return ({ ar: "ar-EG", en: "en-GB", ru: "ru-RU", de: "de-DE" } as Record<string, string>)[locale] ?? "en-GB";
}

export const MODULE_KEYS = ["billing", "packages", "inventory", "reports", "crm"] as const;
export type ModuleKey = (typeof MODULE_KEYS)[number];

export type PriceInput = {
  country: Country;
  kind: "clinic" | "solo";
  plan: "trial" | "starter" | "pro" | "suspended";
  planType: "fixed" | "flex";
  /** Optional modules the clinic has on (only counted on the flexible plan) */
  modules: readonly string[];
  aiOn: boolean;
  doctors: number;
  /** Feature keys the clinic has on; marketing add-ons (mkt_*) among them are billed on top */
  features?: Iterable<string>;
};

/**
 * What a clinic pays per month at today's list prices, in its own currency.
 * Same math as the clinic's own Plan & billing page; a suspended clinic pays nothing.
 */
export function monthlyListPrice(c: PriceInput): { plan: number; ai: number; marketing: number; total: number; currency: string } {
  const pr = PRICES[c.country];
  if (c.plan === "suspended") return { plan: 0, ai: 0, marketing: 0, total: 0, currency: pr.currency };
  const doctors = Math.max(1, c.doctors);
  let plan: number;
  if (c.kind === "solo") plan = FREELANCE_PRICES[c.country].monthly;
  else if (c.planType === "flex") plan = pr.flexCore + MODULE_KEYS.filter((m) => c.modules.includes(m)).reduce((s, m) => s + pr.modules[m], 0);
  else plan = pr.fixed;
  const on = new Set(c.features ?? []);
  // AI add-ons: history summaries per doctor, plus the WhatsApp secretary's monthly base (extra conversations not counted here)
  const ai = (c.aiOn ? pr.aiPerDoctor * (c.kind === "solo" ? 1 : doctors) : 0) + (on.has("ai_secretary") ? SECRETARY_PRICES[c.country].monthly : 0);
  const marketing = marketingCost(c.country, MARKETING_FEATURES.filter((k) => on.has(k)));
  return { plan, ai, marketing, total: plan + ai + marketing, currency: pr.currency };
}

/** Sum amounts per currency: { EGP: 1798, SAR: 349 } */
export function sumByCurrency(rows: { currency: string; total: number }[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of rows) out[r.currency] = (out[r.currency] ?? 0) + r.total;
  return out;
}

/** Monday 00:00 UTC of the week holding `d`. */
export function weekStart(d: Date): Date {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dow = (x.getUTCDay() + 6) % 7;
  x.setUTCDate(x.getUTCDate() - dow);
  return x;
}

/** Counts per week for the last `weeks` weeks (oldest first), including empty weeks. */
export function weeklyCounts(dates: Date[], weeks: number, now = new Date()): { week: Date; count: number }[] {
  const end = weekStart(now);
  const buckets = Array.from({ length: weeks }, (_, i) => {
    const w = new Date(end);
    w.setUTCDate(w.getUTCDate() - (weeks - 1 - i) * 7);
    return { week: w, count: 0 };
  });
  const first = buckets[0]!.week.getTime();
  for (const d of dates) {
    const t = weekStart(d).getTime();
    if (t < first) continue;
    const i = Math.round((t - first) / (7 * 86_400_000));
    if (buckets[i]) buckets[i]!.count++;
  }
  return buckets;
}

/** "2026-12" in UTC, the month key the AI spend counters use. */
export const monthKey = (d = new Date()) => d.toISOString().slice(0, 7);

/** Days since a date, or null. */
export function daysSince(d: Date | null | undefined, now = new Date()): number | null {
  if (!d) return null;
  return Math.max(0, Math.floor((now.getTime() - d.getTime()) / 86_400_000));
}

/** Health of a clinic from how recently anyone used it. */
export function activityLevel(lastActive: Date | null | undefined, now = new Date()): "active" | "quiet" | "dormant" | "never" {
  const d = daysSince(lastActive, now);
  if (d === null) return "never";
  if (d <= 7) return "active";
  if (d <= 30) return "quiet";
  return "dormant";
}

/** Text of an announcement in the reader's language, falling back to English, then Arabic, then any. */
export function pickText(msg: Partial<Record<string, string>>, locale: string): string {
  return msg[locale]?.trim() || msg.en?.trim() || msg.ar?.trim() || Object.values(msg).find((v) => v?.trim()) || "";
}
