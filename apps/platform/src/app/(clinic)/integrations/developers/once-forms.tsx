"use client";
import { useActionState, useState } from "react";
import { Check, Copy, KeyRound } from "lucide-react";
import { SubmitButton } from "@/components/ui/submit-button";
import type { OnceState } from "@/server/actions/webhooks";

type Action = (s: OnceState, f: FormData) => Promise<OnceState>;

function Copyable({ value, label, done }: { value: string; label: string; done: string }) {
  const [ok, setOk] = useState(false);
  return (
    <div className="flex items-center gap-2">
      <code dir="ltr" className="min-w-0 flex-1 truncate rounded-lg bg-white px-3 py-2 font-mono text-xs ring-1 ring-line">{value}</code>
      <button type="button" className="btn-outline px-3 py-2 text-xs" onClick={() => void navigator.clipboard.writeText(value).then(() => { setOk(true); setTimeout(() => setOk(false), 1500); })}>
        {ok ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}{ok ? done : label}
      </button>
    </div>
  );
}

function Shown({ state, title, hint, t }: { state: OnceState; title: string; hint: string; t: { copy: string; copied: string; errors: Record<string, string> } }) {
  if (state?.error) return <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">{t.errors[state.error] ?? t.errors.default}</p>;
  if (!state?.secret) return null;
  return (
    <div className="space-y-2 rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200">
      <p className="flex items-center gap-2 text-sm font-semibold text-amber-900"><KeyRound className="size-4" />{title}</p>
      <Copyable value={state.secret} label={t.copy} done={t.copied} />
      <p className="text-xs text-amber-900/80">{hint}</p>
    </div>
  );
}

type T = { url: string; note: string; notePh: string; events: string; allEvents: string; add: string; secretTitle: string; secretHint: string; keyName: string; keyNamePh: string; createKey: string; keyTitle: string; keyHint: string; copy: string; copied: string; errors: Record<string, string> };

export function EndpointForm({ action, t, events }: { action: Action; t: T; events: { value: string; label: string }[] }) {
  const [state, formAction] = useActionState(action, null);
  return (
    <form action={formAction} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm"><span className="mb-1 block text-xs font-medium text-muted">{t.url}</span><input name="url" type="url" required dir="ltr" className="input w-full" placeholder="https://hooks.zapier.com/..." /></label>
        <label className="block text-sm"><span className="mb-1 block text-xs font-medium text-muted">{t.note}</span><input name="description" maxLength={120} className="input w-full" placeholder={t.notePh} /></label>
      </div>
      <fieldset>
        <legend className="mb-1 text-xs font-medium text-muted">{t.events}</legend>
        <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((e) => <label key={e.value} className="flex items-center gap-2 text-sm"><input type="checkbox" name="events" value={e.value} className="size-4 accent-brand-500" />{e.label}</label>)}
        </div>
        <p className="mt-1 text-xs text-muted">{t.allEvents}</p>
      </fieldset>
      <SubmitButton className="px-4 py-2 text-sm">{t.add}</SubmitButton>
      <Shown state={state} title={t.secretTitle} hint={t.secretHint} t={t} />
    </form>
  );
}

export function ApiKeyForm({ action, t }: { action: Action; t: T }) {
  const [state, formAction] = useActionState(action, null);
  return (
    <form action={formAction} className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <label className="block min-w-52 flex-1 text-sm"><span className="mb-1 block text-xs font-medium text-muted">{t.keyName}</span><input name="name" required maxLength={60} className="input w-full" placeholder={t.keyNamePh} /></label>
        <SubmitButton className="px-4 py-2 text-sm">{t.createKey}</SubmitButton>
      </div>
      <Shown state={state} title={t.keyTitle} hint={t.keyHint} t={t} />
    </form>
  );
}
