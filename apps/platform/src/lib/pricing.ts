import { intlTag } from "@/lib/locale";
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
 */
export type Country = "EG" | "SA";

export const PRICES = {
  EG: {
    currency: "EGP",
    fixed: 899,
    flexCore: 299,
    modules: { billing: 149, packages: 79, inventory: 149, reports: 99, crm: 199 },
    aiPerDoctor: 149,
  },
  SA: {
    currency: "SAR",
    fixed: 349,
    flexCore: 129,
    modules: { billing: 49, packages: 25, inventory: 49, reports: 35, crm: 69 },
    aiPerDoctor: 29,
  },
} as const satisfies Record<Country, { currency: string; fixed: number; flexCore: number; modules: Record<string, number>; aiPerDoctor: number }>;

/** Max AI spend per doctor per month in USD: 5% of the add-on price (149 EGP ≈ $2.98 at 50 EGP/USD, 29 SAR ≈ $7.7). */
export const AI_USD_CAP: Record<Country, number> = { EG: 0.14, SA: 0.38 };

export function formatPrice(amount: number, country: Country, locale: string) {
  return new Intl.NumberFormat(intlTag(locale), { style: "currency", currency: PRICES[country].currency, maximumFractionDigits: 0 }).format(amount);
}
