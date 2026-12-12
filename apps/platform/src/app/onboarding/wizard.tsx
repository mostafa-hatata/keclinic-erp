"use client";
import { intlTag } from "@/lib/locale";
import type { Locale } from "@/lib/locale";
import { useEffect, useMemo, useState, useTransition } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Baby,
  Bone,
  Brain,
  Building2,
  CalendarCheck,
  Check,
  DoorOpen,
  Eye,
  FileSignature,
  Globe,
  HeartPulse,
  Clock,
  ListChecks,
  Loader2,
  Repeat,
  Salad,
  Sparkles,
  Smile,
  Stethoscope,
  Sun,
  Sunset,
  Tag,
  UserRound,
  Users,
  Zap,
  ScanFace,
} from "lucide-react";
import type { Dict } from "@/lib/dictionaries";
import type { FreelanceDict } from "@/lib/dict-freelance";
import { authDictionaries } from "@/lib/dict-auth";
import { HOUR_PRESETS, TEAM_SIZES, planSetup, type HourPreset, type TeamSize } from "@/lib/setup-plan";
import { cn } from "@/lib/utils";
import { createClinic } from "@/server/actions/onboarding";

type Sp = { key: string; name: string; featured: boolean; count: number; recalls: number };
type ConsentRef = { key: string; specialties: string[] };

const icons: Record<string, React.ComponentType<{ className?: string }>> = {
  aesthetics: Sparkles,
  dental: Smile,
  dermatology: ScanFace,
  physiotherapy: Bone,
  general: Stethoscope,
  pediatrics: Baby,
  obgyn: HeartPulse,
  ophthalmology: Eye,
  nutrition: Salad,
  psychology: Brain,
};
const teamIcons: Record<TeamSize, React.ComponentType<{ className?: string }>> = { solo: UserRound, small: Users, medium: Users, large: Building2 };
const hourIcons: Record<HourPreset, React.ComponentType<{ className?: string }>> = { morning: Sun, evening: Sunset, allday: Clock };

