import type { Country } from "./pricing";

/**
 * AI WhatsApp secretary (and AI-read follow-ups): a monthly add-on per clinic.
 * Keep in step with apps/web/src/content/pricing.ts.
 *
 * Margin rule (Mostafa, Dec 2026): sell AI at real cost + 90% margin and keep it cheap.
 * A "conversation" is one patient's 24 hours with at least one AI reply. Measured shape: about
 * 4 patient messages, 8 Claude Haiku 5.5 calls of ~3.5K input / ~300 output tokens
 * = 28K in ($0.0028) + 2.4K out ($0.0012) ≈ $0.004 a conversation (0.2 EGP at 50 EGP/USD, 0.015 SAR).
 * Price per conversation = 10x cost, so cost is 10% of revenue:
 *   EG: 199 EGP includes 90 conversations (cost ≈ 18 EGP), extra ones 2 EGP.
 *   SA: 49 SAR includes 300 conversations (cost ≈ 4.5 SAR), extra ones 0.15 SAR.
 * Guards: at most MAX_REPLIES_PER_CONVERSATION AI replies in one conversation, and the clinic's
 * own monthly cap (secretary_settings.monthly_cap). Spend is tracked in micro-USD per month.
 */
export const SECRETARY_PRICES: Record<Country, { monthly: number; included: number; extra: number; currency: string }> = {
  EG: { monthly: 199, included: 90, extra: 2, currency: "EGP" },
  SA: { monthly: 49, included: 300, extra: 0.15, currency: "SAR" },
};

/** Expected AI cost of one conversation in USD, used for the margin check below and the admin view. */
export const SECRETARY_COST_PER_CONVERSATION_USD = 0.004;

export const MAX_REPLIES_PER_CONVERSATION = 15;

/** What the add-on costs this month for `conversations` AI conversations. */
export function secretaryBill(country: Country, conversations: number) {
  const p = SECRETARY_PRICES[country];
  const extra = Math.max(0, conversations - p.included);
  const extraCost = Math.round(extra * p.extra * 100) / 100;
  return { base: p.monthly, included: p.included, extraConversations: extra, extraCost, total: Math.round((p.monthly + extraCost) * 100) / 100 };
}

/** Share of revenue that goes to AI cost (0.1 = the 90% margin target). */
export function secretaryCostShare(country: Country, conversations: number, spendUsd: number, usdRate: number) {
  const bill = secretaryBill(country, conversations).total;
  return bill > 0 ? (spendUsd * usdRate) / bill : 0;
}

/** Local currency units per USD, for the margin check only (rough, Dec 2026). */
export const USD_RATE: Record<Country, number> = { EG: 50, SA: 3.75 };
