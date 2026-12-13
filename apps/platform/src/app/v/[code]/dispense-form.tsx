"use client";
import { useActionState } from "react";
import type { PublicResult } from "@/server/actions/public";

export function DispenseForm(props: { action: (prev: PublicResult, form: FormData) => Promise<PublicResult>; code: string; label: string; placeholder: string; error: string }) {
  const [state, formAction, pending] = useActionState(props.action, null);
  return (
    <form action={formAction} className="flex flex-wrap gap-2">
      <input type="hidden" name="code" value={props.code} />
      <input name="by" required minLength={2} maxLength={120} className="input min-w-0 flex-1" placeholder={props.placeholder} aria-label={props.placeholder} />
      <button className="btn-primary" disabled={pending}>{pending ? "…" : props.label}</button>
      {state && !state.ok && <p role="alert" className="w-full text-sm text-red-700">{props.error}</p>}
    </form>
  );
}
