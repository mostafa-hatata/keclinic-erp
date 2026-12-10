"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { CheckCircle2, DoorOpen, CalendarPlus } from "lucide-react";
import type { ActionResult } from "@/server/actions/clinic";
import { cn } from "@/lib/utils";

type Opt = { id: string; name: string };

/** One small form for both walk-ins (straight into the queue) and quick bookings. */
export function QuickVisit(props: {
  action: (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;
  services: (Opt & { duration: number; price: number })[];
  providers: Opt[];
  defaultStart: string;
  showDoctor: boolean;
  l: Record<string, string>;
  errors: Record<string, string>;
}) {
  const { l } = props;
  const [mode, setMode] = useState<"walkin" | "book">("walkin");
  const [state, formAction, pending] = useActionState(props.action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);

  return (
    <div className="space-y-3">
      <div className="inline-flex gap-1 rounded-xl bg-black/[0.04] p-1">
        <button type="button" onClick={() => setMode("walkin")} className={cn(mode === "walkin" ? "tab-on" : "tab", "inline-flex items-center gap-1.5")}><DoorOpen className="size-4" />{l.walkIn}</button>
        <button type="button" onClick={() => setMode("book")} className={cn(mode === "book" ? "tab-on" : "tab", "inline-flex items-center gap-1.5")}><CalendarPlus className="size-4" />{l.quickBook}</button>
      </div>
      <form ref={ref} action={formAction} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <input type="hidden" name="mode" value={mode} />
        <input name="name" className="input lg:col-span-1" placeholder={l.name} required minLength={2} maxLength={120} aria-label={l.name} />
        <input name="phone" className="input" placeholder={l.phone} required dir="ltr" inputMode="tel" maxLength={20} aria-label={l.phone} />
        <select name="serviceId" className="input" required defaultValue="" aria-label={l.service}>
          <option value="" disabled>{l.service}</option>
          {props.services.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.duration}′</option>)}
        </select>
        {props.showDoctor && (
          <select name="providerUserId" className="input" defaultValue="any" aria-label={l.doctor}>
            <option value="any">{l.anyDoctor}</option>
            {props.providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        )}
        {mode === "book" && <input name="startsAt" type="datetime-local" className="input" required defaultValue={props.defaultStart} aria-label={l.time} />}
        <button className="btn-primary" disabled={pending}>{pending ? "…" : mode === "walkin" ? l.addWalkIn : l.add}</button>
        {state && !state.ok && <p role="alert" className="col-span-full rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{props.errors[state.error] ?? props.errors.default}</p>}
        {state?.ok && <p className="col-span-full flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800"><CheckCircle2 className="size-4" />{l.saved}</p>}
      </form>
    </div>
  );
}
