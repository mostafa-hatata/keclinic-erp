"use client";
import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Building2, Check, Sparkles, Smile, Stethoscope, UserRound } from "lucide-react";
import type { Dict } from "@/lib/dictionaries";
import type { FreelanceDict } from "@/lib/dict-freelance";
import { cn } from "@/lib/utils";
import { createClinic } from "@/server/actions/onboarding";

type Sp = { key: string; name: string; featured: boolean; count: number };

const icons: Record<string, React.ComponentType<{ className?: string }>> = { aesthetics: Sparkles, dental: Smile };

export function Wizard({
  t,
  common,
  fl,
  specialties,
  mode,
  defaultName = "",
  next = "/dashboard",
}: {
  t: Dict["onboarding"];
  common: Dict["common"];
  fl: FreelanceDict["onboarding"];
  specialties: Sp[];
  /** Fixed when the person came to open a freelance practice */
  mode?: "solo";
  defaultName?: string;
  next?: string;
}) {
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState<"clinic" | "solo">(mode ?? "clinic");
  const solo = kind === "solo";
  const [name, setName] = useState(defaultName);
  const [title, setTitle] = useState("");
  const [country, setCountry] = useState<"EG" | "SA">("EG");
  const [city, setCity] = useState("");
  const [phone, setPhone] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const steps = [t.step1, t.step2, t.step3];
  const toggle = (k: string) => setPicked((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));

  function finish() {
    setError(null);
    start(async () => {
      const res = await createClinic({ name, country, city: city || undefined, phone: phone || undefined, specialties: picked, kind, title: solo ? title || undefined : undefined });
      if (res.ok) window.location.href = solo ? "/doctor" : next;
      else setError(common.error);
    });
  }

  return (
    <div className="w-full max-w-2xl">
      <h1 className="mb-6 text-center text-2xl font-bold sm:text-3xl">{t.title}</h1>
      <ol className="mb-6 flex items-center justify-center gap-2 text-xs font-medium">
        {steps.map((label, i) => (
          <li key={label} className="flex items-center gap-2">
            <span
              className={cn(
                "grid size-7 place-items-center rounded-full border transition-colors",
                i < step ? "border-brand-600 bg-brand-600 text-white" : i === step ? "border-brand-600 text-brand-700" : "border-line text-muted",
              )}
            >
              {i < step ? <Check className="size-4" /> : i + 1}
            </span>
            <span className={i === step ? "text-ink" : "text-muted"}>{label}</span>
            {i < steps.length - 1 && <span className="mx-1 h-px w-8 bg-line" />}
          </li>
        ))}
      </ol>

      <div className="card overflow-hidden p-6 sm:p-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.25 }}
          >
            {step === 0 && (
              <div className="grid gap-4 sm:grid-cols-2">
                {!mode && (
                  <div className="sm:col-span-2">
                    <span className="label">{fl.whoTitle}</span>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {([
                        ["clinic", Building2, fl.clinic, fl.clinicHint],
                        ["solo", UserRound, fl.doctor, fl.doctorHint],
                      ] as const).map(([k, Icon, label, hint]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setKind(k)}
                          aria-pressed={kind === k}
                          className={cn(
                            "flex items-start gap-3 rounded-2xl border p-4 text-start transition",
                            kind === k ? "border-brand-600 bg-brand-50 ring-4 ring-brand-100" : "border-line hover:bg-black/[0.02]",
                          )}
                        >
                          <Icon className="mt-0.5 size-5 shrink-0 text-brand-700" />
                          <span>
                            <span className="block font-semibold">{label}</span>
                            <span className="text-xs text-muted">{hint}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="cname">{solo ? fl.doctorName : t.clinicName}</label>
                  <input id="cname" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder={solo ? fl.doctorNamePh : undefined} autoFocus />
                </div>
                {solo && (
                  <div className="sm:col-span-2">
                    <label className="label" htmlFor="ctitle">{fl.title} <span className="text-muted">({common.optional})</span></label>
                    <input id="ctitle" className="input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder={fl.titlePh} />
                  </div>
                )}
                <div className="sm:col-span-2">
                  <span className="label">{t.country}</span>
                  <div className="grid grid-cols-2 gap-3">
                    {(["EG", "SA"] as const).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCountry(c)}
                        className={cn(
                          "rounded-xl border px-4 py-3 text-sm font-semibold transition",
                          country === c ? "border-brand-600 bg-brand-50 text-brand-700 ring-4 ring-brand-100" : "border-line hover:bg-black/[0.02]",
                        )}
                      >
                        {c === "EG" ? `🇪🇬 ${t.egypt}` : `🇸🇦 ${t.saudi}`}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="label" htmlFor="city">{t.city} <span className="text-muted">({common.optional})</span></label>
                  <input id="city" className="input" value={city} onChange={(e) => setCity(e.target.value)} maxLength={60} />
                </div>
                <div>
                  <label className="label" htmlFor="phone">{solo ? fl.phone : t.phone} <span className="text-muted">({common.optional})</span></label>
                  <input id="phone" className="input" dir="ltr" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} />
                </div>
              </div>
            )}

            {step === 1 && (
              <div>
                <p className="mb-4 text-sm text-muted">{t.pickSpecialties}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {specialties.map((sp) => {
                    const Icon = icons[sp.key] ?? Stethoscope;
                    const on = picked.includes(sp.key);
                    return (
                      <motion.button
                        whileTap={{ scale: 0.98 }}
                        key={sp.key}
                        type="button"
                        onClick={() => toggle(sp.key)}
                        aria-pressed={on}
                        className={cn(
                          "relative flex items-center gap-3 rounded-2xl border p-4 text-start transition",
                          on ? "border-brand-600 bg-brand-50 ring-4 ring-brand-100" : "border-line hover:bg-black/[0.02]",
                        )}
                      >
                        <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", on ? "bg-brand-600 text-white" : "bg-brand-50 text-brand-700")}>
                          <Icon className="size-5" />
                        </span>
                        <span className="flex-1">
                          <span className="block font-semibold">{sp.name}</span>
                          <span className="text-xs text-muted">{sp.count} {t.services}</span>
                        </span>
                        {sp.featured && <span className="badge bg-amber-50 text-amber-700">{t.featured}</span>}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="py-6 text-center">
                <div className="mx-auto mb-4 grid size-16 place-items-center rounded-2xl bg-brand-600 text-white">
                  <Check className="size-8" />
                </div>
                <p className="text-lg font-semibold">{name}</p>
                <p className="mt-2 text-sm text-muted">{t.servicesReady}</p>
                {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="mt-8 flex items-center justify-between gap-3">
          <button type="button" className="btn-ghost" onClick={() => setStep((s) => s - 1)} disabled={step === 0 || pending}>
            {common.back}
          </button>
          {step < 2 ? (
            <button
              type="button"
              className="btn-primary px-6"
              onClick={() => setStep((s) => s + 1)}
              disabled={(step === 0 && name.trim().length < 2) || (step === 1 && picked.length === 0)}
            >
              {common.next}
            </button>
          ) : (
            <button type="button" className="btn-primary px-6" onClick={finish} disabled={pending}>
              {pending ? t.creating : t.finish}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
