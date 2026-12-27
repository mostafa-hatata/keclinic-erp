"use client";
import { intlTag } from "@/lib/locale";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Play, X } from "lucide-react";
import type { Locale } from "@/lib/dictionaries";
import { tutorialsDict, type TutorialId } from "@/lib/dict-tutorials";
import { tutorialFor, tutorialSrc, tutorialForPath } from "@/lib/tutorials";
import { cn } from "@/lib/utils";

/**
 * A how-to video in a centered overlay, with captions in the user's language.
 * Portaled to <body>: the top bar's backdrop blur would otherwise trap the overlay inside it.
 */
export function TutorialPlayer({ locale, id, onClose }: { locale: Locale; id: TutorialId | null; onClose: () => void }) {
  const d = tutorialsDict[locale];
  useEffect(() => {
    if (!id) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [id, onClose]);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {id && (
        <motion.div
          key={id}
          role="dialog"
          aria-modal="true"
          aria-label={d.items[id].t}
          className="fixed inset-0 z-[70] grid place-items-center bg-night/70 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="w-full max-w-4xl overflow-hidden rounded-2xl bg-night shadow-2xl ring-1 ring-white/10"
            initial={{ scale: 0.96, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.96, y: 12 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3 text-white">
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-sm font-semibold">{d.items[id].t}</h2>
                <p className="truncate text-xs text-white/60">{d.items[id].h}</p>
              </div>
              <button type="button" onClick={onClose} aria-label={d.close} className="grid size-9 place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white">
                <X className="size-4" />
              </button>
            </div>
            <TutorialVideo locale={locale} id={id} autoPlay />
            {tutorialFor(id)?.voiced && <p className="px-4 py-2 text-end text-[11px] text-white/40">{d.credit}</p>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/** The video itself, with captions: Arabic on for Arabic users, and on for everyone when there's no voice yet. */
export function TutorialVideo({ locale, id, autoPlay, className }: { locale: Locale; id: TutorialId; autoPlay?: boolean; className?: string }) {
  const src = tutorialSrc(id);
  const voiced = tutorialFor(id)?.voiced;
  return (
    // eslint-disable-next-line jsx-a11y/media-has-caption -- captions are the <track>s below
    <video key={id} className={cn("aspect-video w-full bg-black", className)} src={src.video} poster={src.poster} controls autoPlay={autoPlay} playsInline preload="metadata" crossOrigin="anonymous">
      <track kind="captions" srcLang="ar" label="العربية" src={src.ar} default={locale === "ar"} />
      <track kind="captions" srcLang="en" label="English" src={src.en} default={locale !== "ar" && !voiced} />
    </video>
  );
}

/** A small "▶ 0:30" pill that opens a tutorial. */
export function WatchButton({ locale, id, onPlay, label, className }: { locale: Locale; id: TutorialId; onPlay: (id: TutorialId) => void; label?: string; className?: string }) {
  const d = tutorialsDict[locale];
  const tag = intlTag(locale);
  const s = tutorialFor(id)?.seconds ?? 0;
  const time = `${new Intl.NumberFormat(tag).format(Math.floor(s / 60))}:${new Intl.NumberFormat(tag, { minimumIntegerDigits: 2 }).format(s % 60)}`;
  return (
    <button
      type="button"
      onClick={() => onPlay(id)}
      className={cn("inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-800 ring-1 ring-brand-200 transition hover:bg-brand-100", className)}
    >
      <Play className="size-3 fill-current" />
      {label ?? d.watch}
      <span className="font-normal text-brand-700/70 tabular-nums">{time}</span>
    </button>
  );
}

/** Convenience: state for one player on a page. */
export function useTutorial() {
  return useState<TutorialId | null>(null);
}

/** "How this page works" for the page the user is on, when it has a video. */
export function PageVideoButton({ locale, path }: { locale: Locale; path: string }) {
  const [playing, play] = useTutorial();
  const t = tutorialForPath(path);
  if (!t || t.seconds === 0) return null;
  return (
    <>
      <TutorialPlayer locale={locale} id={playing} onClose={() => play(null)} />
      <WatchButton locale={locale} id={t.id} onPlay={play} label={tutorialsDict[locale].pageVideo} className="hidden lg:inline-flex" />
    </>
  );
}
