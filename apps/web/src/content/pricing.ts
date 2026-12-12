import { intlTag } from "@/lib/site";
/**
 * Monthly prices per clinic, shown on the pricing page. Keep in step with apps/platform/src/lib/pricing.ts.
 */
export const PRICES = {
  EG: { currency: "EGP", fixed: 899, flexCore: 299, modules: { billing: 149, packages: 79, inventory: 149, reports: 99, crm: 199 } as Record<string, number>, aiPerDoctor: 149, marketingFrom: 69, marketingBundle: 699, website: 349 },
  SA: { currency: "SAR", fixed: 349, flexCore: 129, modules: { billing: 49, packages: 25, inventory: 49, reports: 35, crm: 69 } as Record<string, number>, aiPerDoctor: 29, marketingFrom: 25, marketingBundle: 249, website: 129 },
} as const;
export type Country = keyof typeof PRICES;

export function money(n: number, c: Country, locale: string) {
  return new Intl.NumberFormat(intlTag(locale), { style: "currency", currency: PRICES[c].currency, maximumFractionDigits: 0 }).format(n);
}
