"use client";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarCheck2, CalendarDays, Check, CircleDollarSign, Megaphone } from "lucide-react";
import { getDict } from "@/content";
import type { Locale } from "@/lib/site";
import { appLinks, DEMO_URL, href } from "@/lib/site";
import { specialtyList } from "@/content/specialties";
import { doctorsCopy } from "@/content/doctors";
import { photoNote } from "@/content/photos";
import { specialtyIcons } from "@/components/site/specialty-icons";
import { BlurFade } from "@/components/magic/blur-fade";
import { ShinyBadge } from "@/components/magic/shiny-badge";
import { Photo } from "@/components/site/photo";
import { tones, Toast } from "@/components/mock/mocks";
import { cn } from "@/lib/cn";

/**
 * Hero for doctors: the outcome in words on one side, real people in a real clinic on the other,
 * with a slice of the app (today's visits) on top of the photo so it reads "this is your day".
 * The headline and photo are not animated in, so they paint at once (LCP).
 */
export function Hero({ l }: { l: Locale }) {
  const d = getDict(l);
  const rtl = d.dir === "rtl";
  const Arrow = rtl ? ArrowLeft : ArrowRight;
  const h = d.home.hero;
  const c = doctorsCopy[l].hero;
  return (
    <section className="relative overflow-hidden bg-ink pb-20 pt-28 text-white sm:pt-32">
      <div aria-hidden className="grid-bg absolute inset-0 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,#000_40%,transparent_100%)]" />
      <div aria-hidden className="absolute -top-48 start-1/4 h-[36rem] w-[50rem] -translate-x-1/2 animate-glow rounded-full bg-[radial-gradient(closest-side,rgb(245_158_11/0.3),transparent)] rtl:translate-x-1/2" />

      <div className="container-x relative grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10">
        <div className="text-center lg:text-start">
          <ShinyBadge dark>{h.badge}</ShinyBadge>
          <h1 className="h-display mt-6">
            {h.title}
            <br />
            <span className="light-gradient-text pb-2">{h.highlight}</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg lg:mx-0">{h.sub}</p>
          <div className="mt-9 flex flex-wrap justify-center gap-3 lg:justify-start">
            <a href={appLinks.signUp} className="btn-brand px-7 py-3.5 text-base">
              {h.cta}
              <Arrow className="size-4" />
            </a>
            <a href={DEMO_URL} target="_blank" rel="noopener" className="btn-ghost-dark px-6">
              <CalendarDays className="size-4" />
              {d.common.bookDemo}
            </a>
          </div>
          <ul className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-white/75 lg:justify-start">
            {h.trust.map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <Check className="size-4 text-brand-300" />
                {t}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div aria-hidden className="absolute -inset-6 rounded-[2.5rem] bg-brand-500/15 blur-2xl" />
          <figure className="relative aspect-[4/5] overflow-hidden rounded-[2rem] ring-1 ring-white/15 sm:aspect-[5/5] lg:aspect-[4/5]">
            <Photo k="two-doctors" l={l} priority sizes="(min-width: 1024px) 460px, (min-width: 640px) 448px, 92vw" />
            <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink/80 to-transparent" />
            <figcaption className="absolute start-4 top-3 rounded-full bg-black/35 px-2 py-0.5 text-[10px] text-white/80 backdrop-blur">{photoNote[l]}</figcaption>
          </figure>
          {/* A slice of the app over the photo: today's visits, as in the real dashboard. */}
          <div className="absolute -bottom-6 start-3 w-[17rem] rounded-2xl border border-black/5 bg-white p-3.5 text-ink shadow-2xl shadow-black/40 sm:-start-8 sm:w-72">
            <div className="flex items-center gap-2">
              <span className="grid size-7 place-items-center rounded-lg bg-brand-100 text-brand-800"><CalendarCheck2 className="size-4" /></span>
              <div className="min-w-0">
                <p className="text-xs font-semibold">{c.today}</p>
                <p className="text-[11px] text-muted">{c.todayValue}</p>
              </div>
            </div>
            <ul className="mt-3 space-y-1.5">
              {d.mock.rows.slice(0, 3).map((r) => (
                <li key={r.name} className="flex items-center gap-2 rounded-lg bg-stone-50 px-2 py-1.5 text-[11px]">
                  <span className="w-9 shrink-0 font-medium tabular-nums text-muted">{r.time}</span>
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-semibold">{r.name}</span>
                    <span className="text-muted"> · {r.svc}</span>
                  </span>
                  <span className={cn("shrink-0 rounded-full px-1.5 py-0.5 text-[10px] ring-1", tones[r.tone])}>{r.st}</span>
                </li>
              ))}
            </ul>
          </div>
          <Toast icon={Megaphone} tone="sky" text={d.mock.newBooking} className="-end-4 top-8 lg:-end-10" delay={0.8} />
          <Toast icon={CircleDollarSign} tone="emerald" text={d.mock.paid} className="-end-2 top-1/2 lg:-end-8" delay={1.2} />
        </div>
      </div>

      <div className="container-x relative mt-16">
        <BlurFade delay={0.1}>
          <div className="mx-auto max-w-4xl text-center">
            <p className="text-sm font-medium text-white/70">{h.pick}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {specialtyList.map((x) => {
                const Icon = specialtyIcons[x.slug];
                return (
                  <Link key={x.slug} href={href(l, `/specialties/${x.slug}`)} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-2 text-sm text-white/85 transition hover:border-brand-400/60 hover:bg-brand-500/10 hover:text-white">
                    <Icon className="size-4 text-brand-300" />
                    {x[l].name}
                  </Link>
                );
              })}
            </div>
          </div>
        </BlurFade>
      </div>
    </section>
  );
}
