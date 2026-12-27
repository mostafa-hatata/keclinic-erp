"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, DoorOpen, PartyPopper, Play, X } from "lucide-react";
import type { Locale } from "@/lib/dictionaries";
import { intlTag } from "@/lib/locale";
import { shellDictionaries } from "@/lib/dict-shell";
import { tutorialsDict, type TutorialId } from "@/lib/dict-tutorials";
import { TutorialVideo } from "@/components/tutorial-player";
import { tutorialFor, tutorialSrc } from "@/lib/tutorials";
import type { StartStep } from "@/components/getting-started";
import { cn } from "@/lib/utils";

const KEY = "kc-guide";
type Saved = { status: "active" | "skipped" | "finished" };
const read = (): Saved | null => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
};
const save = (s: Saved) => localStorage.setItem(KEY, JSON.stringify(s));

/** Shown on the last screen: the videos a new clinic needs right after setup. */
const NEXT_UP: TutorialId[] = ["reception", "visit", "invoices", "crm"];

export const videoFor: Partial<Record<StartStep["key"], TutorialId>> = { services: "services", resources: "resources", patient: "patients", booking: "booking", cash: "cash" };

/**
 * First-login walkthrough of the getting-started steps: opens by itself the first
 * time, one step per screen with its video, Next / Back / Skip, and "Do it now"
 * that leaves for the page and picks up at the next unfinished step on return.
 */
