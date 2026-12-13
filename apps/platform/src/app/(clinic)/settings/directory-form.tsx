"use client";
import { useActionState } from "react";
import type { ActionResult } from "@/server/actions/clinic";

type Opt = { key: string; label: string };

/** City, area and tagline for the patient directory, with Show / Save / Hide buttons. */
export function DirectoryForm(props: {
  action: (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;
  listed: boolean;
  canList: boolean;
  values: { city: string; area: string; tagline: string };
  cities: { group: string; options: Opt[] }[];
  l: { city: string; pickCity: string; area: string; areaPh: string; tagline: string; taglinePh: string; save: string; saved: string; turnOn: string; turnOff: string };
  errors: Record<string, string>;
}) {
  const [state, formAction, pending] = useActionState(props.action, null);
  const { l } = props;
  return (
    <form action={formAction} className="grid gap-3 sm:grid-cols-2">
      <div>
        <label className="label" htmlFor="dl-city">{l.city}</label>
        <select id="dl-city" name="city" defaultValue={props.values.city} className="input">
          <option value="">{l.pickCity}</option>
          {props.cities.map((g) => (
            <optgroup key={g.group} label={g.group}>
              {g.options.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
            </optgroup>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="dl-area">{l.area}</label>
        <input id="dl-area" name="area" defaultValue={props.values.area} placeholder={l.areaPh} maxLength={60} className="input" />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="dl-tag">{l.tagline}</label>
        <input id="dl-tag" name="tagline" defaultValue={props.values.tagline} placeholder={l.taglinePh} maxLength={120} className="input" />
      </div>
      {state && !state.ok && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2">{props.errors[state.error] ?? props.errors.default}</p>}
      <div className="flex flex-wrap items-center justify-end gap-2 sm:col-span-2">
        {state?.ok && !pending && <span role="status" className="text-sm text-emerald-700">{l.saved}</span>}
        {props.listed ? (
          <>
            <button name="listed" value="0" className="btn-outline" disabled={pending}>{l.turnOff}</button>
            <button name="listed" value="1" className="btn-primary" disabled={pending}>{l.save}</button>
          </>
        ) : (
          <>
            <button name="listed" value="0" className="btn-outline" disabled={pending}>{l.save}</button>
            <button name="listed" value="1" className="btn-primary" disabled={pending || !props.canList}>{l.turnOn}</button>
          </>
        )}
      </div>
    </form>
  );
}
