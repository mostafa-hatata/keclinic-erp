"use client";
import { ArrowLeft, ArrowRight, Boxes, CalendarDays, CircleDollarSign, Megaphone } from "lucide-react";
import type { Dict } from "@/content/ar";
import { getDict } from "@/content";
import type { Locale } from "@/lib/site";
import { appLinks, DEMO_URL } from "@/lib/site";
import { BlurFade } from "@/components/magic/blur-fade";
import { BorderBeam } from "@/components/magic/border-beam";
import { BrowserFrame } from "@/components/magic/browser-frame";
import { ShinyBadge } from "@/components/magic/shiny-badge";
import { WordRotate } from "@/components/magic/word-rotate";
import { DashboardMock, PhoneReminderMock, Toast } from "@/components/mock/mocks";

export function Hero({ l }: { l: Locale }) {
  const d = getDict(l);
  const rtl = d.dir === "rtl";
  const Arrow = rtl ? ArrowLeft : ArrowRight;
  const h = d.home.hero;
  return (
    <section className="relative overflow-hidden bg-ink pb-24 pt-32 text-white sm:pt-40">
      <div aria-hidden className="grid-bg absolute inset-0 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,#000_40%,transparent_100%)]" />
      <div aria-hidden className="absolute -top-48 start-1/2 h-[36rem] w-[60rem] -translate-x-1/2 animate-glow rounded-full bg-[radial-gradient(closest-side,rgb(245_158_11/0.35),transparent)] rtl:translate-x-1/2" />
      <div aria-hidden className="absolute -bottom-40 -end-40 size-[28rem] rounded-full bg-violet-600/10 blur-3xl" />

      <div className="container-x relative text-center">
        <BlurFade>
          <ShinyBadge dark>{h.badge}</ShinyBadge>
        </BlurFade>
        <BlurFade delay={0.05}>
          <h1 className="h-display mx-auto mt-6 max-w-4xl">
            {h.lead}{" "}
            <WordRotate words={h.words} className="light-gradient-text pb-2" />
            <br />
            <span className="text-white/90">{h.tail}</span>
          </h1>
        </BlurFade>
        <BlurFade delay={0.12}>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-white/60 sm:text-lg">{h.sub}</p>
        </BlurFade>
        <BlurFade delay={0.18}>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <a href={appLinks.signUp} className="btn-brand px-6">
              {d.common.startFree}
              <Arrow className="size-4" />
            </a>
            <a href={DEMO_URL} target="_blank" rel="noopener" className="btn-ghost-dark px-6">
              <CalendarDays className="size-4" />
              {d.common.bookDemo}
            </a>
          </div>
          <p className="mt-4 text-xs text-white/40">{d.common.trialNote}</p>
        </BlurFade>
      </div>

      <div className="container-x relative mt-16">
        <BlurFade delay={0.25} y={40}>
          <div className="relative mx-auto max-w-4xl">
            <div aria-hidden className="absolute -inset-8 rounded-[2.5rem] bg-brand-500/15 blur-2xl" />
            <div className="relative rounded-[1.4rem] p-px">
              <BrowserFrame className="relative">
                <DashboardMock m={d.mock} rtl={rtl} />
              </BrowserFrame>
              <BorderBeam size={300} duration={11} />
            </div>
            <Toast icon={Megaphone} tone="sky" text={d.mock.newBooking} className="-start-10 top-10" delay={1.2} />
            <Toast icon={Boxes} tone="red" text={d.mock.lowStock} className="-start-6 bottom-8" delay={1.6} />
            <Toast icon={CircleDollarSign} tone="emerald" text={d.mock.paid} className="-end-8 -top-5" delay={2} />
            <div className="absolute -bottom-24 -end-4 hidden animate-float md:block lg:-end-28">
              <PhoneReminderMock m={d.mock} />
            </div>
          </div>
          <p className="mt-16 text-center text-[11px] text-white/30">{d.common.illustration}</p>
        </BlurFade>
      </div>
    </section>
  );
}
