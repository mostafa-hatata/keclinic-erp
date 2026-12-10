"use client";
import { useState, useTransition } from "react";
import type { ActionResult } from "@/server/actions/clinic";

/**
 * Like ActionForm, but keeps what was typed when the server answers with an error
 * (a long prescription must not vanish because of an allergy warning).
 */
export function KeepForm({
  action,
  submitLabel,
  pendingLabel,
  errors,
  className,
  children,
}: {
  action: (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;
  submitLabel: string;
  pendingLabel: string;
  errors: Record<string, string>;
  className?: string;
  children: React.ReactNode;
}) {
  const [state, setState] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        start(async () => setState(await action(state, data)));
      }}
    >
      {children}
      {state && !state.ok && (
        <p role="alert" className="col-span-full rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{errors[state.error] ?? errors.default}</p>
      )}
      <div className="col-span-full flex justify-end">
        <button className="btn-primary" disabled={pending}>{pending ? pendingLabel : submitLabel}</button>
      </div>
    </form>
  );
}
