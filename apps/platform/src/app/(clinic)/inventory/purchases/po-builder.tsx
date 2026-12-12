"use client";
import { intlTag } from "@/lib/locale";
import { useActionState, useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { ActionResult } from "@/server/actions/clinic";

type Line = { key: number; productId: string; quantity: number; unitCost: number; lot: string; expiresAt: string };

export function POBuilder(props: {
  action: (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;
  suppliers: { id: string; name: string }[];
  warehouses: { id: string; name: string }[];
  products: { id: string; name: string; cost: number; unit: string }[];
  currency: string;
  locale: string;
  l: Record<string, string>;
  errors: Record<string, string>;
}) {
  const { l } = props;
  const [state, formAction, pending] = useActionState(props.action, null);
  const [supplierId, setSupplierId] = useState("");
  const [warehouseId, setWarehouseId] = useState(props.warehouses[0]?.id ?? "");
  const [lines, setLines] = useState<Line[]>([{ key: 1, productId: "", quantity: 1, unitCost: 0, lot: "", expiresAt: "" }]);
  const [seq, setSeq] = useState(2);
  useEffect(() => {
    if (state?.ok) setLines([{ key: seq, productId: "", quantity: 1, unitCost: 0, lot: "", expiresAt: "" }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  const fmt = new Intl.NumberFormat(intlTag(props.locale), { style: "currency", currency: props.currency, maximumFractionDigits: 2 });
  const total = lines.reduce((s, x) => s + x.quantity * x.unitCost, 0);
  const up = (key: number, patch: Partial<Line>) => setLines((ls) => ls.map((x) => (x.key === key ? { ...x, ...patch } : x)));
  const payload = JSON.stringify({ supplierId: supplierId || null, warehouseId: warehouseId || null, items: lines.filter((x) => x.productId).map(({ key: _k, ...rest }) => rest) });

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="payload" value={payload} />
      <div className="grid gap-3 sm:grid-cols-2">
        <select className="input" value={supplierId} onChange={(e) => setSupplierId(e.target.value)} aria-label={l.supplier}>
          <option value="">{l.supplier}: —</option>
          {props.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select className="input" value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} aria-label={l.warehouse}>
          {props.warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
      </div>
      <ul className="space-y-2">
        {lines.map((x) => (
          <li key={x.key} className="grid gap-2 rounded-xl border border-line p-3 sm:grid-cols-12">
            <select className="input sm:col-span-4" value={x.productId} onChange={(e) => up(x.key, { productId: e.target.value, unitCost: props.products.find((p) => p.id === e.target.value)?.cost ?? 0 })}>
              <option value="">{l.pickProduct}</option>
              {props.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <input className="input sm:col-span-2" type="number" min={0.01} step="0.01" value={x.quantity} onChange={(e) => up(x.key, { quantity: Number(e.target.value) || 0 })} aria-label={l.quantity} />
            <input className="input sm:col-span-2" type="number" min={0} step="0.01" value={x.unitCost} onChange={(e) => up(x.key, { unitCost: Number(e.target.value) || 0 })} aria-label={l.cost} />
            <input className="input sm:col-span-1" value={x.lot} placeholder={l.lot} onChange={(e) => up(x.key, { lot: e.target.value })} />
            <input className="input sm:col-span-2" type="date" value={x.expiresAt} onChange={(e) => up(x.key, { expiresAt: e.target.value })} aria-label={l.expiresAt} />
            <button type="button" className="btn-ghost px-2 text-red-600 sm:col-span-1" aria-label="remove" onClick={() => setLines((ls) => ls.filter((y) => y.key !== x.key))}><Trash2 className="size-4" /></button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" className="btn-outline text-xs" onClick={() => { setLines((ls) => [...ls, { key: seq, productId: "", quantity: 1, unitCost: 0, lot: "", expiresAt: "" }]); setSeq(seq + 1); }}>
          <Plus className="size-3.5" /> {l.addLine}
        </button>
        <span className="font-semibold">{l.total}: <span className="tabular-nums text-brand-700">{fmt.format(total)}</span></span>
      </div>
      {state && !state.ok && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{props.errors[state.error] ?? props.errors.default}</p>}
      <div className="flex justify-end">
        <button className="btn-primary" disabled={pending || !lines.some((x) => x.productId)}>{pending ? "…" : l.create}</button>
      </div>
    </form>
  );
}
