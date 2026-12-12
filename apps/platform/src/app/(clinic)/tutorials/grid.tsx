"use client";
import { intlTag } from "@/lib/locale";
import Image from "next/image";
import { Play } from "lucide-react";
import type { Locale } from "@/lib/dictionaries";
import { tutorialsDict } from "@/lib/dict-tutorials";
import { TUTORIALS, tutorialSrc } from "@/lib/tutorials";
import { TutorialPlayer, useTutorial } from "@/components/tutorial-player";

export function TutorialGrid({ locale }: { locale: Locale }) {
  const d = tutorialsDict[locale];
  const [playing, play] = useTutorial();
  const tag = intlTag(locale);
  return (
    <>
      <TutorialPlayer locale={locale} id={playing} onClose={() => play(null)} />
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {TUTORIALS.map((t) => (
          <li key={t.id}>
            <button type="button" onClick={() => play(t.id)} className="card group block w-full overflow-hidden text-start transition hover:-translate-y-0.5 hover:shadow-lg">
              <span className="relative block aspect-video overflow-hidden bg-stone-100">
                <Image src={tutorialSrc(t.id).poster} alt="" fill sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover object-top transition duration-500 group-hover:scale-[1.03]" />
                <span className="absolute inset-0 grid place-items-center bg-night/10 transition group-hover:bg-night/25">
                  <span className="grid size-14 place-items-center rounded-full bg-brand-400 text-night shadow-xl ring-4 ring-white/60 transition group-hover:scale-110">
                    <Play className="size-6 translate-x-0.5 fill-current" />
                  </span>
                </span>
                {!t.voiced && <span className="absolute bottom-2 start-2 rounded-md bg-night/80 px-1.5 py-0.5 text-[11px] font-medium text-white">{d.captionsOnly}</span>}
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
      <p className="text-xs text-muted">{d.credit}</p>
    </>
  );
}
