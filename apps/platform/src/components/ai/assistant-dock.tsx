"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Lightbulb, Maximize2, Sparkles, Tag, X } from "lucide-react";
import { aiDict } from "@/lib/dict-ai";
import type { Locale } from "@/lib/locale";
import { cn } from "@/lib/utils";
import { assistantTips, type Tip } from "@/server/actions/assistant-tips";
import { AssistantChat } from "./assistant-chat";

const TIPS_KEY = "kc-dock-tips";
const DISMISSED_KEY = "kc-dock-dismissed";
const BUBBLE_KEY = "kc-dock-bubble";
const TIPS_TTL = 10 * 60 * 1000;

type Scopes = { money: boolean; visits: boolean; patients: boolean; stock: boolean };

function readJson<T>(store: Storage, key: string, fallback: T): T {
  try {
    const v = store.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

/** Questions that fit the page the person is on, ahead of the general ones. */
function pageAsks(path: string, asks: ReturnType<typeof dockDict>["pageAsks"], s: Scopes): string[] {
  if (/^\/patients\/pat_/.test(path)) return s.patients ? asks.patient : [];
  if (/^\/(finance|billing|packages)/.test(path)) return s.money ? asks.finance : [];
  if (/^\/(appointments|reception|calendar)/.test(path)) return s.visits ? asks.appointments : [];
  if (/^\/inventory/.test(path)) return s.stock ? asks.inventory : [];
  if (/^\/patients/.test(path)) return s.patients ? asks.patients : [];
  return [];
}
const dockDict = (l: Locale) => aiDict[l].dock;

/**
 * The assistant that stays beside you: a button in the bottom corner on every page (bottom-left in
 * English, bottom-right in Arabic), opening a small panel with things worth a look and the chat.
 */
export function AssistantDock({ locale, country, on, canTurnOn, suggestions, scopes }: { locale: Locale; country: string; on: boolean; canTurnOn: boolean; suggestions: string[]; scopes: Scopes }) {
  const d = aiDict[locale];
  const k = d.dock;
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"tips" | "chat">("tips");
  const [tips, setTips] = useState<Tip[]>([]);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [bubble, setBubble] = useState(false);
  const [pending, setPending] = useState<string | null>(null);

  useEffect(() => {
    setDismissed(readJson<string[]>(localStorage, DISMISSED_KEY, []));
    const cached = readJson<{ at: number; locale: string; tips: Tip[] } | null>(sessionStorage, TIPS_KEY, null);
    if (cached && cached.locale === locale && Date.now() - cached.at < TIPS_TTL) {
      setTips(cached.tips);
      return;
    }
    let live = true;
    assistantTips()
      .then((t) => {
        if (!live) return;
        setTips(t);
        try {
          sessionStorage.setItem(TIPS_KEY, JSON.stringify({ at: Date.now(), locale, tips: t }));
        } catch {
          /* ignore */
        }
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [locale]);

  const fresh = useMemo(() => tips.filter((t) => !dismissed.includes(t.id)), [tips, dismissed]);

  // One gentle preview a day of the top tip, never while the panel is open.
  useEffect(() => {
    if (!fresh.length || open) return;
    const today = new Date().toISOString().slice(0, 10);
    if (localStorage.getItem(BUBBLE_KEY) === today) return;
    const show = setTimeout(() => setBubble(true), 2500);
    const hide = setTimeout(() => setBubble(false), 14000);
    localStorage.setItem(BUBBLE_KEY, today);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [fresh.length, open]);

  const dismiss = (id: string) => {
    const next = [...new Set([...dismissed, id])].slice(-200);
    setDismissed(next);
    try {
      localStorage.setItem(DISMISSED_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const openPanel = (v?: "tips" | "chat") => {
    setBubble(false);
    setView(v ?? (fresh.length ? "tips" : "chat"));
    setOpen(true);
  };

  const askTip = (t: Tip) => {
    dismiss(t.id);
    setPending(t.ask ?? null);
    setView("chat");
  };

  if (path === "/assistant") return null;

  const asks = [...new Set([...pageAsks(path, k.pageAsks, scopes), ...suggestions])].slice(0, 4);

  return (
    <div className="relative">
      <AnimatePresence>
        {open && (
          <motion.div
            key="panel"
            role="dialog"
            aria-label={d.title}
            className="absolute bottom-full start-0 mb-3 flex h-[min(34rem,calc(100dvh-10rem))] w-[min(23rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl shadow-night/20"
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.18 }}
          >
            <div className="flex items-center gap-2 bg-gradient-to-r from-violet-600 to-brand-600 px-4 py-3 text-white">
              <Sparkles className="size-4.5" />
              <p className="flex-1 truncate text-sm font-semibold">{d.title}</p>
              <Link href="/assistant" onClick={() => setOpen(false)} title={k.full} aria-label={k.full} className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white">
                <Maximize2 className="size-4" />
              </Link>
              <button type="button" onClick={() => setOpen(false)} title={k.close} aria-label={k.close} className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white">
                <X className="size-4" />
              </button>
            </div>

            {on && (
              <div className="flex gap-1 border-b border-line px-2 pt-2 text-xs font-medium">
                {(["tips", "chat"] as const).map((v) => (
                  <button key={v} type="button" onClick={() => setView(v)} className={cn("flex items-center gap-1.5 rounded-t-lg px-3 py-2", view === v ? "bg-violet-50 text-violet-800 dark:bg-violet-950/40 dark:text-violet-200" : "text-muted hover:text-ink")}>
                    {v === "tips" ? k.forYou : d.chat.title}
                    {v === "tips" && fresh.length > 0 && <span className="rounded-full bg-violet-600 px-1.5 text-[10px] text-white">{fresh.length}</span>}
                  </button>
                ))}
              </div>
            )}

            <div className="min-h-0 flex-1">
              {view === "chat" && on ? (
                <AssistantChat locale={locale} country={country} suggestions={asks} compact page={path} pending={pending} onPendingUsed={() => setPending(null)} />
              ) : (
                <div className="h-full space-y-3 overflow-y-auto p-4">
                  {!on && (
                    <div className="rounded-xl border border-violet-200 bg-violet-50/70 p-3 text-sm dark:border-violet-900 dark:bg-violet-950/30">
                      <p className="font-semibold text-violet-900 dark:text-violet-100">{k.offTitle}</p>
                      <p className="mt-1 text-violet-900/80 dark:text-violet-100/80">{k.offBody}</p>
                      {canTurnOn && (
                        <Link href="/assistant" onClick={() => setOpen(false)} className="btn-primary mt-3 h-9 text-xs">
                          <Sparkles className="size-3.5" />
                          {k.offTitle}
                        </Link>
                      )}
                    </div>
                  )}
                  {fresh.length === 0 && on && <p className="text-sm text-muted">{d.chat.hint}</p>}
                  {fresh.map((t) => (
                    <div key={t.id} className="rounded-xl border border-line p-3">
                      <p className="flex gap-2 text-sm leading-6">
                        {t.kind === "offer" ? <Tag className="mt-1 size-4 shrink-0 text-brand-600" /> : <Lightbulb className="mt-1 size-4 shrink-0 text-amber-500" />}
                        <span>{t.text}</span>
                      </p>
                      <div className="mt-2 flex flex-wrap justify-end gap-2">
                        <button type="button" onClick={() => dismiss(t.id)} className="btn-ghost h-8 px-2 text-xs">{k.dismiss}</button>
                        {t.ask && on ? (
                          <button type="button" onClick={() => askTip(t)} className="btn-primary h-8 px-3 text-xs"><Sparkles className="size-3.5" />{k.ask}</button>
                        ) : t.href ? (
                          <Link href={t.href} onClick={() => { dismiss(t.id); setOpen(false); }} className="btn-outline h-8 px-3 text-xs">{k.see}<ArrowUpRight className="size-3.5 rtl:-scale-x-100" /></Link>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {bubble && !open && fresh[0] && (
          <motion.div
            key="bubble"
            className="absolute bottom-1.5 start-16 flex w-max max-w-[min(17rem,calc(100vw-6rem))] items-start gap-2 rounded-2xl border border-line bg-surface px-3 py-2 text-xs leading-5 shadow-xl"
            initial={{ opacity: 0, x: locale === "ar" ? 8 : -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
          >
            <button type="button" onClick={() => openPanel("tips")} className="text-start">{fresh[0].text}</button>
            <button type="button" onClick={() => setBubble(false)} aria-label={k.close} className="text-muted hover:text-ink"><X className="size-3.5" /></button>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => (open ? setOpen(false) : openPanel())}
        aria-expanded={open}
        aria-label={open ? k.close : k.open}
        title={k.open}
        className="relative grid size-13 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-brand-600 text-white shadow-xl shadow-violet-600/30 transition hover:scale-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-300"
      >
        {open ? <X className="size-5.5" /> : <Sparkles className="size-6" />}
        {!open && fresh.length > 0 && (
          <span className="absolute -end-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-night">{fresh.length}</span>
        )}
      </button>
    </div>
  );
}
