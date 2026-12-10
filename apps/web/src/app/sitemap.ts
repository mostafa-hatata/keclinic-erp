import type { MetadataRoute } from "next";
import { href, PAGES, SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.flatMap((p) =>
    (["ar", "en"] as const).map((l) => ({
      url: `${SITE_URL}${href(l, p)}`,
      changeFrequency: "weekly" as const,
      priority: p === "/" ? (l === "ar" ? 1 : 0.9) : 0.7,
      alternates: { languages: { ar: `${SITE_URL}${href("ar", p)}`, en: `${SITE_URL}${href("en", p)}` } },
    })),
  );
}
