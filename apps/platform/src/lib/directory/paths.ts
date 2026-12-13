import { LOCALES, type Locale } from "@/lib/locale";

/** Directory URLs. Every page has one URL per language, so search engines index each language. */
export function listPath(l: Locale, f: { specialty?: string; city?: string } = {}) {
  if (f.city) return `/${l}/clinics/${f.specialty ?? "all"}/${f.city}`;
  if (f.specialty) return `/${l}/clinics/${f.specialty}`;
  return `/${l}/clinics`;
}

export const clinicPath = (l: Locale, slug: string) => `/${l}/clinic/${slug}`;

/** The same page in every language, for hreflang and the language switch. */
export function alternates(build: (l: Locale) => string, base: string) {
  const languages: Record<string, string> = {};
  for (const l of LOCALES) languages[l] = base + build(l);
  languages["x-default"] = base + build("ar");
  return languages;
}

/** Paths under /ar|en|ru|de that the directory serves (the proxy makes them public and sets the page language). */
export const DIRECTORY_PATH = /^\/(ar|en|ru|de)\/(clinics|clinic)(\/|$)/;
