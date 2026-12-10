"use client";
import { useActionState } from "react";
import type { PublicResult } from "@/server/actions/public";

export function BookForm(props: {
  action: (prev: PublicResult, form: FormData) => Promise<PublicResult>;
  hidden: Record<string, string>;
  l: { name: string; phone: string; notes: string; confirm: string; privacy: string };
  errors: Record<string, string>;
}) {
  const [state, formAction, pending] = useActionState(props.action, null);
  return (
    <form action={formAction} className="space-y-3">
      {Object.entries(props.hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <div className="hidden" aria-hidden><input name="website" tabIndex={-1} autoComplete="off" /></div>
      <div><label className="label" htmlFor="bk-name">{props.l.name}</label><input id="bk-name" name="name" className="input" required minLength={2} maxLength={120} autoComplete="name" /></div>
      <div><label className="label" htmlFor="bk-phone">{props.l.phone}</label><input id="bk-phone" name="phone" className="input" required dir="ltr" inputMode="tel" autoComplete="tel" maxLength={20} /></div>
      <div><label className="label" htmlFor="bk-notes">{props.l.notes}</label><textarea id="bk-notes" name="notes" className="input min-h-20" maxLength={500} /></div>
      {state && !state.ok && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{props.errors[state.error] ?? props.errors.default}</p>}
      <button className="btn-primary w-full py-3 text-base" disabled={pending}>{pending ? "…" : props.l.confirm}</button>
      <p className="text-center text-xs text-muted">{props.l.privacy}</p>
    </form>
  );
}
