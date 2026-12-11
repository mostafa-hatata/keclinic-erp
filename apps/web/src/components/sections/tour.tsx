"use client";
/**
 * Home, /egypt and /saudi: the product tour as an auto-playing slider. One slide per step of a clinic day
 * (text + that module's mock). Slides glide sideways, the next one peeks in, swipe/drag, arrows, dots with
 * a progress fill, and pill tabs to jump. Pauses on hover; no autoplay with reduced motion.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { getDict } from "@/content";
import { href, type Locale } from "@/lib/site";
import { cn } from "@/lib/cn";
import { featureIcons } from "@/components/site/feature-icons";
import { ModuleMock } from "@/components/mock/mocks";
import { BrowserFrame } from "@/components/magic/browser-frame";
import { SectionHeading } from "@/components/site/section";

const STEP_MS = 5500;
const GAP = 24;

export function Tour({ l }: { l: Locale }) {
  const d = getDict(l);
  const t = d.home.tour;
  const n = t.items.length;
  const rtl = d.dir === "rtl";
  const sign = rtl ? 1 : -1;
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const [hover, setHover] = useState(false);
  const [w, setW] = useState(0);
  const [cw, setCw] = useState(0);
  const viewRef = useRef<HTMLDivElement>(null);
  const slideRef = useRef<HTMLDivElement>(null);
  const auto = !reduce && !hover;
  const fmt = new Intl.NumberFormat(l === "ar" ? "ar-EG" : "en");

  const go = useCallback((j: number) => setI(((j % n) + n) % n), [n]);

  useLayoutEffect(() => {
    const el = slideRef.current;
    const view = viewRef.current;
    if (!el || !view) return;
    const measure = () => { setW(el.offsetWidth); setCw(view.offsetWidth); };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(view);
    measure();
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!auto) return;
    const id = setTimeout(() => go(i + 1), STEP_MS);
    return () => clearTimeout(id);
  }, [i, auto, go]);

  const Prev = rtl ? ChevronRight : ChevronLeft;
  const Next = rtl ? ChevronLeft : ChevronRight;
  const More = rtl ? ArrowLeft : ArrowRight;

  return (
    <section className="overflow-hidden bg-white py-24 sm:py-28" data-slider data-interval={STEP_MS}>
      <div className="container-x">
        <SectionHeading eyebrow={t.eyebrow} title={t.title} sub={t.sub} center />

        <div className="mt-10 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] md:flex-wrap md:justify-center" role="tablist">
          {t.items.map((x, j) => {
            const Icon = featureIcons[x.id as keyof typeof featureIcons];
            const on = j === i;
            return (
              <button
                key={x.id}
                role="tab"
                data-tab={j}
                aria-selected={on}
                onClick={() => go(j)}
                className={cn("relative flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition", on ? "border-ink bg-ink text-white" : "border-line bg-white text-muted hover:border-stone-300 hover:text-ink")}
              >
                {on && <motion.span layoutId="tour-pill" className="absolute inset-0 -z-10 rounded-full bg-ink" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
                {Icon && <Icon className={cn("size-4", on ? "text-brand-300" : "text-stone-400")} />}
                {x.tab}
              </button>
            );
          })}
        </div>

        <div ref={viewRef} className="relative mt-8" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} aria-roledescription="carousel">
          <motion.div
            data-track
            className="flex cursor-grab touch-pan-y active:cursor-grabbing"
            style={{ gap: GAP }}
            animate={{ x: sign * (i * (w + GAP) - (cw - w) / 2) }}
            transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 34 }}
            drag="x"
            dragElastic={0.12}
            dragMomentum={false}
            dragConstraints={{ left: 0, right: 0 }}
            onDragEnd={(_, info) => {
              const v = info.offset.x * sign;
              if (v > 60) go(i + 1);
              else if (v < -60) go(i - 1);
            }}
          >
            {t.items.map((x, j) => {
              const on = j === i;
              return (
                <motion.div
                  key={x.id}
                  ref={j === 0 ? slideRef : undefined}
                  role="group"
                  data-slide={j}
                  aria-roledescription="slide"
                  aria-label={`${fmt.format(j + 1)} / ${fmt.format(n)}`}
                  aria-hidden={!on}
                  className="w-[88%] shrink-0 sm:w-[84%] lg:w-[80%]"
                  animate={{ opacity: on ? 1 : 0.35, scale: on ? 1 : 0.95 }}
                  transition={{ duration: reduce ? 0 : 0.5, ease: [0.2, 0.8, 0.2, 1] }}
                  onClick={() => !on && go(j)}
                >
                  <div className="grid h-full items-center gap-6 rounded-3xl border border-line bg-gradient-to-br from-stone-50 via-white to-brand-50/40 p-5 shadow-xl shadow-stone-900/5 sm:p-8 lg:grid-cols-[1fr_1.45fr] lg:gap-10">
                    <div className="select-none">
                      <p className="text-sm font-semibold text-brand-700">{fmt.format(j + 1)} / {fmt.format(n)} · {x.tab}</p>
                      <h3 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">{x.title}</h3>
                      <p className="mt-3 max-w-md leading-relaxed text-muted">{x.body}</p>
                      <Link href={href(l, `/features/${x.id}`)} tabIndex={on ? 0 : -1} className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800">
                        {t.more}
                        <More className="size-4" />
                      </Link>
                    </div>
                    <BrowserFrame className="pointer-events-none select-none">
                      <div className="flex h-[19rem] flex-col justify-center overflow-hidden bg-gradient-to-b from-stone-50 to-white sm:h-[21rem]">
                        <ModuleMock id={x.id} m={d.mock} l={l} />
                      </div>
                    </BrowserFrame>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>

        <div className="mt-8 flex items-center justify-center gap-4">
          <button type="button" data-prev onClick={() => go(i - 1)} aria-label={l === "ar" ? "السابق" : "Previous"} className="grid size-10 place-items-center rounded-full border border-line bg-white text-ink transition hover:border-ink">
            <Prev className="size-5" />
          </button>
          <div className="flex items-center gap-1.5">
            {t.items.map((x, j) => (
              <button key={x.id} type="button" data-dot={j} onClick={() => go(j)} aria-label={x.tab} className={cn("relative h-2 overflow-hidden rounded-full bg-stone-200 transition-all duration-300", j === i ? "w-10" : "w-2 hover:bg-stone-300")}>
                {j === i && (
                  <motion.span
                    key={`${i}-${auto}`}
                    className="absolute inset-0 origin-left bg-brand-500 rtl:origin-right"
                    initial={{ scaleX: auto ? 0 : 1 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: auto ? STEP_MS / 1000 : 0, ease: "linear" }}
                  />
                )}
              </button>
            ))}
          </div>
          <button type="button" data-next onClick={() => go(i + 1)} aria-label={l === "ar" ? "التالي" : "Next"} className="grid size-10 place-items-center rounded-full border border-line bg-white text-ink transition hover:border-ink">
            <Next className="size-5" />
          </button>
        </div>
      </div>
    </section>
  );
}
