"use client";
import { useRef } from "react";
import { BellRing, CalendarPlus, HeartHandshake, Megaphone, PieChart, Receipt, Stethoscope } from "lucide-react";
import type { Dict } from "@/content/ar";
import { getDict } from "@/content";
import type { Locale } from "@/lib/site";
import { cn } from "@/lib/cn";
import { AnimatedBeam } from "@/components/magic/animated-beam";
import { BlurFade } from "@/components/magic/blur-fade";
import { LogoMark } from "@/components/site/logo";
import { SectionHeading } from "@/components/site/section";

const icons = { ad: Megaphone, booking: CalendarPlus, reminder: BellRing, visit: Stethoscope, invoice: Receipt, followup: HeartHandshake, roi: PieChart } as const;

function Node({ n, soon, innerRef }: { n: Dict["home"]["journey"]["nodes"][number]; soon: string; innerRef: React.RefObject<HTMLDivElement | null> }) {
  const Icon = icons[n.key as keyof typeof icons];
  return (
    <div ref={innerRef} className="relative z-10 flex w-full max-w-[15rem] items-center gap-3 rounded-2xl border border-line bg-white p-3 shadow-sm">
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", n.soon ? "bg-violet-50 text-violet-600" : "bg-brand-50 text-brand-700")}>
        <Icon className="size-5" />
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-1.5 text-sm font-semibold">
          {n.title}
          {n.soon && <span className="soon">{soon}</span>}
        </span>
        <span className="block truncate text-xs text-muted">{n.body}</span>
      </span>
    </div>
  );
}

export function Journey({ l }: { l: Locale }) {
  const d = getDict(l);
  const j = d.home.journey;
  const container = useRef<HTMLDivElement>(null);
  const hub = useRef<HTMLDivElement>(null);
  const refs = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const left = j.nodes.slice(0, 3);
  const right = j.nodes.slice(3);
  return (
    <section className="relative py-24 sm:py-28">
      <div aria-hidden className="dots-bg mask-radial absolute inset-0 opacity-60" />
      <div className="container-x relative">
        <SectionHeading eyebrow={j.eyebrow} title={j.title} sub={j.sub} center />
        <BlurFade delay={0.1}>
          <div ref={container} className="relative mx-auto mt-14 grid max-w-5xl items-center gap-4 md:grid-cols-[1fr_auto_1fr] md:gap-16">
            <div className="flex flex-col items-center gap-4 md:items-start">
              {left.map((n, i) => (
                <Node key={n.key} n={n} soon={d.common.soon} innerRef={refs[i]!} />
              ))}
            </div>
            <div ref={hub} className="relative z-10 mx-auto my-4 grid size-28 place-items-center rounded-[2rem] border border-brand-200 bg-white shadow-[0_20px_60px_-15px_rgb(245_158_11/0.5)] md:my-0">
              <span aria-hidden className="absolute inset-0 animate-pulse-ring rounded-[2rem] border-2 border-brand-300" />
              <div className="text-center">
                <LogoMark className="mx-auto size-12" />
                <p className="mt-1 text-xs font-semibold">{j.center}</p>
              </div>
            </div>
            <div className="flex flex-col items-center gap-4 md:items-end">
              {right.map((n, i) => (
                <Node key={n.key} n={n} soon={d.common.soon} innerRef={refs[i + 3]!} />
              ))}
            </div>
            <div className="hidden md:contents">
              {refs.map((r, i) => (
                <AnimatedBeam key={i} containerRef={container} fromRef={r} toRef={hub} curvature={(i % 3 === 1 ? 0 : i % 3 === 0 ? 40 : -40) * (i < 3 ? 1 : -1)} reverse={(i >= 3) !== (d.dir === "rtl")} delay={i * 0.35} duration={4.5} />
              ))}
            </div>
          </div>
        </BlurFade>
      </div>
    </section>
  );
}
