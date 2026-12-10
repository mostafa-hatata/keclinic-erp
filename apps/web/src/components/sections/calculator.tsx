"use client";
import { animate, motion, useMotionValue, useMotionValueEvent } from "motion/react";
import { useEffect, useState } from "react";
import type { Dict } from "@/content/ar";
import { getDict } from "@/content";
import type { Locale } from "@/lib/site";
import { appLinks } from "@/lib/site";
import { BlurFade } from "@/components/magic/blur-fade";
import { SectionHeading } from "@/components/site/section";

function Animated({ value, fmt }: { value: number; fmt: Intl.NumberFormat }) {
  const mv = useMotionValue(value);
  const [shown, setShown] = useState(value);
  useMotionValueEvent(mv, "change", (v) => setShown(v));
  useEffect(() => {
    const c = animate(mv, value, { duration: 0.5, ease: [0.2, 0.8, 0.2, 1] });
    return () => c.stop();
  }, [mv, value]);
  return <span className="tabular-nums">{fmt.format(Math.round(shown))}</span>;
}

function Slider({ label, value, min, max, step, onChange, display, rtl }: { rtl: boolean; label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; display: string }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <label className="block">
      <span className="flex items-center justify-between text-sm">
        <span className="text-muted">{label}</span>
        <span className="rounded-lg bg-stone-100 px-2 py-0.5 font-semibold tabular-nums">{display}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-full accent-brand-500 [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-4 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-brand-500 [&::-webkit-slider-thumb]:shadow-md"
        style={{ background: `linear-gradient(to ${rtl ? "left" : "right"}, var(--color-brand-500) ${pct}%, #e7e5e4 ${pct}%)` }}
      />
    </label>
  );
}

export function Calculator({ l }: { l: Locale }) {
  const d = getDict(l);
  const c = d.home.calc;
  const [market, setMarket] = useState<"eg" | "sa">("eg");
  const [visits, setVisits] = useState(400);
  const [rate, setRate] = useState(15);
  const [value, setValue] = useState(market === "eg" ? 800 : 350);
  const fmt = new Intl.NumberFormat(d.locale === "ar" ? "ar-EG" : "en-US");
  const cur = market === "eg" ? d.common.currencyEg : d.common.currencySa;
  const loss = visits * (rate / 100) * value;
  return (
    <section className="py-24 sm:py-28">
      <div className="container-x grid items-center gap-12 lg:grid-cols-2">
        <SectionHeading eyebrow={c.eyebrow} title={c.title} sub={c.sub} />
        <BlurFade delay={0.1}>
          <div className="card relative overflow-hidden p-6 sm:p-8">
            <div className="mb-6 inline-flex rounded-full bg-stone-100 p-1 text-sm">
              {(["eg", "sa"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setMarket(k);
                    setValue(k === "eg" ? 800 : 350);
                  }}
                  className="relative rounded-full px-4 py-1.5 font-medium"
                >
                  {market === k && <motion.span layoutId="calc-market" className="absolute inset-0 rounded-full bg-white shadow-sm" />}
                  <span className="relative">{k === "eg" ? d.home.markets.eg.name : d.home.markets.sa.name}</span>
                </button>
              ))}
            </div>
            <div className="space-y-6">
              <Slider rtl={d.dir === "rtl"} label={c.visits} value={visits} min={50} max={2000} step={10} onChange={setVisits} display={fmt.format(visits)} />
              <Slider rtl={d.dir === "rtl"} label={c.rate} value={rate} min={2} max={40} step={1} onChange={setRate} display={`${fmt.format(rate)}${d.locale === "ar" ? "٪" : "%"}`} />
              <Slider rtl={d.dir === "rtl"} label={c.value} value={value} min={market === "eg" ? 100 : 50} max={market === "eg" ? 5000 : 2000} step={market === "eg" ? 50 : 10} onChange={setValue} display={`${fmt.format(value)} ${cur}`} />
            </div>
            <div className="mt-8 rounded-2xl bg-ink p-6 text-white">
              <p className="text-sm text-white/60">{c.loss}</p>
              <p className="mt-1 text-4xl font-semibold tracking-tight">
                <span className="light-gradient-text"><Animated value={loss} fmt={fmt} /></span> <span className="text-lg text-white/70">{cur}</span>
                <span className="ms-2 text-base font-normal text-white/50">{c.perMonth}</span>
              </p>
              <p className="mt-2 text-sm text-white/50">
                {c.perYear}: <Animated value={loss * 12} fmt={fmt} /> {cur}
              </p>
              <div className="mt-5 border-t border-white/10 pt-4 text-sm text-white/80">
                {c.recover} <strong className="text-brand-300"><Animated value={loss / 2} fmt={fmt} /> {cur}</strong> {c.perMonth}.
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-muted">{c.note}</p>
              <a href={appLinks.signUp} className="btn-dark">{c.cta}</a>
            </div>
          </div>
        </BlurFade>
      </div>
    </section>
  );
}
