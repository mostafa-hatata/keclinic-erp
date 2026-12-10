import type { MetadataRoute } from "next";
import { categoryKeys, posts, postsIn } from "@/content/blog";
import { changelog } from "@/content/changelog";
import { features, type FeatureId } from "@/content/features";
import { specialtySlugs } from "@/content/specialties";
import { href, ogImage, PAGES, SITE_URL } from "@/lib/site";

type Entry = { path: string; priority: number; lastModified?: string; changeFrequency: "daily" | "weekly" | "monthly" | "yearly"; image?: boolean };

/** Last changelog date that mentions a feature, so its page gets a real lastmod. */
const latestFeature = (id: FeatureId) => changelog.find((c) => c.features.includes(id))?.date;

/** Every page in both languages, each with its hreflang pair. */
export default function sitemap(): MetadataRoute.Sitemap {
  const latestPost = posts[0]?.updated ?? posts[0]?.date;
  const latestChange = changelog[0]?.date;
  const entries: Entry[] = [
    ...PAGES.map((p) => ({
      path: p,
      priority: p === "/" ? 1 : p === "/privacy" || p === "/terms" ? 0.3 : 0.8,
      changeFrequency: (p === "/blog" || p === "/changelog" ? "weekly" : "monthly") as Entry["changeFrequency"],
      lastModified: p === "/blog" ? latestPost : p === "/changelog" || p === "/features" || p === "/" ? latestChange : undefined,
    })),
    ...features.map((f) => ({ path: `/features/${f.id}`, priority: 0.8, changeFrequency: "monthly" as const, lastModified: latestFeature(f.id), image: true })),
    ...specialtySlugs.map((s) => ({ path: `/specialties/${s}`, priority: 0.8, changeFrequency: "monthly" as const, image: true })),
    ...categoryKeys.map((c) => ({ path: `/blog/category/${c}`, priority: 0.6, changeFrequency: "weekly" as const, lastModified: postsIn(c)[0]?.date })),
    ...posts.map((p) => ({ path: `/blog/${p.slug}`, priority: 0.7, changeFrequency: "monthly" as const, lastModified: p.updated ?? p.date, image: true })),
  ];
  return entries.flatMap((e) =>
    (["ar", "en"] as const).map((l) => ({
      url: `${SITE_URL}${href(l, e.path)}`,
      lastModified: e.lastModified,
      changeFrequency: e.changeFrequency,
      priority: l === "ar" ? e.priority : Math.round(e.priority * 90) / 100,
      alternates: { languages: { ar: `${SITE_URL}${href("ar", e.path)}`, en: `${SITE_URL}${href("en", e.path)}`, "x-default": `${SITE_URL}${href("ar", e.path)}` } },
      ...(e.image ? { images: [`${SITE_URL}${ogImage(l, e.path)}`] } : {}),
    })),
  );
}
