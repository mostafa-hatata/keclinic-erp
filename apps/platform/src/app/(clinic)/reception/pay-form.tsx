"use client";
import { useActionState } from "react";
import type { ActionResult } from "@/server/actions/clinic";

/** Collect at the desk: amount + method, one tap. */
export function PayForm(props: {
  action: (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;
  appointmentId: string;
  due: number;
  methods: Record<string, string>;
  l: { pay: string; amount: string; method: string };
  errors: Record<string, string>;
}) {
  const [state, formAction, pending] = useActionState(props.action, null);
  return (
    <form action={formAction} className="flex flex-wrap items-center gap-1.5">
      <input type="hidden" name="appointmentId" value={props.appointmentId} />
      <input name="amount" type="number" min={0} step="0.01" defaultValue={props.due} className="input w-24 py-1 text-xs tabular-nums" dir="ltr" aria-label={props.l.amount} />
      <select name="method" className="input w-auto py-1 text-xs" defaultValue="cash" aria-label={props.l.method}>
        {Object.entries(props.methods).filter(([k]) => k !== "online" && k !== "fawry").map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
      <button className="btn-primary px-2.5 py-1 text-xs" disabled={pending}>{pending ? "…" : props.l.pay}</button>
      {state && !state.ok && <p role="alert" className="w-full text-xs text-red-700">{props.errors[state.error] ?? props.errors.default}</p>}
    </form>
  );
}
