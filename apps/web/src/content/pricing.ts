/**
 * Proposed monthly prices after full launch. Nobody pays yet: the site shows them crossed out
 * next to "free now". Keep in step with apps/platform/src/lib/pricing.ts.
 */
export const PRICES = {
  EG: { currency: "EGP", fixed: 899, flexCore: 349, modules: { billing: 149, packages: 79, inventory: 149, reports: 99, crm: 199 } as Record<string, number>, aiPerDoctor: 149 },
  SA: { currency: "SAR", fixed: 249, flexCore: 99, modules: { billing: 39, packages: 19, inventory: 39, reports: 29, crm: 49 } as Record<string, number>, aiPerDoctor: 39 },
} as const;
export type Country = keyof typeof PRICES;

export function money(n: number, c: Country, locale: string) {
  return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-US", { style: "currency", currency: PRICES[c].currency, maximumFractionDigits: 0 }).format(n);
}
