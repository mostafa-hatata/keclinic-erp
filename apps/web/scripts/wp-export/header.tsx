"use client";
/**
 * WordPress export build only: the site header with every menu in the HTML (hidden), so the theme's
 * kc.js can open them without React. Same markup and classes as src/components/site/header.tsx.
 */
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  CircleHelp,
  Globe,
  History,
  Landmark,
  Menu,
  MessageCircle,
  Plug,
  Sparkles,
  Stethoscope,
  Sun,
  X,
} from "lucide-react";
import { getDict } from "@/content";
import { featureCopy } from "@/content/features";
import { featureGroups, featurePages } from "@/content/feature-pages";
import { LOCALES, LOCALE_NAMES, appLinks, href, type Locale } from "@/lib/site";
import { cn } from "@/lib/cn";
import { featureIcons } from "@/components/site/feature-icons";
import { specialties, specialtyList } from "@/content/specialties";
import { why } from "@/content/why";
import { Logo } from "@/components/site/logo";
import { specialtyIcons } from "@/components/site/specialty-icons";

type Item = { href: string; label: string; body?: string; icon: typeof Sun; badge?: string };
type MenuKey = "features" | "solutions" | "resources";

export function Header({ l }: { l: Locale; path?: string; dark?: boolean }) {
  const d = getDict(l);
  const m = d.menu;
  const onDark = false;
  const active = (_h: string) => false;

  const feats = featureCopy(l);
  const groups = featureGroups.map((g) => ({
    key: g.key,
    name: g[l].name,
    items: feats
      .filter((f) => featurePages[f.id].group === g.key)
      .map<Item>((f) => ({ href: href(l, `/features/${f.id}`), label: f.eyebrow, icon: featureIcons[f.id], badge: f.isNew ? d.common.new : undefined })),
  }));

  const solutions: { title: string; items: Item[]; wide?: boolean }[] = [
    {
      title: m.bySpecialty,
      wide: true,
      items: [
        ...specialtyList.filter((s) => s.slug !== "polyclinic").map<Item>((s) => ({ href: href(l, `/specialties/${s.slug}`), label: s[l].name, icon: specialtyIcons[s.slug] })),
        { href: href(l, "/specialties"), label: d.nav.allSpecialties, icon: Stethoscope },
      ],
    },
    {
      title: m.byWho,
      items: [
        { href: href(l, "/specialties/polyclinic"), label: specialties.polyclinic[l].name, body: specialties.polyclinic[l].short, icon: specialtyIcons.polyclinic },
        { href: href(l, "/features/freelance"), label: m.freelance, body: m.freelanceBody, icon: featureIcons.freelance },
      ],
    },
    {
      title: m.byMarket,
      items: [
        { href: href(l, "/egypt"), label: d.nav.egypt, body: m.eg, icon: Sun },
        { href: href(l, "/saudi"), label: d.nav.saudi, body: m.sa, icon: Landmark },
      ],
    },
  ];

  const resources: Item[] = [
    { href: href(l, "/why-keclinic"), label: why[l].eyebrow, body: m.whyBody, icon: Sparkles },
    { href: href(l, "/blog"), label: d.nav.blog, body: m.blogBody, icon: BookOpen },
    { href: href(l, "/changelog"), label: d.nav.changelog, body: m.changelogBody, icon: History },
    { href: href(l, "/integrations"), label: m.integrations, body: m.integrationsBody, icon: Plug },
    { href: href(l, "/faq"), label: m.faq, body: m.faqBody, icon: CircleHelp },
    { href: href(l, "/contact"), label: d.nav.contact, body: m.contactBody, icon: MessageCircle },
  ];

  const topLink = cn("rounded-full px-3 py-2 transition", onDark ? "hover:bg-white/10 hover:text-white" : "hover:bg-black/5 hover:text-ink");
  const trigger = (k: MenuKey, label: string, base: string) => (
    <button
      type="button"
      aria-expanded={false}
      aria-haspopup="true"
      data-kc-trigger={k}
      data-kc-base={base}
      className={cn("inline-flex items-center gap-1", topLink, active(href(l, base)) && "text-ink")}
    >
      {label}
      <ChevronDown className="size-3.5 transition" />
    </button>
  );

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3">
      <div data-kc-bar className="relative mx-auto flex max-w-6xl items-center gap-2 rounded-2xl border border-transparent px-3 py-2 transition-all duration-300 sm:px-4">
        <Link href={href(l)} aria-label={d.brand} className="me-2 shrink-0">
          <Logo />
        </Link>

        <nav aria-label={d.nav.menu} className={cn("hidden items-center gap-0.5 text-sm lg:flex", onDark ? "text-white/75" : "text-ink/70")}>
          <div data-kc-hover="features">{trigger("features", d.nav.features, "/features")}</div>
          <div data-kc-hover="solutions">{trigger("solutions", m.solutions, "/specialties")}</div>
          <Link data-kc-hover="" data-kc-nav href={href(l, "/pricing")} className={cn(topLink, active(href(l, "/pricing")) && (onDark ? "text-white" : "font-medium text-ink"))}>
            {d.nav.pricing}
          </Link>
          <div data-kc-hover="resources">{trigger("resources", m.resources, "/blog")}</div>
          <Link data-kc-hover="" data-kc-nav href={href(l, "/contact")} className={cn(topLink, active(href(l, "/contact")) && (onDark ? "text-white" : "font-medium text-ink"))}>
            {d.nav.contact}
          </Link>
        </nav>

        <div className="ms-auto flex items-center gap-1.5">
          <div data-kc-lang className="relative hidden sm:block">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={false}
              aria-label={d.nav.lang}
              data-kc-lang-btn
              className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm transition", onDark ? "text-white/75 hover:bg-white/10" : "text-ink/70 hover:bg-black/5")}
            >
              <Globe className="size-4" />
              {LOCALE_NAMES[l]}
              <ChevronDown className="size-3.5 transition" />
            </button>
            <div role="menu" hidden data-kc-lang-menu className="absolute end-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-2xl border border-line bg-white p-1.5 text-ink shadow-xl">
              {LOCALES.map((x) => (
                <a
                  key={x}
                  role="menuitem"
                  href={href(x, `/__ALT_${x}__`)}
                  hrefLang={x}
                  lang={x}
                  aria-current={x === l ? "true" : undefined}
                  className={cn("flex items-center justify-between rounded-xl px-3 py-2 text-sm hover:bg-stone-50", x === l && "bg-brand-50 font-medium text-brand-800")}
                >
                  {LOCALE_NAMES[x]}
                  {x === l && <span className="size-1.5 rounded-full bg-brand-600" />}
                </a>
              ))}
            </div>
          </div>
          <a href={appLinks.signIn} className={cn("hidden rounded-full px-3 py-2 text-sm font-medium transition sm:inline-flex", onDark ? "text-white hover:bg-white/10" : "text-ink hover:bg-black/5")}>
            {d.nav.signIn}
          </a>
          <a href={appLinks.signUp} className="btn-brand min-h-10 px-4">
            {d.nav.start}
          </a>
          <button
            type="button"
            aria-label={d.nav.menu}
            aria-expanded={false}
            data-kc-burger
            data-label-open={d.nav.menu}
            data-label-close={d.nav.close}
            className={cn("grid size-10 place-items-center rounded-full lg:hidden", onDark ? "text-white hover:bg-white/10" : "hover:bg-black/5")}
          >
            <Menu className="size-5" data-kc-icon="menu" />
            <X className="hidden size-5" data-kc-icon="close" />
          </button>
        </div>

        {(["features", "solutions", "resources"] as const).map((menu) => (
            <div key={menu} data-kc-panel={menu} hidden className="kc-panel absolute inset-x-0 top-full hidden pt-2 lg:block">
              <div className="rounded-2xl border border-black/5 bg-white p-3 text-ink shadow-2xl shadow-black/10">
                {menu === "features" && (
                  <>
                    <div className="grid grid-cols-4 gap-2">
                      {groups.map((g) => (
                        <div key={g.key} className="rounded-xl p-2">
                          <p className="px-2 pb-2 text-[11px] font-semibold tracking-wide text-muted uppercase">{g.name}</p>
                          {g.items.map((x) => (
                            <MenuLink key={x.href} x={x} compact />
                          ))}
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-stone-50 px-4 py-3 text-sm">
                      <Link href={href(l, "/features")} className="inline-flex items-center gap-1 font-semibold text-brand-800 hover:underline">
                        {m.allFeatures}
                        <ArrowUpRight className="size-4 rtl:-scale-x-100" />
                      </Link>
                      <Link href={href(l, "/changelog")} className="inline-flex items-center gap-1.5 text-muted hover:text-ink">
                        <History className="size-4" />
                        {m.changelogBody}
                      </Link>
                    </div>
                  </>
                )}
                {menu === "solutions" && (
                  <div className="grid grid-cols-4 gap-2">
                    {solutions.map((s) => (
                      <div key={s.title} className={cn("rounded-xl p-2", s.wide && "col-span-2")}>
                        <p className="px-2 pb-2 text-[11px] font-semibold tracking-wide text-muted uppercase">{s.title}</p>
                        <div className={cn(s.wide && "grid grid-cols-2")}>
                          {s.items.map((x) => (
                            <MenuLink key={x.href} x={x} compact={s.wide} />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {menu === "resources" && (
                  <div className="grid grid-cols-3 gap-1">
                    {resources.map((x) => (
                      <MenuLink key={x.href} x={x} />
                    ))}
                  </div>
                )}
              </div>
            </div>
        ))}
      </div>

      <nav
            aria-label={d.nav.menu}
            data-kc-mobile
            hidden
            className="mx-auto mt-2 max-h-[calc(100dvh-6rem)] max-w-6xl overflow-y-auto rounded-2xl border border-black/5 bg-white p-3 shadow-2xl shadow-black/10 lg:hidden"
          >
            <MobileSection title={d.nav.features} >
              {groups.map((g) => (
                <div key={g.key} className="pb-2">
                  <p className="px-3 pt-2 pb-1 text-[11px] font-semibold text-muted">{g.name}</p>
                  <div className="grid grid-cols-2 gap-0.5">
                    {g.items.map((x) => (
                      <MenuLink key={x.href} x={x} compact />
                    ))}
                  </div>
                </div>
              ))}
              <Link href={href(l, "/features")} className="mb-2 block rounded-xl bg-stone-50 px-3 py-2.5 text-center text-sm font-semibold text-brand-800">
                {m.allFeatures}
              </Link>
            </MobileSection>
            <MobileSection title={m.solutions} >
              {solutions.map((s) => (
                <div key={s.title} className="pb-2">
                  <p className="px-3 pt-2 pb-1 text-[11px] font-semibold text-muted">{s.title}</p>
                  <div className="grid grid-cols-2 gap-0.5">
                    {s.items.map((x) => (
                      <MenuLink key={x.href} x={x} compact />
                    ))}
                  </div>
                </div>
              ))}
            </MobileSection>
            <Link href={href(l, "/pricing")} className="block rounded-xl px-4 py-3 text-sm font-medium hover:bg-stone-50">
              {d.nav.pricing}
            </Link>
            <MobileSection title={m.resources} >
              {resources.map((x) => (
                <MenuLink key={x.href} x={x} />
              ))}
            </MobileSection>
            <Link href={href(l, "/contact")} className="block rounded-xl px-4 py-3 text-sm font-medium hover:bg-stone-50">
              {d.nav.contact}
            </Link>
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-line pt-3">
              <a href={appLinks.signIn} className="btn-outline col-span-2">
                {d.nav.signIn}
              </a>
              <div className="col-span-2 grid grid-cols-4 gap-1.5" aria-label={d.nav.lang}>
                {LOCALES.map((x) => (
                  <a
                    key={x}
                    href={href(x, `/__ALT_${x}__`)}
                    hrefLang={x}
                    lang={x}
                    aria-current={x === l ? "true" : undefined}
                    className={cn("rounded-xl border px-2 py-2 text-center text-xs font-medium", x === l ? "border-brand-600 bg-brand-50 text-brand-800" : "border-line hover:bg-stone-50")}
                  >
                    {LOCALE_NAMES[x]}
                  </a>
                ))}
              </div>
            </div>
          </nav>
    </header>
  );
}

function MenuLink({ x, compact = false }: { x: Item; compact?: boolean }) {
  const Icon = x.icon;
  return (
    <Link href={x.href} className={cn("group flex items-start gap-3 rounded-xl transition hover:bg-brand-50", compact ? "p-2" : "p-3")}>
      <span className={cn("grid shrink-0 place-items-center rounded-lg bg-brand-100 text-brand-700 transition group-hover:bg-brand-600 group-hover:text-white", compact ? "size-7" : "size-9")}>
        <Icon className={compact ? "size-3.5" : "size-4.5"} />
      </span>
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm font-semibold">
          {x.label}
          {x.badge && <span className="rounded-full bg-amber-100 px-1.5 py-px text-[10px] font-semibold text-amber-800">{x.badge}</span>}
        </span>
        {x.body && <span className="block text-xs text-muted">{x.body}</span>}
      </span>
    </Link>
  );
}

function MobileSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <button type="button" aria-expanded={false} data-kc-msec className="flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-medium hover:bg-stone-50">
        {title}
        <ChevronDown className="size-4 transition" />
      </button>
      <div hidden className="px-1 pb-1">{children}</div>
    </div>
  );
}
