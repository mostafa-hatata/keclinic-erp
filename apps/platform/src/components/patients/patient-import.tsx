"use client";
import { useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Copy, FileUp, UserCheck, UserPlus, XCircle } from "lucide-react";
import { patientIoDict } from "@/lib/dict-patient-io";
import type { Locale } from "@/lib/dictionaries";
import type { RowStatus } from "@/lib/patient-io/rows";
import { checkPatientFile, importPatientFile, type CheckFileResult, type ImportResult } from "@/server/actions/patient-io";
import { cn } from "@/lib/utils";

const SHOWN = 300;
type Filter = RowStatus | "all";

const TONE: Record<RowStatus, string> = {
  new: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  existing: "bg-sky-50 text-sky-800 ring-sky-200",
  repeat: "bg-amber-50 text-amber-800 ring-amber-200",
  error: "bg-red-50 text-red-700 ring-red-200",
};
const ICON = { new: UserPlus, existing: UserCheck, repeat: Copy, error: XCircle } as const;

export function PatientImport({ locale }: { locale: Locale }) {
  const d = patientIoDict[locale];
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [check, setCheck] = useState<CheckFileResult | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [mode, setMode] = useState<"skip" | "update">("skip");
  const [filter, setFilter] = useState<Filter>("all");
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<"check" | "import" | null>(null);
  const num = useMemo(() => new Intl.NumberFormat(locale === "ar" ? "ar-EG" : locale), [locale]);

  const form = (f: File) => {
    const fd = new FormData();
    fd.set("file", f);
    fd.set("mode", mode);
    return fd;
  };

  function pick(f: File | undefined) {
    if (!f) return;
    setFile(f);
    setResult(null);
    setFilter("all");
    if (f.size > 2 * 1024 * 1024) return setCheck({ ok: false, error: "tooBig" });
    setBusy("check");
    start(async () => {
      try {
        setCheck(await checkPatientFile(form(f)));
      } catch {
        setCheck({ ok: false, error: "default" });
      }
      setBusy(null);
    });
  }

  function run() {
    if (!file) return;
    setBusy("import");
    start(async () => {
      try {
        setResult(await importPatientFile(form(file)));
      } catch {
        setResult({ ok: false, error: "default" });
      }
      setBusy(null);
    });
  }

  function reset() {
    setFile(null);
    setCheck(null);
    setResult(null);
    if (input.current) input.current.value = "";
  }

  const fileError = (code: string) => d.fileErrors[code as keyof typeof d.fileErrors] ?? d.fileErrors.default;

  if (result?.ok) {
    return (
      <section className="card flex flex-col items-center gap-3 p-10 text-center">
        <CheckCircle2 className="size-12 text-emerald-600" aria-hidden />
        <p className="text-lg font-semibold">{d.done(result.added, result.updated)}</p>
        {result.skipped > 0 && <p className="text-sm text-muted">{d.skipped(result.skipped)}</p>}
        <div className="flex gap-2">
          <Link href="/patients" className="btn-primary">{d.openPatients}</Link>
          <button type="button" className="btn-outline" onClick={reset}>{d.again}</button>
        </div>
      </section>
    );
  }

  const ok = check?.ok ? check : null;
  const rows = ok ? ok.rows.filter((r) => filter === "all" || r.status === filter) : [];
  const updates = mode === "update" ? ok?.counts.existing ?? 0 : 0;
  const canImport = !!ok && ok.counts.new + updates > 0;

  return (
    <section className="card space-y-5 p-5">
      <h2 className="flex items-center gap-2 font-semibold">
        <span className="grid size-7 place-items-center rounded-full bg-brand-100 text-sm text-brand-800">2</span>
        {d.step2}
      </h2>
      <p className="text-sm text-muted">{d.step2Hint}</p>

      <label
        className={cn("flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-line p-8 text-center transition hover:border-brand-400 hover:bg-brand-50/40", pending && "pointer-events-none opacity-60")}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          pick(e.dataTransfer.files[0]);
        }}
      >
        <FileUp className="size-8 text-brand-600" aria-hidden />
        <span className="font-medium">{busy === "check" ? d.checking : file ? file.name : d.pick}</span>
        <span className="text-xs text-muted">.xlsx · .csv</span>
        <input
          ref={input}
          type="file"
          className="sr-only"
          accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          onChange={(e) => pick(e.target.files?.[0])}
        />
      </label>
      <p className="text-xs text-muted">{d.privacy}</p>

      {check && !check.ok && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{fileError(check.error)}</p>
      )}
      {result && !result.ok && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{fileError(result.error)}</p>
      )}

      {ok && (
        <div className="space-y-4">
          <h3 className="font-semibold">{d.summary}</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(["new", "existing", "repeat", "error"] as const).map((s) => {
              const Icon = ICON[s];
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setFilter(filter === s ? "all" : s)}
                  className={cn("rounded-xl p-3 text-start ring-1 transition", TONE[s], filter === s && "ring-2")}
                  aria-pressed={filter === s}
                >
                  <Icon className="mb-1 size-4" aria-hidden />
                  <div className="text-2xl font-bold tabular-nums">{num.format(ok.counts[s])}</div>
                  <div className="text-xs">{d.counts[s]}</div>
                </button>
              );
            })}
          </div>

          {ok.warnings > 0 && (
            <p className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> {d.warningsNote(ok.warnings)}
            </p>
          )}

          {ok.counts.existing > 0 && (
            <fieldset className="space-y-2 rounded-xl border border-line p-3 text-sm">
              <legend className="px-1 font-medium">{d.existingChoice}</legend>
              <label className="flex items-center gap-2">
                <input type="radio" name="mode" checked={mode === "skip"} onChange={() => setMode("skip")} /> {d.skip}
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" name="mode" checked={mode === "update"} onChange={() => setMode("update")} /> {d.update}
              </label>
            </fieldset>
          )}

          <div className="max-h-[28rem] overflow-auto rounded-xl ring-1 ring-line [&_thead]:sticky [&_thead]:top-0 [&_thead]:z-10 [&_thead]:bg-surface">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="w-16">{d.line}</th>
                  <th>{d.fields.fullName}</th>
                  <th>{d.fields.phone}</th>
                  <th>{d.status}</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, SHOWN).map((r) => (
                  <tr key={r.line}>
                    <td className="tabular-nums text-muted">{r.line}</td>
                    <td className="font-medium">{r.name || "-"}</td>
                    <td dir="ltr" className="tabular-nums rtl:text-end ltr:text-start">{r.phone || "-"}</td>
                    <td>
                      <span className={cn("inline-block rounded-full px-2 py-0.5 text-xs ring-1", TONE[r.status])}>{d.statusLabel[r.status]}</span>
                      <span className="ms-2 text-xs text-muted">
                        {[
                          ...r.errors.map((e) => d.errors[e]),
                          r.status === "existing" && r.matchName ? d.matches(r.matchName) : null,
                          r.status === "repeat" && r.firstLine ? d.repeatOf(r.firstLine) : null,
                          ...r.warnings.map((w) => d.warnings[w]),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length > SHOWN && <p className="p-3 text-center text-xs text-muted">{d.more(rows.length - SHOWN)}</p>}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3">
            {!canImport && <span className="text-sm text-muted">{d.nothing}</span>}
            <button type="button" className="btn-outline" onClick={reset} disabled={pending}>{d.again}</button>
            <button type="button" className="btn-primary" onClick={run} disabled={!canImport || pending}>
              {busy === "import" ? d.importing : updates ? d.confirmUpdate(ok.counts.new, updates) : d.confirm(ok.counts.new)}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
