/**
 * schema.org structured data (JSON-LD) for the marketing site.
 * Ids are stable URLs so Google can join the graph across pages.
 */
import { PRICES } from "@/content/pricing";
import { href, ogImage, SITE_URL, WHATSAPP, type Locale } from "./site";

const abs = (p: string) => (p.startsWith("http") ? p : `${SITE_URL}${p}`);
export const ORG_ID = `${SITE_URL}/#organization`;
export const SITE_ID = `${SITE_URL}/#website`;
export const APP_ID = `${SITE_URL}/#software`;

type Thing = Record<string, unknown>;

export function organization(): Thing {
  return {
    "@type": "Organization",
    "@id": ORG_ID,
    name: "KeClinic",
    alternateName: "كي كلينك",
    url: SITE_URL,
    logo: { "@type": "ImageObject", url: abs("/logo.png"), width: 512, height: 512 },
    parentOrganization: { "@type": "Organization", name: "KeFamily", url: "https://kefamily.online" },
    sameAs: ["https://kefamily.online"],
    contactPoint: { "@type": "ContactPoint", contactType: "sales", telephone: `+${WHATSAPP}`, availableLanguage: ["Arabic", "English"], areaServed: ["EG", "SA"] },
    areaServed: [{ "@type": "Country", name: "Egypt" }, { "@type": "Country", name: "Saudi Arabia" }],
  };
}

export function website(l: Locale): Thing {
  return {
    "@type": "WebSite",
    "@id": SITE_ID,
    url: SITE_URL,
    name: l === "ar" ? "كي كلينك" : "KeClinic",
    inLanguage: ["ar", "en"],
    publisher: { "@id": ORG_ID },
  };
}

export function softwareApp(l: Locale, description: string): Thing {
  return {
    "@type": "SoftwareApplication",
    "@id": APP_ID,
    name: "KeClinic",
    applicationCategory: "BusinessApplication",
    applicationSubCategory: "Clinic management software",
    operatingSystem: "Web",
    url: abs(href(l, "/")),
    description,
    inLanguage: ["ar", "en"],
    publisher: { "@id": ORG_ID },
    image: abs(ogImage(l, "/")),
    // Lowest clinic plan per market (Flexible core), monthly.
    offers: [
      { "@type": "Offer", price: String(PRICES.EG.flexCore), priceCurrency: "EGP", availability: "https://schema.org/InStock", eligibleRegion: { "@type": "Country", name: "EG" } },
      { "@type": "Offer", price: String(PRICES.SA.flexCore), priceCurrency: "SAR", availability: "https://schema.org/InStock", eligibleRegion: { "@type": "Country", name: "SA" } },
    ],
  };
}

export function faqPage(items: readonly { q: string; a: string }[]): Thing {
  return {
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

export function breadcrumbs(items: { name: string; path: string }[]): Thing {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.name, item: abs(x.path) })),
  };
}

export function article(a: { l: Locale; path: string; title: string; description: string; date: string; updated?: string; section: string; words: number; mentions?: { name: string; url: string }[] }): Thing {
  const url = abs(href(a.l, a.path));
  return {
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    headline: a.title,
    description: a.description,
    url,
    mainEntityOfPage: url,
    image: { "@type": "ImageObject", url: abs(ogImage(a.l, a.path)), width: 1200, height: 630 },
    datePublished: a.date,
    dateModified: a.updated ?? a.date,
    inLanguage: a.l,
    articleSection: a.section,
    wordCount: a.words,
    author: { "@id": ORG_ID },
    publisher: { "@id": ORG_ID },
    isPartOf: { "@id": SITE_ID },
    about: { "@id": APP_ID },
    ...(a.mentions?.length ? { mentions: a.mentions.map((m) => ({ "@type": "Organization", name: m.name, url: m.url })) } : {}),
  };
}

export function blog(l: Locale, name: string, description: string, path = "/blog"): Thing {
  return { "@type": "Blog", "@id": `${abs(href(l, path))}#blog`, name, description, url: abs(href(l, path)), inLanguage: l, publisher: { "@id": ORG_ID } };
}
