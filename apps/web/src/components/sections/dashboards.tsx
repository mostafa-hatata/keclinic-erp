import { CheckCircle2, ClipboardList, DoorOpen, FlaskConical, Megaphone, RotateCcw, Sparkles, UserRound, Users, Wallet } from "lucide-react";
import type { Dict } from "@/content/ar";
import { dashboardsCopy } from "@/content/dashboards";
import type { Locale } from "@/lib/site";
import { cn } from "@/lib/cn";
import { tones } from "@/components/mock/mocks";
import { BlurFade } from "@/components/magic/blur-fade";
import { BrowserFrame } from "@/components/magic/browser-frame";
import { SectionHeading } from "@/components/site/section";

/**
 * Home: "your screen every morning". The doctor's, front desk's and owner's dashboards from the app,
 * drawn in HTML and animated with CSS only (globals.css kc-* keyframes), so the same markup moves
 * on the WordPress export and stands still, complete, for reduced motion.
 */
export function Dashboards({ d }: { d: Dict }) {
  const l = d.locale as Locale;
  const c = dashboardsCopy[l];
  const pointIcons = [DoorOpen, ClipboardList, Wallet];
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-brand-50/70 via-white to-white py-24 sm:py-28">
      <div className="container-x">
        <SectionHeading eyebrow={c.eyebrow} title={c.title} sub={c.sub} center />

        <BlurFade y={30} className="kc-mock mt-14 grid gap-5 lg:grid-cols-[1fr_19rem]">
          <DoctorScreen c={c} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
            <DeskScreen c={c} />
            <OwnerScreen c={c} />
          </div>
        </BlurFade>
        <p className="mt-4 text-center text-[11px] text-muted">{d.common.illustration}</p>

        <ul className="mt-12 grid gap-4 md:grid-cols-3">
          {c.points.map((p, i) => {
            const Icon = pointIcons[i] ?? Sparkles;
            return (
              <BlurFade as="li" key={p.title} delay={i * 0.06} className="flex gap-4 rounded-2xl border border-line bg-white p-5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-100 text-brand-800"><Icon className="size-5" /></span>
                <span>
                  <span className="block font-semibold">{p.title}</span>
                  <span className="mt-1 block text-sm leading-relaxed text-muted">{p.body}</span>
                </span>
              </BlurFade>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

type C = (typeof dashboardsCopy)[Locale];

function ScreenLabel({ children }: { children: React.ReactNode }) {
  return <span className="absolute -top-3 start-5 z-10 rounded-full bg-ink px-3 py-1 text-[11px] font-semibold text-white shadow-lg">{children}</span>;
}

function LiveDot() {
  return (
    <span className="relative inline-flex size-2">
      <span className="absolute inset-0 animate-pulse-ring rounded-full bg-emerald-500" />
      <span className="relative size-2 rounded-full bg-emerald-500" />
    </span>
  );
}

function DoctorScreen({ c }: { c: C }) {
  const x = c.doctor;
  const needIcons = [ClipboardList, FlaskConical, RotateCcw];
  return (
    <div className="relative">
      <ScreenLabel>{x.tab}</ScreenLabel>
      <BrowserFrame className="h-full">
        <div className="space-y-4 bg-stone-50/70 p-4 text-ink sm:p-5">
          {/* Greeting, the day in one sentence, and progress through the day. */}
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-base font-semibold">{x.hello}</p>
              <p className="mt-0.5 text-xs text-muted">{x.summary}</p>
            </div>
            <div className="w-40">
              <div className="flex justify-between text-[10px] text-muted"><span>{x.scheduleTitle}</span><span>{x.progress}</span></div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-stone-200">
                <div className="h-full w-[58%] animate-kc-grow rounded-full bg-brand-500 ltr:origin-left rtl:origin-right" />
              </div>
            </div>
          </div>

          {/* Who's inside, who's next, who's waiting. */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-violet-200 bg-white p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold text-violet-700"><UserRound className="size-3.5" />{x.inside}</p>
              <p className="mt-2 text-sm font-semibold">{x.insideName}</p>
              <p className="text-[11px] text-muted">{x.insideMeta}</p>
              <span className="mt-3 inline-flex rounded-lg bg-stone-100 px-2.5 py-1 text-[11px] font-semibold">{x.finish}</span>
            </div>
            <div className="rounded-xl border border-brand-300 bg-brand-50/60 p-3 ring-2 ring-brand-200/60">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold text-brand-800"><DoorOpen className="size-3.5" />{x.next}</p>
              <p className="mt-2 flex flex-wrap items-center gap-1.5 text-sm font-semibold">
                {x.nextName}
                <span className="rounded-full bg-sky-100 px-1.5 py-0.5 text-[10px] font-medium text-sky-800">{x.firstVisit}</span>
              </p>
              <p className="text-[11px] text-muted">{x.nextMeta}</p>
              <span className="mt-3 inline-flex animate-kc-press rounded-lg bg-brand-500 px-2.5 py-1 text-[11px] font-semibold text-ink">{x.callIn}</span>
            </div>
            <div className="rounded-xl border border-line bg-white p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-700"><Users className="size-3.5" />{x.waitingRoom}</p>
              <ul className="mt-2 space-y-1.5">
                {x.waiting.map((w) => (
                  <li key={w} className="rounded-lg bg-amber-50 px-2 py-1 text-[11px] text-amber-900">{w}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Today's list with "now", and what's waiting on the doctor. */}
          <div className="grid gap-3 sm:grid-cols-[1.35fr_1fr]">
            <div className="rounded-xl border border-line bg-white p-3">
              <p className="text-[11px] font-semibold text-muted">{x.scheduleTitle}</p>
              <ul className="mt-2 space-y-1">
                {x.schedule.map((r) => (
                  <li key={r.time} className={cn("flex items-center gap-2 rounded-lg px-2 py-1.5 text-[11px]", r.state === "now" ? "bg-violet-50" : r.state === "done" ? "opacity-50" : "")}>
                    <span className="w-9 shrink-0 tabular-nums text-muted">{r.time}</span>
                    <span className="min-w-0 flex-1 truncate">
                      <span className={cn("font-semibold", r.state === "done" && "line-through")}>{r.name}</span>
                      <span className="text-muted"> · {r.svc}</span>
                    </span>
                    {r.state === "now" ? (
                      <span className="flex items-center gap-1 text-[10px] font-semibold text-violet-700"><LiveDot />{x.now}</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-line bg-white p-3">
              <p className="text-[11px] font-semibold text-muted">{x.needsTitle}</p>
              <ul className="mt-2 space-y-1.5">
                {x.needs.map((n, i) => {
                  const Icon = needIcons[i] ?? ClipboardList;
                  return (
                    <li key={n} className="flex animate-kc-pop items-center [animation-fill-mode:both] gap-2 rounded-lg bg-stone-50 px-2 py-1.5 text-[11px]" style={{ animationDelay: `${0.5 + i * 0.6}s` }}>
                      <span className="grid size-5 shrink-0 place-items-center rounded-md bg-brand-100 text-brand-800"><Icon className="size-3" /></span>
                      {n}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <dl className="hidden grid-cols-3 gap-3 sm:grid">
            {x.kpis.map((k) => (
              <div key={k.label} className="rounded-xl border border-line bg-white p-3">
                <dt className="truncate text-[10px] text-muted">{k.label}</dt>
                <dd className="mt-1 text-lg font-semibold leading-none">{k.value}</dd>
                {k.hint ? <dd className="mt-1 truncate text-[10px] text-muted">{k.hint}</dd> : null}
              </div>
            ))}
          </dl>
        </div>
      </BrowserFrame>
    </div>
  );
}

function DeskScreen({ c }: { c: C }) {
  const x = c.desk;
  return (
    <div className="relative rounded-2xl border border-line bg-white p-4 pt-5 text-ink shadow-xl shadow-stone-900/5">
      <ScreenLabel>{x.tab}</ScreenLabel>
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">{x.title}</p>
        <span className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-700"><LiveDot />{x.live}</span>
      </div>
      {/* The queue scrolls up forever (list drawn twice); the first copy is the still view. */}
      <div className="relative mt-3 h-[9.5rem] overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,#000_12%,#000_85%,transparent)]">
        <div className="animate-kc-queue space-y-1.5">
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1 || undefined} className="space-y-1.5">
              {x.queue.map((q) => (
                <li key={q.no} className="flex items-center gap-2 rounded-lg bg-stone-50 px-2 py-1.5 text-[11px]">
                  <span className="grid size-6 shrink-0 place-items-center rounded-md bg-ink text-[10px] font-semibold text-brand-300">{q.no}</span>
                  <span className="min-w-0 flex-1 truncate font-medium">{q.name}</span>
                  <span className={cn("shrink-0 rounded-full px-1.5 py-0.5 text-[10px] ring-1", tones[q.tone])}>{q.st}</span>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      <p className="mt-3 flex animate-kc-toast items-center gap-2 rounded-xl border border-sky-100 bg-sky-50 px-2.5 py-2 text-[11px] font-medium text-sky-900">
        <Megaphone className="size-3.5 shrink-0" />
        {x.booking}
      </p>
    </div>
  );
}

function OwnerScreen({ c }: { c: C }) {
  const x = c.owner;
  return (
    <div className="relative rounded-2xl border border-line bg-white p-4 pt-5 text-ink shadow-xl shadow-stone-900/5">
      <ScreenLabel>{x.tab}</ScreenLabel>
      <p className="text-[11px] text-muted">{x.title}</p>
      <p className="mt-0.5 text-2xl font-semibold tracking-tight">{x.total}</p>
      <ul className="mt-3 space-y-2">
        {x.byDoctor.map((b, i) => (
          <li key={b.name} className="text-[11px]">
            <div className="flex justify-between gap-2"><span className="truncate text-muted">{b.name}</span><span className="font-semibold">{b.value}</span></div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-stone-100">
              <div className="h-full animate-kc-grow rounded-full [animation-fill-mode:both] bg-gradient-to-r from-brand-400 to-brand-600 ltr:origin-left rtl:origin-right" style={{ width: `${b.pct}%`, animationDelay: `${i * 0.15}s` }} />
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-emerald-50 px-2 py-1.5 text-[11px] text-emerald-900">
        <CheckCircle2 className="mt-px size-3.5 shrink-0" />
        {x.drawer}
      </p>
      <p className="mt-2 flex justify-between text-[11px]"><span className="text-muted">{x.owed}</span><span className="font-semibold">{x.owedValue}</span></p>
    </div>
  );
}
