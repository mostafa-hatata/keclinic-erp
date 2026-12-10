"use client";
/**
 * ⌘K / Ctrl+K command palette: jump to any page, run a quick action, or search patients.
 * Built on the Animate UI dialog motion pattern (scale + blur in), keyboard-first, RTL-aware.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { CornerDownLeft, Search, UserSearch } from "lucide-react";
import { cn } from "@/lib/utils";
import { navIcons, type NavIcon } from "./icons";

export type Command = { id: string; label: string; href: string; icon: NavIcon; group: "nav" | "action"; keywords?: string };

export function CommandPalette({
  open,
  onOpenChange,
  commands,
  labels,
  searchPatientsLabel,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  commands: Command[];
  labels: { search: string; goTo: string; actions: string; noResults: string; hint: { open: string; move: string; close: string } };
  searchPatientsLabel: (q: string) => string;
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setQ("");
      setIdx(0);
      setTimeout(() => input.current?.focus(), 10);
    }
  }, [open]);

  const items = useMemo(() => {
    const term = q.trim().toLowerCase();
    const match = commands.filter((c) => !term || c.label.toLowerCase().includes(term) || c.keywords?.toLowerCase().includes(term));
    const out = [...match.filter((c) => c.group === "action"), ...match.filter((c) => c.group === "nav")];
    if (term) out.push({ id: "search-patients", label: searchPatientsLabel(q.trim()), href: `/patients?q=${encodeURIComponent(q.trim())}`, icon: "patients", group: "action" });
    return out;
  }, [q, commands, searchPatientsLabel]);

  useEffect(() => setIdx(0), [q]);
  useEffect(() => {
    list.current?.querySelector(`[data-idx="${idx}"]`)?.scrollIntoView({ block: "nearest" });
  }, [idx]);

  const go = (c?: Command) => {
    if (!c) return;
    onOpenChange(false);
    router.push(c.href);
  };

  let n = -1;
  const section = (title: string, group: Command["group"]) => {
    const rows = items.filter((c) => c.group === group);
    if (!rows.length) return null;
    return (
      <div className="py-1.5">
        <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-muted">{title}</p>
        {rows.map((c) => {
          n += 1;
          const i = n;
          const Icon = c.id === "search-patients" ? UserSearch : navIcons[c.icon];
          return (
            <button
              key={c.id}
              type="button"
              data-idx={i}
              onMouseMove={() => setIdx(i)}
              onClick={() => go(c)}
              className={cn("relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-sm transition-colors", i === idx ? "text-ink" : "text-ink/75")}
            >
              {i === idx && <motion.span layoutId="cmd-active" className="absolute inset-0 rounded-xl bg-brand-50 ring-1 ring-brand-200" transition={{ type: "spring", bounce: 0.15, duration: 0.3 }} />}
              <span className={cn("relative grid size-8 place-items-center rounded-lg", c.group === "action" ? "bg-brand-100 text-brand-700" : "bg-stone-100 text-ink/70")}>
                <Icon className="size-4" />
              </span>
              <span className="relative flex-1 truncate">{c.label}</span>
              {i === idx && <CornerDownLeft className="relative size-3.5 text-muted rtl:-scale-x-100" />}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[12vh]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button type="button" aria-label={labels.hint.close} className="absolute inset-0 bg-night/40 backdrop-blur-sm" onClick={() => onOpenChange(false)} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={labels.search}
            initial={{ opacity: 0, scale: 0.96, y: -8, filter: "blur(6px)" }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.97, y: -6, filter: "blur(4px)" }}
            transition={{ duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }}
            className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-white shadow-2xl shadow-night/20"
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search className="size-4.5 text-muted" />
              <input
                ref={input}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") { e.preventDefault(); setIdx((i) => Math.min(items.length - 1, i + 1)); }
                  else if (e.key === "ArrowUp") { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)); }
                  else if (e.key === "Enter") { e.preventDefault(); go(items[idx]); }
                  else if (e.key === "Escape") onOpenChange(false);
                }}
                placeholder={labels.search}
                className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-muted/70"
              />
              <kbd className="kbd">Esc</kbd>
            </div>
            <div ref={list} className="max-h-[50vh] overflow-y-auto p-2">
              {items.length === 0 ? <p className="py-10 text-center text-sm text-muted">{labels.noResults}</p> : (<>{section(labels.actions, "action")}{section(labels.goTo, "nav")}</>)}
            </div>
            <div className="flex items-center gap-4 border-t border-line bg-stone-50 px-4 py-2 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1"><kbd className="kbd">↵</kbd>{labels.hint.open}</span>
              <span className="inline-flex items-center gap-1"><kbd className="kbd">↑↓</kbd>{labels.hint.move}</span>
              <span className="inline-flex items-center gap-1"><kbd className="kbd">Esc</kbd>{labels.hint.close}</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
