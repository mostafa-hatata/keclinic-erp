"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  BarChart3,
  Building2,
  ExternalLink,
  Globe,
  Languages,
  LayoutDashboard,
  Megaphone,
  Menu,
  ServerCog,
  ShieldCheck,
  ToggleRight,
  Users,
  WalletCards,
  X,
} from "lucide-react";
import { LogoMark } from "@/components/logo";
import { SignOutButton } from "@/components/sign-out-button";
import { adminSetLocale } from "@/server/actions/admin";
import { cn } from "@/lib/utils";

const icons = {
  overview: LayoutDashboard,
  clinics: Building2,
  users: Users,
  revenue: WalletCards,
  usage: BarChart3,
  features: ToggleRight,
  announcements: Megaphone,
  activity: Activity,
  system: ServerCog,
  team: ShieldCheck,
} as const;
export type AdminIcon = keyof typeof icons;
export type AdminNavGroup = { label: string; items: { href: string; label: string; icon: AdminIcon; badge?: number }[] };

/** "/" on admin.keclinic.online is the overview, served from /admin. */
const norm = (p: string) => (p === "/" ? "/admin" : p);

export function AdminShell({
  groups,
  user,
  labels,
  locale,
  locales,
  appUrl,
  siteUrl,
  children,
}: {
  groups: AdminNavGroup[];
  user: { name: string; email: string; image?: string | null };
  labels: { title: string; sub: string; signOut: string; language: string; openApp: string; openSite: string; menu: string };
  locale: string;
  locales: { code: string; name: string }[];
  appUrl: string;
  siteUrl: string;
  children: React.ReactNode;
}) {
  const path = norm(usePathname());
  const [drawer, setDrawer] = useState(false);
  useEffect(() => setDrawer(false), [path]);
  const all = groups.flatMap((g) => g.items);
  const best = all
    .map((i) => i.href)
    .filter((h) => path === h || path.startsWith(h + "/"))
    .sort((a, b) => b.length - a.length)[0];
  const current = all.find((i) => i.href === best);
  const rtl = locale === "ar";

  const sidebar = (mobile: boolean) => (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 px-4 pb-5 pt-5">
        <Link href="/admin" className="flex items-center gap-2 text-white" dir="ltr">
          <LogoMark className="size-8" />
          <span className="text-[1.1rem] tracking-tight">
            <span className="font-light">Ke</span>
            <span className="font-bold">Clinic</span>
          </span>
        </Link>
        <span className="rounded-md bg-brand-300/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-300">{labels.title}</span>
        {mobile && (
          <button type="button" onClick={() => setDrawer(false)} aria-label={labels.menu} className="ms-auto grid size-9 place-items-center rounded-lg text-white/70 hover:bg-white/10">
            <X className="size-5" />
          </button>
        )}
      </div>

      <nav className="scroll-thin flex flex-1 flex-col gap-5 overflow-y-auto px-3 pb-4">
        {groups.map((g) => (
          <div key={g.label} className="flex flex-col gap-0.5">
            <p className="px-3 pb-1 text-[10.5px] font-semibold uppercase tracking-wider text-white/35">{g.label}</p>
            {g.items.map((i) => {
              const Icon = icons[i.icon];
              const on = i.href === best;
              return (
                <Link
                  key={i.href}
                  href={i.href}
                  aria-current={on ? "page" : undefined}
                  className={cn("relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors", on ? "text-white" : "text-white/60 hover:bg-white/[0.06] hover:text-white")}
                >
                  {on && (
                    <motion.span layoutId={mobile ? "admin-nav-m" : "admin-nav"} className="absolute inset-0 rounded-xl bg-white/[0.09] ring-1 ring-white/10" transition={{ type: "spring", bounce: 0.18, duration: 0.45 }}>
                      <span className="absolute inset-y-2 start-0 w-[3px] rounded-full bg-gradient-to-b from-brand-200 to-brand-400" />
                    </motion.span>
                  )}
                  <Icon className={cn("relative size-[18px] shrink-0", on && "text-brand-300")} aria-hidden />
                  <span className="relative truncate">{i.label}</span>
                  {!!i.badge && <span className="relative ms-auto rounded-full bg-red-500/90 px-1.5 text-[10.5px] font-semibold tabular-nums text-white">{i.badge}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="space-y-1 border-t border-white/10 p-3">
        <a href={appUrl} target="_blank" rel="noopener" className="flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-white/60 transition hover:bg-white/[0.06] hover:text-white">
          <ExternalLink className="size-4 text-brand-300" />
          {labels.openApp}
        </a>
        <a href={siteUrl} target="_blank" rel="noopener" className="flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-white/60 transition hover:bg-white/[0.06] hover:text-white">
          <Globe className="size-4 text-emerald-400" />
          {labels.openSite}
        </a>
        <div className="rounded-xl border border-white/10 bg-white/[0.04] p-2">
          <p className="flex items-center gap-1.5 px-1 pb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-white/40">
            <Languages className="size-3.5" />
            {labels.language}
          </p>
          <div className="grid grid-cols-2 gap-1">
            {locales.map((l) => (
              <form key={l.code} action={adminSetLocale}>
                <input type="hidden" name="locale" value={l.code} />
                <button
                  aria-pressed={l.code === locale}
                  className={cn("w-full rounded-lg px-2 py-1.5 text-xs font-medium transition", l.code === locale ? "bg-brand-300 text-night" : "text-white/70 hover:bg-white/10")}
                >
                  {l.name}
                </button>
              </form>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2.5 px-1 pt-2">
          <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-brand-200 to-brand-400 text-xs font-bold text-night">
            {user.image ? <img src={user.image} alt="" className="size-full object-cover" referrerPolicy="no-referrer" /> : user.name.trim().charAt(0)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-white">{user.name}</span>
            <span className="block truncate text-[11px] text-white/50">{user.email}</span>
          </span>
        </div>
        <div className="[&_button]:text-white/60 [&_button:hover]:text-white">
          <SignOutButton label={labels.signOut} />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[264px_1fr]">
      <aside className="hidden bg-night md:sticky md:top-0 md:block md:h-dvh">{sidebar(false)}</aside>
      <AnimatePresence>
        {drawer && (
          <motion.div className="fixed inset-0 z-50 md:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button type="button" aria-label={labels.menu} className="absolute inset-0 bg-night/50 backdrop-blur-sm" onClick={() => setDrawer(false)} />
            <motion.aside
              initial={{ x: rtl ? "100%" : "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: rtl ? "100%" : "-100%" }}
              transition={{ type: "spring", bounce: 0, duration: 0.35 }}
              className="absolute inset-y-0 start-0 w-[82%] max-w-xs bg-night"
            >
              {sidebar(true)}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line/80 bg-canvas/80 px-4 backdrop-blur-xl md:hidden">
          <button type="button" onClick={() => setDrawer(true)} aria-label={labels.menu} className="grid size-10 place-items-center rounded-xl hover:bg-black/5">
            <Menu className="size-5" />
          </button>
          <p className="truncate font-semibold">{current?.label ?? labels.title}</p>
        </header>
        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
