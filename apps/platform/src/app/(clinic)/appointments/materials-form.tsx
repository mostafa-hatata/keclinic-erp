"use client";
import { useActionState } from "react";
import { FlaskConical, TriangleAlert } from "lucide-react";
import type { ActionResult } from "@/server/actions/clinic";

/** Materials a completed visit took from stock, with quantities the doctor can correct. */
export function MaterialsForm(props: {
  action: (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;
  id: string;
  used: { productId: string; name: string; unit: string; used: number; short: number; shortLabel: string }[];
  products: { id: string; name: string; unit: string }[];
  l: { title: string; hint: string; none: string; add: string; quantity: string; save: string; saved: string; shortWarning: string };
  errors: Record<string, string>;
}) {
  const [state, formAction, pending] = useActionState(props.action, null);
  const anyShort = props.used.some((u) => u.short > 0);
  return (
    <form action={formAction} className="space-y-3 rounded-xl border border-line p-3">
      <input type="hidden" name="id" value={props.id} />
      <div>
        <h3 className="flex items-center gap-1.5 text-sm font-semibold"><FlaskConical className="size-4 text-brand-600" />{props.l.title}</h3>
        <p className="mt-0.5 text-xs text-muted">{props.l.hint}</p>
      </div>
      {anyShort && (
        <p role="alert" className="flex gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700"><TriangleAlert className="size-4 shrink-0" />{props.l.shortWarning}</p>
      )}
      {props.used.length === 0 ? (
        <p className="text-xs text-muted">{props.l.none}</p>
      ) : (
        <ul className="space-y-1.5">
          {props.used.map((u) => (
            <li key={u.productId} className="flex items-center gap-2 text-sm">
              <span className="min-w-0 flex-1 truncate">
                {u.name}
                {u.short > 0 && <span className="badge ms-1.5 bg-red-50 text-red-700">{u.shortLabel}</span>}
              </span>
              <input name={`q:${u.productId}`} type="number" min={0} step="0.01" defaultValue={u.used} className="input w-20 py-1 text-sm tabular-nums" aria-label={`${u.name} ${props.l.quantity}`} />
              <span className="w-10 truncate text-xs text-muted">{u.unit}</span>
            </li>
          ))}
        </ul>
      )}
      {props.products.length > 0 && (
        <div className="flex gap-2">
          <select name="addProduct" className="input min-w-0 flex-1 py-1 text-sm" defaultValue="" aria-label={props.l.add}>
            <option value="">{props.l.add}</option>
            {props.products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.unit})</option>)}
          </select>
          <input name="addQty" type="number" min={0} step="0.01" className="input w-20 py-1 text-sm" placeholder={props.l.quantity} aria-label={props.l.quantity} />
        </div>
      )}
      {state && !state.ok && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{props.errors[state.error] ?? props.errors.default}</p>}
      {state?.ok && state.notice?.startsWith("shortage:") && <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{props.l.shortWarning}</p>}
      {state?.ok && !state.notice && <p className="text-xs text-emerald-700">{props.l.saved}</p>}
      <button className="btn-outline w-full" disabled={pending}>{pending ? "…" : props.l.save}</button>
    </form>
  );
}
