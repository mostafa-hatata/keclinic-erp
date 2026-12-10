"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { medDictionaries } from "@/lib/dict-medical";
import type { Locale } from "@/lib/dictionaries";
import { AESTHETIC_AREAS, KINDS_BY_MODE, TOOTH_CONDITIONS, type ChartMode, type EntryKind } from "@/lib/medical/chart";
import { cn } from "@/lib/utils";
import { addMedicalEntry } from "@/server/actions/medical";
import { ToothChart, type ToothMark } from "./tooth-chart";

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

export function EntryForm({ patientId, modes, locale, today, marks }: { patientId: string; modes: ChartMode[]; locale: Locale; today: string; marks: Record<number, ToothMark> }) {
  const d = medDictionaries[locale];
  const [mode, setMode] = useState<ChartMode>(modes[0]!);
  const [kind, setKind] = useState<EntryKind>(KINDS_BY_MODE[modes[0]!][0]!);
  const [teeth, setTeeth] = useState<Set<number>>(new Set());
  const [state, action, pending] = useActionState(addMedicalEntry, null);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) {
      ref.current?.reset();
      setTeeth(new Set());
    }
  }, [state]);

  const pickMode = (m: ChartMode) => {
    setMode(m);
    setKind(KINDS_BY_MODE[m][0]!);
  };
  const toggleTooth = (n: number) =>
    setTeeth((s) => {
      const next = new Set(s);
      if (next.has(n)) next.delete(n);
      else next.add(n);
      return next;
    });

  return (
    <form ref={ref} action={action} className="space-y-4">
      <input type="hidden" name="patientId" value={patientId} />
      <input type="hidden" name="specialty" value={mode} />
      <input type="hidden" name="kind" value={kind} />

      {modes.length > 1 && (
        <div className="inline-flex rounded-xl bg-black/[0.04] p-1">
          {modes.map((m) => (
            <button key={m} type="button" onClick={() => pickMode(m)} className={cn("rounded-lg px-3 py-1 text-sm font-medium", m === mode ? "bg-white shadow-sm" : "text-muted")}>
              {d.charts[m]}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {KINDS_BY_MODE[mode].map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKind(k)}
            className={cn("rounded-full border px-3 py-1 text-xs font-medium transition", k === kind ? "border-brand-600 bg-brand-50 text-brand-700" : "border-line text-muted hover:text-ink")}
          >
            {d.kinds[k]}
          </button>
        ))}
      </div>

      {kind === "tooth" && (
        <div className="rounded-xl border border-line p-3">
          <p className="mb-2 text-xs text-muted">{d.teethHint}</p>
          <ToothChart marks={marks} selected={teeth} onToggle={toggleTooth} size="sm" />
          <input type="hidden" name="teeth" value={[...teeth].join(",")} />
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <Field label={d.entryTitle} className="sm:col-span-2">
          <input className="input" name="title" required maxLength={160} placeholder={d.titlePh[kind]} defaultValue={kind === "vitals" ? d.kinds.vitals : undefined} key={kind} />
        </Field>
        <Field label={d.date}>
          <input className="input" type="date" name="occurredOn" defaultValue={today} max={today} />
        </Field>

        {kind === "tooth" && (
          <>
            <Field label={d.condition}>
              <select className="input" name="condition" defaultValue="filling">
                {TOOTH_CONDITIONS.map((c) => <option key={c} value={c}>{d.conditions_[c]}</option>)}
              </select>
            </Field>
            <Field label={d.status}>
              <select className="input" name="status" defaultValue="done">
                <option value="done">{d.doneStatus}</option>
                <option value="planned">{d.planned}</option>
              </select>
            </Field>
            <Field label={d.surfaces}>
              <input className="input" name="surfaces" maxLength={10} dir="ltr" placeholder="MO" />
            </Field>
          </>
        )}

        {kind === "aesthetic" && (
          <>
            <div className="sm:col-span-3">
              <span className="label">{d.areas}</span>
              <div className="flex flex-wrap gap-1.5">
                {AESTHETIC_AREAS.map((a) => (
                  <label key={a} className="cursor-pointer">
                    <input type="checkbox" name="areas" value={a} className="peer sr-only" />
                    <span className="inline-block rounded-full border border-line px-2.5 py-1 text-xs text-muted transition peer-checked:border-brand-600 peer-checked:bg-brand-50 peer-checked:text-brand-700">{d.areaNames[a]}</span>
                  </label>
                ))}
              </div>
            </div>
            <Field label={d.product}><input className="input" name="product" maxLength={120} placeholder="Botox Allergan" /></Field>
            <Field label={d.units}><input className="input" name="units" inputMode="decimal" dir="ltr" maxLength={8} /></Field>
            <Field label={d.lot}><input className="input" name="lot" maxLength={60} dir="ltr" /></Field>
            <Field label={d.device}><input className="input" name="device" maxLength={80} /></Field>
            <Field label={d.fluence}><input className="input" name="fluence" maxLength={30} dir="ltr" /></Field>
            <Field label={d.spot}><input className="input" name="spot" maxLength={30} dir="ltr" /></Field>
            <Field label={d.session}><input className="input" name="session" inputMode="numeric" dir="ltr" maxLength={3} /></Field>
          </>
        )}

        {kind === "vitals" &&
          (["bp", "pulse", "temp", "weight", "height", "spo2", "sugar"] as const).map((v) => (
            <Field key={v} label={d.vitalNames[v]!}>
              <input className="input" name={v} dir="ltr" inputMode={v === "bp" ? "text" : "decimal"} placeholder={v === "bp" ? "120/80" : undefined} maxLength={8} />
            </Field>
          ))}

        {kind === "prescription" && (
          <>
            <Field label={d.dose}><input className="input" name="dose" maxLength={80} placeholder="500mg" /></Field>
            <Field label={d.frequency}><input className="input" name="frequency" maxLength={80} placeholder="x3" /></Field>
            <Field label={d.duration}><input className="input" name="duration" maxLength={80} placeholder="7d" /></Field>
          </>
        )}

        <Field label={d.notes} className="sm:col-span-2">
          <textarea className="input min-h-[2.75rem]" name="notes" rows={2} maxLength={4000} />
        </Field>
        {kind !== "vitals" && kind !== "diagnosis" && (
          <Field label={d.nextDue}>
            <input className="input" type="date" name="nextDueOn" min={today} title={d.nextDueHint} />
          </Field>
        )}
      </div>

      {state && !state.ok && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{d.errors[state.error] ?? d.errors.default}</p>}
      <div className="flex justify-end">
        <button className="btn-primary" disabled={pending}>
          <Plus className="size-4" />
          {pending ? "…" : d.add}
        </button>
      </div>
    </form>
  );
}
