"use client";
import { useRef } from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ArrowLeft, ArrowRight, Boxes, CalendarDays, Check, CircleDollarSign, Megaphone } from "lucide-react";
import { getDict } from "@/content";
import type { Locale } from "@/lib/site";
import { appLinks, DEMO_URL, href } from "@/lib/site";
import { specialtyList } from "@/content/specialties";
import { specialtyIcons } from "@/components/site/specialty-icons";
import { BlurFade } from "@/components/magic/blur-fade";
import { BorderBeam } from "@/components/magic/border-beam";
import { BrowserFrame } from "@/components/magic/browser-frame";
import { ShinyBadge } from "@/components/magic/shiny-badge";
import { DashboardMock, PhoneReminderMock, Toast } from "@/components/mock/mocks";

export function Hero({ l }: { l: Locale }) {
  const d = getDict(l);
  const rtl = d.dir === "rtl";
  const Arrow = rtl ? ArrowLeft : ArrowRight;
  const h = d.home.hero;
  const shot = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  // The product shot starts tilted back and settles flat as it scrolls into view.
  const { scrollYProgress } = useScroll({ target: shot, offset: ["start end", "center center"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], [reduce ? 0 : 18, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [reduce ? 1 : 0.92, 1]);
  return (
    <section className="relative overflow-hidden bg-ink pb-24 pt-28 text-white sm:pt-32">
      <div aria-hidden className="grid-bg absolute inset-0 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,#000_40%,transparent_100%)]" />
      <div aria-hidden className="absolute -top-48 start-1/2 h-[36rem] w-[60rem] -translate-x-1/2 animate-glow rounded-full bg-[radial-gradient(closest-side,rgb(245_158_11/0.35),transparent)] rtl:translate-x-1/2" />
      <div aria-hidden className="absolute -bottom-40 -end-40 size-[28rem] rounded-full bg-violet-600/10 blur-3xl" />

      <div className="container-x relative text-center">
        <BlurFade>
          <ShinyBadge dark>{h.badge}</ShinyBadge>
        </BlurFade>
        <BlurFade delay={0.05}>
          <h1 className="h-display mx-auto mt-6 max-w-4xl">
            {h.title}
            <br />
            <span className="light-gradient-text pb-2">{h.highlight}</span>
          </h1>
        </BlurFade>
        <BlurFade delay={0.12}>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-white/65 sm:text-lg">{h.sub}</p>
        </BlurFade>
        <BlurFade delay={0.18}>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <a href={appLinks.signUp} className="btn-brand px-7 py-3.5 text-base">
              {h.cta}
              <Arrow className="size-4" />
            </a>
            <a href={DEMO_URL} target="_blank" rel="noopener" className="btn-ghost-dark px-6">
              <CalendarDays className="size-4" />
              {d.common.bookDemo}
            </a>
          </div>
          <ul className="mx-auto mt-6 flex max-w-3xl flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-white/70">
            {h.trust.map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <Check className="size-4 text-brand-300" />
                {t}
              </li>
            ))}
          </ul>
        </BlurFade>
        <BlurFade delay={0.22}>
          <div className="mx-auto mt-10 max-w-4xl">
            <p className="text-xs font-medium text-white/45">{h.pick}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {specialtyList.map((x) => {
                const Icon = specialtyIcons[x.slug];
                return (
                  <Link key={x.slug} href={href(l, `/specialties/${x.slug}`)} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/80 transition hover:border-brand-400/60 hover:bg-brand-500/10 hover:text-white">
                    <Icon className="size-3.5 text-brand-300" />
                    {x[l].name}
                  </Link>
                );
              })}
            </div>
          </div>
        </BlurFade>
      </div>

      <div className="container-x relative mt-16">
        <BlurFade delay={0.25} y={40}>
          <motion.div ref={shot} style={{ rotateX, scale, transformPerspective: 1200 }} className="relative mx-auto max-w-4xl origin-top">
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
          </motion.div>
          <p className="mt-16 text-center text-[11px] text-white/30">{d.common.illustration}</p>
        </BlurFade>
      </div>
    </section>
  );
}