/** A big tappable answer card, used by every question. */
function Choice({ on, onClick, icon: Icon, title, hint, extra }: { on: boolean; onClick: () => void; icon: React.ComponentType<{ className?: string }>; title: string; hint?: string; extra?: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={cn(
        "group relative flex items-center gap-3 rounded-2xl border bg-surface p-4 text-start transition",
        on ? "border-brand-500 ring-4 ring-brand-100" : "border-line hover:border-brand-300 hover:shadow-sm",
      )}
    >
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl transition-colors", on ? "bg-brand-400 text-[#1a1400]" : "bg-brand-50 text-brand-700")}>
        <Icon className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
      {extra}
      <span className={cn("grid size-5 shrink-0 place-items-center rounded-full border transition", on ? "border-brand-500 bg-brand-500 text-white" : "border-line")}>
        {on && <Check className="size-3.5" />}
      </span>
    </button>
  );
}

export function Wizard({
  t,
  common,
  fl,
  specialties,
  consents,
  locale,
  mode,
  defaultName = "",
  next = "/dashboard",
}: {
  t: Dict["onboarding"];
  common: Dict["common"];
  fl: FreelanceDict["onboarding"];
  specialties: Sp[];
  consents: ConsentRef[];
  locale: Locale;
  /** Fixed when the person came to open a freelance practice */
  mode?: "solo";
  defaultName?: string;
  next?: string;
}) {
  const a = authDictionaries[locale].setup;
  const reduce = useReducedMotion();
  const rtl = locale === "ar";
  const num = (n: number) => n.toLocaleString(intlTag(locale));
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState<"clinic" | "solo">(mode ?? "clinic");
  const solo = kind === "solo";
  const [name, setName] = useState(defaultName);
  const [title, setTitle] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [team, setTeam] = useState<TeamSize | null>(null);
  const [country, setCountry] = useState<"EG" | "SA">("EG");
  const [city, setCity] = useState("");
  const [phone, setPhone] = useState("");
  const [hours, setHours] = useState<HourPreset>("evening");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [ticks, setTicks] = useState(-1);
  const [done, setDone] = useState(false);

  // questions: who, specialty, team (clinics only), where and when; then the summary
  const questions = solo ? (["who", "specialty", "where"] as const) : (["who", "specialty", "team", "where"] as const);
  const total = questions.length;
  const q = step < total ? questions[step] : "summary";

  const toggle = (k: string) => setPicked((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));

  const plan = useMemo(() => planSetup({ kind, specialties: picked, team: team ?? undefined, preset: hours, locale }), [kind, picked, team, hours, locale]);
  const chosen = specialties.filter((s) => picked.includes(s.key));
  const serviceCount = chosen.reduce((n, s) => n + s.count, 0);
  const recallCount = chosen.reduce((n, s) => n + s.recalls, 0);
  const consentCount = consents.filter((c) => c.specialties.length === 0 || c.specialties.some((s) => picked.includes(s))).length;

  const summary: { icon: React.ComponentType<{ className?: string }>; text: string }[] = [
    { icon: ListChecks, text: a.items.services(serviceCount) },
    ...(plan.rooms ? [{ icon: DoorOpen, text: a.items.rooms(plan.rooms, plan.chairs) }] : []),
    ...(plan.devices ? [{ icon: Zap, text: a.items.devices(plan.devices) }] : []),
    { icon: Clock, text: a.items.hours(a.hoursSub, a.presets[hours].h) },
    ...(plan.ownerIsDoctor ? [{ icon: CalendarCheck, text: a.items.calendar }] : []),
    ...(consentCount ? [{ icon: FileSignature, text: a.items.consents(consentCount) }] : []),
    ...(recallCount ? [{ icon: Repeat, text: a.items.recalls(recallCount) }] : []),
    ...(solo ? [{ icon: Globe, text: a.items.booking }] : []),
  ];

  const canNext =
    (q === "who" && name.trim().length >= 2) || (q === "specialty" && picked.length > 0) || (q === "team" && team !== null) || q === "where";

  // the setup list ticks off while the clinic is created, then we open it
  useEffect(() => {
    if (ticks < 0 || ticks >= summary.length) return;
    const id = setTimeout(() => setTicks((n) => n + 1), reduce ? 60 : 380);
    return () => clearTimeout(id);
  }, [ticks, summary.length, reduce]);
  const ready = done && ticks >= summary.length;
  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(() => (window.location.href = solo ? "/doctor" : next), reduce ? 100 : 700);
    return () => clearTimeout(id);
  }, [ready, solo, next, reduce]);

  function finish() {
    setError(null);
    setTicks(0);
    start(async () => {
      const res = await createClinic({
        name,
        country,
        city: city || undefined,
        phone: phone || undefined,
        specialties: picked,
        kind,
        title: solo ? title || undefined : undefined,
        team: solo ? undefined : (team ?? undefined),
        hours,
      });
      if (res.ok) setDone(true);
      else {
        setError(common.error);
        setTicks(-1);
      }
    });
  }

  const building = ticks >= 0;
  const Fwd = rtl ? ArrowLeft : ArrowRight;
  const heading =
    q === "who" ? (mode ? a.q1Solo : a.q1) : q === "specialty" ? a.q2 : q === "team" ? a.q3 : q === "where" ? a.q4 : building ? (ready ? a.ready : a.building) : a.summaryTitle;
  const hint = q === "specialty" ? a.q2Hint : q === "team" ? a.q3Hint : q === "where" ? a.q4Hint : q === "summary" && !building ? a.summarySub : null;

  return (
    <div className="w-full max-w-xl">
      <div className="mb-6 text-center">
        <p className="text-sm font-medium text-brand-700">{a.title}</p>
        <p className="mt-1 text-sm text-muted">{a.sub}</p>
      </div>

      {/* progress */}
      <div className="mb-3 flex items-center justify-between text-xs text-muted">
        <span>{q === "summary" ? a.summaryTitle : a.stepOf(step + 1, total)}</span>
      </div>
      <div className="mb-6 flex gap-1.5" aria-hidden>
        {Array.from({ length: total + 1 }, (_, i) => (
          <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
            <motion.span className="block h-full rounded-full bg-brand-400" initial={false} animate={{ width: i <= step ? "100%" : "0%" }} transition={{ duration: reduce ? 0 : 0.35 }} />
          </span>
        ))}
      </div>

      <div className="card overflow-hidden p-6 shadow-[0_24px_60px_-30px_rgb(0_0_0/0.25)] sm:p-8">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={q + (building ? "-b" : "")}
            initial={reduce ? { opacity: 0 } : { opacity: 0, x: rtl ? -20 : 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, x: rtl ? 20 : -20 }}
            transition={{ duration: 0.22 }}
          >
            <h1 className="text-2xl font-bold tracking-tight">{heading}</h1>
            {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}

            <div className="mt-6">
              {q === "who" && (
                <div className="grid gap-4">
                  {!mode && (
                    <div className="grid gap-3">
                      <Choice on={kind === "clinic"} onClick={() => setKind("clinic")} icon={Building2} title={fl.clinic} hint={fl.clinicHint} />
                      <Choice on={kind === "solo"} onClick={() => setKind("solo")} icon={UserRound} title={fl.doctor} hint={fl.doctorHint} />
                    </div>
                  )}
                  <div>
                    <label className="label" htmlFor="cname">{solo ? fl.doctorName : t.clinicName}</label>
                    <input id="cname" className="input py-3" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder={solo ? fl.doctorNamePh : undefined} autoFocus />
                  </div>
                  {solo && (
                    <div>
                      <label className="label" htmlFor="ctitle">{fl.title} <span className="text-muted">({common.optional})</span></label>
                      <input id="ctitle" className="input py-3" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder={fl.titlePh} />
                    </div>
                  )}
                </div>
              )}

              {q === "specialty" && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {specialties.map((sp) => (
                    <Choice
                      key={sp.key}
                      on={picked.includes(sp.key)}
                      onClick={() => toggle(sp.key)}
                      icon={icons[sp.key] ?? Stethoscope}
                      title={sp.name}
                      hint={`${num(sp.count)} ${t.services}`}
                    />
                  ))}
                </div>
              )}

              {q === "team" && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {TEAM_SIZES.map((k) => (
                    <Choice key={k} on={team === k} onClick={() => setTeam(k)} icon={teamIcons[k]} title={a.team[k].t} hint={a.team[k].h} />
                  ))}
                </div>
              )}

              {q === "where" && (
                <div className="grid gap-5">
                  <div>
                    <span className="label">{t.country}</span>
                    <div className="grid grid-cols-2 gap-3">
                      {(["EG", "SA"] as const).map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setCountry(c)}
                          aria-pressed={country === c}
                          className={cn(
                            "rounded-xl border bg-surface px-4 py-3 text-sm font-semibold transition",
                            country === c ? "border-brand-500 text-brand-800 ring-4 ring-brand-100" : "border-line hover:border-brand-300",
                          )}
                        >
                          {c === "EG" ? `🇪🇬 ${t.egypt}` : `🇸🇦 ${t.saudi}`}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="label">{a.hours} <span className="font-normal text-muted">· {a.hoursSub}</span></span>
                    <div className="grid gap-3 sm:grid-cols-3">
                      {(Object.keys(HOUR_PRESETS) as HourPreset[]).map((k) => {
                        const Icon = hourIcons[k];
                        return (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setHours(k)}
                            aria-pressed={hours === k}
                            className={cn(
                              "flex flex-col items-start gap-1 rounded-xl border bg-surface p-3 text-start transition",
                              hours === k ? "border-brand-500 ring-4 ring-brand-100" : "border-line hover:border-brand-300",
                            )}
                          >
                            <Icon className={cn("size-4", hours === k ? "text-brand-600" : "text-muted")} />
                            <span className="text-sm font-semibold">{a.presets[k].t}</span>
                            <span className="text-xs text-muted">{a.presets[k].h}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label" htmlFor="city">{t.city} <span className="font-normal text-muted">({common.optional})</span></label>
                      <input id="city" className="input" value={city} onChange={(e) => setCity(e.target.value)} maxLength={60} />
                    </div>
                    <div>
                      <label className="label" htmlFor="phone">{solo ? fl.phone : t.phone} <span className="font-normal text-muted">({common.optional})</span></label>
                      <input id="phone" className="input" dir="ltr" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} />
                    </div>
                  </div>
                </div>
              )}

              {q === "summary" && (
                <div>
                  <div className="mb-4 flex flex-wrap gap-1.5">
                    {chosen.map((s) => {
                      const Icon = icons[s.key] ?? Stethoscope;
                      return (
                        <span key={s.key} className="badge gap-1 bg-brand-50 text-brand-800">
                          <Icon className="size-3.5" />
                          {s.name}
                        </span>
                      );
                    })}
                  </div>
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {summary.map((it, i) => {
                      const tick = building && i < ticks;
                      const busy = building && i === ticks;
                      return (
                        <li key={it.text} className={cn("flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm leading-snug transition-colors", tick ? "border-emerald-200 bg-emerald-50/60" : "border-line")}>
                          <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", tick ? "bg-emerald-500 text-white" : "bg-brand-50 text-brand-700")}>
                            {tick ? <Check className="size-4" /> : busy ? <Loader2 className="size-4 animate-spin" /> : <it.icon className="size-4" />}
                          </span>
                          <span className="flex-1">{it.text}</span>
                        </li>
                      );
                    })}
                    <li className="flex items-center gap-3 px-3 pt-1 text-sm text-muted sm:col-span-2">
                      <Tag className="size-4" />
                      {a.items.prices}
                    </li>
                  </ul>
                  {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
                </div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="mt-8 flex items-center justify-between gap-3">
          <button type="button" className="btn-ghost" onClick={() => setStep((s) => s - 1)} disabled={step === 0 || pending || building}>
            {common.back}
          </button>
          {q !== "summary" ? (
            <button type="button" className="btn-primary px-6" onClick={() => setStep((s) => s + 1)} disabled={!canNext}>
              {common.next}
              <Fwd className="size-4" />
            </button>
          ) : (
            <button type="button" className="btn-primary px-6" onClick={finish} disabled={pending || building}>
              {building ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
              {building ? (ready ? a.ready : a.building) : a.open}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
