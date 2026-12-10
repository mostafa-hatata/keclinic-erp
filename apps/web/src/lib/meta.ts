import type { Metadata } from "next";
import type { Dict } from "@/content/ar";
import { href, SITE_URL, type Locale } from "./site";

export function pageMeta(d: Dict, path: string, m?: { title: string; description: string }): Metadata {
  const l = d.locale as Locale;
  const title = m?.title ?? d.meta.title;
  const description = m?.description ?? d.meta.description;
  return {
    title,
    description,
    alternates: { canonical: href(l, path), languages: { ar: href("ar", path), en: href("en", path), "x-default": href("ar", path) } },
    openGraph: { title, description, url: href(l, path), siteName: "KeClinic", locale: l === "ar" ? "ar_EG" : "en_US", type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export const baseMeta: Metadata = { metadataBase: new URL(SITE_URL) };
