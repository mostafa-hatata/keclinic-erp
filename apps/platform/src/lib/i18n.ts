import "server-only";
import { cookies } from "next/headers";
import { isRtl, toLocale } from "./locale";
import { dictionaries, type Dict, type Locale } from "./dictionaries";
import { modDictionaries, type ModDict } from "./dict-modules";
import { frontDictionaries, type FrontDict } from "./dict-front";

export async function getLocale(): Promise<Locale> {
  return toLocale((await cookies()).get("lang")?.value);
}

export async function getI18n(): Promise<{ locale: Locale; dir: "rtl" | "ltr"; t: Dict; m: ModDict; f: FrontDict }> {
  const locale = await getLocale();
  return { locale, dir: isRtl(locale) ? "rtl" : "ltr", t: dictionaries[locale], m: modDictionaries[locale], f: frontDictionaries[locale] };
}
