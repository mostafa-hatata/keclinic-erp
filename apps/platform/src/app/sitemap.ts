import type { MetadataRoute } from "next";
import { DIRECTORY_SPECIALTIES } from "@/lib/dict-directory";
import { alternates, clinicPath, listPath } from "@/lib/directory/paths";
import { env } from "@/lib/env";
import { LOCALES, type Locale } from "@/lib/locale";
import { directoryCounts } from "@/server/directory";

export const dynamic = "force-dynamic";

/** The public patient directory: its home, every specialty/city page that has clinics, and each listed clinic, in all 4 languages. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env.appUrl.replace(/\/$/, "");
  const counts = await directoryCounts();
  const entry = (build: (l: Locale) => string, lastModified?: Date | null) =>
    LOCALES.map((l) => ({ url: base + build(l), lastModified: lastModified ?? undefined, alternates: { languages: alternates(build, base) } }));
  const out: MetadataRoute.Sitemap = [...entry((l) => listPath(l))];
  for (const s of DIRECTORY_SPECIALTIES) if (counts.specialties.get(s)) out.push(...entry((l) => listPath(l, { specialty: s })));
  for (const [city] of counts.cities) out.push(...entry((l) => listPath(l, { city })));
  for (const [pair] of counts.pairs) {
    const [specialty, city] = pair.split("/");
    out.push(...entry((l) => listPath(l, { specialty, city })));
  }
  for (const c of counts.clinics) out.push(...entry((l) => clinicPath(l, c.slug), c.listedAt));
  return out;
}
