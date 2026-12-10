"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Globe, Menu, Smile, Sparkles, X } from "lucide-react";
import type { Dict } from "@/content/ar";
import { getDict } from "@/content";
import { altHref, appLinks, href, type Locale } from "@/lib/site";
import { cn } from "@/lib/cn";
import { Logo } from "./logo";

const specIcons = { aesthetics: Sparkles, dental: Smile } as const;

export function Header({ l, path, dark = false }: { l: Locale; path: string; dark?: boolean }) {
  const d = getDict(l);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [spec, setSpec] = useState(false);
  const current = usePathname();
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => setOpen(false), [current]);

  const solid = scrolled || open;
  const onDark = dark && !solid;
  const links = [
    { href: href(l, "/features"), label: d.nav.features },
    { href: href(l, "/pricing"), label: d.nav.pricing },
    { href: href(l, "/blog"), label: d.nav.blog },
    { href: href(l, "/egypt"), label: d.nav.egypt },
    { href: href(l, "/saudi"), label: d.nav.saudi },
    { href: href(l, "/contact"), label: d.nav.contact },
  ];
  const active = (h: string) => current === h || (h !== "/" && h !== "/en" && current.startsWith(h + "/"));

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3">
      <div
        className={cn(
          "mx-auto flex max-w-6xl items-center gap-2 rounded-2xl px-3 py-2 transition-all duration-300 sm:px-4",
          solid ? "border border-black/5 bg-white/85 shadow-lg shadow-black/5 backdrop-blur-xl" : "border border-transparent",
        )}
      >
        <Link href={href(l)} aria-label={d.brand} className="me-2 shrink-0">
          <Logo dark={onDark} />
        </Link>

        <nav className={cn("hidden items-center gap-0.5 text-sm lg:flex", onDark ? "text-white/75" : "text-ink/70")}>
          <Link href={href(l, "/features")} className={cn("rounded-full px-3 py-2 transition hover:text-current", onDark ? "hover:bg-white/10 hover:text-white" : "hover:bg-black/5 hover:text-ink", active(href(l, "/features")) && (onDark ? "text-white" : "text-ink"))}>
            {d.nav.features}
          </Link>
          <div className="relative" onMouseEnter={() => setSpec(true)} onMouseLeave={() => setSpec(false)}>
            <button
              type="button"
              aria-expanded={spec}
              onClick={() => setSpec((s) => !s)}
              className={cn("inline-flex items-center gap-1 rounded-full px-3 py-2 transition", onDark ? "hover:bg-white/10 hover:text-white" : "hover:bg-black/5 hover:text-ink")}
            >
              {d.nav.specialties}
              <ChevronDown className={cn("size-3.5 transition", spec && "rotate-180")} />
            </button>
            <AnimatePresence>
              {spec && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.18 }}
                  className="absolute start-0 top-full w-80 pt-2"
                >
                  <div className="rounded-2xl border border-black/5 bg-white p-2 text-ink shadow-2xl shadow-black/10">
                    {d.nav.specialtiesMenu.map((s) => {
                      const Icon = specIcons[s.slug as keyof typeof specIcons];
                      return (
                        <Link key={s.slug} href={href(l, `/specialties/${s.slug}`)} className="flex items-start gap-3 rounded-xl p-3 transition hover:bg-brand-50">
                          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-100 text-brand-700"><Icon className="size-4.5" /></span>
                          <span>
                            <span className="block text-sm font-semibold">{s.title}</span>
                            <span className="block text-xs text-muted">{s.body}</span>
                          </span>
                        </Link>
                      );
                    })}
                    <Link href={href(l, "/specialties")} className="mt-1 block rounded-xl bg-stone-50 px-3 py-2.5 text-center text-xs font-semibold text-brand-800 transition hover:bg-brand-50">
                      {d.nav.allSpecialties}
                    </Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          {links.slice(1).map((x) => (
            <Link key={x.href} href={x.href} className={cn("rounded-full px-3 py-2 transition", onDark ? "hover:bg-white/10 hover:text-white" : "hover:bg-black/5 hover:text-ink", active(x.href) && (onDark ? "text-white" : "font-medium text-ink"))}>
              {x.label}
            </Link>
          ))}
        </nav>

        <div className="ms-auto flex items-center gap-1.5">
          <Link
            href={altHref(l, path)}
            hrefLang={l === "ar" ? "en" : "ar"}
            className={cn("hidden items-center gap-1.5 rounded-full px-3 py-2 text-sm transition sm:inline-flex", onDark ? "text-white/75 hover:bg-white/10" : "text-ink/70 hover:bg-black/5")}
          >
            <Globe className="size-4" />
            {d.nav.lang}
          </Link>
          <a href={appLinks.signIn} className={cn("hidden rounded-full px-3 py-2 text-sm font-medium transition sm:inline-flex", onDark ? "text-white hover:bg-white/10" : "text-ink hover:bg-black/5")}>
            {d.nav.signIn}
          </a>
          <a href={appLinks.signUp} className="btn-brand min-h-10 px-4">
            {d.nav.start}
          </a>
          <button
            type="button"
            aria-label={open ? d.nav.close : d.nav.menu}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className={cn("grid size-10 place-items-center rounded-full lg:hidden", onDark ? "text-white hover:bg-white/10" : "hover:bg-black/5")}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mx-auto mt-2 max-w-6xl rounded-2xl border border-black/5 bg-white p-3 shadow-2xl shadow-black/10 lg:hidden"
          >
            {[{ href: href(l, "/features"), label: d.nav.features }, { href: href(l, "/specialties"), label: d.nav.specialties }, ...links.slice(1)].map((x) => (
              <Link key={x.href} href={x.href} className="block rounded-xl px-4 py-3 text-sm font-medium hover:bg-stone-50">
                {x.label}
              </Link>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-line pt-3">
              <Link href={altHref(l, path)} className="btn-outline"><Globe className="size-4" />{d.nav.lang}</Link>
              <a href={appLinks.signIn} className="btn-outline">{d.nav.signIn}</a>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
