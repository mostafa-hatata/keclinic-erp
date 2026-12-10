"use client";
import { useActionState, useState } from "react";
import type { ActionResult } from "@/server/actions/clinic";

export function StatusForm(props: {
  action: (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;
  id: string;
  status: string;
  statuses: Record<string, string>;
  reasons: Record<string, string>;
  l: Record<string, string>;
  errors: Record<string, string>;
}) {
  const [state, formAction, pending] = useActionState(props.action, null);
  const [status, setStatus] = useState(props.status);
  const needsReason = status === "cancelled" || status === "no_show";
  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="id" value={props.id} />
      <div className="grid grid-cols-2 gap-1.5">
        {Object.entries(props.statuses).map(([k, v]) => (
          <label key={k} className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-center text-xs font-medium transition ${status === k ? "border-brand-500 bg-brand-50 text-brand-800" : "border-line hover:bg-black/[0.03]"}`}>
            <input type="radio" name="status" value={k} checked={status === k} onChange={() => setStatus(k)} className="sr-only" />
            {v}
          </label>
        ))}
      </div>
      {needsReason && (
        <div className="space-y-2 rounded-xl bg-amber-50 p-3">
          <label className="label" htmlFor="reason">{props.l.reason}</label>
          <select id="reason" name="reason" className="input" required defaultValue="">
            <option value="" disabled>{props.l.reasonHint}</option>
            {Object.entries(props.reasons).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <input name="reasonNote" className="input" placeholder={props.l.notes} maxLength={300} />
        </div>
      )}
      {state && !state.ok && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{props.errors[state.error] ?? props.errors.default}</p>}
      <button className="btn-primary w-full" disabled={pending || status === props.status}>{pending ? "…" : props.l.save}</button>
    </form>
  );
}
