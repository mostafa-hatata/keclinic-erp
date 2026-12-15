import { Check } from "lucide-react";
import type { Dict } from "@/content/ar";
import { doctorsCopy } from "@/content/doctors";
import { photoNote } from "@/content/photos";
import type { Locale } from "@/lib/site";
import { BlurFade } from "@/components/magic/blur-fade";
import { SectionHeading } from "@/components/site/section";
import { Photo } from "@/components/site/photo";

/** Home: one photo card per person in the clinic (doctor, front desk, owner, patient) and what changes for them. */
export function Team({ d }: { d: Dict }) {
  const l = d.locale as Locale;
  const t = doctorsCopy[l].team;
  return (
    <section className="bg-white py-24 sm:py-28">
      <div className="container-x">
        <SectionHeading eyebrow={t.eyebrow} title={t.title} sub={t.sub} center />
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {t.roles.map((r, i) => (
            <BlurFade key={r.key} delay={i * 0.06} className="h-full">
              <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-canvas transition hover:-translate-y-1 hover:shadow-xl hover:shadow-stone-900/10">
                <div className="relative aspect-[4/3] overflow-hidden">
                  <Photo k={r.photo} l={l} sizes="(min-width: 1024px) 270px, (min-width: 640px) 45vw, 92vw" className="transition duration-500 group-hover:scale-[1.03]" />
                  <span className="absolute start-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-ink shadow">{r.who}</span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-lg font-semibold leading-snug">{r.title}</h3>
                  <ul className="mt-4 space-y-2.5">
                    {r.points.map((p) => (
                      <li key={p} className="flex items-start gap-2.5 text-sm leading-relaxed text-stone-700">
                        <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700"><Check className="size-3" /></span>
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            </BlurFade>
          ))}
        </div>
        <p className="mt-6 text-center text-[11px] text-muted">{photoNote[l]}</p>
      </div>
    </section>
  );
}
