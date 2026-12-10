"use client";
import { useActionState } from "react";
import type { PublicResult } from "@/server/actions/public";

export function CancelButton(props: { action: (prev: PublicResult, form: FormData) => Promise<PublicResult>; token: string; id: string; label: string; errors: Record<string, string> }) {
  const [state, formAction, pending] = useActionState(props.action, null);
  return (
    <form action={formAction}>
      <input type="hidden" name="token" value={props.token} />
      <input type="hidden" name="appointmentId" value={props.id} />
      <button className="btn-ghost px-2 py-1 text-xs text-red-700" disabled={pending}>{pending ? "…" : props.label}</button>
      {state && !state.ok && <p role="alert" className="text-xs text-red-700">{props.errors[state.error] ?? props.errors.default}</p>}
    </form>
  );
}
