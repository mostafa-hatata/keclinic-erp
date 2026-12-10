"use client";
import { useActionState, useState } from "react";
import { Check, Layers, SlidersHorizontal } from "lucide-react";
import { setPlanType, type ActionResult } from "@/server/actions/clinic";

type Labels = {
  fixed: string;
  fixedBody: string;
  flex: string;
  flexBody: string;
  free: string;
  always: string;
  save: string;
  saving: string;
  saved: string;
  error: string;
  modules: Record<string, string>;
  core: string[];
};

export function PlanPicker({
  type,
  enabled,
  modules,
  labels: l,
  editable,
  prices,
}: {
  prices?: { fixed: string; flex: string; modules: Record<string, string>; note: string };
  type: "fixed" | "flex";
  enabled: string[];
  modules: readonly string[];
  labels: Labels;
  editable: boolean;
}) {
  const [choice, setChoice] = useState(type);
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(setPlanType, null);
  const options = [
    { key: "fixed" as const, title: l.fixed, body: l.fixedBody, Icon: Layers, price: prices?.fixed },
    { key: "flex" as const, title: l.flex, body: l.flexBody, Icon: SlidersHorizontal, price: prices?.flex },
  ];
  return (
    <form action={action} className="space-y-4">
      <fieldset disabled={!editable} className="grid gap-3 sm:grid-cols-2">
        {options.map(({ key, title, body, Icon, price }) => (
          <label
            key={key}
            className={`relative flex cursor-pointer flex-col gap-1 rounded-xl border p-4 transition ${choice === key ? "border-brand-500 bg-brand-50/60 ring-2 ring-brand-200" : "border-line hover:border-brand-300"}`}
          >
            <input type="radio" name="type" value={key} checked={choice === key} onChange={() => setChoice(key)} className="sr-only" />
            <span className="flex items-center gap-2 font-semibold"><Icon className="size-4 text-brand-600" />{title}</span>
            <span className="text-xs text-muted">{body}</span>
            <span className="mt-2 flex flex-wrap items-center gap-2">
              {price && <span className="text-xs text-muted line-through decoration-muted/60">{price}</span>}
              <span className="inline-flex w-fit rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">{l.free}</span>
            </span>
          </label>
        ))}
      </fieldset>

      {choice === "flex" && (
        <fieldset disabled={!editable} className="rounded-xl border border-line p-4">
          <p className="mb-3 text-xs text-muted">{l.always}: {l.core.join("، ")}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {modules.map((m) => (
              <label key={m} className="flex cursor-pointer items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm has-[:checked]:border-brand-400 has-[:checked]:bg-brand-50/60">
                <input type="checkbox" name="module" value={m} defaultChecked={enabled.includes(m)} className="size-4 accent-brand-600" />
                <span className="flex-1">{l.modules[m] ?? m}</span>
                {prices?.modules[m] && <span className="text-xs text-muted">+{prices.modules[m]}</span>}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {prices && <p className="text-xs text-muted">{prices.note}</p>}

      {editable && (
        <div className="flex items-center justify-end gap-3">
          {state?.ok && !pending && <span className="inline-flex items-center gap-1 text-sm text-emerald-700"><Check className="size-4" />{l.saved}</span>}
          {state && !state.ok && <span role="alert" className="text-sm text-red-700">{l.error}</span>}
          <button className="btn-primary" disabled={pending}>{pending ? l.saving : l.save}</button>
        </div>
      )}
    </form>
  );
}
