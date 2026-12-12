"use client";
import { useActionState } from "react";
import { CheckCircle2 } from "lucide-react";
import { submitPublicLead } from "@/server/actions/marketing";

type T = { name: string; phone: string; email: string; service: string; anyService: string; message: string; send: string; sent: string };

/** Public lead form (clinic website contact section and /f/<id>). Colours come from --a / --on-a. */
export function LeadForm({
  kind,
  refId,
  services,
  askEmail = false,
  askService = true,
  askMessage = true,
  utm,
  t,
  errors,
  thanks,
  dark = false,
}: {
  kind: "site" | "form";
  refId: string;
  services: { id: string; name: string }[];
  askEmail?: boolean;
  askService?: boolean;
  askMessage?: boolean;
  utm: Record<string, string>;
  t: T;
  errors: Record<string, string>;
  thanks?: string | null;
  dark?: boolean;
}) {
  const [state, action, pending] = useActionState(submitPublicLead, null);
  if (state?.ok)
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <CheckCircle2 className="size-10 text-[var(--a)]" />
        <p className="font-semibold">{thanks || t.sent}</p>
      </div>
    );
  const input = dark
    ? "w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm text-white placeholder:text-white/40 focus:border-[var(--a)] focus:outline-none"
    : "w-full rounded-lg border border-black/15 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[var(--a)] focus:outline-none";
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="ref" value={refId} />
      {Object.entries(utm).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <input name="website_url" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <input name="name" required maxLength={120} placeholder={t.name} aria-label={t.name} className={input} />
      <input name="phone" required type="tel" inputMode="tel" maxLength={30} placeholder={t.phone} aria-label={t.phone} className={input} dir="ltr" />
      {askEmail && <input name="email" type="email" maxLength={120} placeholder={t.email} aria-label={t.email} className={input} dir="ltr" />}
      {askService && services.length > 0 && (
        <select name="serviceId" aria-label={t.service} className={input} defaultValue="">
          <option value="">{t.service}: {t.anyService}</option>
          {services.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      )}
      {askMessage && <textarea name="message" rows={3} maxLength={1000} placeholder={t.message} aria-label={t.message} className={input} />}
      {state && !state.ok && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{errors[state.error] ?? errors.default}</p>}
      <button disabled={pending} className="rounded-xl bg-[var(--a)] px-5 py-3 text-sm font-semibold text-[var(--on-a)] transition hover:opacity-90 disabled:opacity-60">
        {pending ? "…" : t.send}
      </button>
    </form>
  );
}
