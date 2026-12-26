"use client";
import { intlTag } from "@/lib/locale";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Bell, Boxes, CalendarClock, ChevronsLeft, ChevronsRight, Lock, Menu, MessageCircle, MoreHorizontal, PlayCircle, Plus, Receipt, Search, Sparkles, ChevronsUpDown, X } from "lucide-react";
import { shellDictionaries } from "@/lib/dict-shell";
import { tutorialsDict } from "@/lib/dict-tutorials";
import { PageVideoButton } from "@/components/tutorial-player";
import type { Locale } from "@/lib/dictionaries";
import { cn } from "@/lib/utils";
import { LogoMark } from "@/components/logo";
import { LangToggle } from "@/components/lang-toggle";
import { ThemeSegment } from "@/components/theme-toggle";
import type { Theme } from "@/lib/theme-shared";
import { SignOutButton } from "@/components/sign-out-button";
import { SidebarNav, isActive, type NavGroup } from "@/components/sidebar-nav";
import { CommandPalette, type Command } from "./command-palette";
import { navIcons, type NavIcon } from "./icons";

const alertIcons = { stock: Boxes, expiry: CalendarClock, unpaid: Receipt, cash: Lock } as const;
export type ShellAlert = { icon: keyof typeof alertIcons; text: string; href: string; tone: "red" | "amber" | "zinc" };
export type QuickAction = { label: string; href: string; icon: NavIcon };

function useClickAway(ref: React.RefObject<HTMLElement | null>, on: () => void) {
  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && on();
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [ref, on]);
}

