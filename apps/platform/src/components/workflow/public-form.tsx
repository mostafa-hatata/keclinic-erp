"use client";
import { useActionState } from "react";
import type { PublicResult } from "@/server/actions/public";

/** A form on a public page (portal, lab link): no sign-in, the action redirects on success. */
export function PublicForm(props: {
  action: (prev: PublicResult, form: FormData) => Promise<PublicResult>;
  submitLabel: string;
  errors: Record<string, string>;
  className?: string;
  children: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(props.action, null);
  return (
    <form action={formAction} className={props.className}>
      {props.children}
      {state && !state.ok && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{props.errors[state.error] ?? props.errors.default}</p>}
      <button className="btn-primary w-full sm:w-auto" disabled={pending}>{pending ? "…" : props.submitLabel}</button>
    </form>
  );
}
