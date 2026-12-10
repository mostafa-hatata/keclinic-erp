"use client";
import { useActionState } from "react";
import type { PortalResult } from "@/server/actions/portal-care";

/** Patient-facing form for the portal actions: shows the error text and a pending state. */
export function PortalForm({
  action,
  submitLabel,
  errors,
  className,
  buttonClass = "btn-primary w-full justify-center",
  children,
}: {
  action: (prev: PortalResult, form: FormData) => Promise<PortalResult>;
  submitLabel: string;
  errors: Record<string, string>;
  className?: string;
  buttonClass?: string;
  children: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className={className}>
      {children}
      {state && !state.ok && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{errors[state.error] ?? errors.default}</p>}
      <button className={buttonClass} disabled={pending}>{pending ? "…" : submitLabel}</button>
    </form>
  );
}