function Popover({ open, children, className }: { open: boolean; children: React.ReactNode; className?: string }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: -6, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -4, scale: 0.98 }}
          transition={{ duration: 0.15 }}
          className={cn("absolute top-full z-50 mt-2 rounded-2xl border border-line bg-white p-1.5 shadow-xl shadow-night/10", className)}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function AppShell({
  locale,
  groups,
  clinicName,
  planLabel,
  trialDaysLeft,
  user,
  alerts,
  quick,
  langLabel,
  signOutLabel,
  account,
  theme,
  themeLabels,
  helpHref,
  dock,
  children,
}: {
  locale: Locale;
  groups: NavGroup[];
  clinicName: string;
  planLabel: string;
  trialDaysLeft: number | null;
  user: { name: string; email: string; image?: string | null };
  alerts: ShellAlert[];
  quick: QuickAction[];
  langLabel: string;
  signOutLabel: string;
  account: AccountMenuProps["account"];
  theme: Theme;
  themeLabels: Record<Theme, string> & { toggle: string };
  helpHref: string;
  /** Something that floats in the bottom end corner on every page (the AI assistant). */
  dock?: React.ReactNode;
  children: React.ReactNode;
}) {
  const s = shellDictionaries[locale];
  const rtl = locale === "ar";
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const newRef = useRef<HTMLDivElement>(null);
  const bellRef = useRef<HTMLDivElement>(null);
  useClickAway(newRef, () => setNewOpen(false));
  useClickAway(bellRef, () => setBellOpen(false));

  useEffect(() => setCollapsed(localStorage.getItem("kc-sidebar") === "1"), []);
  useEffect(() => {
    setDrawer(false);
    setNewOpen(false);
    setBellOpen(false);
  }, [path]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((p) => !p);
      } else if (e.key === "/" && !(e.target as HTMLElement).closest("input,textarea,select,[contenteditable]")) {
        e.preventDefault();
        setPalette(true);
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const toggle = () => {
    setCollapsed((c) => {
      localStorage.setItem("kc-sidebar", c ? "0" : "1");
      return !c;
    });
  };

  const commands: Command[] = [
    ...quick.map((q) => ({ id: `q-${q.href}`, label: q.label, href: q.href, icon: q.icon, group: "action" as const })),
    ...groups.flatMap((g) => g.items.map((i) => ({ id: i.href, label: i.label, href: i.href, icon: i.icon, group: "nav" as const, keywords: g.label }))),
    // pages that live only in the account menu stay searchable
    ...account.links.map((l) => ({ id: l.href, label: l.label, href: l.href, icon: l.icon, group: "nav" as const })),
  ];
  const flat = [...groups.flatMap((g) => g.items), ...account.links];
  const current = flat.filter((i) => isActive(path, i.href)).sort((a, b) => b.href.length - a.href.length)[0];
  const tabs = flat.filter((i) => ["/dashboard", "/appointments", "/patients"].includes(i.href));
  const Collapse = (collapsed ? !rtl : rtl) ? ChevronsRight : ChevronsLeft;

  const sidebar = (mobile: boolean) => (
    <div className="flex h-full flex-col">
      <div className={cn("flex items-center gap-2 px-4 pb-4 pt-5", collapsed && !mobile && "justify-center px-0")}>
        <Link href="/dashboard" className="flex items-center gap-2 text-white" dir="ltr">
          <LogoMark className="size-8" />
          {(!collapsed || mobile) && (
            <span className="text-[1.1rem] tracking-tight">
              <span className="font-light">Ke</span>
              <span className="font-bold">Clinic</span>
            </span>
          )}
        </Link>
        {mobile && (
          <button type="button" onClick={() => setDrawer(false)} aria-label={s.menu} className="ms-auto grid size-9 place-items-center rounded-lg text-white/70 hover:bg-white/10">
            <X className="size-5" />
          </button>
        )}
      </div>

      {(!collapsed || mobile) ? (
        <div className="mx-3 mb-4 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.08] to-white/[0.02] p-3">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-200 to-brand-400 text-sm font-bold text-night">{clinicName.trim().charAt(0)}</span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{clinicName}</p>
              <p className="truncate text-[11px] text-white/50">{planLabel}</p>
            </div>
          </div>
          {trialDaysLeft !== null && (
            <div className="mt-3">
              <div className="flex items-center justify-between text-[11px] text-white/60">
                <span className="inline-flex items-center gap-1"><Sparkles className="size-3 text-brand-300" />{s.trialLeft(new Intl.NumberFormat(intlTag(locale)).format(trialDaysLeft))}</span>
                <Link href="/billing" className="font-medium text-brand-300 hover:text-brand-200">{s.upgrade}</Link>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-brand-300 to-brand-400" style={{ width: `${Math.max(6, (trialDaysLeft / 14) * 100)}%` }} />
              </div>
            </div>
          )}
        </div>
      ) : (
        <span title={clinicName} className="mx-auto mb-4 grid size-9 place-items-center rounded-xl bg-gradient-to-br from-brand-200 to-brand-400 text-sm font-bold text-night">{clinicName.trim().charAt(0)}</span>
      )}

      <div className="scroll-thin flex-1 overflow-y-auto px-3 pb-4">
        <SidebarNav groups={groups} collapsed={collapsed && !mobile} onNavigate={() => setDrawer(false)} />
      </div>

      <div className={cn("space-y-1 border-t border-white/10 p-3", collapsed && !mobile && "px-2")}>
        <Link href="/tutorials" onClick={() => setDrawer(false)} title={tutorialsDict[locale].nav} className={cn("flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-white/60 transition hover:bg-white/[0.06] hover:text-white", path === "/tutorials" && "bg-white/[0.06] text-white", collapsed && !mobile && "justify-center px-0")}>
          <PlayCircle className="size-4 text-brand-300" />
          {(!collapsed || mobile) && tutorialsDict[locale].nav}
        </Link>
        <a href={helpHref} target="_blank" rel="noopener" title={s.help} className={cn("flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-white/60 transition hover:bg-white/[0.06] hover:text-white", collapsed && !mobile && "justify-center px-0")}>
          <MessageCircle className="size-4 text-emerald-400" />
          {(!collapsed || mobile) && s.help}
        </a>
        <AccountMenu user={user} account={account} theme={theme} themeLabels={themeLabels} langLabel={langLabel} locale={locale} signOutLabel={signOutLabel} compact={collapsed && !mobile} />
        {!mobile && (
          <button type="button" onClick={toggle} title={collapsed ? s.expand : s.collapse} className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-white/60 transition hover:bg-white/[0.06] hover:text-white", collapsed && "justify-center px-0")}>
            <Collapse className="size-4" />
            {!collapsed && s.collapse}
          </button>
        )}
      </div>
    </div>
  );

  const tone = { red: "bg-red-50 text-red-700", amber: "bg-amber-50 text-amber-800", zinc: "bg-zinc-100 text-zinc-700" };

  return (
    <div className={cn("min-h-dvh md:grid md:transition-[grid-template-columns] md:duration-300", collapsed ? "md:grid-cols-[76px_1fr]" : "md:grid-cols-[260px_1fr]")}>
      <aside className="no-print hidden bg-night md:sticky md:top-0 md:block md:h-dvh">{sidebar(false)}</aside>

      <AnimatePresence>
        {drawer && (
          <motion.div className="fixed inset-0 z-50 md:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button type="button" aria-label={s.menu} className="absolute inset-0 bg-night/50 backdrop-blur-sm" onClick={() => setDrawer(false)} />
            <motion.aside
              initial={{ x: rtl ? "100%" : "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: rtl ? "100%" : "-100%" }}
              transition={{ type: "spring", bounce: 0, duration: 0.35 }}
              className="absolute inset-y-0 start-0 w-[80%] max-w-xs bg-night"
            >
              {sidebar(true)}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="min-w-0 pb-20 md:pb-0">
        <header className="no-print sticky top-0 z-30 border-b border-line/80 bg-canvas/80 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:px-6 lg:px-8">
            <button type="button" onClick={() => setDrawer(true)} aria-label={s.menu} className="grid size-10 place-items-center rounded-xl hover:bg-black/5 md:hidden">
              <Menu className="size-5" />
            </button>
            <p className="truncate font-semibold md:hidden">{current?.label}</p>

            <button
              type="button"
              onClick={() => setPalette(true)}
              className="group ms-auto hidden h-10 w-full max-w-sm items-center gap-2.5 rounded-xl border border-line bg-white px-3 text-sm text-muted shadow-[0_1px_2px_rgb(0_0_0/0.03)] transition hover:border-brand-200 sm:flex md:ms-0"
            >
              <Search className="size-4" />
              <span className="flex-1 truncate text-start">{s.search}</span>
              <kbd className="kbd" dir="ltr">⌘K</kbd>
            </button>

            <div className="ms-auto flex items-center gap-1.5">
              <PageVideoButton locale={locale} path={path} />
              <button type="button" onClick={() => setPalette(true)} aria-label={s.search} className="grid size-10 place-items-center rounded-xl hover:bg-black/5 sm:hidden">
                <Search className="size-5" />
              </button>

              <div ref={bellRef} className="relative">
                <button type="button" onClick={() => setBellOpen((o) => !o)} aria-label={s.alerts} aria-expanded={bellOpen} className="relative grid size-10 place-items-center rounded-xl hover:bg-black/5">
                  <Bell className="size-5" />
                  {alerts.length > 0 && (
                    <span className="absolute end-1.5 top-1.5 grid min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-canvas">{alerts.length}</span>
                  )}
                </button>
                <Popover open={bellOpen} className="end-0 w-80">
                  <p className="px-3 pb-1 pt-2 text-xs font-semibold text-muted">{s.alerts}</p>
                  {alerts.length === 0 ? (
                    <p className="px-3 py-6 text-center text-sm text-emerald-700">{s.noAlerts}</p>
                  ) : (
                    alerts.map((a, i) => {
                      const Icon = alertIcons[a.icon];
                      return (
                        <Link key={i} href={a.href} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition hover:bg-stone-50">
                          <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", tone[a.tone])}><Icon className="size-4" /></span>
                          <span className="line-clamp-2">{a.text}</span>
                        </Link>
                      );
                    })
                  )}
                </Popover>
              </div>

              {quick.length > 0 && (
                <div ref={newRef} className="relative">
                  <button type="button" onClick={() => setNewOpen((o) => !o)} aria-expanded={newOpen} className="btn-primary h-10 px-3 sm:px-4">
                    <Plus className="size-4" />
                    <span className="hidden sm:inline">{s.new}</span>
                  </button>
                  <Popover open={newOpen} className="end-0 w-56">
                    {quick.map((q) => {
                      const Icon = navIcons[q.icon];
                      return (
                        <Link key={q.href} href={q.href} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition hover:bg-brand-50">
                          <span className="grid size-8 place-items-center rounded-lg bg-brand-100 text-brand-700"><Icon className="size-4" /></span>
                          {q.label}
                        </Link>
                      );
                    })}
                  </Popover>
                </div>
              )}

            </div>
          </div>
        </header>
        {children}
      </div>

      {/* Mobile bottom tab bar */}
      <nav className="no-print fixed inset-x-3 bottom-3 z-40 grid grid-cols-5 items-center rounded-2xl border border-white/10 bg-night/95 px-1 py-1.5 shadow-2xl shadow-night/30 backdrop-blur md:hidden">
        {tabs.slice(0, 2).map((t) => <Tab key={t.href} item={t} on={isActive(path, t.href)} />)}
        <button type="button" onClick={() => setPalette(true)} aria-label={s.new} className="mx-auto grid size-12 -translate-y-3 place-items-center rounded-2xl bg-gradient-to-b from-brand-300 to-brand-400 text-night shadow-lg shadow-brand-400/40">
          <Plus className="size-6" />
        </button>
        {tabs.slice(2, 3).map((t) => <Tab key={t.href} item={t} on={isActive(path, t.href)} />)}
        <button type="button" onClick={() => setDrawer(true)} className="flex flex-col items-center gap-0.5 py-1 text-[10px] font-medium text-white/55">
          <MoreHorizontal className="size-5" />
          {s.more}
        </button>
      </nav>

      {dock && (
        <div className="no-print fixed bottom-[5.75rem] end-4 z-40 md:bottom-5 md:end-6">{dock}</div>
      )}

      <CommandPalette open={palette} onOpenChange={setPalette} commands={commands} labels={s} searchPatientsLabel={s.searchPatients} />
    </div>
  );
}

function Tab({ item, on }: { item: NavGroup["items"][number]; on: boolean }) {
  const Icon = navIcons[item.icon];
  return (
    <Link href={item.href} className={cn("flex flex-col items-center gap-0.5 py-1 text-[10px] font-medium transition", on ? "text-brand-300" : "text-white/55")}>
      <Icon className="size-5" />
      <span className="max-w-full truncate px-1">{item.label}</span>
    </Link>
  );
}

type AccountMenuProps = {
  user: { name: string; email: string; image?: string | null };
  account: { role: string; links: { href: string; label: string; icon: "profile" | "clinic" | "team" | "settings" | "billing" }[]; languageTitle: string; themeTitle: string };
  theme: Theme;
  themeLabels: Record<Theme, string>;
  langLabel: string;
  locale: Locale;
  signOutLabel: string;
  compact: boolean;
};

/** The signed-in person at the foot of the sidebar; opens upward with their account, clinic, language, theme and sign-out. */
function AccountMenu({ user, account, theme, themeLabels, langLabel, locale, signOutLabel, compact }: AccountMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const path = usePathname();
  useClickAway(ref, () => setOpen(false));
  useEffect(() => setOpen(false), [path]);
  const initials = user.name.split(/\s+/).map((p) => p.charAt(0)).slice(0, 2).join("");
  return (
    <div ref={ref} className="relative">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute bottom-full start-0 z-50 mb-2 w-64 rounded-2xl border border-line bg-surface p-1.5 text-ink shadow-2xl shadow-night/30"
          >
            {account.links.map((l) => {
              const Icon = navIcons[l.icon];
              return (
                <Link key={l.href} href={l.href} className={cn("flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition hover:bg-black/5", isActive(path, l.href) && "bg-black/5 font-medium")}>
                  <Icon className="size-4 text-muted" />
                  {l.label}
                </Link>
              );
            })}
            <div className="my-1.5 border-t border-line" />
            <p className="px-3 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-wide text-muted">{account.languageTitle}</p>
            <LangToggle label={langLabel} current={locale} />
            <p className="px-3 pb-1.5 pt-2 text-[11px] font-semibold uppercase tracking-wide text-muted">{account.themeTitle}</p>
            <div className="px-1.5 pb-1">
              <ThemeSegment initial={theme} labels={themeLabels} />
            </div>
            <div className="my-1.5 border-t border-line" />
            <div className="[&_button]:text-red-600 [&_button]:text-sm">
              <SignOutButton label={signOutLabel} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        title={compact ? user.name : undefined}
        className={cn("flex w-full items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] p-2 text-start transition hover:bg-white/[0.08]", compact && "justify-center border-0 bg-transparent p-1")}
      >
        <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-brand-200 to-brand-400 text-xs font-bold text-night">
          {user.image ? <img src={user.image} alt="" className="size-full object-cover" referrerPolicy="no-referrer" /> : initials}
        </span>
        {!compact && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-white">{user.name}</span>
              <span className="block truncate text-[11px] text-white/50">{account.role}</span>
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-white/40" />
          </>
        )}
      </button>
    </div>
  );
}