export function SetupGuide({ locale, steps, name, open, onOpenChange }: { locale: Locale; steps: StartStep[]; name: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const g = tutorialsDict[locale].guide;
  const st = shellDictionaries[locale].start.steps;
  const reduce = useReducedMotion();
  const rtl = locale === "ar";
  const fmt = new Intl.NumberFormat(intlTag(locale));
  // screens: 0 = welcome, 1..n = steps, n+1 = finish
  const n = steps.length;
  const firstTodo = useMemo(() => Math.max(0, steps.findIndex((x) => !x.done)), [steps]);
  const [screen, setScreen] = useState(0);
  // on the last screen: one of the "what's next" videos, played in place
  const [extra, setExtra] = useState<TutorialId | null>(null);
  const [dir, setDir] = useState(1);

  useEffect(() => {
    const saved = read();
    if (!saved) {
      setScreen(0);
      onOpenChange(true);
    } else if (saved.status === "active") {
      setScreen(firstTodo + 1);
      onOpenChange(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- decide once per visit
  }, []);
  useEffect(() => {
    if (open && screen === 0 && read()) setScreen(firstTodo + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reopened from the card: skip the welcome
  }, [open]);

  const close = useCallback(
    (status: Saved["status"]) => {
      save({ status });
      onOpenChange(false);
    },
    [onOpenChange],
  );
  const go = (to: number) => {
    setDir(to > screen ? 1 : -1);
    setScreen(Math.min(n + 1, Math.max(0, to)));
  };
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && close("skipped");
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, close]);

  const Fwd = rtl ? ArrowLeft : ArrowRight;
  const Bck = rtl ? ArrowRight : ArrowLeft;
  const step = screen >= 1 && screen <= n ? steps[screen - 1]! : null;
  const stepVid = step ? videoFor[step.key] : undefined;
  const vid = stepVid && (tutorialFor(stepVid)?.seconds ?? 0) > 0 ? stepVid : undefined;
  const slide = reduce ? {} : { initial: { opacity: 0, x: 40 * dir * (rtl ? -1 : 1) }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -40 * dir * (rtl ? -1 : 1) } };

  return (
    <AnimatePresence>
      {open && (
        <motion.div role="dialog" aria-modal="true" aria-labelledby="kc-guide-title" className="fixed inset-0 z-[65] grid place-items-center overflow-y-auto bg-night/60 p-3 backdrop-blur-sm sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="relative w-full max-w-5xl overflow-hidden rounded-3xl bg-surface shadow-2xl ring-1 ring-line" initial={{ scale: 0.97, y: 16 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.97, y: 16 }}>
            <div className="flex items-center gap-3 px-5 pt-4">
              <div className="flex flex-1 gap-1.5" aria-hidden>
                {Array.from({ length: n + 2 }, (_, i) => (
                  <span key={i} className={cn("h-1.5 flex-1 rounded-full transition-colors", i <= screen ? "bg-brand-400" : "bg-stone-200 dark:bg-white/10")} />
                ))}
              </div>
              {screen <= n && (
                <button type="button" onClick={() => close("skipped")} className="rounded-lg px-2 py-1 text-xs font-medium text-muted hover:bg-black/5 hover:text-ink">
                  {g.skip}
                </button>
              )}
              <button type="button" onClick={() => close(screen > n ? "finished" : "skipped")} aria-label={tutorialsDict[locale].close} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-black/5">
                <X className="size-4" />
              </button>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={screen} {...slide} transition={{ duration: 0.22 }} className="p-4 sm:p-6">
                {screen === 0 && (
                  <div className="grid gap-5">
                    <div className="overflow-hidden rounded-2xl ring-1 ring-line">
                      <TutorialVideo locale={locale} id="welcome" className="max-h-[62vh]" />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-[1.2fr_1fr] sm:items-start">
                      <div>
                        <h2 id="kc-guide-title" className="text-2xl font-bold leading-tight">{g.welcomeTitle(name)}</h2>
                      <p className="mt-2 text-sm leading-relaxed text-muted">{g.welcomeBody}</p>
                      </div>
                      <ol className="space-y-1.5 text-sm">
                        {steps.map((x, i) => (
                          <li key={x.key} className="flex items-center gap-2">
                            <span className={cn("grid size-5 shrink-0 place-items-center rounded-full text-[10px] font-bold", x.done ? "bg-emerald-500 text-white" : "bg-stone-100 text-ink/60 ring-1 ring-line dark:bg-white/10")}>
                              {x.done ? <Check className="size-3" /> : fmt.format(i + 1)}
                            </span>
                            <span className={cn(x.done && "text-muted line-through decoration-stone-300")}>{st[x.key].t}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                )}

                {step && (
                  <div className="grid gap-5">
                    <div className="overflow-hidden rounded-2xl ring-1 ring-line">
                      {vid ? (
                        <TutorialVideo locale={locale} id={vid} className="max-h-[62vh]" />
                      ) : (
                        <div className="grid aspect-video max-h-[62vh] w-full place-items-center bg-gradient-to-br from-brand-50 to-amber-100 dark:from-white/5 dark:to-white/10">
                          <DoorOpen className="size-16 text-brand-500" />
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                      <div className="flex-1">
                      <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">{g.stepOf(fmt.format(screen), fmt.format(n))}</p>
                      <h2 id="kc-guide-title" className="mt-2 flex items-center gap-2 text-2xl font-bold leading-tight">
                        {st[step.key].t}
                        {step.done && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                            <Check className="size-3" />
                            {g.alreadyDone}
                          </span>
                        )}
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-muted">{g.why[step.key]}</p>
                      </div>
                      {!step.done && (
                        <Link href={step.href} onClick={() => close("active")} className="btn-primary inline-flex shrink-0 self-start px-5 py-2.5 sm:self-auto">
                          {g.doIt}
                          <Fwd className="size-4" />
                        </Link>
                      )}
                    </div>
                  </div>
                )}

                {screen > n && (
                  <div className="py-6 text-center">
                    <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15">
                      <PartyPopper className="size-7" />
                    </span>
                    <h2 id="kc-guide-title" className="mt-4 text-2xl font-bold">{g.finishTitle}</h2>
                    <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">{g.finishBody}</p>
                    {extra ? (
                      <div className="mx-auto mt-5 max-w-3xl overflow-hidden rounded-2xl bg-night shadow-lg">
                        <TutorialVideo key={extra} locale={locale} id={extra} autoPlay className="max-h-[52vh]" />
                      </div>
                    ) : null}
                    <p className="mt-6 text-sm font-semibold">{g.nextUp}</p>
                    <ul className="mx-auto mt-3 grid max-w-3xl gap-3 sm:grid-cols-4">
                      {NEXT_UP.filter((id) => (tutorialFor(id)?.seconds ?? 0) > 0).map((id) => (
                        <li key={id}>
                          <button type="button" onClick={() => setExtra(id)} className={cn("group block w-full overflow-hidden rounded-xl border border-line bg-white text-start transition hover:-translate-y-0.5 hover:shadow-md dark:bg-white/5", extra === id && "ring-2 ring-brand-400")}>
                            <span className="relative block aspect-video overflow-hidden bg-stone-100">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={tutorialSrc(id).poster} alt="" className="size-full object-cover object-top" loading="lazy" />
                              <span className="absolute inset-0 grid place-items-center bg-night/10 group-hover:bg-night/25">
                                <Play className="size-6 fill-white text-white drop-shadow" />
                              </span>
                            </span>
                            <span className="block px-2.5 py-2 text-xs font-medium">{tutorialsDict[locale].items[id].t}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                    <Link href="/tutorials" onClick={() => close("finished")} className="mt-4 inline-flex text-sm font-semibold text-brand-700 hover:underline">
                      {g.allVideos}
                    </Link>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            <div className="flex items-center gap-2 border-t border-line bg-canvas/60 px-5 py-3">
              {screen === 0 ? (
                <button type="button" onClick={() => close("skipped")} className="btn-ghost">{g.later}</button>
              ) : screen <= n ? (
                <button type="button" onClick={() => go(screen - 1)} className="btn-ghost">
                  <Bck className="size-4" />
                  {g.back}
                </button>
              ) : null}
              <div className="flex-1" />
              {screen === 0 && (
                <button type="button" onClick={() => go(firstTodo + 1)} className="btn-primary px-5">
                  {g.welcomeGo}
                  <Fwd className="size-4" />
                </button>
              )}
              {step && (
                <button type="button" onClick={() => go(screen + 1)} className={step.done ? "btn-primary px-5" : "btn-outline px-5"}>
                  {g.next}
                  <Fwd className="size-4" />
                </button>
              )}
              {screen > n && (
                <button type="button" onClick={() => close("finished")} className="btn-primary px-6">{g.finish}</button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
