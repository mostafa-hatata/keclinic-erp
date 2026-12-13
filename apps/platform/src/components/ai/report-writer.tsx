"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, Sparkles } from "lucide-react";
import { aiDict } from "@/lib/dict-ai";
import type { Locale } from "@/lib/locale";
import { generateWeeklyReport } from "@/server/actions/ai-assistant";

/** Writes the week's report once when it's missing (one cheap call per clinic per week), or again on request. */
export function ReportWriter({ weekStart, locale, has, auto }: { weekStart: string; locale: Locale; has: boolean; auto: boolean }) {
  const d = aiDict[locale];
  const router = useRouter();
  const [busy, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const tried = useRef(false);

  const run = (force: boolean) =>
    start(async () => {
      setError(null);
      const res = await generateWeeklyReport(weekStart, force);
      if (!res.ok) setError(d.errors[res.error] ?? d.errors.default!);
      else router.refresh();
    });

  useEffect(() => {
    if (!has && auto && !tried.current) {
      tried.current = true;
      run(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [has, auto]);

  if (busy) return <p className="flex items-center gap-2 text-sm text-violet-700"><Sparkles className="size-4 animate-pulse" />{d.report.writing}</p>;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {error && <span role="alert" className="text-xs text-red-700">{error}</span>}
      <button type="button" onClick={() => run(has)} className={has ? "btn-ghost text-xs" : "btn-outline border-violet-200 text-violet-700 hover:bg-violet-50"}>
        {has ? <RefreshCw className="size-3.5" /> : <Sparkles className="size-4" />}
        {has ? d.report.rewrite : d.report.write}
      </button>
    </div>
  );
}
