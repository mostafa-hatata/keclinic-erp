/**
 * Proposed prices, shown everywhere as "after launch" while FREE_LAUNCH is on: nobody pays yet.
 * Monthly, per clinic (AI is per doctor). Keep in step with apps/web/src/content/pricing.ts.
 *
 * Margin rule: every line must keep > 95% margin over its variable cost. The only real
 * variable cost is AI, so its monthly spend per doctor is capped at 5% of its price
 * (AI_USD_CAP below), enforced in server/actions/medical.ts.
 */
export type Country = "EG" | "SA";

export const PRICES = {
  EG: {
    currency: "EGP",
    fixed: 899,
    flexCore: 349,
    modules: { billing: 149, packages: 79, inventory: 149, reports: 99, crm: 199 },
    aiPerDoctor: 149,
  },
  SA: {
    currency: "SAR",
    fixed: 249,
    flexCore: 99,
    modules: { billing: 39, packages: 19, inventory: 39, reports: 29, crm: 49 },
    aiPerDoctor: 39,
  },
} as const satisfies Record<Country, { currency: string; fixed: number; flexCore: number; modules: Record<string, number>; aiPerDoctor: number }>;

/** Max AI spend per doctor per month in USD: 5% of the add-on price (149 EGP ≈ $2.98 at 50 EGP/USD, 39 SAR ≈ $10.4). */
export const AI_USD_CAP: Record<Country, number> = { EG: 0.14, SA: 0.5 };

export function formatPrice(amount: number, country: Country, locale: string) {
  return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-US", { style: "currency", currency: PRICES[country].currency, maximumFractionDigits: 0 }).format(amount);
}
