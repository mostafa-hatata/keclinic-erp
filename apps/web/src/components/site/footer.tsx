import Link from "next/link";
import type { Dict } from "@/content/ar";
import { appLinks, DEMO_URL, hasPage, href, waLink, type Locale, blogLocale } from "@/lib/site";
import { categories, categoryKeys } from "@/content/blog";
import { featureCopy, type FeatureId } from "@/content/features";
import { specialties } from "@/content/specialties";
import { why } from "@/content/why";
import { Logo } from "./logo";

/** Link to the patient directory (for patients who land on the site). */
const FIND_CLINIC = { ar: "دوّر على عيادة واحجز", en: "Find a clinic and book", ru: "Найти клинику и записаться", de: "Klinik finden und buchen" } as const;

export function Footer({ d }: { d: Dict }) {
  const l = d.locale as Locale;
  const bl = blogLocale(l);
  const feats = featureCopy(l);
  const pick = (id: FeatureId) => {
    const f = feats.find((x) => x.id === id)!;
    return { href: href(l, `/features/${id}`), label: f.eyebrow };
  };
  const cols = [
    {
      title: d.footer.product,
      links: [
        { href: href(l, "/features"), label: d.menu.allFeatures },
        pick("calendar"),
        pick("billing"),
        pick("medical"),
        pick("packages"),
        pick("reports"),
        { href: href(l, "/pricing"), label: d.nav.pricing },
        { href: href(l, "/why-keclinic"), label: why[l].eyebrow },
      ],
    },
    {
      title: d.menu.solutions,
      links: [
        ...(["dental", "pediatrics", "obgyn", "dermatology", "physiotherapy", "polyclinic"] as const).map((k) => ({ href: href(l, `/specialties/${k}`), label: specialties[k][l].name })),
        { href: href(l, "/specialties"), label: d.nav.allSpecialties },
        { href: href(l, "/features/freelance"), label: d.menu.freelance },
        { href: href(l, "/egypt"), label: d.nav.egypt },
        { href: href(l, "/saudi"), label: d.nav.saudi },
      ],
    },
    {
      title: d.menu.resources,
      links: [
        { href: href(l, "/blog"), label: d.nav.blog },
        ...(hasPage(l, "/blog") ? categoryKeys : []).map((k) => ({ href: href(l, `/blog/category/${k}`), label: categories[k][bl].name })),
        { href: href(l, "/changelog"), label: d.nav.changelog },
        { href: href(l, "/integrations"), label: d.menu.integrations },
        { href: href(l, "/faq"), label: d.menu.faq },
      ],
    },
    {
      title: d.footer.company,
      links: [
        { href: href(l, "/contact"), label: d.nav.contact },
        { href: DEMO_URL, label: d.nav.demo, external: true },
        { href: waLink(d.common.waHello), label: d.common.whatsapp, external: true },
        { href: "https://kefamily.online", label: "KeFamily", external: true },
        { href: "https://kechat.online", label: "KeChat", external: true },
        { href: "https://kepixel.online", label: "KePixel", external: true },
        { href: "https://kemarq.net", label: "KeMarq", external: true },
      ],
    },
    {
      title: d.footer.legal,
      links: [
        { href: href(l, "/privacy"), label: d.footer.privacy },
        { href: href(l, "/terms"), label: d.footer.terms },
        { href: appLinks.signIn, label: d.nav.signIn, external: true },
        { href: appLinks.signUp, label: d.nav.start, external: true },
        { href: appLinks.directory(l), label: FIND_CLINIC[l], external: true },
      ],
    },
  ];
  return (
    <footer className="relative overflow-hidden bg-ink text-white">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-40 mx-auto h-80 max-w-3xl rounded-full bg-brand-500/10 blur-3xl" />
      <div className="container-x relative grid gap-10 py-16 grid-cols-2 md:grid-cols-3 lg:grid-cols-[1.3fr_repeat(5,1fr)]">
        <div className="col-span-2 md:col-span-3 lg:col-span-1">
          <Logo dark />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/55">{d.footer.tagline}</p>
          <a href="https://kefamily.online" target="_blank" rel="noopener" className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/70 hover:bg-white/10">
            <span className="size-1.5 rounded-full bg-brand-400" />
            {d.footer.family}
          </a>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-white/40">{c.title}</p>
            <ul className="space-y-2 text-sm">
              {c.links.map((x) => (
                <li key={x.href + x.label}>
                  {"external" in x && x.external ? (
                    <a href={x.href} target="_blank" rel="noopener" className="text-white/70 transition hover:text-white">{x.label}</a>
                  ) : (
                    <Link href={x.href} className="text-white/70 transition hover:text-white">{x.label}</Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-wrap items-center justify-between gap-3 py-6 text-xs text-white/40">
          <p>{d.footer.rights}</p>
          <p dir="ltr">keclinic.online</p>
        </div>
      </div>
    </footer>
  );
}
