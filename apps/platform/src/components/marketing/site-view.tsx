import {
  Activity,
  Apple,
  Baby,
  Brain,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Eye,
  HeartPulse,
  MapPin,
  MessageCircle,
  Phone,
  ScanFace,
  Smile,
  Sparkles,
  Stethoscope,
  UserRound,
} from "lucide-react";
import type { SiteTemplate, SpecialtyIcon } from "@/lib/marketing/site-content";
import { cn } from "@/lib/utils";
import { BeforeAfter } from "./before-after";

/**
 * The five website templates. One data shape, five layouts: the clinic switches between them
 * without losing anything. Colours come in as CSS variables (--p main, --a buttons).
 * All designs are original to KeClinic; icons are Lucide (ISC licence).
 */

export type SiteData = {
  name: string;
  lang: "ar" | "en";
  template: SiteTemplate;
  primary: string;
  accent: string;
  icon: SpecialtyIcon;
  copy: { eyebrow: string; headline: string; sub: string; about: string; why: { t: string; b: string }[]; faq: { q: string; a: string }[] };
  services: { id: string; name: string; price: string | null; duration: string }[];
  doctors: { name: string; title: string | null }[];
  hours: { days: string; text: string }[];
  address: string | null;
  mapsUrl: string | null;
  phone: string | null;
  whatsappUrl: string | null;
  bookUrl: string | null;
  show: { prices: boolean; doctors: boolean; hours: boolean; faq: boolean; form: boolean; cases?: boolean };
  /** Published before/after cases (photo URLs), with the patient's consent */
  cases?: { id: string; title: string; caption: string | null; before: string; after: string }[];
  casesT?: { section: string; sub: string; before: string; after: string; drag: string; note: string };
  t: {
    book: string;
    whatsapp: string;
    call: string;
    services: string;
    why: string;
    doctors: string;
    hours: string;
    location: string;
    map: string;
    faq: string;
    contact: string;
    contactSub: string;
    about: string;
    powered: string;
  };
};

const ICONS: Record<SpecialtyIcon, React.ComponentType<{ className?: string; strokeWidth?: number }>> = {
  stethoscope: Stethoscope,
  smile: Smile,
  sparkles: Sparkles,
  scan: ScanFace,
  activity: Activity,
  baby: Baby,
  heart: HeartPulse,
  eye: Eye,
  apple: Apple,
  brain: Brain,
  building: Building2,
};

/** Black or white text, whichever reads better on the colour. */
export function onColor(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const l = 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  return l > 0.45 ? "#111827" : "#ffffff";
}

type Look = {
  root: string;
  section: string;
  alt: string;
  h2: string;
  eyebrow: string;
  card: string;
  muted: string;
  radius: string;
};

const LOOKS: Record<SiteTemplate, Look> = {
  classic: {
    root: "bg-white text-slate-900",
    section: "py-16 sm:py-20",
    alt: "bg-[color-mix(in_srgb,var(--p)_5%,white)]",
    h2: "text-2xl font-bold sm:text-3xl",
    eyebrow: "text-sm font-semibold text-[var(--p)]",
    card: "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm",
    muted: "text-slate-600",
    radius: "rounded-xl",
  },
  bold: {
    root: "bg-white text-slate-900",
    section: "py-16 sm:py-24",
    alt: "bg-slate-50",
    h2: "text-3xl font-black tracking-tight sm:text-4xl",
    eyebrow: "inline-block rounded-full bg-[var(--a)] px-3 py-1 text-xs font-bold uppercase text-[var(--on-a)]",
    card: "rounded-3xl bg-white p-6 shadow-lg shadow-slate-200/70",
    muted: "text-slate-600",
    radius: "rounded-full",
  },
  soft: {
    root: "bg-[color-mix(in_srgb,var(--p)_6%,white)] text-slate-800",
    section: "py-16 sm:py-20",
    alt: "bg-white/70",
    h2: "text-2xl font-bold sm:text-3xl",
    eyebrow: "inline-block rounded-full bg-[color-mix(in_srgb,var(--p)_14%,white)] px-4 py-1.5 text-sm font-semibold text-[var(--p)]",
    card: "rounded-[2rem] bg-white p-6 shadow-[0_10px_40px_-20px_rgba(0,0,0,0.25)]",
    muted: "text-slate-500",
    radius: "rounded-full",
  },
  elegant: {
    root: "bg-[#0d0c0b] text-stone-100 [&_h1]:font-serif [&_h2]:font-serif",
    section: "py-20 sm:py-28",
    alt: "bg-[#141210]",
    h2: "text-3xl font-normal tracking-wide sm:text-4xl",
    eyebrow: "text-xs font-medium uppercase tracking-[0.3em] text-[var(--a)]",
    card: "border border-white/10 bg-white/[0.03] p-6",
    muted: "text-stone-400",
    radius: "rounded-none",
  },
  minimal: {
    root: "bg-white text-zinc-900 pb-20",
    section: "py-14 sm:py-16 border-t border-zinc-200",
    alt: "",
    h2: "text-xl font-semibold sm:text-2xl",
    eyebrow: "text-xs font-medium uppercase tracking-widest text-zinc-500",
    card: "border-b border-zinc-200 py-4",
    muted: "text-zinc-500",
    radius: "rounded-md",
  },
};

