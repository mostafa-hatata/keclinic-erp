import { ArrowLeft, ArrowRight, CalendarDays } from "lucide-react";
import type { Dict } from "@/content/ar";
import { appLinks, DEMO_URL, type Locale } from "@/lib/site";
import { cn } from "@/lib/cn";
import { photoNote } from "@/content/photos";
import { Photo } from "./photo";
import { BlurFade } from "@/components/magic/blur-fade";
import { BorderBeam } from "@/components/magic/border-beam";

/** Closing call to action. `photo` (home) puts a doctor beside the copy on wide screens. */
export function CtaBand({ d, title, sub, photo = false }: { d: Dict; title?: string; sub?: string; photo?: boolean }) {
  const Arrow = d.dir === "rtl" ? ArrowLeft : ArrowRight;
  const l = d.locale as Locale;
  return (
    <section className="container-x py-20">
      <BlurFade>
        <div className="relative overflow-hidden rounded-[2rem] bg-ink px-6 py-14 text-center text-white sm:px-12 sm:py-20">
          <div aria-hidden className="grid-bg mask-radial absolute inset-0" />
          <div aria-hidden className="absolute -top-24 start-1/2 size-[28rem] -translate-x-1/2 animate-glow rounded-full bg-brand-500/25 blur-3xl rtl:translate-x-1/2" />
          <BorderBeam size={260} duration={12} />
          <div className={cn("relative", photo && "lg:grid lg:grid-cols-[1fr_16rem] lg:items-center lg:gap-10 lg:text-start")}>
            <div>
            <h2 className={cn("h-section mx-auto max-w-2xl", photo && "lg:mx-0")}>{title ?? d.home.final.title}</h2>
            <p className={cn("mx-auto mt-4 max-w-xl text-white/60 sm:text-lg", photo && "lg:mx-0")}>{sub ?? d.home.final.sub}</p>
            <div className={cn("mt-8 flex flex-wrap justify-center gap-3", photo && "lg:justify-start")}>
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
            {photo ? (
              <figure className="relative mx-auto mt-10 hidden aspect-square w-64 overflow-hidden rounded-[1.75rem] ring-1 ring-white/15 lg:mt-0 lg:block">
                <Photo k="doctor-portrait" l={l} sizes="256px" />
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 pb-2 pt-6 text-[10px] text-white/70">{photoNote[l]}</figcaption>
              </figure>
            ) : null}
          </div>
        </div>
      </BlurFade>
    </section>
  );
}
