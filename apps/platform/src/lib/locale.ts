/**
 * The app's languages. Arabic and English are complete; Russian and German are layered on top of
 * English with `withFallback`, so a key someone adds to `en` later shows in English until it is
 * translated instead of breaking the build.
 */
export const LOCALES = ["ar", "en", "ru", "de"] as const;
export type Locale = (typeof LOCALES)[number];

/** Each language in its own script, for pickers. */
export const LOCALE_NAMES: Record<Locale, string> = { ar: "العربية", en: "English", ru: "Русский", de: "Deutsch" };
export const LOCALE_SHORT: Record<Locale, string> = { ar: "عربي", en: "EN", ru: "RU", de: "DE" };

export function isLocale(x: unknown): x is Locale {
  return typeof x === "string" && (LOCALES as readonly string[]).includes(x);
}

export function toLocale(x: unknown, fallback: Locale = "ar"): Locale {
  return isLocale(x) ? x : fallback;
}

export const isRtl = (l: Locale) => l === "ar";

/** The BCP 47 tag for Intl date and number formatting. */
export function intlTag(l: string): string {
  return l === "ar" ? "ar-EG" : l === "ru" ? "ru-RU" : l === "de" ? "de-DE" : "en-GB";
}

/** Arabic text for Arabic, English text for every Latin/Cyrillic UI that has no own translation. */
export function arEn<T>(l: Locale, ar: T, en: T): T {
  return l === "ar" ? ar : en;
}

/** One value per language; ru and de fall back to en when left out. */
export function pick<T>(l: Locale, v: { ar: T; en: T; ru?: T; de?: T }): T {
  return (l === "ru" ? v.ru : l === "de" ? v.de : undefined) ?? (l === "ar" ? v.ar : v.en);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Fn = (...args: any[]) => any;
export type DeepPartial<T> = T extends Fn ? T : T extends readonly unknown[] ? T : T extends object ? { [K in keyof T]?: DeepPartial<T[K]> } : T;

function isPlain(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}

/** `base` with every key in `over` replaced; nested objects are merged, arrays and functions are replaced whole. */
export function withFallback<T>(base: T, over: DeepPartial<NoInfer<T>>): T {
  if (!isPlain(base) || !isPlain(over)) return (over ?? base) as T;
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(over)) {
    if (v === undefined) continue;
    const b = (base as Record<string, unknown>)[k];
    out[k] = isPlain(b) && isPlain(v) ? withFallback(b, v as never) : v;
  }
  return out as T;
}
