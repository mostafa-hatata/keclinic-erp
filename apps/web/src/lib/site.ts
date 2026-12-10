export type Locale = "ar" | "en";

export const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://app.keclinic.online";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://keclinic.online";
/** KeFamily's sales line (the number the KeFamily KeClinic page uses). */
export const WHATSAPP = "201119811153";
export const DEMO_URL = "https://calendly.com/mostafa-hatata/30min";

export const appLinks = {
  signUp: `${APP_URL}/sign-up`,
  signIn: `${APP_URL}/sign-in`,
};

export function waLink(text?: string) {
  return `https://wa.me/${WHATSAPP}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/** Site path for a locale: Arabic lives at the root, English under /en. */
export function href(locale: Locale, path = "/") {
  if (locale === "ar") return path;
  return path === "/" ? "/en" : `/en${path}`;
}

/** The same page in the other language. */
export function altHref(locale: Locale, path = "/") {
  return href(locale === "ar" ? "en" : "ar", path);
}

/** Static pages that exist in both languages (blog pages are added from the blog registry). */
export const PAGES = ["/", "/features", "/specialties", "/specialties/aesthetics", "/specialties/dental", "/pricing", "/egypt", "/saudi", "/contact", "/changelog", "/blog", "/privacy", "/terms"] as const;

/** Social card for a page: pre-rendered PNGs in public/og (see scripts/og-images.ts). */
export function ogImage(locale: Locale, path = "/") {
  const key = path === "/" ? "home" : path.replace(/^\//, "").replace(/\//g, "__");
  return `/og/${locale}/${key}.jpg`;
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
