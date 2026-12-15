"use client";
import { useActionState, useState } from "react";
import { Check, ClipboardList, Copy, Sparkles, Stethoscope } from "lucide-react";
import { aiSummaryDict } from "@/lib/dict-ai-summary";
import type { Locale } from "@/lib/dictionaries";
import { cn } from "@/lib/utils";
import { generatePatientSummary } from "@/server/actions/ai-summary";

type Audience = "doctor" | "reception";
export type ShownSummary = {
  content: { summary: string; lastTime: string[]; nextSteps: string[]; watchOuts: string[] };
  made: string;
  outdated: boolean;
};

export function PatientSummaryPanel({
  patientId,
  locale,
  audiences,
  summaries,
}: {
  patientId: string;
  locale: Locale;
  audiences: readonly Audience[];
  summaries: Partial<Record<Audience, ShownSummary>>;
}) {
  const d = aiSummaryDict[locale];
  const [audience, setAudience] = useState<Audience>(audiences[0]!);
  const [state, action, pending] = useActionState(generatePatientSummary, null);
  const [copied, setCopied] = useState(false);
  const s = summaries[audience];
  const labels = audience === "doctor" ? d.doctorLabels : d.receptionLabels;
  const icon = { doctor: Stethoscope, reception: ClipboardList };

  const copy = async () => {
    if (!s) return;
    const lines = [
      audience === "doctor" ? d.doctor : d.reception,
      "",
      s.content.summary,
      ...(["lastTime", "nextSteps", "watchOuts"] as const).flatMap((k) => (s.content[k].length ? ["", `${labels[k]}:`, ...s.content[k].map((x) => `- ${x}`)] : [])),
    ];
    await navigator.clipboard.writeText(lines.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-4 px-5 py-4">
      <form action={action} className="flex flex-wrap items-center gap-3">
        <input type="hidden" name="patientId" value={patientId} />
        <input type="hidden" name="audience" value={audience} />
        {audiences.length > 1 && (
          <div role="radiogroup" aria-label={d.title} className="inline-flex rounded-xl border border-line bg-surface p-1">
            {audiences.map((a) => {
              const Icon = icon[a];
              return (
                <button
                  key={a}
                  type="button"
                  role="radio"
                  aria-checked={audience === a}
                  title={a === "doctor" ? d.doctorHint : d.receptionHint}
                  onClick={() => setAudience(a)}
                  className={cn("flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition", audience === a ? "bg-violet-600 text-white shadow" : "text-muted hover:text-ink")}
                >
                  <Icon className="size-4" />
                  {a === "doctor" ? d.doctor : d.reception}
                </button>
              );
            })}
          </div>
        )}
        <button className="btn-primary bg-violet-600 hover:bg-violet-700" disabled={pending}>
          <Sparkles className={pending ? "size-4 animate-pulse" : "size-4"} />
          {pending ? d.working : s ? `${d.refresh}: ${audience === "doctor" ? d.doctor : d.reception}` : `${d.button}: ${audience === "doctor" ? d.doctor : d.reception}`}
        </button>
        {state && !state.ok && <span role="alert" className={cn("text-sm", state.error.startsWith("ai_empty") ? "text-amber-800" : "text-red-700")}>{d.errors[state.error] ?? d.errors.default}</span>}
      </form>
      <p className="text-xs text-muted">{audience === "doctor" ? d.doctorHint : d.receptionHint}</p>

      {s && (
        <div className="rounded-2xl border border-violet-100 bg-violet-50/40 p-4">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-violet-900">{audience === "doctor" ? d.doctor : d.reception}</span>
            <span className="text-xs text-muted">{d.made} {s.made}</span>
            {s.outdated && <span className="badge bg-amber-100 text-amber-800">{d.outdated}</span>}
            <button type="button" onClick={copy} className="ms-auto inline-flex items-center gap-1 text-xs font-medium text-violet-700 hover:underline">
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              {copied ? d.copied : d.copy}
            </button>
          </div>
          <p className="text-sm leading-relaxed">{s.content.summary}</p>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            {(["lastTime", "nextSteps", "watchOuts"] as const).map((k) =>
              s.content[k].length ? (
                <div key={k}>
                  <p className={cn("text-xs font-semibold", k === "watchOuts" ? "text-red-700" : "text-violet-800")}>{labels[k]}</p>
                  <ul className="mt-1 list-disc space-y-0.5 ps-4 text-sm">{s.content[k].map((x, i) => <li key={i}>{x}</li>)}</ul>
                </div>
              ) : null,
            )}
          </div>
          <p className="mt-3 text-[11px] text-muted">{audience === "doctor" ? d.doctorDisclaimer : d.receptionDisclaimer}</p>
        </div>
      )}
    </div>
  );
}
