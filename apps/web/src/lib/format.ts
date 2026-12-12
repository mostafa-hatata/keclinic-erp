import { intlTag, type Locale } from "./site";

/** 10 December 2026 / ١٠ ديسمبر ٢٠٢٦, fixed to UTC so the server and browser agree. */
export function formatDate(iso: string, l: Locale) {
  return new Intl.DateTimeFormat(l === "en" ? "en-GB" : intlTag(l), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
}
