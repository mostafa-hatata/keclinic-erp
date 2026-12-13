import Link from "next/link";
import { Languages, Search } from "lucide-react";
import { Logo } from "@/components/logo";
import { ForceLight } from "@/components/marketing/force-light";
import { directoryDict } from "@/lib/dict-directory";
import { LOCALES, LOCALE_NAMES, LOCALE_SHORT, type Locale } from "@/lib/locale";
import { listPath } from "@/lib/directory/paths";
import { cn } from "@/lib/utils";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://keclinic.online";

/** Frame of the public patient directory: logo, language links (same page in each language), footer. */
export function DirectoryShell({ l, path, children, wide = true }: { l: Locale; path: (l: Locale) => string; children: React.ReactNode; wide?: boolean }) {
  const d = directoryDict[l];
  const forClinics = l === "ar" ? `${SITE}/ar/` : `${SITE}/`;
  return (
    <div className="min-h-dvh bg-gradient-to-b from-brand-50/70 via-white to-white text-ink">
      <ForceLight />
      <header className="border-b border-line/70 bg-white/80 backdrop-blur">
        <div className={cn("mx-auto flex flex-wrap items-center justify-between gap-3 px-4 py-3", wide ? "max-w-6xl" : "max-w-3xl")}>
          <Link href={listPath(l)} className="flex items-center gap-2" aria-label={d.nav.find}>
            <Logo />
          </Link>
          <nav className="flex items-center gap-1 text-sm">
            <Link href={listPath(l)} className="hidden items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium hover:bg-brand-50 sm:flex">
              <Search className="size-4" />
              {d.nav.find}
            </Link>
            <div className="flex items-center gap-0.5 rounded-xl px-1 py-1" role="group" aria-label="Language">
              <Languages className="mx-1 size-4 text-muted" aria-hidden />
              {LOCALES.map((x) => (
                <Link
                  key={x}
                  href={path(x)}
                  hrefLang={x}
                  lang={x}
                  title={LOCALE_NAMES[x]}
                  aria-current={x === l ? "true" : undefined}
                  className={cn("rounded-lg px-2 py-1 text-xs font-medium", x === l ? "bg-brand-600 text-white" : "text-muted hover:bg-black/5")}
                >
                  {LOCALE_SHORT[x]}
                </Link>
              ))}
            </div>
          </nav>
        </div>
      </header>
      <main className={cn("mx-auto space-y-8 px-4 py-8 pb-20", wide ? "max-w-6xl" : "max-w-3xl")}>{children}</main>
      <footer className="border-t border-line/70 py-8 text-center text-sm text-muted">
        <p>{d.footer}</p>
        <a href={forClinics} className="mt-2 inline-block font-medium text-brand-700 hover:underline">
          {d.forClinicsCta}
        </a>
      </footer>
    </div>
  );
}

export function Stars({ value, className }: { value: number; className?: string }) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  return (
    <span className={cn("relative inline-block text-base leading-none tracking-tight", className)} aria-hidden dir="ltr">
      <span className="text-zinc-300">★★★★★</span>
      <span className="absolute inset-0 overflow-hidden text-amber-500" style={{ width: `${pct}%` }}>★★★★★</span>
    </span>
  );
}
