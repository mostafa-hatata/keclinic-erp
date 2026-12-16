import type { CaseSection } from "@keclinic/db";
import { cn } from "@/lib/utils";

type L = "ar" | "en" | "ru" | "de";
const txt = (x: { ar: string; en: string }, l: L) => (l === "ar" ? x.ar : x.en);

/** Renders a case sheet's sections as form inputs (f:<key>, a:<key>:<area>). Read-only when locked. */
export function CaseFields({
  sections,
  values,
  locale,
  locked,
  labels,
}: {
  sections: CaseSection[];
  values: Record<string, unknown>;
  locale: L;
  locked?: boolean;
  labels: { typical: (n: number) => string; stock: string; total: (n: string) => string };
}) {
  return (
    <div className="space-y-5">
      {sections.map((s) => (
        <fieldset key={s.key} disabled={locked} className="space-y-3">
          <legend className="mb-1 text-sm font-semibold text-brand-800">{txt(s.title, locale)}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {s.fields.map((f) => {
              const v = values[f.key];
              const name = `f:${f.key}`;
              const label = (
                <span className="font-medium">
                  {txt(f.label, locale)}
                  {f.required && <span className="text-red-600"> *</span>}
                  {f.unit && <span className="text-xs text-muted"> ({f.unit})</span>}
                  {f.usesProduct && <span className="ms-1 rounded bg-amber-50 px-1.5 text-[10px] text-amber-800">{labels.stock}</span>}
                </span>
              );
              const wide = f.type === "textarea" || f.type === "areas" || f.type === "multi";
              return (
                <div key={f.key} className={cn("space-y-1 text-sm", wide && "sm:col-span-2")}>
                  {f.type === "checkbox" ? (
                    <label className="flex items-center gap-2">
                      <input type="checkbox" name={name} defaultChecked={v === true} />
                      {label}
                    </label>
                  ) : (
                    <label className="block space-y-1">
                      {label}
                      {f.type === "textarea" && <textarea name={name} rows={3} defaultValue={typeof v === "string" ? v : ""} className="input min-h-20" />}
                      {(f.type === "text" || f.type === "date") && <input type={f.type} name={name} defaultValue={typeof v === "string" ? v : ""} className="input" />}
                      {f.type === "number" && (
                        <input
                          name={name}
                          inputMode="decimal"
                          defaultValue={typeof v === "number" ? String(v) : ""}
                          placeholder={f.min !== undefined && f.max !== undefined ? `${f.min}–${f.max}` : undefined}
                          className="input"
                        />
                      )}
                      {f.type === "select" && (
                        <select name={name} defaultValue={typeof v === "string" ? v : ""} className="input">
                          <option value="">—</option>
                          {f.options?.map((o) => <option key={o.en} value={o.en}>{txt(o, locale)}</option>)}
                        </select>
                      )}
                    </label>
                  )}
                  {f.type === "multi" && (
                    <div className="flex flex-wrap gap-2">
                      {f.options?.map((o) => (
                        <label key={o.en} className="flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1">
                          <input type="checkbox" name={name} value={o.en} defaultChecked={Array.isArray(v) && (v.includes(o.en) || v.includes(o.ar))} />
                          {txt(o, locale)}
                        </label>
                      ))}
                    </div>
                  )}
                  {f.type === "areas" && (
                    <div className="grid gap-2 sm:grid-cols-3">
                      {f.areas?.map((a) => {
                        const got = v && typeof v === "object" ? (v as Record<string, number>)[a.en] : undefined;
                        return (
                          <label key={a.en} className="block space-y-0.5 rounded-lg border border-line p-2">
                            <span className="block text-xs">{txt(a, locale)}{a.typical ? <span className="text-muted"> · {labels.typical(a.typical)}</span> : null}</span>
                            <input name={`a:${f.key}:${a.en}`} inputMode="decimal" defaultValue={got ? String(got) : ""} className="input h-8" />
                          </label>
                        );
                      })}
                      {v && typeof v === "object" && !Array.isArray(v) ? (
                        <p className="text-xs font-medium text-brand-800 sm:col-span-3">{labels.total(String(Object.values(v as Record<string, number>).reduce((x, y) => x + y, 0)))}</p>
                      ) : null}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

/** Shows a saved sheet's values as text (previous visits, print). */
export function CaseValues({ sections, values, locale }: { sections: CaseSection[]; values: Record<string, unknown>; locale: L }) {
  const show = (v: unknown) => {
    if (v === true) return "✓";
    if (Array.isArray(v)) return v.join("، ");
    if (v && typeof v === "object") return Object.entries(v as Record<string, number>).map(([k, n]) => `${k}: ${n}`).join(" · ");
    return String(v);
  };
  return (
    <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[max-content_1fr]">
      {sections.flatMap((s) =>
        s.fields
          .filter((f) => values[f.key] !== undefined && values[f.key] !== false)
          .map((f) => (
            <div key={f.key} className="contents">
              <dt className="text-muted">{txt(f.label, locale)}</dt>
              <dd>{show(values[f.key])}{f.unit ? ` ${f.unit}` : ""}</dd>
            </div>
          )),
      )}
    </dl>
  );
}
