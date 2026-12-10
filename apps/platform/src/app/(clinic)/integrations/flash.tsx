import { CheckCircle2, TriangleAlert } from "lucide-react";

/** One-line result banner from ?saved=1 / ?e=code after a connect or settings action. */
export function Flash({ sp, flash, errors }: { sp: Record<string, string | undefined>; flash: Record<string, string>; errors: Record<string, string> }) {
  const okKey = Object.keys(flash).find((k) => sp[k]);
  if (sp.e) {
    return (
      <p role="alert" className="flex items-center gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
        <TriangleAlert className="size-4 shrink-0" />
        {errors[sp.e] ?? errors.default}
      </p>
    );
  }
  if (!okKey) return null;
  return (
    <p className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200">
      <CheckCircle2 className="size-4 shrink-0" />
      {flash[okKey]}
    </p>
  );
}
