"use client";
import { useActionState, useEffect, useState } from "react";
import { Check, Monitor, Smartphone } from "lucide-react";
import type { MarketingDict } from "@/lib/dict-marketing";
import { SITE_SPECIALTIES, SITE_TEMPLATES, type SiteSpecialty, type SiteTemplate } from "@/lib/marketing/site-content";
import { cn } from "@/lib/utils";
import { saveSite } from "@/server/actions/marketing";

type Show = { prices: boolean; doctors: boolean; hours: boolean; faq: boolean; form: boolean; cases: boolean };
type State = { template: SiteTemplate; primary: string; accent: string; specialty: SiteSpecialty; lang: "ar" | "en"; headline: string; subheadline: string; about: string; show: Show };
type Defaults = Record<string, { ar: { headline: string; sub: string; about: string }; en: { headline: string; sub: string; about: string }; palette: { primary: string; accent: string } }>;

/** Website builder: template, colours and texts on the left, a live preview of the real site on the right. */
export function SiteEditor({
  slug,
  editable,
  initial,
  palettes,
  defaults,
  t,
}: {
  slug: string | null;
  editable: boolean;
  initial: State;
  palettes: { key: string; primary: string; accent: string }[];
  defaults: Defaults;
  t: MarketingDict["site"] & { save: string; saved: string; errors: Record<string, string> };
}) {
  const [s, set] = useState(initial);
  const [device, setDevice] = useState<"desktop" | "phone">("desktop");
  const [result, action, pending] = useActionState(saveSite, null);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (result?.ok) setVersion((v) => v + 1);
  }, [result]);
  // Colour pickers fire on every move: wait until the colour settles before reloading the preview.
  const [pv, setPv] = useState({ p: s.primary, a: s.accent });
  useEffect(() => {
    const id = setTimeout(() => setPv({ p: s.primary, a: s.accent }), 400);
    return () => clearTimeout(id);
  }, [s.primary, s.accent]);
  const src = (template: SiteTemplate) => (slug ? `/site/${slug}?preview=1&t=${template}&p=${pv.p.slice(1)}&a=${pv.a.slice(1)}&v=${version}` : "about:blank");
  const def = defaults[s.specialty]![s.lang];

  return (
    <form action={action} className="grid gap-6 xl:grid-cols-[420px_1fr]">
      <input type="hidden" name="template" value={s.template} />
      <input type="hidden" name="primary" value={s.primary} />
      <input type="hidden" name="accent" value={s.accent} />
      <fieldset disabled={!editable} className="space-y-5">
        <section className="card p-5">
          <h2 className="mb-3 font-semibold">{t.template}</h2>
          <div className="grid grid-cols-2 gap-3">
            {SITE_TEMPLATES.map((k) => (
              <button
                type="button"
                key={k}
                onClick={() => set({ ...s, template: k })}
                className={cn("group overflow-hidden rounded-xl border text-start transition", s.template === k ? "border-brand-600 ring-2 ring-brand-600/30" : "border-line hover:border-brand-300")}
              >
                <div className="pointer-events-none relative h-28 overflow-hidden bg-zinc-50">
                  {slug && <iframe src={src(k)} title={t.templates[k]} loading="lazy" tabIndex={-1} className="absolute left-0 top-0 h-[700px] w-[1100px] origin-top-left scale-[0.17] rtl:left-auto rtl:right-0 rtl:origin-top-right" />}
                </div>
                <div className="flex items-center justify-between gap-2 px-3 py-2">
                  <div>
                    <p className="text-sm font-semibold">{t.templates[k]}</p>
                    <p className="text-[11px] text-muted">{t.templateHints[k]}</p>
                  </div>
                  {s.template === k && <Check className="size-4 shrink-0 text-brand-600" />}
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <h2 className="mb-3 font-semibold">{t.colors}</h2>
          <div className="flex flex-wrap gap-2">
            {palettes.map((p) => (
              <button
                type="button"
                key={p.key}
                onClick={() => set({ ...s, primary: p.primary, accent: p.accent })}
                aria-label={p.key}
                className={cn("flex overflow-hidden rounded-full ring-offset-2 transition", s.primary === p.primary && s.accent === p.accent ? "ring-2 ring-brand-600" : "ring-1 ring-line")}
              >
                <span className="size-7" style={{ background: p.primary }} />
                <span className="size-7" style={{ background: p.accent }} />
              </button>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {(["primary", "accent"] as const).map((k) => (
              <label key={k} className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm">
                <input type="color" value={s[k]} onChange={(e) => set({ ...s, [k]: e.target.value })} className="size-7 cursor-pointer rounded border-0 bg-transparent p-0" />
                <span>{t[k]}</span>
                <span className="ms-auto font-mono text-[11px] text-muted" dir="ltr">{s[k]}</span>
              </label>
            ))}
          </div>
        </section>

        <section className="card space-y-3 p-5">
          <h2 className="font-semibold">{t.content}</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="specialty">{t.specialty}</label>
              <select
                id="specialty"
                name="specialty"
                className="input"
                value={s.specialty}
                onChange={(e) => {
                  const sp = e.target.value as SiteSpecialty;
                  set({ ...s, specialty: sp });
                }}
              >
                {SITE_SPECIALTIES.map((k) => <option key={k} value={k}>{t.specialties[k]}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="lang">{t.lang}</label>
              <select id="lang" name="lang" className="input" value={s.lang} onChange={(e) => set({ ...s, lang: e.target.value as "ar" | "en" })}>
                <option value="ar">{t.langs.ar}</option>
                <option value="en">{t.langs.en}</option>
              </select>
            </div>
          </div>
          <p className="text-xs text-muted">{t.specialtyHint}</p>
          <div>
            <label className="label" htmlFor="headline">{t.headline}</label>
            <input id="headline" name="headline" className="input" maxLength={120} value={s.headline} placeholder={def.headline} onChange={(e) => set({ ...s, headline: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="subheadline">{t.subheadline}</label>
            <input id="subheadline" name="subheadline" className="input" maxLength={240} value={s.subheadline} placeholder={def.sub} onChange={(e) => set({ ...s, subheadline: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="about">{t.about}</label>
            <textarea id="about" name="about" rows={3} className="input" maxLength={1200} value={s.about} placeholder={def.about} onChange={(e) => set({ ...s, about: e.target.value })} />
          </div>
          <p className="text-xs text-muted">{t.defaultHint}</p>
        </section>

        <section className="card p-5">
          <h2 className="mb-3 font-semibold">{t.show}</h2>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(t.shows) as (keyof Show)[]).map((k) => (
              <label key={k} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name={`show_${k}`} checked={s.show[k]} onChange={(e) => set({ ...s, show: { ...s.show, [k]: e.target.checked } })} className="size-4 accent-brand-600" />
                {t.shows[k]}
              </label>
            ))}
          </div>
        </section>

        {editable && (
          <div className="sticky bottom-3 z-10 flex items-center justify-end gap-3 rounded-2xl border border-line bg-surface/95 p-3 shadow-lg backdrop-blur">
            {result && !result.ok && <span className="text-sm text-red-700">{t.errors[result.error] ?? t.errors.default}</span>}
            {result?.ok && !pending && <span className="text-sm text-emerald-700">{t.saved}</span>}
            <button className="btn-primary" disabled={pending}>{pending ? "…" : t.save}</button>
          </div>
        )}
      </fieldset>

      <section className="card sticky top-20 h-fit overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
          <p className="text-sm font-semibold">{t.preview}</p>
          <p className="hidden text-xs text-muted sm:block">{t.previewHint}</p>
          <div className="flex gap-1">
            <button type="button" onClick={() => setDevice("desktop")} className={cn("btn-ghost px-2 py-1", device === "desktop" && "bg-brand-50 text-brand-700")} aria-label="desktop"><Monitor className="size-4" /></button>
            <button type="button" onClick={() => setDevice("phone")} className={cn("btn-ghost px-2 py-1", device === "phone" && "bg-brand-50 text-brand-700")} aria-label="phone"><Smartphone className="size-4" /></button>
          </div>
        </div>
        <div className="grid place-items-center bg-zinc-100 p-3">
          {slug ? (
            <iframe key={`${s.template}-${version}`} src={src(s.template)} title={t.preview} className={cn("h-[78vh] rounded-lg bg-white shadow", device === "phone" ? "w-[390px]" : "w-full")} />
          ) : (
            <p className="p-10 text-sm text-muted">{t.noSlug}</p>
          )}
        </div>
      </section>
    </form>
  );
}
