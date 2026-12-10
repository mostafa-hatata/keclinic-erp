/**
 * Blog content model. One file per article in ./posts, both languages in the same file,
 * so an article can never be published in one language and forgotten in the other.
 * Bodies are Markdown (## for sections, ### for sub-sections, - for lists, | tables |).
 * Links inside a body: Arabic pages at "/...", English pages at "/en/...".
 */
export type CategoryKey = "clinic-management" | "whatsapp" | "ad-tracking" | "clinic-marketing";
export type PartnerKey = "kechat" | "kepixel" | "kemarq";

export type PostCopy = {
  title: string;
  /** 140-160 characters: used as meta description and card excerpt. */
  description: string;
  body: string;
  faq?: { q: string; a: string }[];
};

export type Post = {
  slug: string;
  category: CategoryKey;
  /** YYYY-MM-DD */
  date: string;
  updated?: string;
  /** A KeFamily sister product the article is written with: shows a partner box linking to its site. */
  partner?: PartnerKey;
  featured?: boolean;
  ar: PostCopy;
  en: PostCopy;
};
