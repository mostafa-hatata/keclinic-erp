import { CalendarDays, MessageCircle, TrendingUp } from "lucide-react";
import { SPECIALTIES } from "@keclinic/db/templates";
import { getI18n } from "@/lib/i18n";
import { authDictionaries } from "@/lib/dict-auth";
import { directoryDict, isDirSpecialty } from "@/lib/dict-directory";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { LangToggle } from "./lang-toggle";
import { ThemeIconButton } from "./theme-toggle";

const tones: Record<string, { bar: string; chip: string }> = {
  green: { bar: "bg-emerald-400", chip: "bg-emerald-400/15 text-emerald-300" },
  amber: { bar: "bg-brand-300", chip: "bg-brand-300/15 text-brand-200" },
  sky: { bar: "bg-sky-400", chip: "bg-sky-400/15 text-sky-300" },
  violet: { bar: "bg-violet-400", chip: "bg-violet-400/15 text-violet-300" },
};

/**
 * Auth and onboarding frame. With `panel` (sign-in / sign-up) the form sits on the start side and a
 * dark product panel fills the other half; without it the content is centred on the full width.
 */
export async function AuthShell({ lang, children, panel = true }: { brand?: string; lang: string; children: React.ReactNode; panel?: boolean }) {
  const { locale } = await getI18n();
  const a = authDictionaries[locale];
  const p = a.panel;
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://keclinic.online";
  // names in the page language (ru/de come from the directory dictionary; anything it lacks stays English)
  const spec = directoryDict[locale].spec;
  const specialties = SPECIALTIES.map((s) => (locale === "ar" ? s.nameAr : isDirSpecialty(s.key) ? spec[s.key] : s.nameEn));

  return (
    <main className={cn("min-h-dvh", panel && "lg:grid lg:grid-cols-2")}>
      <div className="relative isolate flex min-h-dvh flex-col overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[28rem] bg-[radial-gradient(55%_60%_at_50%_0%,var(--color-brand-100),transparent)] opacity-80 dark:opacity-25" />
        <header className="flex items-center justify-between px-5 py-4 sm:px-8">
          <a href={site} aria-label="KeClinic"><Logo /></a>
          <div className="flex items-center gap-1">
            <ThemeIconButton labels={a.theme} />
            <LangToggle label={lang} />
          </div>
        </header>
        <div className="flex flex-1 flex-col items-center justify-center px-5 py-8 sm:px-8">{children}</div>
        <footer className="flex items-center justify-between gap-4 px-5 py-5 text-xs text-muted sm:px-8">
          <span>© {new Date().getFullYear()} {a.rights}</span>
          <a href={site} className="hover:text-ink" dir="ltr">keclinic.online</a>
        </footer>
      </div>

      {panel && (
        <aside className="relative isolate hidden overflow-hidden bg-night text-white lg:flex lg:flex-col">
          {/* backdrop: soft grid, amber glow, faint violet */}
          <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(255_255_255/0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.045)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_at_60%_40%,black_20%,transparent_75%)]" />
          <div aria-hidden className="animate-aurora absolute -top-48 end-[-10%] -z-10 size-[38rem] rounded-full bg-[radial-gradient(closest-side,rgb(245_158_11/0.32),transparent)] blur-2xl motion-reduce:animate-none" />
          <div aria-hidden className="absolute -bottom-48 start-[-10%] -z-10 size-[30rem] rounded-full bg-violet-600/15 blur-3xl" />

          <div className="flex flex-1 flex-col justify-center px-10 py-12 xl:px-16">
            <div className="mx-auto w-full max-w-lg">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-white/70">
                <span className="size-1.5 rounded-full bg-brand-300" />
                {p.kicker}
              </span>
              <h2 className="mt-5 text-balance text-4xl font-semibold leading-[1.15] tracking-tight xl:text-[2.6rem]">{p.title}</h2>
              <p className="mt-4 max-w-md text-base leading-relaxed text-white/60">{p.sub}</p>

              {/* product preview: an example day, not live data */}
              <div className="relative mt-10" aria-label={p.example}>
                <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-4 pb-12 shadow-2xl shadow-black/40 backdrop-blur-md">
                  <div className="mb-3 flex items-center justify-between px-1">
                    <span className="flex items-center gap-2 text-sm font-medium"><CalendarDays className="size-4 text-brand-300" />{p.today}</span>
                    <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-xs text-white/60">{p.count}</span>
                  </div>
                  <ul className="space-y-1.5">
                    {p.rows.map((r) => {
                      const tone = tones[r.tone] ?? tones.amber!;
                      return (
                        <li key={r.time} className="flex items-center gap-3 rounded-xl bg-white/[0.03] px-3 py-2.5">
                          <span className="w-11 shrink-0 text-xs tabular-nums text-white/50" dir="ltr">{r.time}</span>
                          <span className={cn("h-8 w-1 shrink-0 rounded-full", tone.bar)} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium">{r.name}</span>
                            <span className="block truncate text-xs text-white/50">{r.what}</span>
                          </span>
                          <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium", tone.chip)}>{r.status}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="absolute -bottom-6 end-[-1rem] flex items-center gap-2 rounded-xl border border-white/10 bg-[#13131a]/90 px-3 py-2 text-xs shadow-xl backdrop-blur xl:end-[-1.75rem]">
                  <span className="grid size-6 place-items-center rounded-full bg-emerald-500/20 text-emerald-300"><MessageCircle className="size-3.5" /></span>
                  {p.reminder}
                </div>
                <div className="absolute -bottom-9 start-[-1rem] rounded-xl border border-white/10 bg-[#13131a]/90 px-4 py-3 shadow-xl backdrop-blur xl:start-[-1.75rem]">
                  <span className="block text-[11px] text-white/50">{p.collected}</span>
                  <span className="mt-0.5 flex items-center gap-2 text-lg font-semibold tabular-nums">
                    {p.amount}
                    <TrendingUp className="size-4 text-emerald-300" />
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* every specialty, scrolling */}
          <div className="border-t border-white/10 py-5">
            <p className="mb-3 px-10 text-xs text-white/40 xl:px-16">{p.specialties}</p>
            {/* soft fade on both ends so chips never look cut off at the panel edge (prefixed for Safari) */}
            <div className="flex overflow-hidden [-webkit-mask-image:linear-gradient(to_right,transparent,black_18%,black_82%,transparent)] [mask-image:linear-gradient(to_right,transparent,black_18%,black_82%,transparent)]" dir="ltr">
              {[0, 1].map((k) => (
                // each list carries its own trailing pe-2, so one loop is exactly -100% (no extra gap = no jump)
                <ul key={k} aria-hidden={k === 1} className="flex shrink-0 animate-marquee gap-2 pe-2 [--duration:40s] motion-reduce:animate-none" style={{ ["--gap" as string]: "0px" }}>
                  {specialties.map((s) => (
                    <li key={s} className="whitespace-nowrap rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-white/70">{s}</li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </aside>
      )}
    </main>
  );
}
