import { Check } from "lucide-react";
import { getI18n } from "@/lib/i18n";
import { shellDictionaries } from "@/lib/dict-shell";
import { Logo } from "./logo";
import { LangToggle } from "./lang-toggle";

/**
 * Auth and onboarding frame. With `panel` (sign-in / sign-up) it splits into the form and a dark
 * brand panel in the style of the marketing site; without it the content gets the full width.
 */
export async function AuthShell({ lang, children, panel = true }: { brand?: string; lang: string; children: React.ReactNode; panel?: boolean }) {
  const { locale } = await getI18n();
  const a = shellDictionaries[locale].auth;
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://keclinic.online";
  return (
    <main className={panel ? "grid min-h-dvh lg:grid-cols-[1fr_1.05fr]" : "min-h-dvh"}>
      <div className="relative grid place-items-center overflow-hidden px-4 pb-10 pt-24">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_45%_at_50%_0%,var(--color-brand-100),transparent)]" />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-5">
          <a href={site} aria-label="KeClinic"><Logo /></a>
          <LangToggle label={lang} />
        </div>
        {children}
      </div>
      {panel && (
        <aside className="relative hidden overflow-hidden bg-night p-12 text-white lg:flex lg:flex-col lg:justify-between">
          <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.05)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_80%)]" />
          <div aria-hidden className="animate-aurora absolute -top-40 end-0 size-[34rem] rounded-full bg-[radial-gradient(closest-side,rgb(245_158_11/0.35),transparent)] blur-2xl" />
          <div aria-hidden className="absolute -bottom-40 start-0 size-[26rem] rounded-full bg-violet-600/15 blur-3xl" />
          <Logo dark className="relative" />
          <div className="relative max-w-md">
            <h2 className="text-4xl font-semibold leading-tight tracking-tight">{a.title}</h2>
            <ul className="mt-8 space-y-4">
              {a.points.map((p) => (
                <li key={p} className="flex items-center gap-3 text-white/80">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-400/15 text-brand-300 ring-1 ring-brand-300/30"><Check className="size-4" /></span>
                  {p}
                </li>
              ))}
            </ul>
            <div className="mt-10 rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur">
              <div className="flex items-end gap-1.5" dir="ltr" aria-hidden>
                {[30, 44, 38, 56, 50, 64, 60, 76, 70, 88, 82, 96].map((h, i) => (
                  <span key={i} className="flex-1 rounded-t-md bg-gradient-to-t from-brand-500 to-brand-300" style={{ height: h * 0.9 }} />
                ))}
              </div>
            </div>
          </div>
          <p className="relative text-xs text-white/40">{a.foot} · <span dir="ltr">{a.site}</span></p>
        </aside>
      )}
    </main>
  );
}
