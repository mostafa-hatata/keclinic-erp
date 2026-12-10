import { BlurFade } from "@/components/magic/blur-fade";

/** Dark hero band for inner pages, in the sister sites' style: grid, amber glow, tight headline. */
export function PageHero({ eyebrow, title, sub, children }: { eyebrow: string; title: string; sub: string; children?: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-ink pb-20 pt-36 text-white sm:pt-40">
      <div aria-hidden className="grid-bg mask-radial absolute inset-0" />
      <div aria-hidden className="absolute -top-40 start-1/2 h-[30rem] w-[44rem] -translate-x-1/2 animate-glow rounded-full bg-brand-500/20 blur-3xl rtl:translate-x-1/2" />
      <div className="container-x relative text-center">
        <BlurFade>
          <span className="eyebrow-dark">{eyebrow}</span>
        </BlurFade>
        <BlurFade delay={0.05}>
          <h1 className="h-display mx-auto mt-5 max-w-3xl">{title}</h1>
        </BlurFade>
        <BlurFade delay={0.1}>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/60 sm:text-lg">{sub}</p>
        </BlurFade>
        {children}
      </div>
    </section>
  );
}
