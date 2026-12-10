"use client";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { medDictionaries } from "@/lib/dict-medical";
import type { Locale } from "@/lib/dictionaries";
import { AESTHETIC_AREAS } from "@/lib/medical/chart";
import { uploadPatientPhoto } from "@/server/actions/medical";

/** Shrinks a photo in the browser (max 1600px, JPEG) so uploads stay small and fast. */
async function shrink(file: File, maxSide = 1600, quality = 0.82): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode"))), "image/jpeg", quality));
}

export function PhotoUpload({ patientId, locale, today, showAreas }: { patientId: string; locale: Locale; today: string; showAreas: boolean }) {
  const d = medDictionaries[locale];
  const [state, action, pending] = useActionState(uploadPatientPhoto, null);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const file = fd.get("file");
    if (file instanceof File && file.size > 0) {
      setBusy(true);
      try {
        const phase = fd.get("phase");
        const blob = await shrink(file, phase === "xray" ? 2200 : 1600, phase === "xray" ? 0.9 : 0.82);
        fd.set("file", new File([blob], "photo.jpg", { type: "image/jpeg" }));
      } catch {
        // Browser could not decode it (e.g. HEIC on desktop): send the original and let the server check it.
      } finally {
        setBusy(false);
      }
    }
    startTransition(() => action(fd));
  }

  return (
    <form ref={ref} onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="patientId" value={patientId} />
      <label className="sm:col-span-2">
        <span className="label">{d.pickPhoto}</span>
        <input className="input file:me-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-1 file:text-brand-700" type="file" name="file" accept="image/jpeg,image/png,image/webp" capture="environment" required />
      </label>
      <label>
        <span className="label">{d.phase}</span>
        <select className="input" name="phase" defaultValue="before">
          {(["before", "after", "progress", "xray"] as const).map((p) => <option key={p} value={p}>{d.phases[p]}</option>)}
        </select>
      </label>
      <label>
        <span className="label">{d.area}</span>
        {showAreas ? (
          <select className="input" name="area" defaultValue="">
            <option value="">-</option>
            {AESTHETIC_AREAS.map((a) => <option key={a} value={a}>{d.areaNames[a]}</option>)}
          </select>
        ) : (
          <input className="input" name="area" maxLength={40} />
        )}
      </label>
      <label>
        <span className="label">{d.caption}</span>
        <input className="input" name="caption" maxLength={200} />
      </label>
      <label>
        <span className="label">{d.date}</span>
        <input className="input" type="date" name="takenOn" defaultValue={today} max={today} />
      </label>
      {state && !state.ok && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2">{d.errors[state.error] ?? d.errors.default}</p>}
      <div className="flex justify-end sm:col-span-2">
        <button className="btn-outline" disabled={pending || busy}>
          <ImagePlus className="size-4" />
          {pending || busy ? d.uploading : d.upload}
        </button>
      </div>
    </form>
  );
}
