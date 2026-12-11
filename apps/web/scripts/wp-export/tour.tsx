/** WordPress export build only: every tab's text and mock in the HTML, switched by the theme's kc.js. Home: an auto-advancing product tour (one tab per step of a clinic day), each tab showing that module's mock. */
import Link from "next/link";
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
  const Arrow = d.dir === "rtl" ? ArrowLeft : ArrowRight;
  return (
    <section className="bg-white py-24 sm:py-28">
      <div className="container-x">
        <SectionHeading eyebrow={t.eyebrow} title={t.title} sub={t.sub} center />
        <div className="mt-10 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] md:flex-wrap md:justify-center" role="tablist" data-kc-tabs>
          {t.items.map((x, j) => {
            const Icon = featureIcons[x.id as keyof typeof featureIcons];
            const on = j === 0;
            return (
              <button
                key={x.id}
                role="tab"
                aria-selected={on}
                data-kc-tab={j}
                data-on="border-ink bg-ink text-white"
                data-off="border-line bg-white text-muted hover:border-stone-300 hover:text-ink"
                className={cn("relative flex shrink-0 items-center gap-2 overflow-hidden rounded-full border px-4 py-2 text-sm font-medium transition", on ? "border-ink bg-ink text-white" : "border-line bg-white text-muted hover:border-stone-300 hover:text-ink")}
              >
                {Icon && <Icon data-on="text-brand-300" data-off="text-stone-400" className={cn("size-4", on ? "text-brand-300" : "text-stone-400")} />}
                {x.tab}
                <span aria-hidden data-kc-progress className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-brand-400 rtl:origin-right" />
              </button>
            );
          })}
        </div>
        <div className="mt-8 grid items-center gap-8 lg:grid-cols-[1fr_1.5fr]" data-kc-stage data-ms={STEP_MS}>
          <div className="min-h-44" aria-live="polite">
            {t.items.map((cur, i) => (
              <div key={cur.id} data-kc-text={i} hidden={i !== 0} className="kc-fade">
                <p className="text-sm font-semibold text-brand-700">{new Intl.NumberFormat(l === "ar" ? "ar-EG" : "en").format(i + 1)} / {new Intl.NumberFormat(l === "ar" ? "ar-EG" : "en").format(t.items.length)} · {cur.tab}</p>
                <h3 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">{cur.title}</h3>
                <p className="mt-3 max-w-md leading-relaxed text-muted">{cur.body}</p>
                <Link href={href(l, `/features/${cur.id}`)} className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800">
                  {t.more}
                  <Arrow className="size-4" />
                </Link>
              </div>
            ))}
          </div>
          <div className="relative">
            <div aria-hidden className="absolute -inset-6 rounded-[2.5rem] bg-brand-500/10 blur-2xl" />
            <BrowserFrame className="relative">
              <div className="relative h-[22rem] overflow-hidden bg-gradient-to-b from-stone-50 to-white sm:h-[23rem]">
                {t.items.map((cur, i) => (
                  <div key={cur.id} data-kc-mock={i} className={cn("kc-mock absolute inset-0 flex flex-col justify-center overflow-hidden", i === 0 && "kc-on")}>
                    <ModuleMock id={cur.id} m={d.mock} l={l} />
                  </div>
                ))}
              </div>
            </BrowserFrame>
          </div>
        </div>
      </div>
    </section>
  );
}
