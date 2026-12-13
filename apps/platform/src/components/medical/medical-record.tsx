import Link from "next/link";
import { pick } from "@/lib/locale";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@keclinic/db";
import { AlertTriangle, CalendarClock, ClipboardList, HeartPulse, ImageIcon, Mic, Pill, Sparkles, Stethoscope, Trash2 } from "lucide-react";
import { aiDict } from "@/lib/dict-ai";
import { aiAllowance } from "@/lib/ai-plan";
import { ActionForm } from "@/components/action-form";
import { Section } from "@/components/ui/page-header";
import { medDictionaries, type MedDict } from "@/lib/dict-medical";
import type { Locale } from "@/lib/dictionaries";
import { aiConfigured, env } from "@/lib/env";
import { PRICES, formatPrice } from "@/lib/pricing";
import { buildBrief, type BriefEntry } from "@/lib/medical/brief";
import { can } from "@/lib/permissions";
import { cn, formatDate } from "@/lib/utils";
import { deletePatientPhoto, saveMedicalProfile, setAiAssistant, voidMedicalEntry } from "@/server/actions/medical";
import { aiPayload, loadMedicalRecord } from "@/server/medical";
import type { ClinicContext } from "@/server/tenant";
import { AiButton } from "./ai-button";
import { EntryForm } from "./entry-form";
import { PhotoUpload } from "./photo-upload";
import { CONDITION_COLORS, ToothChart, type ToothMark } from "./tooth-chart";

const KIND_TONE: Record<string, string> = {
  note: "bg-zinc-100 text-zinc-700",
  diagnosis: "bg-rose-50 text-rose-700",
  procedure: "bg-sky-50 text-sky-700",
  prescription: "bg-emerald-50 text-emerald-700",
  vitals: "bg-amber-50 text-amber-800",
  tooth: "bg-violet-50 text-violet-700",
  aesthetic: "bg-pink-50 text-pink-700",
};

/** One readable line from an entry's structured fields. */
export function describe(kind: string, data: Record<string, unknown>, d: MedDict): string {
  const parts: string[] = [];
  const s = (v: unknown) => (v === undefined || v === null || v === "" ? null : String(v));
  if (kind === "tooth") {
    const teeth = Array.isArray(data.teeth) ? (data.teeth as number[]).map((n) => `#${n}`).join(" ") : "";
    parts.push(teeth, d.conditions_[data.condition as keyof MedDict["conditions_"]] ?? "", data.status === "planned" ? d.planned : "", s(data.surfaces) ?? "");
  } else if (kind === "aesthetic") {
    const areas = Array.isArray(data.areas) ? (data.areas as string[]).map((a) => d.areaNames[a] ?? a).join("، ") : "";
    parts.push(
      areas,
      s(data.product) ?? "",
      s(data.units) ? `${data.units} ${d.units.split(" ")[0]}` : "",
      s(data.lot) ? `${d.lot} ${data.lot}` : "",
      s(data.device) ?? "",
      s(data.fluence) ? `${data.fluence} J/cm²` : "",
      s(data.spot) ? `${d.spot} ${data.spot}` : "",
      s(data.session) ? `${d.session} ${data.session}` : "",
    );
  } else if (kind === "vitals") {
    for (const [k, v] of Object.entries(data)) parts.push(`${d.vitalNames[k] ?? k} ${v}`);
  } else if (kind === "prescription") {
    parts.push(s(data.dose) ?? "", s(data.frequency) ?? "", s(data.duration) ?? "");
  }
  return parts.filter(Boolean).join(" · ");
}

