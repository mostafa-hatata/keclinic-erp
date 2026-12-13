"use client";
import { startTransition, useActionState, useState } from "react";
import { Check, Copy } from "lucide-react";
import type { PayResult } from "@/server/actions/payments";

type Act = (prev: PayResult, form: FormData) => Promise<PayResult>;

function Err({ state, errors }: { state: PayResult; errors: Record<string, string> }) {
  if (!state || state.ok) return null;
  return <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{errors[state.error] ?? errors.default}</p>;
}

/** One-button form (Paymob checkout, Fawry code). */
export function PayButton({ action, token, label, errors, className }: { action: Act; token: string; label: string; errors: Record<string, string>; className?: string }) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="token" value={token} />
      <Err state={state} errors={errors} />
      <button className={className ?? "btn-primary w-full py-3 text-base"} disabled={pending}>{pending ? "…" : label}</button>
    </form>
  );
}

export function CopyText({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => navigator.clipboard?.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); })}
      className="btn-ghost px-2 py-1 text-xs"
      aria-label={label}
    >
      {done ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      {label}
    </button>
  );
}

/** Shrinks a screenshot in the browser so uploads stay small. */
async function shrink(file: File, maxSide = 1800, quality = 0.85): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode"))), "image/jpeg", quality));
}

export function InstapayForm({ action, token, l, errors }: { action: Act; token: string; l: { from: string; fromHint: string; screenshot: string; send: string }; errors: Record<string, string> }) {
  const [state, formAction, pending] = useActionState(action, null);
  const [busy, setBusy] = useState(false);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const file = fd.get("file");
    if (file instanceof File && file.size > 0) {
      setBusy(true);
      try {
        fd.set("file", new File([await shrink(file)], "receipt.jpg", { type: "image/jpeg" }));
      } catch {
        // could not decode (e.g. HEIC): send the original
      } finally {
        setBusy(false);
      }
    }
    startTransition(() => formAction(fd));
  }
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <input type="hidden" name="token" value={token} />
      <div>
        <label className="label" htmlFor="ip-from">{l.from}</label>
        <input id="ip-from" name="sender" className="input" required minLength={3} maxLength={80} dir="ltr" placeholder="name@instapay / 01xxxxxxxxx" />
        <p className="mt-1 text-xs text-muted">{l.fromHint}</p>
      </div>
      <div>
        <label className="label" htmlFor="ip-file">{l.screenshot}</label>
        <input id="ip-file" name="file" type="file" accept="image/jpeg,image/png,image/webp" required className="input file:me-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-1 file:text-brand-700" />
      </div>
      <Err state={state} errors={errors} />
      <button className="btn-primary w-full py-3 text-base" disabled={pending || busy}>{pending || busy ? "…" : l.send}</button>
    </form>
  );
}
