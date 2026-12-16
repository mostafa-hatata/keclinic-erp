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
  success,
  okNotices,
  children,
}: {
  action: (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;
  submitLabel: string;
  pendingLabel: string;
  errors: Record<string, string>;
  className?: string;
  /** Result codes that are news, not failures (shown in amber, e.g. "invite_sent") */
  notices?: string[];
  /** Shown next to the button after a successful submit */
  success?: string;
  /** Text for a successful result that carries a notice ("waste:18"), keyed by the part before ":"; "{n}" takes the rest */
  okNotices?: Record<string, string>;
  children?: React.ReactNode;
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
      {state?.ok && state.notice && okNotices?.[state.notice.split(":")[0]!] && (
        <p role="status" className="col-span-full rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {okNotices[state.notice.split(":")[0]!]!.replace("{n}", state.notice.split(":").slice(1).join(":"))}
        </p>
      )}
      <div className="col-span-full flex items-center justify-end gap-3">
        {success && state?.ok && !pending && <span role="status" className="text-sm text-emerald-700">{success}</span>}
        <button className="btn-primary" disabled={pending}>{pending ? pendingLabel : submitLabel}</button>
      </div>
    </form>
  );
}
