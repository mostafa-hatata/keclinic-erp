import type { Dict } from "@/content/ar";
import type { Locale } from "@/lib/site";
import { PageHero } from "@/components/site/page-hero";
import { Shell } from "@/components/site/shell";
import { ContactBody } from "./contact";

export function ContactPage({ d }: { d: Dict }) {
  return (
    <Shell d={d} path="/contact" crumbs={[{ name: d.contact.eyebrow, path: "/contact" }]}>
      <PageHero eyebrow={d.contact.eyebrow} title={d.contact.title} sub={d.contact.sub} />
      <ContactBody l={d.locale as Locale} />
    </Shell>
  );
}
