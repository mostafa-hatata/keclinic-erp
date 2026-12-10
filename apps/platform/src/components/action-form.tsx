"use client";
import { useActionState, useEffect, useRef } from "react";
import type { ActionResult } from "@/server/actions/clinic";

export function ActionForm({
  action,
  submitLabel,
  pendingLabel,
  errors,
  className,
  notices,
  children,
}: {
  action: (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;
  submitLabel: string;
  pendingLabel: string;
  errors: Record<string, string>;
  className?: string;
  /** Result codes that are news, not failures (shown in amber, e.g. "invite_sent") */
  notices?: string[];
  children: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={formAction} className={className}>
      {children}
      {state && !state.ok && (
        <p role="alert" className={notices?.includes(state.error) ? "col-span-full rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800" : "col-span-full rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"}>
          {errors[state.error] ?? errors.default}
        </p>
      )}
      <div className="col-span-full flex justify-end">
        <button className="btn-primary" disabled={pending}>{pending ? pendingLabel : submitLabel}</button>
      </div>
    </form>
  );
}
