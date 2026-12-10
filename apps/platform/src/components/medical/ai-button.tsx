"use client";
import { useActionState } from "react";
import { Sparkles } from "lucide-react";
import { medDictionaries } from "@/lib/dict-medical";
import type { Locale } from "@/lib/dictionaries";
import { generateAiSummary } from "@/server/actions/medical";

export function AiButton({ patientId, locale, hasSummary }: { patientId: string; locale: Locale; hasSummary: boolean }) {
  const d = medDictionaries[locale];
  const [state, action, pending] = useActionState(generateAiSummary, null);
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="patientId" value={patientId} />
      {state && !state.ok && <span role="alert" className="text-xs text-red-700">{d.errors[state.error] ?? d.errors.default}</span>}
      <button className="btn-outline border-violet-200 text-violet-700 hover:bg-violet-50" disabled={pending}>
        <Sparkles className={pending ? "size-4 animate-pulse" : "size-4"} />
        {pending ? d.ai.working : hasSummary ? d.ai.refresh : d.ai.generate}
      </button>
    </form>
  );
}