export async function MedicalRecord({ ctx, patientId, locale }: { ctx: ClinicContext; patientId: string; locale: Locale }) {
  const rec = await loadMedicalRecord(ctx, patientId);
  if (!rec) return null;
  const d = medDictionaries[locale];
  const tz = ctx.settings.timezone;
  const fd = (x: Date | string) => formatDate(x, tz, locale);
  const canWrite = can(ctx.role, "medical", "write");
  const entries: (BriefEntry & { provider: string | null })[] = rec.entries.map(({ e, provider }) => ({ ...e, provider }));
  const brief = buildBrief(
    entries,
    rec.visits.map((v) => ({ startsAt: v.startsAt, status: v.status, service: (locale === "ar" ? v.ar : v.en) ?? v.en })),
    rec.today,
    rec.modes,
  );
  const p = rec.profile;
  const hasDental = rec.modes.includes("dental");
  const hasAesthetics = rec.modes.includes("aesthetics");

  // AI: on only when the clinic turned it on; the server key decides whether it can run.
  const aiOn = ctx.features.has("ai_assistant");
  const summary = aiOn ? rec.summaries.find((s) => s.locale === locale) : undefined;
  const outdated = summary ? aiPayload(rec, locale).hash !== summary.inputHash : false;

  const marks: Record<number, ToothMark> = {};
  for (const [tooth, hist] of brief.teeth) {
    const latest = hist[0]!;
    marks[tooth] = {
      condition: latest.condition,
      planned: latest.status === "planned",
      label: hist.map((h) => `${d.conditions_[h.condition]}${h.status === "planned" ? ` (${d.planned})` : ""} ${fd(h.at)}`).join("\n"),
    };
  }

  // Group the timeline by day.
  const days = new Map<string, typeof entries>();
  for (const e of entries) {
    const k = new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(e.occurredAt);
    days.set(k, [...(days.get(k) ?? []), e]);
  }

  const chips = (items: string[], tone: string) => items.map((x) => <span key={x} className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", tone)}>{x}</span>);

  return (
    <div className="space-y-6">
      {/* ------------------------------------------------ brief */}
      <section className="card overflow-hidden border-brand-200">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-gradient-to-l from-brand-50/60 to-white px-5 py-3.5">
          <h2 className="flex items-center gap-2 font-semibold"><Stethoscope className="size-4.5 text-brand-600" />{d.brief}</h2>
          <div className="flex flex-wrap items-center gap-2">
            {aiOn && aiConfigured && canWrite && (
              <Link href={`/patients/${patientId}/dictate`} className="btn-outline border-violet-200 text-violet-700 hover:bg-violet-50"><Mic className="size-4" />{aiDict[locale].dictate.button}</Link>
            )}
            {aiOn && aiConfigured && brief.isReturning && <AiButton patientId={patientId} locale={locale} hasSummary={!!summary} />}
          </div>
        </div>

        {(p?.allergies.length || p?.conditions.length || p?.medications.length) ? (
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3">
            {p.allergies.length > 0 && <><AlertTriangle className="size-4 text-red-600" /><span className="text-xs font-semibold text-red-700">{d.allergies}:</span>{chips(p.allergies, "bg-red-100 text-red-800")}</>}
            {p.conditions.length > 0 && <><span className="ms-2 text-xs font-semibold text-amber-800">{d.conditions}:</span>{chips(p.conditions, "bg-amber-100 text-amber-900")}</>}
            {p.medications.length > 0 && <><Pill className="ms-2 size-4 text-emerald-700" />{chips(p.medications, "bg-emerald-50 text-emerald-800")}</>}
          </div>
        ) : null}

        {!brief.isReturning ? (
          <p className="px-5 py-6 text-sm text-muted">{d.briefNew}</p>
        ) : (
          <div className="grid gap-6 p-5 md:grid-cols-[1fr_280px]">
            <div className="space-y-4 text-sm">
              {brief.lastVisit && (
                <div>
                  <p className="text-xs font-semibold text-muted">{d.lastVisit} · {fd(brief.lastVisit.at)}</p>
                  <p className="mt-1 font-medium">{brief.lastVisit.items.join(" · ") || "—"}</p>
                </div>
              )}
              {brief.treatments.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-muted">{d.lastTime}</p>
                  <ul className="mt-1 space-y-1.5">
                    {brief.treatments.map((t) => {
                      const kind = entries.find((e) => e.title === t.title)?.kind ?? "procedure";
                      const det = describe(kind, t.last, d);
                      return (
                        <li key={t.title}>
                          <span className="font-medium">{t.title}</span>
                          <span className="text-muted"> · {d.times(t.count)} · {fd(t.lastAt)}</span>
                          {det && <span className="block text-xs text-ink/80">{det}</span>}
                          {t.lastNotes && <span className="block text-xs text-muted">{t.lastNotes.slice(0, 160)}</span>}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
              {brief.openPlan.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-muted">{d.openPlan}</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {brief.openPlan.map((t) => (
                      <span key={`${t.tooth}-${t.condition}`} className={cn("rounded-md border-2 border-dashed border-ink/40 px-2 py-0.5 text-xs", CONDITION_COLORS[t.condition])}>
                        #{t.tooth} {d.conditions_[t.condition]}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {brief.diagnoses.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-muted">{d.diagnoses}</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">{chips(brief.diagnoses, "bg-rose-50 text-rose-700")}</div>
                </div>
              )}
              {brief.prescriptions.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-muted">{d.prescriptions}</p>
                  <ul className="mt-1 space-y-0.5">
                    {brief.prescriptions.map((r, i) => <li key={i}><span className="font-medium">{r.title}</span>{r.dose && <span className="text-muted"> · {r.dose}</span>}<span className="text-xs text-muted"> · {fd(r.at)}</span></li>)}
                  </ul>
                </div>
              )}
              {brief.vitals && (
                <div>
                  <p className="text-xs font-semibold text-muted">{d.vitals} · {fd(brief.vitals.at)}</p>
                  <p className="mt-1" dir="auto">{describe("vitals", brief.vitals.latest, d)}</p>
                  {brief.vitals.previous && <p className="text-xs text-muted">← {describe("vitals", brief.vitals.previous, d)}</p>}
                </div>
              )}
            </div>
            <div>
              <p className="flex items-center gap-1.5 text-xs font-semibold text-muted"><CalendarClock className="size-3.5" />{d.due}</p>
              {brief.due.length === 0 ? (
                <p className="mt-1 text-sm text-muted">—</p>
              ) : (
                <ul className="mt-1 space-y-1.5">
                  {brief.due.slice(0, 8).map((x) => (
                    <li key={x.title} className={cn("flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-sm", x.overdue ? "bg-red-50 text-red-800" : "bg-brand-50/60")}>
                      <span className="font-medium">{x.title}</span>
                      <span className="shrink-0 text-xs">{x.overdue && <b className="me-1">{d.overdue}</b>}{fd(x.on)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {aiOn && (summary ? (
          <div className="border-t border-violet-100 bg-violet-50/40 px-5 py-4">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Sparkles className="size-4 text-violet-600" />
              <span className="text-sm font-semibold text-violet-900">{d.ai.title}</span>
              <span className="text-xs text-muted">{d.ai.generatedAt} {fd(summary.createdAt)}</span>
              {outdated && <span className="badge bg-amber-100 text-amber-800">{d.ai.outdated}</span>}
            </div>
            <p className="text-sm leading-relaxed">{summary.content.summary}</p>
            <div className="mt-3 grid gap-4 sm:grid-cols-3">
              {([["lastTime", d.ai.lastTime], ["nextSteps", d.ai.nextSteps], ["watchOuts", d.ai.watchOuts]] as const).map(([k, label]) =>
                summary.content[k].length ? (
                  <div key={k}>
                    <p className={cn("text-xs font-semibold", k === "watchOuts" ? "text-red-700" : "text-violet-800")}>{label}</p>
                    <ul className="mt-1 list-disc space-y-0.5 ps-4 text-sm">{summary.content[k].map((x, i) => <li key={i}>{x}</li>)}</ul>
                  </div>
                ) : null,
              )}
            </div>
            <p className="mt-3 text-[11px] text-muted">{d.ai.disclaimer}</p>
          </div>
        ) : !aiConfigured ? (
          <p className="border-t border-line px-5 py-2.5 text-xs text-muted">{d.ai.notConfigured}</p>
        ) : null)}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          {canWrite && (
            <Section title={<span className="flex items-center gap-2"><ClipboardList className="size-4.5 text-brand-600" />{d.add}</span>}>
              <div className="p-5">
                <EntryForm patientId={patientId} modes={rec.modes} locale={locale} today={rec.today} marks={marks} />
              </div>
            </Section>
          )}

          <Section title={d.timeline}>
            {days.size === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted">{d.emptyTimeline}</p>
            ) : (
              <div className="divide-y divide-line">
                {[...days].map(([day, list]) => (
                  <div key={day} className="px-5 py-4">
                    <p className="mb-2 text-xs font-semibold text-muted">{fd(day)}</p>
                    <ul className="space-y-3">
                      {list.map((e) => {
                        const det = describe(e.kind, e.data, d);
                        return (
                          <li key={e.id} className="group relative border-s-2 border-brand-100 ps-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={cn("rounded-md px-1.5 py-0.5 text-[11px] font-medium", KIND_TONE[e.kind])}>{d.kinds[e.kind as keyof MedDict["kinds"]]}</span>
                              <span className="font-medium">{e.title}</span>
                              {rec.modes.length > 1 && e.specialty !== "general" && <span className="text-[11px] text-muted">{d.charts[e.specialty as keyof MedDict["charts"]] ?? e.specialty}</span>}
                              {canWrite && (
                                <form action={voidMedicalEntry} className="ms-auto opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                                  <input type="hidden" name="entryId" value={e.id} />
                                  <button title={d.strikeConfirm} className="text-muted hover:text-red-600"><Trash2 className="size-3.5" /><span className="sr-only">{d.strike}</span></button>
                                </form>
                              )}
                            </div>
                            {det && <p className="text-sm text-ink/80">{det}</p>}
                            {e.notes && <p className="whitespace-pre-line text-sm text-muted">{e.notes}</p>}
                            <p className="text-[11px] text-muted">
                              {e.provider && `${d.by} ${e.provider}`}
                              {e.nextDueOn && <span className="ms-2 text-brand-700">{d.due}: {fd(e.nextDueOn)}</span>}
                            </p>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </Section>
        </div>

        <div className="space-y-6">
          <Section title={<span className="flex items-center gap-2"><HeartPulse className="size-4.5 text-rose-600" />{d.profile}</span>}>
            <dl className="space-y-2 px-5 py-4 text-sm">
              <div><dt className="text-xs text-muted">{d.allergies}</dt><dd className={p?.allergies.length ? "font-medium text-red-700" : "text-muted"}>{p?.allergies.join("، ") || d.noAllergies}</dd></div>
              <div><dt className="text-xs text-muted">{d.conditions}</dt><dd>{p?.conditions.join("، ") || "—"}</dd></div>
              <div><dt className="text-xs text-muted">{d.medications}</dt><dd>{p?.medications.join("، ") || "—"}</dd></div>
              <div className="flex gap-6">
                <div><dt className="text-xs text-muted">{d.bloodType}</dt><dd dir="ltr">{p?.bloodType ?? "—"}</dd></div>
                {hasAesthetics && <div><dt className="text-xs text-muted">{d.skinType}</dt><dd>{p?.skinType ?? "—"}</dd></div>}
              </div>
              {p?.notes && <div><dt className="text-xs text-muted">{d.medNotes}</dt><dd className="whitespace-pre-line">{p.notes}</dd></div>}
            </dl>
            {canWrite && (
              <details className="border-t border-line px-5 py-3 [&[open]>summary]:mb-3">
                <summary className="cursor-pointer text-sm font-medium text-brand-700">{d.editProfile}</summary>
                <ActionForm action={saveMedicalProfile} submitLabel={pick(locale, { ar: "حفظ", en: "Save", ru: "Сохранить", de: "Speichern" })} pendingLabel="…" errors={d.errors} className="grid gap-3">
                  <input type="hidden" name="patientId" value={patientId} />
                  <label><span className="label">{d.allergies} <span className="text-muted">({d.listHint})</span></span><input className="input" name="allergies" defaultValue={p?.allergies.join(", ")} maxLength={1000} /></label>
                  <label><span className="label">{d.conditions}</span><input className="input" name="conditions" defaultValue={p?.conditions.join(", ")} maxLength={1000} /></label>
                  <label><span className="label">{d.medications}</span><input className="input" name="medications" defaultValue={p?.medications.join(", ")} maxLength={1000} /></label>
                  <div className="grid grid-cols-2 gap-3">
                    <label><span className="label">{d.bloodType}</span>
                      <select className="input" name="bloodType" defaultValue={p?.bloodType ?? ""}><option value="">-</option>{["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((b) => <option key={b}>{b}</option>)}</select>
                    </label>
                    <label><span className="label">{d.skinType}</span>
                      <select className="input" name="skinType" defaultValue={p?.skinType ?? ""}><option value="">-</option>{["I", "II", "III", "IV", "V", "VI"].map((b) => <option key={b}>{b}</option>)}</select>
                    </label>
                  </div>
                  <label><span className="label">{d.medNotes}</span><textarea className="input" name="notes" rows={2} defaultValue={p?.notes ?? ""} maxLength={2000} /></label>
                </ActionForm>
              </details>
            )}
          </Section>

          {hasDental && (
            <Section title={d.toothChart}>
              <div className="px-3 py-4">
                <ToothChart marks={marks} size="sm" />
                <div className="mt-3 flex flex-wrap gap-1.5 px-2">
                  {Object.entries(CONDITION_COLORS).map(([k, c]) => <span key={k} className={cn("rounded px-1.5 py-0.5 text-[10px]", c)}>{d.conditions_[k as keyof MedDict["conditions_"]]}</span>)}
                </div>
              </div>
            </Section>
          )}

          <Section title={<span className="flex items-center gap-2"><ImageIcon className="size-4.5 text-brand-600" />{d.photos}</span>}>
            {rec.photos.length === 0 ? (
              <p className="px-5 py-6 text-center text-sm text-muted">{d.photosEmpty}</p>
            ) : (
              <div className="grid grid-cols-2 gap-2 p-3">
                {rec.photos.map((ph) => (
                  <figure key={ph.id} className="group relative overflow-hidden rounded-xl border border-line bg-zinc-50">
                    <a href={`/api/patients/${patientId}/photos/${ph.id}`} target="_blank" rel="noopener">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/api/patients/${patientId}/photos/${ph.id}`} alt={ph.caption ?? d.phases[ph.phase]} loading="lazy" className="aspect-square w-full object-cover" />
                    </a>
                    <figcaption className="px-2 py-1 text-[11px]">
                      <b>{d.phases[ph.phase]}</b>
                      {ph.area && ` · ${d.areaNames[ph.area] ?? ph.area}`}
                      <span className="block text-muted">{fd(ph.takenAt)}{ph.caption && ` · ${ph.caption}`}</span>
                    </figcaption>
                    {canWrite && (
                      <form action={deletePatientPhoto} className="absolute end-1 top-1 opacity-0 transition group-hover:opacity-100">
                        <input type="hidden" name="photoId" value={ph.id} />
                        <button title={d.deletePhoto} className="grid size-7 place-items-center rounded-lg bg-white/90 text-red-600 shadow"><Trash2 className="size-3.5" /></button>
                      </form>
                    )}
                  </figure>
                ))}
              </div>
            )}
            {canWrite && (
              <details className="border-t border-line px-5 py-3 [&[open]>summary]:mb-3">
                <summary className="cursor-pointer text-sm font-medium text-brand-700">+ {d.upload}</summary>
                <PhotoUpload patientId={patientId} locale={locale} today={rec.today} showAreas={hasAesthetics} />
              </details>
            )}
          </Section>
        </div>
      </div>
    </div>
  );
}

/** Settings card for the AI assistant module (owner/admin). */
export async function AiSettingsCard({ ctx, locale, editable }: { ctx: ClinicContext; locale: Locale; editable: boolean }) {
  const d = medDictionaries[locale].settings;
  const on = ctx.features.has("ai_assistant");
  const month = new Intl.DateTimeFormat("en-CA", { timeZone: ctx.settings.timezone }).format(new Date()).slice(0, 7);
  const [used] = await db
    .select({ value: schema.counter.value })
    .from(schema.counter)
    .where(and(eq(schema.counter.organizationId, ctx.orgId), eq(schema.counter.key, `ai:${month}`)));
  return (
    <section className="card p-5">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-semibold"><Sparkles className="size-4.5 text-violet-600" />{d.title}</h2>
        <span className={cn("badge", on ? "bg-violet-100 text-violet-800" : "bg-zinc-100 text-zinc-600")}>{on ? d.on : d.off}</span>
      </div>
      <p className="text-sm text-muted">{d.body}</p>
      <p className="mt-2 text-xs text-muted">{d.privacy}</p>
      {on && <p className="mt-2 text-xs text-violet-800">{d.usage(used?.value ?? 0, env.aiMonthlyLimit)}</p>}
      <p className="mt-2 text-xs text-muted">{aiDict[locale].allowance.covers(aiAllowance(ctx.settings.country).dictation, aiAllowance(ctx.settings.country).ask)}</p>
      {on && <Link href="/assistant" className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-violet-700 hover:underline"><Sparkles className="size-3.5" />{aiDict[locale].nav}</Link>}
      <p className="mt-2 flex flex-wrap items-center gap-2 text-xs">
        <span className="text-muted line-through">{formatPrice(PRICES[ctx.settings.country].aiPerDoctor, ctx.settings.country, locale)} {d.perDoctor}</span>
        <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">{d.freeNow}</span>
      </p>
      {!aiConfigured && <p className="mt-2 text-xs text-amber-700">{d.missingKey}</p>}
      {editable && (
        <ActionForm action={setAiAssistant} submitLabel={on ? d.turnOff : d.turnOn} pendingLabel="…" errors={{ default: medDictionaries[locale].errors.default! }} className="mt-3">
          <input type="hidden" name="enabled" value={on ? "0" : "1"} />
        </ActionForm>
      )}
    </section>
  );
}
