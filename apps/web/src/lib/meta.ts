import type { Metadata } from "next";
import type { Dict } from "@/content/ar";
import { href, languages, ogImage, SITE_URL, type Locale } from "./site";

const OG_LOCALE: Record<Locale, string> = { ar: "ar_EG", en: "en_US", ru: "ru_RU", de: "de_DE" };

type Extra = {
  /** "article" for blog posts. */
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  /** Alternates for pages that only exist in one language. Defaults to both. */
  languages?: Partial<Record<Locale | "x-default", string>>;
};

/**
 * Search results show about 60 title characters: a long title drops its " · KeClinic" suffix
 * (the brand still goes out as og:site_name and in the JSON-LD).
 */
export function shortTitle(t: string) {
  if (t.length <= 62) return t;
  for (const suffix of [" · KeClinic", " · كي كلينك"]) if (t.endsWith(suffix)) return t.slice(0, -suffix.length);
  return t;
}

/**
 * Meta descriptions are cut at ~160 characters in results. Keep whole sentences that fit; otherwise
 * cut at the last word and add an ellipsis. Page copy keeps the full text.
 */
export function snippet(s: string, max = 160) {
  if (s.length <= max) return s;
  const head = s.slice(0, max);
  const end = Math.max(head.lastIndexOf(". "), head.lastIndexOf("。"), head.lastIndexOf(".\u00a0"));
  if (end >= 90) return head.slice(0, end + 1);
  const cut = head.slice(0, head.lastIndexOf(" ")).replace(/[\s,،:;·–-]+$/, "");
  return `${cut}…`;
}

/** Title, description, canonical, hreflang, Open Graph (with a 1200×630 image) and Twitter card for one page. */
export function pageMeta(d: Dict, path: string, m?: { title: string; description: string }, x: Extra = {}): Metadata {
  const l = d.locale as Locale;
  const title = shortTitle(m?.title ?? d.meta.title);
  const description = snippet(m?.description ?? d.meta.description);
  const image = { url: ogImage(l, path), width: 1200, height: 630, alt: title };
  return {
    title,
    description,
    alternates: {
      canonical: href(l, path),
      languages: x.languages ?? languages(path),
      types: path.startsWith("/blog") ? { "application/rss+xml": href(l, "/blog/rss.xml") } : undefined,
    },
    openGraph: {
      title,
      description,
      url: href(l, path),
      siteName: "KeClinic",
      locale: OG_LOCALE[l],
      alternateLocale: (Object.keys(OG_LOCALE) as Locale[]).filter((x) => x !== l).map((x) => OG_LOCALE[x]),
      type: x.type ?? "website",
      images: [image],
      ...(x.type === "article" ? { publishedTime: x.publishedTime, modifiedTime: x.modifiedTime ?? x.publishedTime, authors: [`${SITE_URL}${href(l, "/")}`] } : {}),
    },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
    robots: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  };
}

export const baseMeta: Metadata = { metadataBase: new URL(SITE_URL), applicationName: "KeClinic", formatDetection: { telephone: false } };
