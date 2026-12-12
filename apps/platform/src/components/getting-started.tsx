"use client";
import { intlTag } from "@/lib/locale";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronLeft, ChevronRight, Compass, X } from "lucide-react";
import { shellDictionaries } from "@/lib/dict-shell";
import type { Locale } from "@/lib/dictionaries";
import { cn } from "@/lib/utils";
import { tutorialsDict } from "@/lib/dict-tutorials";
import { TutorialPlayer, WatchButton, useTutorial } from "@/components/tutorial-player";
import { SetupGuide, videoFor } from "@/components/setup-guide";

export type StartStep = { key: "services" | "resources" | "patient" | "booking" | "cash"; href: string; done: boolean };

/** First-run checklist: keeps the "first patient in 10 minutes" promise visible until it's met. */
export function GettingStarted({ locale, steps, name }: { locale: Locale; steps: StartStep[]; name: string }) {
  const s = shellDictionaries[locale].start;
  const [hidden, setHidden] = useState(true);
  const [playing, play] = useTutorial();
  const [guide, setGuide] = useState(false);
  const [started, setStarted] = useState(false);
  useEffect(() => setStarted(localStorage.getItem("kc-guide") !== null), [guide]);
  const g = tutorialsDict[locale].guide;
  useEffect(() => setHidden(localStorage.getItem("kc-start-hidden") === "1"), []);
  const done = steps.filter((x) => x.done).length;
  const total = steps.length;
  const fmt = new Intl.NumberFormat(intlTag(locale));
  const Arrow = locale === "ar" ? ChevronLeft : ChevronRight;
  const r = 22;
  const c = 2 * Math.PI * r;
  if (done === total) return null;
  return (
    <>
    <TutorialPlayer locale={locale} id={playing} onClose={() => play(null)} />
    <SetupGuide locale={locale} steps={steps} name={name} open={guide} onOpenChange={setGuide} />
    <AnimatePresence>
      {!hidden && (
        <motion.section data-kc="start" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0, marginTop: 0 }} className="card overflow-hidden ring-2 ring-brand-300/70 shadow-lg shadow-brand-500/10">
          <div className="flex items-center gap-4 border-b border-line px-5 py-4">
            <svg viewBox="0 0 56 56" className="size-14 shrink-0 -rotate-90">
              <circle cx="28" cy="28" r={r} className="fill-none stroke-stone-100" strokeWidth="6" />
              <motion.circle cx="28" cy="28" r={r} className="fill-none stroke-brand-400" strokeWidth="6" strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - done / total) }} transition={{ duration: 1, ease: [0.2, 0.8, 0.2, 1] }} />
            </svg>
            <div className="min-w-0 flex-1">
              <h2 className="font-semibold">{s.title}</h2>
              <p className="text-sm text-muted">{s.sub} · <span className="font-medium text-brand-700">{s.done(fmt.format(done), fmt.format(total))}</span></p>
            </div>
            <WatchButton locale={locale} id="welcome" onPlay={play} label={tutorialsDict[locale].watchTour} className="hidden lg:inline-flex" />
            <button type="button" onClick={() => setGuide(true)} className="btn-primary shrink-0 px-4">
              <Compass className="size-4" />
              <span className="hidden sm:inline">{started ? g.resume : g.start}</span>
            </button>
            <button type="button" onClick={() => { localStorage.setItem("kc-start-hidden", "1"); setHidden(true); }} aria-label={s.hide} className="grid size-9 place-items-center rounded-lg text-muted hover:bg-black/5">
              <X className="size-4" />
            </button>
          </div>
          <ol className="grid sm:grid-cols-2 lg:grid-cols-5">
            {steps.map((st, i) => {
              const txt = s.steps[st.key];
              return (
                <li key={st.key} className="flex flex-col border-b border-line sm:border-e lg:border-b-0 [&:last-child]:border-e-0">
                  <Link href={st.href} className={cn("group flex flex-1 items-start gap-3 p-4 transition hover:bg-brand-50/50", st.done && "opacity-60")}>
                    <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold", st.done ? "bg-emerald-500 text-white" : "bg-stone-100 text-ink/60 ring-1 ring-line")}>
                      {st.done ? <Check className="size-4" /> : fmt.format(i + 1)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block text-sm font-semibold", st.done && "line-through decoration-stone-300")}>{txt.t}</span>
                      <span className="mt-0.5 block text-xs text-muted">{txt.h}</span>
                    </span>
                    {!st.done && <Arrow className="mt-1 size-4 shrink-0 text-brand-500 opacity-0 transition group-hover:opacity-100" />}
                  </Link>
                  {videoFor[st.key] && !st.done && <WatchButton locale={locale} id={videoFor[st.key]!} onPlay={play} className="mb-4 -mt-1 ms-14 self-start" />}
                </li>
              );
            })}
          </ol>
        </motion.section>
      )}
    </AnimatePresence>
    </>
  );
}
