import { intlTag } from "@/lib/site";
/**
 * Monthly prices per clinic, shown on the pricing page. Keep in step with apps/platform/src/lib/pricing.ts.
 */
export const PRICES = {
  EG: { currency: "EGP", fixed: 899, flexCore: 299, modules: { billing: 149, packages: 79, inventory: 149, reports: 99, crm: 199 } as Record<string, number>, aiPerDoctor: 149, marketing: { website: 349, reviews: 99, links: 69, forms: 69, social: 99, occasions: 79, winback: 99, acquisition: 79, retention: 79, traffic: 69 }, marketingFrom: 69, marketingBundle: 699, website: 349 },
  SA: { currency: "SAR", fixed: 349, flexCore: 129, modules: { billing: 49, packages: 25, inventory: 49, reports: 35, crm: 69 } as Record<string, number>, aiPerDoctor: 29, marketing: { website: 129, reviews: 35, links: 25, forms: 25, social: 35, occasions: 29, winback: 35, acquisition: 29, retention: 29, traffic: 25 }, marketingFrom: 25, marketingBundle: 249, website: 129 },
} as const;
export type Country = keyof typeof PRICES;
export type MarketingTool = keyof (typeof PRICES)["EG"]["marketing"];
export const MARKETING_TOOLS = ["website", "reviews", "links", "forms", "social", "occasions", "winback", "acquisition", "retention", "traffic"] as const satisfies readonly MarketingTool[];
/** Package discount on marketing add-ons (same as the app): 3+ tools 15% off, 5+ tools 25% off, all ten = bundle. */
export const MARKETING_DISCOUNTS = [
  { min: 3, pct: 15 },
  { min: 5, pct: 25 },
] as const;

export function money(n: number, c: Country, locale: string) {
  return new Intl.NumberFormat(intlTag(locale), { style: "currency", currency: PRICES[c].currency, maximumFractionDigits: 0 }).format(n);
}
