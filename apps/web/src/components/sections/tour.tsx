"use client";
/** Home: an auto-advancing product tour (one tab per step of a clinic day), each tab showing that module's mock. */
import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { getDict } from "@/content";
import { href, type Locale } from "@/lib/site";
import { cn } from "@/lib/cn";
import { featureIcons } from "@/components/site/feature-icons";
import { ModuleMock } from "@/components/mock/mocks";
import { BrowserFrame } from "@/components/magic/browser-frame";
import { SectionHeading } from "@/components/site/section";

const STEP_MS = 6500;

export function Tour({ l }: { l: Locale }) {
  const d = getDict(l);
  const t = d.home.tour;
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const auto = !reduce && !paused;
  useEffect(() => {
    if (!auto) return;
    const id = setTimeout(() => setI((x) => (x + 1) % t.items.length), STEP_MS);
    return () => clearTimeout(id);
  }, [i, auto, t.items.length]);
  const cur = t.items[i]!;
  const Arrow = d.dir === "rtl" ? ArrowLeft : ArrowRight;
  return (
    <section className="bg-white py-24 sm:py-28">
      <div className="container-x">
        <SectionHeading eyebrow={t.eyebrow} title={t.title} sub={t.sub} center />
        <div className="mt-10 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] md:flex-wrap md:justify-center" role="tablist" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          {t.items.map((x, j) => {
            const Icon = featureIcons[x.id as keyof typeof featureIcons];
            const on = j === i;
            return (
              <button
                key={x.id}
                role="tab"
                aria-selected={on}
                onClick={() => { setI(j); setPaused(true); }}
                className={cn("relative flex shrink-0 items-center gap-2 overflow-hidden rounded-full border px-4 py-2 text-sm font-medium transition", on ? "border-ink bg-ink text-white" : "border-line bg-white text-muted hover:border-stone-300 hover:text-ink")}
              >
                {Icon && <Icon className={cn("size-4", on ? "text-brand-300" : "text-stone-400")} />}
                {x.tab}
                {on && auto && (
                  <motion.span key={i} aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-brand-400 rtl:origin-right" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: STEP_MS / 1000, ease: "linear" }} />
                )}
              </button>
            );
          })}
        </div>
        <div className="mt-8 grid items-center gap-8 lg:grid-cols-[1fr_1.5fr]" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          <div className="min-h-44" aria-live="polite">
            <AnimatePresence mode="wait">
              <motion.div key={cur.id} initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.3 }}>
                <p className="text-sm font-semibold text-brand-700">{new Intl.NumberFormat(l === "ar" ? "ar-EG" : "en").format(i + 1)} / {new Intl.NumberFormat(l === "ar" ? "ar-EG" : "en").format(t.items.length)} · {cur.tab}</p>
                <h3 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">{cur.title}</h3>
                <p className="mt-3 max-w-md leading-relaxed text-muted">{cur.body}</p>
                <Link href={href(l, `/features/${cur.id}`)} className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800">
                  {t.more}
                  <Arrow className="size-4" />
                </Link>
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="relative">
            <div aria-hidden className="absolute -inset-6 rounded-[2.5rem] bg-brand-500/10 blur-2xl" />
            <BrowserFrame className="relative">
              <div className="relative h-[22rem] overflow-hidden bg-gradient-to-b from-stone-50 to-white sm:h-[23rem]">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.div
                    key={cur.id}
                    className="absolute inset-0 flex flex-col justify-center overflow-hidden"
                    initial={reduce ? false : { opacity: 0, scale: 0.97, filter: "blur(6px)" }}
                    animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                    exit={{ opacity: 0, scale: 1.02, filter: "blur(6px)" }}
                    transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
                  >
                    <ModuleMock id={cur.id} m={d.mock} l={l} />
                  </motion.div>
                </AnimatePresence>
              </div>
            </BrowserFrame>
          </div>
        </div>
      </div>
    </section>
  );
}
