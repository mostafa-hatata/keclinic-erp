import type { MarketingFeature } from "@/server/plans";

/** The ten marketing add-ons, in menu order. Texts live in dict-marketing.ts, prices in lib/pricing.ts. */
export const MARKETING_TOOLS: { key: MarketingFeature; href: string; kind: "tool" | "analytics" }[] = [
  { key: "mkt_website", href: "/marketing/website", kind: "tool" },
  { key: "mkt_reviews", href: "/marketing/reviews", kind: "tool" },
  { key: "mkt_links", href: "/marketing/links", kind: "tool" },
  { key: "mkt_forms", href: "/marketing/forms", kind: "tool" },
  { key: "mkt_social", href: "/marketing/social", kind: "tool" },
  { key: "mkt_occasions", href: "/marketing/occasions", kind: "tool" },
  { key: "mkt_winback", href: "/marketing/winback", kind: "tool" },
  { key: "mkt_acquisition", href: "/marketing/acquisition", kind: "analytics" },
  { key: "mkt_retention", href: "/marketing/retention", kind: "analytics" },
  { key: "mkt_traffic", href: "/marketing/traffic", kind: "analytics" },
];

/** Fills {name}, {clinic}, {link}... in a message template. */
export function fillTemplate(tpl: string, vars: Record<string, string>) {
  return tpl.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? vars[k]! : m));
}

/** First name for greetings ("Mona Ahmed" -> "Mona"). */
export const firstName = (full: string) => full.trim().split(/\s+/)[0] ?? full;
