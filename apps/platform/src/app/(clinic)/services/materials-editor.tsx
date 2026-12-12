"use client";
import { intlTag } from "@/lib/locale";
import { useActionState, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { ActionResult } from "@/server/actions/clinic";

type Product = { id: string; name: string; unit: string; cost: number };
type Row = { key: number; productId: string; quantity: string };

/** Edits a service's materials as a list: change quantities, remove rows, add items; saved together. */
export function MaterialsEditor(props: {
  action: (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;
  serviceId: string;
  price: number;
  currency: string;
  locale: string;
  products: Product[];
  initial: { productId: string; quantity: number }[];
  l: { product: string; quantity: string; add: string; remove: string; pick: string; save: string; saved: string; none: string; costPerVisit: string; margin: string };
  errors: Record<string, string>;
}) {
  const [state, formAction, pending] = useActionState(props.action, null);
  const [rows, setRows] = useState<Row[]>(() => props.initial.map((it, i) => ({ key: i, productId: it.productId, quantity: String(it.quantity) })));
  const [next, setNext] = useState(props.initial.length);
  const byId = new Map(props.products.map((p) => [p.id, p]));
  const money = (v: number) => new Intl.NumberFormat(intlTag(props.locale), { style: "currency", currency: props.currency, maximumFractionDigits: 2 }).format(v);
  const cost = rows.reduce((s, r) => s + (byId.get(r.productId)?.cost ?? 0) * (Number(r.quantity) || 0), 0);
  const update = (key: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const add = () => {
    setRows((rs) => [...rs, { key: next, productId: "", quantity: "1" }]);
    setNext((n) => n + 1);
  };

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="serviceId" value={props.serviceId} />
      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">{props.l.none}</p>
      ) : (
        <ul className="space-y-2">
          <li className="hidden gap-2 px-1 text-xs font-medium text-muted sm:flex">
            <span className="flex-1">{props.l.product}</span>
            <span className="w-36">{props.l.quantity}</span>
            <span className="w-9" />
          </li>
          {rows.map((r) => {
            const taken = new Set(rows.filter((x) => x.key !== r.key).map((x) => x.productId));
            const unit = byId.get(r.productId)?.unit;
            return (
              <li key={r.key} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                <select name="product" value={r.productId} onChange={(e) => update(r.key, { productId: e.target.value })} className="input min-w-0 flex-1" required aria-label={props.l.product}>
                  <option value="" disabled>{props.l.pick}</option>
                  {props.products.filter((p) => p.id === r.productId || !taken.has(p.id)).map((p) => <option key={p.id} value={p.id}>{p.name} ({p.unit})</option>)}
                </select>
                <div className="flex w-36 items-center gap-1.5">
                  <input name="quantity" type="number" min={0.01} step="0.01" value={r.quantity} onChange={(e) => update(r.key, { quantity: e.target.value })} className="input w-20 tabular-nums" required aria-label={props.l.quantity} dir="ltr" />
                  <span className="truncate text-xs text-muted">{unit}</span>
                </div>
                <button type="button" onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))} className="btn-ghost w-9 px-0 text-red-700" aria-label={props.l.remove} title={props.l.remove}><Trash2 className="size-4" /></button>
              </li>
            );
          })}
        </ul>
      )}
      <button type="button" onClick={add} className="btn-outline"><Plus className="size-4" />{props.l.add}</button>

      <dl className="grid gap-2 rounded-xl bg-zinc-50 p-3 text-sm sm:grid-cols-2">
        <div className="flex justify-between gap-2"><dt className="text-muted">{props.l.costPerVisit}</dt><dd className="font-semibold tabular-nums">{money(cost)}</dd></div>
        <div className="flex justify-between gap-2"><dt className="text-muted">{props.l.margin}</dt><dd className={`font-semibold tabular-nums ${props.price - cost < 0 ? "text-red-700" : "text-emerald-700"}`}>{money(props.price - cost)}</dd></div>
      </dl>

      {state && !state.ok && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{props.errors[state.error] ?? props.errors.default}</p>}
      <div className="flex items-center justify-end gap-3">
        {state?.ok && !pending && <span role="status" className="text-sm text-emerald-700">{props.l.saved}</span>}
        <button className="btn-primary" disabled={pending}>{pending ? "…" : props.l.save}</button>
      </div>
    </form>
  );
}
