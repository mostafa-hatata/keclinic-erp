"use client";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import type { ActionResult } from "@/server/actions/clinic";

type Opt = { id: string; name: string };

export function BookingForm(props: {
  action: (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;
  patients: (Opt & { phone: string })[];
  services: (Opt & { duration: number })[];
  providers: Opt[];
  resources: (Opt & { kind: string })[];
  packages: { id: string; patientId: string; serviceId: string; name: string; left: number }[];
  defaultStart: string;
  defaultPatient?: string;
  /** Solo practices: outside places the visit can be at (empty = not shown) */
  workplaces?: Opt[];
  home?: string;
  l: Record<string, string>;
  /** Repeat bookings (series): every N days, M times */
  repeat?: { label: string; times: string; hint: string; options: { value: number; label: string }[] };
  errors: Record<string, string>;
  /** Shown in amber when the booking leaves too little stock for its materials; "{list}" is replaced */
  stockLow?: string;
}) {
  const { l } = props;
  const [state, formAction, pending] = useActionState(props.action, null);
  const ref = useRef<HTMLFormElement>(null);
  const [patientId, setPatientId] = useState(props.defaultPatient ?? "");
  const [serviceId, setServiceId] = useState("");
  const [packageId, setPackageId] = useState("");
  const [every, setEvery] = useState(0);
  const usable = useMemo(() => props.packages.filter((p) => p.patientId === patientId && (!serviceId || p.serviceId === serviceId)), [props.packages, patientId, serviceId]);
  useEffect(() => {
    if (state?.ok) {
      ref.current?.reset();
      setPatientId("");
      setServiceId("");
      setPackageId("");
      setEvery(0);
    }
  }, [state]);
  // picking a package fixes the service
  const pickPackage = (id: string) => {
    setPackageId(id);
    const p = props.packages.find((x) => x.id === id);
    if (p) setServiceId(p.serviceId);
  };

  return (
    <form ref={ref} action={formAction} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div>
        <label className="label" htmlFor="patientId">{l.patient}</label>
        <select className="input" id="patientId" name="patientId" required value={patientId} onChange={(e) => { setPatientId(e.target.value); setPackageId(""); }}>
          <option value="" disabled>{l.pickPatient}</option>
          {props.patients.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.phone}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="serviceId">{l.service}</label>
        <select className="input" id="serviceId" name="serviceId" required value={serviceId} onChange={(e) => { setServiceId(e.target.value); setPackageId(""); }}>
          <option value="" disabled>{l.pickService}</option>
          {props.services.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.duration}′</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="startsAt">{l.when}</label>
        <input className="input" id="startsAt" name="startsAt" type="datetime-local" required defaultValue={props.defaultStart} />
      </div>
      <div>
        <label className="label" htmlFor="providerUserId">{l.provider}</label>
        <select className="input" id="providerUserId" name="providerUserId" defaultValue="">
          <option value="">—</option>
          {props.providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>
      {props.workplaces && props.workplaces.length > 0 && (
        <div>
          <label className="label" htmlFor="workplaceId">{l.where}</label>
          <select className="input" id="workplaceId" name="workplaceId" defaultValue="">
            <option value="">{props.home}</option>
            {props.workplaces.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </div>
      )}
      <div>
        <label className="label" htmlFor="resourceId">{l.resource}</label>
        <select className="input" id="resourceId" name="resourceId" defaultValue="">
          <option value="">—</option>
          {props.resources.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="patientPackageId">{l.usePackage}</label>
        <select className="input" id="patientPackageId" name="patientPackageId" value={packageId} onChange={(e) => pickPackage(e.target.value)} disabled={usable.length === 0 && !packageId}>
          <option value="">{l.noPackage}</option>
          {usable.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.left}</option>)}
        </select>
      </div>
      {props.repeat && (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="label" htmlFor="repeatEvery">{props.repeat.label}</label>
            <select className="input" id="repeatEvery" name="repeatEvery" value={every} onChange={(e) => setEvery(Number(e.target.value))}>
              {props.repeat.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          {every > 0 && (
            <div>
              <label className="label" htmlFor="repeatCount">{props.repeat.times}</label>
              <input className="input" id="repeatCount" name="repeatCount" type="number" min={2} max={30} defaultValue={6} required />
            </div>
          )}
          {every > 0 && <p className="col-span-2 text-xs text-muted">{props.repeat.hint}</p>}
        </div>
      )}
      <div className="sm:col-span-2 lg:col-span-3">
        <input className="input" name="notes" placeholder={l.notes} maxLength={1000} />
      </div>
      {state && !state.ok && <p role="alert" className="col-span-full rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{props.errors[state.error] ?? props.errors.default}</p>}
      {state?.ok && <p className="col-span-full flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800"><CheckCircle2 className="size-4" />{l.saved}</p>}
      {state?.ok && state.notice?.startsWith("stock_low:") && props.stockLow && <p role="status" className="col-span-full rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{props.stockLow.replace("{list}", state.notice.slice(10))}</p>}
      <div className="col-span-full flex justify-end">
        <button className="btn-primary" disabled={pending}>{pending ? "…" : l.save}</button>
      </div>
    </form>
  );
}
