import "server-only";
import { cookies } from "next/headers";
import { dictionaries, type Dict, type Locale } from "./dictionaries";

export async function getLocale(): Promise<Locale> {
  const c = (await cookies()).get("lang")?.value;
  return c === "en" ? "en" : "ar";
}

export async function getI18n(): Promise<{ locale: Locale; dir: "rtl" | "ltr"; t: Dict }> {
  const locale = await getLocale();
  return { locale, dir: locale === "ar" ? "rtl" : "ltr", t: dictionaries[locale] };
}
