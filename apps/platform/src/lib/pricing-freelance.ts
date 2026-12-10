/**
 * Freelance doctor plan: one doctor's own practice + their hub across every clinic they work at.
 * Proposed price, shown as "after launch" while FREE_LAUNCH is on: nobody pays yet.
 * Keep in step with apps/web/src/content/pricing-freelance.ts and docs/pricing-freelance.md.
 *
 * Market check (Dec 2026), the cheapest single-doctor plans:
 * Egypt: Clinicato 699 EGP (1 doctor), Tabbaba 799 + 2,500 setup (extra doctor seat 249),
 * Namra from 499, Docistra from 999. Saudi: TabeebPlus Solo Doctor $49 (~184 SAR),
 * Clinicea $59-89 per practitioner, Sina AI notes 29-59 SAR per physician.
 *
 * A doctor who only works inside KeClinic clinics pays nothing: the clinic's plan covers them.
 */
export type Country = "EG" | "SA";

export const FREELANCE_PRICES = {
  EG: { currency: "EGP", monthly: 199, yearly: 1990 },
  SA: { currency: "SAR", monthly: 59, yearly: 590 },
} as const satisfies Record<Country, { currency: string; monthly: number; yearly: number }>;

/** Cheapest single-doctor plan we found per market, in local currency per month. */
export const CHEAPEST_SOLO_COMPETITOR: Record<Country, number> = { EG: 499, SA: 184 };

/**
 * Variable cost of one freelance account per month, in USD: database rows and page views on the
 * shared server. Hosting itself is a fixed ~$20 a month for everything (see docs/hosting.md),
 * WhatsApp fees are passed through at cost, and AI is a separate add-on with its own 5% cap.
 */
export const FREELANCE_VARIABLE_USD = 0.05;

/** Conservative exchange rates, the same ones the AI margin test uses. */
export const USD_PER: Record<Country, number> = { EG: 1 / 50, SA: 1 / 3.75 };

/** Paying accounts (in this plan alone) needed to carry the fixed $20 hosting at a 95% margin. */
export function accountsToCarryHosting(country: Country, hostingUsd = 20) {
  const priceUsd = FREELANCE_PRICES[country].monthly * USD_PER[country];
  // cost per account = variable + hosting / n must stay <= 5% of the price
  return Math.ceil(hostingUsd / (priceUsd * 0.05 - FREELANCE_VARIABLE_USD));
}
