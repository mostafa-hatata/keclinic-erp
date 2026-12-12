import { intlTag } from "@/lib/locale";
import type { MarketingFeature } from "@/server/plans";
/**
 * Proposed prices, shown everywhere as "after launch" while FREE_LAUNCH is on: nobody pays yet.
 * Monthly, per clinic (AI is per doctor). Keep in step with apps/web/src/content/pricing.ts.
 *
 * Market check (Dec 2026): Egypt: Namra from 499 EGP, Tabbaba 799 (1 doctor) / 1,599 (3) / 3,299,
 * ScheckUp 1,035-1,710, AI WhatsApp bots 649-1,199 EGP. Saudi: SaaS clinic systems 600-4,000 SAR,
 * Clinicea $59-89 per practitioner, Sina AI notes 29-59 SAR per physician. We sit below the
 * multi-doctor plans in both markets while we're new. See docs/pricing.md.
 *
 * Margin rule: every line must keep > 95% margin over its variable cost. The only real
 * variable cost is AI, so its monthly spend per doctor is capped at 5% of its price
 * (AI_USD_CAP below), enforced in server/actions/medical.ts.
 *
 * Marketing add-ons (Dec 2026): no per-use cost (messages go through the clinic's own WhatsApp or
 * KeChat), so the only cost is hosting a one-page site and a few tables. The bundle caps the total.
 */
export type Country = "EG" | "SA";

export const PRICES = {
  EG: {
    currency: "EGP",
    fixed: 899,
    flexCore: 299,
    modules: { billing: 149, packages: 79, inventory: 149, reports: 99, crm: 199 },
    aiPerDoctor: 149,
    marketing: {
      mkt_website: 349,
      mkt_reviews: 99,
      mkt_links: 69,
      mkt_forms: 69,
      mkt_social: 99,
      mkt_occasions: 79,
      mkt_winback: 99,
      mkt_acquisition: 79,
      mkt_retention: 79,
      mkt_traffic: 69,
    },
    /** All ten marketing add-ons together (instead of 1,090 one by one) */
    marketingBundle: 699,
  },
  SA: {
    currency: "SAR",
    fixed: 349,
    flexCore: 129,
    modules: { billing: 49, packages: 25, inventory: 49, reports: 35, crm: 69 },
    aiPerDoctor: 29,
    marketing: {
      mkt_website: 129,
      mkt_reviews: 35,
      mkt_links: 25,
      mkt_forms: 25,
      mkt_social: 35,
      mkt_occasions: 29,
      mkt_winback: 35,
      mkt_acquisition: 29,
      mkt_retention: 29,
      mkt_traffic: 25,
    },
    marketingBundle: 249,
  },
} as const satisfies Record<
  Country,
  { currency: string; fixed: number; flexCore: number; modules: Record<string, number>; aiPerDoctor: number; marketing: Record<MarketingFeature, number>; marketingBundle: number }
>;

/**
 * Marketing package discount: the more tools a clinic turns on, the less each costs.
 * 3+ tools: 15% off, 5+ tools: 25% off, all ten: the bundle price. Keep in step with apps/web/src/content/pricing.ts.
 */
export const MARKETING_DISCOUNTS = [
  { min: 5, pct: 25 },
  { min: 3, pct: 15 },
] as const;

export function marketingDiscountPct(count: number): number {
  return MARKETING_DISCOUNTS.find((t) => count >= t.min)?.pct ?? 0;
}

/** Price breakdown of the marketing add-ons a clinic has on: list sum, discount and what it pays. */
export function marketingQuote(country: Country, active: readonly MarketingFeature[]) {
  const p = PRICES[country];
  const sum = active.reduce((s, k) => s + p.marketing[k], 0);
  const pct = marketingDiscountPct(active.length);
  const total = Math.min(Math.round((sum * (100 - pct)) / 100), p.marketingBundle);
  return { sum, pct, total, saved: sum - total };
}

/** Monthly cost of the marketing add-ons a clinic has on, after the package discount (never above the bundle). */
export function marketingCost(country: Country, active: readonly MarketingFeature[]) {
  return marketingQuote(country, active).total;
}

/** Max AI spend per doctor per month in USD: 5% of the add-on price (149 EGP ≈ $2.98 at 50 EGP/USD, 29 SAR ≈ $7.7). */
export const AI_USD_CAP: Record<Country, number> = { EG: 0.14, SA: 0.38 };

export function formatPrice(amount: number, country: Country, locale: string) {
  return new Intl.NumberFormat(intlTag(locale), { style: "currency", currency: PRICES[country].currency, maximumFractionDigits: 0 }).format(amount);
}
