"use client";
import { intlTag } from "@/lib/locale";
import Image from "next/image";
import { useMemo, useState } from "react";
import { Play, Search } from "lucide-react";
import type { Locale } from "@/lib/dictionaries";
import { tutorialsDict } from "@/lib/dict-tutorials";
import { TUTORIALS, tutorialSrc, type Tutorial } from "@/lib/tutorials";
import type { TutorialSection } from "@/lib/dict-tutorials";
import { TutorialPlayer, useTutorial } from "@/components/tutorial-player";

export function TutorialGrid({ locale }: { locale: Locale }) {
  const d = tutorialsDict[locale];
  const [playing, play] = useTutorial();
  const tag = intlTag(locale);
  const [q, setQ] = useState("");
  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const shown = TUTORIALS.filter((t) => t.seconds > 0 && (!needle || `${d.items[t.id].t} ${d.items[t.id].h}`.toLowerCase().includes(needle)));
    const by = new Map<TutorialSection, Tutorial[]>();
    for (const t of shown) by.set(t.section, [...(by.get(t.section) ?? []), t]);
    return [...by.entries()];
  }, [q, d]);
  const anyVoiced = TUTORIALS.some((t) => t.voiced);
  return (
    <>
      <TutorialPlayer locale={locale} id={playing} onClose={() => play(null)} />
      <label className="relative block max-w-sm">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={d.searchVideos} className="input w-full ps-9" />
      </label>
      {groups.map(([section, list]) => (
        <section key={section} className="space-y-3">
          <h2 className="flex items-baseline gap-2 text-lg font-semibold">
            {d.sections[section]}
            <span className="text-xs font-normal text-muted">{d.count(list.length)}</span>
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((t) => (
          <li key={t.id}>
            <button type="button" onClick={() => play(t.id)} className="card group block w-full overflow-hidden text-start transition hover:-translate-y-0.5 hover:shadow-lg">
              <span className="relative block aspect-video overflow-hidden bg-stone-100">
                <Image src={tutorialSrc(t.id).poster} alt="" fill sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover object-top transition duration-500 group-hover:scale-[1.03]" />
                <span className="absolute inset-0 grid place-items-center bg-night/10 transition group-hover:bg-night/25">
                  <span className="grid size-14 place-items-center rounded-full bg-brand-400 text-night shadow-xl ring-4 ring-white/60 transition group-hover:scale-110">
                    <Play className="size-6 translate-x-0.5 fill-current" />
                  </span>
                </span>
                <span className="absolute bottom-2 end-2 rounded-md bg-night/80 px-1.5 py-0.5 text-[11px] font-medium text-white tabular-nums">
                  {`${new Intl.NumberFormat(tag).format(Math.floor(t.seconds / 60))}:${new Intl.NumberFormat(tag, { minimumIntegerDigits: 2 }).format(t.seconds % 60)}`}
                </span>
              </span>
              <span className="block p-4">
                <span className="block font-semibold">{d.items[t.id].t}</span>
                <span className="mt-0.5 block text-sm text-muted">{d.items[t.id].h}</span>
              </span>
            </button>
          </li>
            ))}
          </ul>
        </section>
      ))}
      {anyVoiced && <p className="text-xs text-muted">{d.credit}</p>}
    </>
  );
}