export function SiteView({ d, form }: { d: SiteData; form?: React.ReactNode }) {
  const L = LOOKS[d.template];
  const Icon = ICONS[d.icon];
  const dir = d.lang === "ar" ? "rtl" : "ltr";
  const vars = { "--p": d.primary, "--a": d.accent, "--on-p": onColor(d.primary), "--on-a": onColor(d.accent) } as React.CSSProperties;
  const cta = d.bookUrl ?? d.whatsappUrl;
  const btn = cn("inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold transition hover:opacity-90", L.radius);
  const primaryBtn = cn(btn, "bg-[var(--a)] text-[var(--on-a)] shadow-sm");
  const ghostBtn = cn(btn, d.template === "elegant" ? "border border-white/25 text-stone-100" : d.template === "bold" ? "bg-white/15 text-white ring-1 ring-white/40" : "border border-current/20 bg-white/60 text-[var(--p)]");
  const wrap = "mx-auto w-full max-w-6xl px-5 sm:px-8";
  const H = ({ eyebrow, title }: { eyebrow?: string; title: string }) => (
    <div className={cn("mb-10", d.template === "soft" || d.template === "bold" ? "text-center" : "")}>
      {eyebrow && <p className={cn(L.eyebrow, "mb-3")}>{eyebrow}</p>}
      <h2 className={L.h2}>{title}</h2>
      {d.template === "elegant" && <span className="mt-4 block h-px w-16 bg-[var(--a)]" />}
    </div>
  );

  const header = (
    <header className={cn("sticky top-0 z-20", d.template === "elegant" ? "border-b border-white/10 bg-[#0d0c0b]/90" : d.template === "bold" ? "bg-[var(--p)] text-[var(--on-p)]" : "border-b border-black/5 bg-white/85", "backdrop-blur")}>
      <div className={cn(wrap, "flex h-16 items-center justify-between gap-4")}>
        <a href="#top" className="flex items-center gap-2 font-bold">
          <span className={cn("grid size-9 place-items-center", L.radius === "rounded-none" ? "" : "rounded-xl", d.template === "bold" ? "bg-white/15" : "bg-[var(--p)] text-[var(--on-p)]")}>
            <Icon className="size-5" />
          </span>
          <span className="truncate">{d.name}</span>
        </a>
        <nav className="hidden items-center gap-6 text-sm opacity-80 md:flex">
          {d.services.length > 0 && <a href="#services">{d.t.services}</a>}
          {d.show.doctors && d.doctors.length > 0 && <a href="#doctors">{d.t.doctors}</a>}
          {d.show.hours && <a href="#visit">{d.t.location}</a>}
          {d.show.cases && d.cases && d.cases.length > 0 && d.casesT && <a href="#results">{d.casesT.section}</a>}
          {d.show.faq && <a href="#faq">{d.t.faq}</a>}
        </nav>
        {cta && (
          <a href={cta} className={cn(primaryBtn, "px-4 py-2")}>
            <CalendarCheck className="size-4" />
            {d.bookUrl ? d.t.book : d.t.whatsapp}
          </a>
        )}
      </div>
    </header>
  );

  const heroText = (center = false) => (
    <div className={cn("max-w-2xl", center && "mx-auto text-center")}>
      <p className={cn(L.eyebrow, "mb-4")}>{d.copy.eyebrow}</p>
      <h1
        className={cn(
          "text-balance",
          d.template === "bold" ? "text-4xl font-black leading-[1.1] sm:text-6xl" : d.template === "elegant" ? "text-4xl font-normal leading-tight sm:text-6xl" : d.template === "minimal" ? "text-4xl font-semibold leading-tight sm:text-6xl" : "text-4xl font-bold leading-tight sm:text-5xl",
        )}
      >
        {d.copy.headline}
      </h1>
      <p className={cn("mt-5 text-lg leading-relaxed", d.template === "bold" ? "text-white/85" : L.muted)}>{d.copy.sub}</p>
      <div className={cn("mt-8 flex flex-wrap gap-3", center && "justify-center")}>
        {cta && (
          <a href={cta} className={primaryBtn}>
            <CalendarCheck className="size-4" />
            {d.bookUrl ? d.t.book : d.t.whatsapp}
          </a>
        )}
        {d.bookUrl && d.whatsappUrl && (
          <a href={d.whatsappUrl} className={ghostBtn}>
            <MessageCircle className="size-4" />
            {d.t.whatsapp}
          </a>
        )}
        {!d.whatsappUrl && d.phone && (
          <a href={`tel:${d.phone}`} className={ghostBtn} dir="ltr">
            <Phone className="size-4" />
            {d.phone}
          </a>
        )}
      </div>
    </div>
  );

  const art = (
    <div className="relative mx-auto aspect-square w-full max-w-sm">
      <div className="absolute inset-6 rounded-full bg-[color-mix(in_srgb,var(--p)_14%,white)]" />
      <div className="absolute inset-16 grid place-items-center rounded-full bg-[var(--p)] text-[var(--on-p)] shadow-2xl">
        <Icon className="size-24" strokeWidth={1.4} />
      </div>
      <div className="absolute -start-2 top-10 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-800 shadow-xl">
        <span className="me-2 inline-block size-2 rounded-full bg-[var(--a)]" />
        {d.copy.eyebrow}
      </div>
      {d.bookUrl && (
        <div className="absolute -end-2 bottom-12 flex items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-800 shadow-xl">
          <CheckCircle2 className="size-4 text-[var(--p)]" />
          {d.t.book}
        </div>
      )}
    </div>
  );

  const hero =
    d.template === "bold" ? (
      <section id="top" className="relative overflow-hidden bg-[var(--p)] text-white">
        <div className="absolute -end-32 -top-32 size-[28rem] rounded-full bg-[var(--a)] opacity-25 blur-3xl" />
        <div className="absolute -bottom-40 -start-20 size-[24rem] rounded-full bg-white opacity-10 blur-2xl" />
        <div className={cn(wrap, "relative grid items-center gap-10 py-20 sm:py-28 lg:grid-cols-[1.3fr_1fr]")}>
          {heroText()}
          <div className="hidden lg:block">
            <div className="grid aspect-square place-items-center rounded-[3rem] bg-white/10 ring-1 ring-white/20">
              <Icon className="size-40 text-white/90" strokeWidth={1} />
            </div>
          </div>
        </div>
        <svg viewBox="0 0 1440 80" className="block h-10 w-full text-slate-50 sm:h-16" preserveAspectRatio="none" aria-hidden>
          <path fill="currentColor" d="M0,64 C360,0 1080,96 1440,32 L1440,80 L0,80 Z" />
        </svg>
      </section>
    ) : d.template === "soft" ? (
      <section id="top" className="relative overflow-hidden">
        <div className="absolute -start-24 top-10 size-72 rounded-full bg-[color-mix(in_srgb,var(--a)_30%,white)] blur-2xl" />
        <div className="absolute -end-24 bottom-0 size-80 rounded-full bg-[color-mix(in_srgb,var(--p)_25%,white)] blur-2xl" />
        <div className={cn(wrap, "relative py-20 sm:py-28")}>
          <div className="mx-auto mb-8 grid size-24 place-items-center rounded-[2rem] bg-white text-[var(--p)] shadow-lg">
            <Icon className="size-12" strokeWidth={1.6} />
          </div>
          {heroText(true)}
        </div>
      </section>
    ) : d.template === "elegant" ? (
      <section id="top" className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,color-mix(in_srgb,var(--a)_18%,transparent),transparent_60%)]" />
        <div className={cn(wrap, "relative grid items-center gap-12 py-24 sm:py-32 lg:grid-cols-[1.4fr_1fr]")}>
          {heroText()}
          <div className="hidden aspect-[3/4] place-items-center border border-[var(--a)]/40 lg:grid">
            <div className="grid size-48 place-items-center rounded-full border border-[var(--a)]/60 text-[var(--a)]">
              <Icon className="size-20" strokeWidth={1} />
            </div>
          </div>
        </div>
      </section>
    ) : d.template === "minimal" ? (
      <section id="top" className={cn(wrap, "py-20 sm:py-28")}>
        <div className="mb-10 h-1 w-14 bg-[var(--p)]" />
        {heroText()}
      </section>
    ) : (
      <section id="top" className="bg-[linear-gradient(180deg,color-mix(in_srgb,var(--p)_7%,white),white)]">
        <div className={cn(wrap, "grid items-center gap-10 py-16 sm:py-24 lg:grid-cols-2")}>
          {heroText()}
          <div className="hidden lg:block">{art}</div>
        </div>
      </section>
    );

  const services = d.services.length > 0 && (
    <section id="services" className={cn(L.section, d.template !== "minimal" && L.alt)}>
      <div className={wrap}>
        <H eyebrow={d.copy.eyebrow} title={d.t.services} />
        {d.template === "minimal" ? (
          <div>
            {d.services.map((s) => (
              <div key={s.id} className="flex items-baseline justify-between gap-4 border-b border-zinc-200 py-4">
                <p className="font-medium">{s.name}</p>
                <p className="shrink-0 text-sm text-zinc-500">
                  {s.duration}
                  {d.show.prices && s.price && <span className="ms-4 font-semibold text-zinc-900">{s.price}</span>}
                </p>
              </div>
            ))}
          </div>
        ) : d.template === "bold" ? (
          <div className="grid gap-4 md:grid-cols-2">
            {d.services.map((s, i) => (
              <div key={s.id} className={cn(L.card, "flex items-center gap-5")}>
                <span className="text-4xl font-black text-[color-mix(in_srgb,var(--p)_25%,white)] tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{s.name}</p>
                  <p className="text-sm text-slate-500">{s.duration}</p>
                </div>
                {d.show.prices && s.price && <span className="shrink-0 rounded-full bg-[color-mix(in_srgb,var(--p)_10%,white)] px-3 py-1 text-sm font-bold text-[var(--p)]">{s.price}</span>}
              </div>
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {d.services.map((s) => (
              <div key={s.id} className={L.card}>
                <div className={cn("mb-4 grid size-11 place-items-center", d.template === "elegant" ? "border border-[var(--a)]/50 text-[var(--a)]" : "rounded-2xl bg-[color-mix(in_srgb,var(--p)_12%,white)] text-[var(--p)]")}>
                  <Icon className="size-5" />
                </div>
                <p className="font-semibold">{s.name}</p>
                <div className={cn("mt-2 flex items-center justify-between text-sm", L.muted)}>
                  <span className="flex items-center gap-1">
                    <Clock className="size-3.5" />
                    {s.duration}
                  </span>
                  {d.show.prices && s.price && <span className={cn("font-semibold", d.template === "elegant" ? "text-[var(--a)]" : "text-[var(--p)]")}>{s.price}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );

  const why = (
    <section className={L.section}>
      <div className={cn(wrap, "grid gap-12", d.template !== "soft" && "lg:grid-cols-[1fr_1.4fr]")}>
        <div className={d.template === "soft" ? "mx-auto max-w-2xl text-center" : ""}>
          <H eyebrow={d.t.about} title={d.t.why} />
          <p className={cn("-mt-4 leading-relaxed", L.muted)}>{d.copy.about}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {d.copy.why.map((w) => (
            <div key={w.t} className={d.template === "minimal" ? "border-s-2 border-[var(--p)] ps-4" : L.card}>
              <CheckCircle2 className={cn("mb-3 size-6", d.template === "elegant" ? "text-[var(--a)]" : "text-[var(--p)]")} />
              <p className="font-semibold">{w.t}</p>
              <p className={cn("mt-1 text-sm leading-relaxed", L.muted)}>{w.b}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );

  const doctors = d.show.doctors && d.doctors.length > 0 && (
    <section id="doctors" className={cn(L.section, L.alt)}>
      <div className={wrap}>
        <H title={d.t.doctors} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {d.doctors.map((doc) => (
            <div key={doc.name} className={cn(L.card, "text-center")}>
              <div className={cn("mx-auto mb-3 grid size-16 place-items-center", d.template === "elegant" ? "rounded-full border border-[var(--a)]/50 text-[var(--a)]" : "rounded-full bg-[color-mix(in_srgb,var(--p)_12%,white)] text-[var(--p)]")}>
                <UserRound className="size-7" />
              </div>
              <p className="font-semibold">{doc.name}</p>
              {doc.title && <p className={cn("text-sm", L.muted)}>{doc.title}</p>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );

  const visit = d.show.hours && (d.hours.length > 0 || d.address) && (
    <section id="visit" className={L.section}>
      <div className={cn(wrap, "grid gap-6 md:grid-cols-2")}>
        {d.hours.length > 0 && (
          <div className={L.card}>
            <p className="mb-4 flex items-center gap-2 text-lg font-semibold">
              <Clock className="size-5 text-[var(--p)]" />
              {d.t.hours}
            </p>
            <ul className="space-y-2 text-sm">
              {d.hours.map((h) => (
                <li key={h.days} className="flex justify-between gap-4">
                  <span className={L.muted}>{h.days}</span>
                  <span className="font-medium">{h.text}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {(d.address || d.phone) && (
          <div className={L.card}>
            <p className="mb-4 flex items-center gap-2 text-lg font-semibold">
              <MapPin className="size-5 text-[var(--p)]" />
              {d.t.location}
            </p>
            {d.address && <p className={cn("text-sm leading-relaxed", L.muted)}>{d.address}</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              {d.mapsUrl && (
                <a href={d.mapsUrl} target="_blank" rel="noopener noreferrer" className={cn(ghostBtn, "px-4 py-2")}>
                  <MapPin className="size-4" />
                  {d.t.map}
                </a>
              )}
              {d.phone && (
                <a href={`tel:${d.phone}`} className={cn(ghostBtn, "px-4 py-2")} dir="ltr">
                  <Phone className="size-4" />
                  {d.phone}
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );

  const cases = d.show.cases !== false && d.cases && d.cases.length > 0 && d.casesT && (
    <section id="results" className={L.section}>
      <div className={wrap}>
        <H title={d.casesT.section} />
        <p className={cn("-mt-6 mb-8 text-sm", L.muted, (d.template === "soft" || d.template === "bold") && "text-center")}>{d.casesT.sub}</p>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {d.cases.map((c) => (
            <figure key={c.id} className={cn(d.template === "minimal" ? "" : L.card, "overflow-hidden !p-0")}>
              <BeforeAfter before={c.before} after={c.after} dir={d.lang === "ar" ? "rtl" : "ltr"} labels={{ before: d.casesT!.before, after: d.casesT!.after, drag: d.casesT!.drag }} />
              <figcaption className="p-4">
                <p className="font-semibold">{c.title}</p>
                {c.caption && <p className={cn("mt-1 text-sm", L.muted)}>{c.caption}</p>}
              </figcaption>
            </figure>
          ))}
        </div>
        <p className={cn("mt-6 text-center text-xs", L.muted)}>{d.casesT.note}</p>
      </div>
    </section>
  );

  const faq = d.show.faq && (
    <section id="faq" className={cn(L.section, L.alt)}>
      <div className={cn(wrap, "max-w-3xl")}>
        <H title={d.t.faq} />
        <div className="space-y-3">
          {d.copy.faq.map((f) => (
            <details key={f.q} className={cn(L.card, "group")}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                {f.q}
                <span className="text-xl text-[var(--p)] transition group-open:rotate-45">+</span>
              </summary>
              <p className={cn("mt-3 text-sm leading-relaxed", L.muted)}>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );

  const contact = d.show.form && form && (
    <section id="contact" className={L.section}>
      <div className={cn(wrap, "max-w-xl")}>
        <div className={cn(d.template === "minimal" ? "" : L.card, "p-6 sm:p-8")}>
          <h2 className={cn(L.h2, "text-center")}>{d.t.contact}</h2>
          <p className={cn("mb-6 mt-2 text-center text-sm", L.muted)}>{d.t.contactSub}</p>
          {form}
        </div>
      </div>
    </section>
  );

  return (
    <div dir={dir} lang={d.lang} style={vars} className={cn("min-h-screen antialiased", L.root)}>
      {header}
      {hero}
      {services}
      {why}
      {doctors}
      {cases}
      {visit}
      {faq}
      {contact}
      <footer className={cn("border-t py-8 text-center text-xs", d.template === "elegant" ? "border-white/10 text-stone-500" : "border-black/5 text-slate-500")}>
        <p className="font-semibold">{d.name}</p>
        <a href="https://keclinic.online" className="mt-1 inline-block opacity-70 hover:opacity-100">
          {d.t.powered}
        </a>
      </footer>
      {cta && (
        <div className={cn("fixed inset-x-0 bottom-0 z-30 border-t p-3 backdrop-blur", d.template === "elegant" ? "border-white/10 bg-[#0d0c0b]/95" : "border-black/5 bg-white/95", d.template === "minimal" ? "" : "md:hidden")}>
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-2">
            <span className={cn("hidden truncate text-sm font-semibold sm:block", d.template === "elegant" ? "text-stone-100" : "text-zinc-800")}>{d.name}</span>
            <a href={cta} className={cn(primaryBtn, "w-full sm:w-auto")}>
              <CalendarCheck className="size-4" />
              {d.bookUrl ? d.t.book : d.t.whatsapp}
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
