"use client";
import { useActionState, useState } from "react";
import { MessageCircle } from "lucide-react";
import type { PayResult } from "@/server/actions/payments";
import { CopyText } from "@/app/pay/[token]/pay-forms";

type L = { patient: string; phone: string; purposeL: string; packageL: string; invoiceL: string; amountL: string; noteL: string; hoursL: string; create: string; created: string; whatsapp: string; copy: string };

export function LinkForm(props: {
  action: (p: PayResult, f: FormData) => Promise<PayResult>;
  l: L;
  purposes: Record<string, string>;
  packages: { id: string; name: string }[];
  errors: Record<string, string>;
  /** Country calling code for wa.me links ("20" or "966") */
  cc: string;
}) {
  const [state, formAction, pending] = useActionState(props.action, null);
  const [purpose, setPurpose] = useState("deposit");
  const [phone, setPhone] = useState("");
  const l = props.l;
  return (
    <form action={formAction} onReset={() => setPurpose("deposit")} className="grid gap-3 sm:grid-cols-2">
      <div>
        <label className="label">{l.purposeL}</label>
        <select name="purpose" className="input" value={purpose} onChange={(e) => setPurpose(e.target.value)}>
          {Object.entries(props.purposes).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      {purpose === "balance" ? (
        <div><label className="label">{l.invoiceL}</label><input name="invoiceNo" type="number" min={1} className="input" required /></div>
      ) : (
        <>
          <div><label className="label">{l.phone}</label><input name="phone" className="input" dir="ltr" inputMode="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
          <div><label className="label">{l.patient}</label><input name="name" className="input" maxLength={120} /></div>
        </>
      )}
      {purpose === "package" ? (
        <div>
          <label className="label">{l.packageL}</label>
          <select name="packageId" className="input" required>{props.packages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        </div>
      ) : (
        <div><label className="label">{l.amountL}</label><input name="amount" type="number" min={1} step="0.01" className="input" required={purpose !== "balance"} /></div>
      )}
      <div><label className="label">{l.noteL}</label><input name="description" className="input" maxLength={200} /></div>
      <div><label className="label">{l.hoursL}</label><input name="hours" type="number" min={1} max={720} className="input" placeholder="24" /></div>
      {state && !state.ok && <p role="alert" className="col-span-full rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{props.errors[state.error] ?? props.errors.default}</p>}
      {state?.ok && state.url && (
        <div className="col-span-full space-y-2 rounded-xl bg-emerald-50 p-3 text-sm">
          <p>{l.created}</p>
          <p className="flex flex-wrap items-center gap-2 break-all font-mono text-xs" dir="ltr">{state.url}<CopyText text={state.url} label={l.copy} /></p>
          {phone && (
            <a className="btn-outline w-fit gap-2 border-emerald-300 text-emerald-700" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${phone.replace(/[^\d]/g, "").replace(/^0/, props.cc)}?text=${encodeURIComponent(state.url)}`}>
              <MessageCircle className="size-4" />{l.whatsapp}
            </a>
          )}
        </div>
      )}
      <div className="col-span-full flex justify-end"><button className="btn-primary" disabled={pending}>{pending ? "…" : l.create}</button></div>
    </form>
  );
}
