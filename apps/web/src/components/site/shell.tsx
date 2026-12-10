import type { Dict } from "@/content/ar";
import { breadcrumbs } from "@/lib/schema";
import { href, type Locale } from "@/lib/site";
import { JsonLd } from "@/components/seo/json-ld";
import { Header } from "./header";
import { Footer } from "./footer";
import { WhatsAppFab } from "./whatsapp-fab";

type Crumb = { name: string; path: string };

/**
 * Page chrome. `dark` = the page opens on a dark hero, so the header starts light-on-dark.
 * `crumbs` (after Home) become BreadcrumbList structured data; `ld` adds more JSON-LD nodes.
 */
export function Shell({ d, path, dark = true, crumbs, ld = [], children }: { d: Dict; path: string; dark?: boolean; crumbs?: Crumb[]; ld?: Record<string, unknown>[]; children: React.ReactNode }) {
  const l = d.locale as Locale;
  const nodes = [...ld];
  if (crumbs?.length) nodes.push(breadcrumbs([{ name: d.blog.home, path: href(l, "/") }, ...crumbs.map((c) => ({ name: c.name, path: href(l, c.path) }))]));
  return (
    <>
      {nodes.length > 0 && <JsonLd data={nodes} />}
      <Header l={l} path={path} dark={dark} />
      <main className="overflow-x-clip">{children}</main>
      <Footer d={d} />
      <WhatsAppFab label={d.common.whatsapp} text={d.common.waHello} />
    </>
  );
}
