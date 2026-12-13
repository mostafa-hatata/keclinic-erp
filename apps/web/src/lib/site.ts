export const LOCALES = ["ar", "en", "ru", "de"] as const;
export type Locale = (typeof LOCALES)[number];
/** Each language in its own script, for the language menu. */
export const LOCALE_NAMES: Record<Locale, string> = { ar: "العربية", en: "English", ru: "Русский", de: "Deutsch" };
export const LOCALE_SHORT: Record<Locale, string> = { ar: "AR", en: "EN", ru: "RU", de: "DE" };
/** BCP 47 tag for Intl number and date formatting. */
export const intlTag = (l: string) => (l === "ar" ? "ar-EG" : l === "ru" ? "ru-RU" : l === "de" ? "de-DE" : "en-US");

export const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://app.keclinic.online";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://keclinic.online";
/** KeFamily's sales line (the number the KeFamily KeClinic page uses). */
export const WHATSAPP = "201119811153";
export const DEMO_URL = "https://calendly.com/mostafa-hatata/30min";

export const appLinks = {
  signUp: `${APP_URL}/sign-up`,
  signIn: `${APP_URL}/sign-in`,
  /** The public patient directory, in the page's language */
  directory: (l: string) => `${APP_URL}/${l}/clinics`,
};

export function waLink(text?: string) {
  return `https://wa.me/${WHATSAPP}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/**
 * Russian and German cover the product pages. The blog, changelog and legal pages stay in Arabic
 * and English, so ru/de links to them go to the English page.
 */
export function hasPage(locale: Locale, path: string) {
  if (locale === "ar" || locale === "en") return true;
  return !/^\/(blog|changelog|privacy|terms)(\/|$)/.test(path);
}

/** The blog and changelog are written in Arabic and English; Russian and German readers get English. */
export const blogLocale = (l: Locale): "ar" | "en" => (l === "ar" ? "ar" : "en");

/** Languages a page exists in. */
export const pageLocales = (path: string) => LOCALES.filter((l) => hasPage(l, path));

/** Site path for a locale: Arabic lives at the root, the others under /en, /ru and /de. */
export function href(locale: Locale, path = "/") {
  if (!hasPage(locale, path)) locale = "en";
  if (locale === "ar") return path;
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

/** hreflang map for a page (absolute when `base` is given). */
export function languages(path: string, base = ""): Record<string, string> {
  const out: Record<string, string> = {};
  for (const l of pageLocales(path)) out[l] = `${base}${href(l, path)}`;
  out["x-default"] = `${base}${href("en", path)}`;
  return out;
}

/** Static pages that exist in both languages (blog pages are added from the blog registry). */
export const PAGES = ["/", "/features", "/specialties", "/pricing", "/why-keclinic", "/egypt", "/saudi", "/contact", "/integrations", "/faq", "/changelog", "/blog", "/privacy", "/terms"] as const;

/** Social card for a page: pre-rendered PNGs in public/og (see scripts/og-images.ts). */
export function ogImage(locale: Locale, path = "/") {
  const key = path === "/" ? "home" : path.replace(/^\//, "").replace(/\//g, "__");
  return `/og/${hasPage(locale, path) ? locale : "en"}/${key}.jpg`;
}

/**
 * Monthly plan prices per market. `null` shows "launch price" with a WhatsApp link instead of a number.
 * Set real numbers here once the owner decides pricing.
 */
export const PRICES: Record<"starter" | "pro" | "chain", { eg: number | null; sa: number | null }> = {
  starter: { eg: null, sa: null },
  pro: { eg: null, sa: null },
  chain: { eg: null, sa: null },
};
