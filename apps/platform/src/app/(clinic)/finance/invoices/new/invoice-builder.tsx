"use client";
import { intlTag } from "@/lib/locale";
import { useActionState, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Box, Package, Plus, Stethoscope, Trash2, PenLine, Wallet, AlertTriangle } from "lucide-react";
import { computeTotalsClient } from "@/lib/totals";
import { cn } from "@/lib/utils";
import type { ActionResult } from "@/server/actions/clinic";

type Opt = { id: string; name: string; price: number };
type Kind = "service" | "product" | "package" | "custom";
type Line = { key: number; kind: Kind; refId: string; description: string; quantity: number; unitPrice: number; discount: number; providerUserId: string };
type Labels = Record<string, string>;

export function InvoiceBuilder(props: {
  action: (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;
  patients: { id: string; name: string; phone: string; balance: number }[];
  services: Opt[];
  products: (Opt & { onHand: number; unit: string })[];
  packages: (Opt & { sessions: number })[];
  providers: { id: string; name: string }[];
  currency: string;
  locale: string;
  defaultTax: number;
  canOverride: boolean;
  preset?: { patientId?: string; appointmentId?: string; serviceId?: string; providerUserId?: string };
  noCashSession: boolean;
  l: Labels;
  kinds: Record<Kind, string>;
  methods: Record<string, string>;
  errors: Record<string, string>;
}) {
  const { l } = props;
  const fmt = useMemo(() => new Intl.NumberFormat(intlTag(props.locale), { style: "currency", currency: props.currency, maximumFractionDigits: 2 }), [props.currency, props.locale]);
  const [state, formAction, pending] = useActionState(props.action, null);
  const [patientId, setPatientId] = useState(props.preset?.patientId ?? "");
  const [seq, setSeq] = useState(2);
  const presetSvc = props.services.find((s) => s.id === props.preset?.serviceId);
  const [lines, setLines] = useState<Line[]>(
    presetSvc
      ? [{ key: 1, kind: "service", refId: presetSvc.id, description: presetSvc.name, quantity: 1, unitPrice: presetSvc.price, discount: 0, providerUserId: props.preset?.providerUserId ?? "" }]
      : [],
  );
  const [discount, setDiscount] = useState(0);
  const [taxRate, setTaxRate] = useState(props.defaultTax);
  const [pay, setPay] = useState<{ amount: number; method: string }>({ amount: 0, method: "cash" });
  const [notes, setNotes] = useState("");

  const totals = computeTotalsClient(lines, discount, taxRate);
  const patient = props.patients.find((p) => p.id === patientId);

  const catalog = (k: Kind): Opt[] => (k === "service" ? props.services : k === "product" ? props.products : k === "package" ? props.packages : []);
  const add = (kind: Kind) => {
    setLines((ls) => [...ls, { key: seq, kind, refId: "", description: "", quantity: 1, unitPrice: 0, discount: 0, providerUserId: props.preset?.providerUserId ?? "" }]);
    setSeq((s) => s + 1);
  };
  const update = (key: number, patch: Partial<Line>) => setLines((ls) => ls.map((x) => (x.key === key ? { ...x, ...patch } : x)));
  const pick = (line: Line, refId: string) => {
    const o = catalog(line.kind).find((c) => c.id === refId);
    update(line.key, { refId, description: o?.name ?? "", unitPrice: o?.price ?? 0 });
  };

  const payload = JSON.stringify({
    patientId,
    appointmentId: props.preset?.appointmentId ?? null,
    discount,
    taxRate,
    notes,
    items: lines.map(({ kind, refId, description, quantity, unitPrice, discount: d, providerUserId }) => ({
      kind,
      refId: kind === "custom" ? null : refId,
      description: description || undefined,
      quantity,
      unitPrice,
      discount: d,
      providerUserId: providerUserId || null,
    })),
    payments: pay.amount > 0 ? [pay] : [],
  });
  const valid = patientId && lines.length > 0 && lines.every((x) => (x.kind === "custom" ? x.description && x.unitPrice >= 0 : x.refId)) && pay.amount <= totals.total / 100;
  const kindIcon = { service: Stethoscope, product: Box, package: Package, custom: PenLine };

  return (
    <form action={formAction} className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <input type="hidden" name="payload" value={payload} />
      <div className="space-y-6">
        <section className="card p-5">
          <label className="label" htmlFor="patient">{l.patient}</label>
          <select id="patient" className="input" value={patientId} onChange={(e) => setPatientId(e.target.value)} required>
            <option value="" disabled>{l.pick}</option>
            {props.patients.map((p) => (
              <option key={p.id} value={p.id}>{p.name} · {p.phone}</option>
            ))}
          </select>
          {patient && patient.balance > 0 && (
            <p className="mt-3 flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">
              <AlertTriangle className="size-4" /> {l.balanceWarn!.replace("{v}", fmt.format(patient.balance))}
            </p>
          )}
        </section>

        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
            <h2 className="font-semibold">{l.items}</h2>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(props.kinds) as Kind[]).map((k) => {
                const Icon = kindIcon[k];
                return (
                  <button key={k} type="button" onClick={() => add(k)} className="btn-outline px-3 py-1.5 text-xs">
                    <Plus className="size-3.5" />
                    <Icon className="size-3.5" />
                    {props.kinds[k]}
                  </button>
                );
              })}
            </div>
          </div>
          {lines.length === 0 && <p className="dot-pattern px-5 py-12 text-center text-sm text-muted">{l.addItem}</p>}
          <ul>
            <AnimatePresence initial={false}>
              {lines.map((line) => {
                const Icon = kindIcon[line.kind];
                const prod = line.kind === "product" ? props.products.find((p) => p.id === line.refId) : undefined;
                const lineTotal = Math.max(0, line.unitPrice * line.quantity - line.discount);
                return (
                  <motion.li
                    key={line.key}
                    layout
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="border-t border-line first:border-t-0"
                  >
                    <div className="grid gap-3 px-5 py-4 sm:grid-cols-12">
                      <div className="flex items-start gap-2 sm:col-span-5">
                        <span className="mt-2 grid size-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700" title={props.kinds[line.kind]}>
                          <Icon className="size-4" />
                        </span>
                        {line.kind === "custom" ? (
                          <input className="input" placeholder={l.description} value={line.description} onChange={(e) => update(line.key, { description: e.target.value })} />
                        ) : (
                          <div className="w-full">
                            <select className="input" value={line.refId} onChange={(e) => pick(line, e.target.value)}>
                              <option value="" disabled>{l.pick}</option>
                              {catalog(line.kind).map((c) => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                              ))}
                            </select>
                            {prod && <p className={cn("mt-1 text-xs", prod.onHand < line.quantity ? "text-red-600" : "text-muted")}>{l.onHand}: {prod.onHand} {prod.unit}</p>}
                          </div>
                        )}
                      </div>
                      <div className="sm:col-span-2">
                        <input aria-label={l.qty} type="number" min={0.01} step="0.01" className="input" value={line.quantity} onChange={(e) => update(line.key, { quantity: Number(e.target.value) || 0 })} />
                      </div>
                      <div className="sm:col-span-2">
                        <input
                          aria-label={l.unitPrice}
                          type="number"
                          min={0}
                          step="0.01"
                          className="input"
                          value={line.unitPrice}
                          readOnly={!props.canOverride && line.kind !== "custom"}
                          onChange={(e) => update(line.key, { unitPrice: Number(e.target.value) || 0 })}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <input aria-label={l.lineDiscount} placeholder={l.lineDiscount} type="number" min={0} step="0.01" className="input" value={line.discount || ""} onChange={(e) => update(line.key, { discount: Number(e.target.value) || 0 })} />
                      </div>
                      <div className="flex items-center justify-end sm:col-span-1">
                        <button type="button" aria-label="remove" onClick={() => setLines((ls) => ls.filter((x) => x.key !== line.key))} className="btn-ghost px-2 text-red-600">
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                      {(line.kind === "service" || line.kind === "package") && props.providers.length > 0 && (
                        <div className="sm:col-span-5 sm:col-start-1 sm:ps-10">
                          <select aria-label={l.provider} className="input py-1.5 text-xs" value={line.providerUserId} onChange={(e) => update(line.key, { providerUserId: e.target.value })}>
                            <option value="">{l.provider}: —</option>
                            {props.providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                          </select>
                        </div>
                      )}
                      <p className="text-end text-sm font-semibold tabular-nums sm:col-span-12">{fmt.format(lineTotal)}</p>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        </section>

        <section className="card p-5">
          <label className="label" htmlFor="notes">{l.notes}</label>
          <textarea id="notes" className="input min-h-20" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} />
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
        <section className="card relative overflow-hidden p-5">
          <div aria-hidden className="pointer-events-none absolute -top-20 -end-20 size-48 rounded-full bg-brand-200/40 blur-3xl" />
          <dl className="relative space-y-2.5 text-sm">
            <Row k={l.subtotal!} v={fmt.format(totals.subtotal / 100)} />
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">{l.invoiceDiscount}</dt>
              <input type="number" min={0} step="0.01" className="input w-28 py-1.5 text-end" value={discount || ""} onChange={(e) => setDiscount(Number(e.target.value) || 0)} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">{l.taxRate}</dt>
              <input type="number" min={0} max={30} step="0.5" className="input w-28 py-1.5 text-end" value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value) || 0)} />
            </div>
            {totals.tax > 0 && <Row k={l.tax!} v={fmt.format(totals.tax / 100)} />}
            <div className="flex items-baseline justify-between border-t border-dashed border-line pt-3">
              <dt className="font-semibold">{l.total}</dt>
              <dd className="text-2xl font-bold tabular-nums text-brand-700">{fmt.format(totals.total / 100)}</dd>
            </div>
          </dl>
        </section>

        <section className="card space-y-3 p-5">
          <h3 className="flex items-center gap-2 font-semibold"><Wallet className="size-4 text-brand-600" /> {l.payNow}</h3>
          <div className="grid grid-cols-3 gap-1.5">
            {Object.entries(props.methods).filter(([k]) => k !== "online" && k !== "fawry").map(([k, v]) => (
              <button key={k} type="button" onClick={() => setPay((p) => ({ ...p, method: k }))} className={cn("rounded-lg border px-2 py-1.5 text-xs font-medium transition", pay.method === k ? "border-brand-500 bg-brand-50 text-brand-800" : "border-line hover:bg-black/[0.03]")}>
                {v}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input type="number" min={0} step="0.01" className="input" value={pay.amount || ""} placeholder="0" onChange={(e) => setPay((p) => ({ ...p, amount: Number(e.target.value) || 0 }))} />
            <button type="button" className="btn-outline shrink-0 px-3 text-xs" onClick={() => setPay((p) => ({ ...p, amount: totals.total / 100 }))}>{l.total}</button>
          </div>
          <p className="text-xs text-muted">{l.payNowHint}</p>
          {props.noCashSession && pay.method === "cash" && pay.amount > 0 && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">{l.openCashFirst}</p>}
          {pay.amount > 0 && pay.amount < totals.total / 100 && (
            <p className="text-xs font-medium text-amber-700">{l.due}: {fmt.format(totals.total / 100 - pay.amount)}</p>
          )}
        </section>

        {state && !state.ok && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{props.errors[state.error] ?? props.errors.default}</p>}
        <button className="btn-primary w-full py-3" disabled={!valid || pending}>{pending ? "…" : l.create}</button>
      </aside>
    </form>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted">{k}</dt>
      <dd className="tabular-nums">{v}</dd>
    </div>
  );
}
