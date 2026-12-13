"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Plus, RotateCcw, Save, Sparkles, Trash2 } from "lucide-react";
import { aiDict } from "@/lib/dict-ai";
import type { Locale } from "@/lib/locale";
import { addDays } from "@/lib/time";
import { dictateVisit, saveDictation, type SaveDictationInput } from "@/server/actions/ai-assistant";
import type { Dictation as Draft } from "@/server/ai-assistant";
import { MicButton } from "./mic-button";
import { speechLang, useSpeech } from "./use-speech";

type Rx = Draft["prescriptions"][number];
const emptyRx: Rx = { drug: "", dose: "", frequency: "", duration: "" };
const VITALS = ["bp", "pulse", "temp", "weight", "spo2", "sugar"] as const;

export function Dictation({ patientId, locale, country, today }: { patientId: string; locale: Locale; country: string; today: string }) {
  const d = aiDict[locale];
  const t = d.dictate;
  const router = useRouter();
  const [text, setText] = useState("");
  const [draft, setDraft] = useState<(Omit<Draft, "followUpDays"> & { followUpOn: string }) | null>(null);
  const [clashes, setClashes] = useState<{ drug: string; allergy: string }[]>([]);
  const [confirmAllergy, setConfirmAllergy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const speech = useSpeech(speechLang(locale, country), (s) => setText((x) => (x ? `${x} ${s}` : s)));

  const structure = () =>
    start(async () => {
      speech.stop();
      setError(null);
      const res = await dictateVisit(patientId, text);
      if (!res.ok) return setError(d.errors[res.error] ?? d.errors.default!);
      const { followUpDays, ...rest } = res.draft;
      setDraft({ ...rest, prescriptions: rest.prescriptions.length ? rest.prescriptions : [], followUpOn: followUpDays > 0 ? addDays(today, followUpDays) : "" });
      setClashes(res.clashes);
    });

  const save = () =>
    start(async () => {
      if (!draft) return;
      setError(null);
      const input: SaveDictationInput = { patientId, ...draft, diagnoses: draft.diagnoses.map((x) => x.trim()).filter(Boolean), confirmAllergy };
      const res = await saveDictation(input);
      if (!res.ok) return setError(d.errors[res.error] ?? d.errors.default!);
      router.push(res.href);
    });

  const set = <K extends keyof NonNullable<typeof draft>>(k: K, v: NonNullable<typeof draft>[K]) => setDraft((x) => (x ? { ...x, [k]: v } : x));
  const setRx = (i: number, k: keyof Rx, v: string) => set("prescriptions", draft!.prescriptions.map((r, j) => (j === i ? { ...r, [k]: v } : r)));

  return (
    <div className="space-y-5">
      <section className="card p-5">
        <div className="flex flex-wrap items-center gap-3">
          <MicButton size="lg" listening={speech.listening} onStart={speech.start} onStop={speech.stop} labels={{ start: d.mic.start, stop: d.mic.stop }} disabled={busy} />
          {speech.listening && <span className="text-sm font-medium text-red-700">{d.mic.listening}</span>}
          {(!speech.supported || speech.error) && <span className="text-xs text-amber-700">{speech.error === "denied" ? d.mic.denied : d.mic.unsupported}</span>}
        </div>
        <label className="label mt-4" htmlFor="transcript">{t.transcript}</label>
        <textarea
          id="transcript"
          className="input min-h-36 leading-7"
          value={speech.interim ? `${text} ${speech.interim}`.trim() : text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t.example}
          maxLength={6000}
        />
        <p className="mt-1 text-xs text-muted">{t.transcriptHint}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={structure} disabled={busy || text.trim().length < 5}>
            <Sparkles className={busy && !draft ? "size-4 animate-pulse" : "size-4"} />
            {busy && !draft ? t.structuring : t.structure}
          </button>
          {(text || draft) && (
            <button type="button" className="btn-ghost" onClick={() => { setText(""); setDraft(null); setError(null); }} disabled={busy}>
              <RotateCcw className="size-4" />{t.again}
            </button>
          )}
        </div>
        {error && !draft && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      </section>

      {draft && (
        <section className="card border-violet-200 p-5">
          <h2 className="flex items-center gap-2 font-semibold"><Sparkles className="size-4.5 text-violet-600" />{t.review}</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label className="label" htmlFor="complaint">{t.complaint}</label>
              <textarea id="complaint" className="input min-h-20" value={draft.complaint} onChange={(e) => set("complaint", e.target.value)} maxLength={1000} />
            </div>
            <div>
              <label className="label" htmlFor="findings">{t.findings}</label>
              <textarea id="findings" className="input min-h-20" value={draft.findings} onChange={(e) => set("findings", e.target.value)} maxLength={2000} />
            </div>
            <div>
              <label className="label" htmlFor="diagnoses">{t.diagnoses} <span className="font-normal text-muted">· {t.diagnosesHint}</span></label>
              <textarea id="diagnoses" className="input min-h-20" value={draft.diagnoses.join("\n")} onChange={(e) => set("diagnoses", e.target.value.split("\n").slice(0, 8))} />
            </div>
            <div>
              <label className="label" htmlFor="plan">{t.plan}</label>
              <textarea id="plan" className="input min-h-20" value={draft.plan} onChange={(e) => set("plan", e.target.value)} maxLength={2000} />
            </div>
          </div>

          <p className="label mt-5">{t.vitals}</p>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {VITALS.map((k) => (
              <div key={k}>
                <label className="text-xs text-muted" htmlFor={`v-${k}`}>{t[k]}</label>
                <input id={`v-${k}`} className="input" dir="ltr" value={draft.vitals[k]} onChange={(e) => set("vitals", { ...draft.vitals, [k]: e.target.value })} maxLength={k === "bp" ? 10 : 6} />
              </div>
            ))}
          </div>

          <p className="label mt-5">{t.rx}</p>
          {clashes.length > 0 && (
            <div className="mb-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
              {clashes.map((c) => <p key={c.drug} className="flex items-center gap-2"><AlertTriangle className="size-4" />{t.allergy(c.drug, c.allergy)}</p>)}
              <label className="mt-2 flex items-center gap-2 font-medium"><input type="checkbox" checked={confirmAllergy} onChange={(e) => setConfirmAllergy(e.target.checked)} />{t.confirmAllergy}</label>
            </div>
          )}
          <div className="space-y-2">
            {draft.prescriptions.map((r, i) => (
              <div key={i} className="grid grid-cols-2 gap-2 sm:grid-cols-[2fr_1fr_1fr_1fr_auto]">
                <input className="input col-span-2 sm:col-span-1" dir="ltr" aria-label={t.drug} placeholder={t.drug} value={r.drug} onChange={(e) => setRx(i, "drug", e.target.value)} maxLength={120} />
                <input className="input" aria-label={t.dose} placeholder={t.dose} value={r.dose} onChange={(e) => setRx(i, "dose", e.target.value)} maxLength={80} />
                <input className="input" aria-label={t.frequency} placeholder={t.frequency} value={r.frequency} onChange={(e) => setRx(i, "frequency", e.target.value)} maxLength={80} />
                <input className="input" aria-label={t.duration} placeholder={t.duration} value={r.duration} onChange={(e) => setRx(i, "duration", e.target.value)} maxLength={80} />
                <button type="button" className="btn-ghost justify-self-start" aria-label="✕" onClick={() => set("prescriptions", draft.prescriptions.filter((_, j) => j !== i))}><Trash2 className="size-4 text-zinc-400" /></button>
              </div>
            ))}
            {draft.prescriptions.length < 12 && (
              <button type="button" className="btn-ghost text-sm" onClick={() => set("prescriptions", [...draft.prescriptions, { ...emptyRx }])}><Plus className="size-4" />{t.addDrug}</button>
            )}
          </div>

          <div className="mt-5 max-w-56">
            <label className="label" htmlFor="followUp">{t.followUp}</label>
            <input id="followUp" type="date" className="input" min={today} value={draft.followUpOn} onChange={(e) => set("followUpOn", e.target.value)} />
          </div>

          <p className="mt-5 text-xs text-muted">{t.disclaimer}</p>
          {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
          <button type="button" className="btn-primary mt-4" onClick={save} disabled={busy || (clashes.length > 0 && !confirmAllergy)}>
            <Save className="size-4" />{busy ? t.saving : t.save}
          </button>
        </section>
      )}
    </div>
  );
}
