import { ArrowLeft, ArrowRight, CalendarDays } from "lucide-react";
import type { Dict } from "@/content/ar";
import { appLinks, DEMO_URL } from "@/lib/site";
import { BlurFade } from "@/components/magic/blur-fade";
import { BorderBeam } from "@/components/magic/border-beam";

export function CtaBand({ d, title, sub }: { d: Dict; title?: string; sub?: string }) {
  const Arrow = d.dir === "rtl" ? ArrowLeft : ArrowRight;
  return (
    <section className="container-x py-20">
      <BlurFade>
        <div className="relative overflow-hidden rounded-[2rem] bg-ink px-6 py-14 text-center text-white sm:px-12 sm:py-20">
          <div aria-hidden className="grid-bg mask-radial absolute inset-0" />
          <div aria-hidden className="absolute -top-24 start-1/2 size-[28rem] -translate-x-1/2 animate-glow rounded-full bg-brand-500/25 blur-3xl rtl:translate-x-1/2" />
          <BorderBeam size={260} duration={12} />
          <div className="relative">
            <h2 className="h-section mx-auto max-w-2xl">{title ?? d.home.final.title}</h2>
            <p className="mx-auto mt-4 max-w-xl text-white/60 sm:text-lg">{sub ?? d.home.final.sub}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <a href={appLinks.signUp} className="btn-brand px-6">
                {d.common.startFree}
                <Arrow className="size-4" />
              </a>
              <a href={DEMO_URL} target="_blank" rel="noopener" className="btn-ghost-dark px-6">
                <CalendarDays className="size-4" />
                {d.common.bookDemo}
              </a>
            </div>
            <p className="mt-5 text-xs text-white/40">{d.common.trialNote}</p>
          </div>
        </div>
      </BlurFade>
    </section>
  );
}
