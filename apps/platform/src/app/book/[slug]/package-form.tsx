"use client";
import { useActionState } from "react";
import type { PayResult } from "@/server/actions/payments";

export function PackageForm(props: { action: (p: PayResult, f: FormData) => Promise<PayResult>; slug: string; packageId: string; l: { name: string; phone: string; buy: string }; errors: Record<string, string> }) {
  const [state, formAction, pending] = useActionState(props.action, null);
  return (
    <form action={formAction} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
      <input type="hidden" name="slug" value={props.slug} />
      <input type="hidden" name="packageId" value={props.packageId} />
      <div className="hidden" aria-hidden><input name="website" tabIndex={-1} autoComplete="off" /></div>
      <input name="name" className="input" required minLength={2} maxLength={120} placeholder={props.l.name} autoComplete="name" />
      <input name="phone" className="input" required dir="ltr" inputMode="tel" maxLength={20} placeholder={props.l.phone} autoComplete="tel" />
      <button className="btn-primary" disabled={pending}>{pending ? "…" : props.l.buy}</button>
      {state && !state.ok && <p role="alert" className="col-span-full rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{props.errors[state.error] ?? props.errors.default}</p>}
    </form>
  );
}
