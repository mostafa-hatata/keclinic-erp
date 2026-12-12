"use client";
import { useActionState, useState } from "react";
import { Star } from "lucide-react";
import { markSentToGoogle, submitRating } from "@/server/actions/marketing";
import type { MarketingDict } from "@/lib/dict-marketing";

/** Stars first. 4-5: a big Google button. 1-3: a private note to the clinic, with Google still offered. */
export function RateForm({ slug, patient, googleUrl, t }: { slug: string; patient: string; googleUrl: string | null; t: Omit<MarketingDict["rate"], "q"> & { name: string; phone: string } }) {
  const [state, action, pending] = useActionState(submitRating, null);
  const [hover, setHover] = useState(0);
  const google = googleUrl && (
    <form action={markSentToGoogle} onSubmit={() => window.open(googleUrl, "_blank", "noopener")}>
      <input type="hidden" name="reviewId" value={state?.reviewId ?? ""} />
      <button className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--a)] px-5 py-3 text-sm font-semibold text-white shadow">
        <Star className="size-4 fill-current" />
        {t.google}
      </button>
    </form>
  );
  if (!state?.rating)
    return (
      <form action={action} className="space-y-4 text-center">
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="p" value={patient} />
        <p className="text-sm text-slate-500">{t.tap}</p>
        <div className="flex justify-center gap-2" dir="ltr" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} name="rating" value={n} disabled={pending} onMouseEnter={() => setHover(n)} aria-label={`${n}`} className="transition hover:scale-110">
              <Star className={`size-11 ${n <= hover ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} strokeWidth={1.5} />
            </button>
          ))}
        </div>
      </form>
    );
  if (state.rating >= 4)
    return (
      <div className="space-y-4 text-center">
        <p className="text-xl font-bold">{t.thanks}</p>
        <p className="text-sm text-slate-500">{t.googleHint}</p>
        {google}
      </div>
    );
  if (state.sent) return <p className="text-center font-semibold">{t.sentPrivate}</p>;
  return (
    <div className="space-y-5">
      <form action={action} className="space-y-3">
        <p className="text-center text-lg font-bold">{t.sorry}</p>
        <p className="text-center text-sm text-slate-500">{t.sorryHint}</p>
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="rating" value={state.rating} />
        <input type="hidden" name="reviewId" value={state.reviewId ?? ""} />
        <textarea name="comment" required rows={4} maxLength={1500} placeholder={t.comment} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        <div className="grid grid-cols-2 gap-2">
          <input name="name" maxLength={120} placeholder={t.name} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <input name="phone" type="tel" maxLength={30} placeholder={t.phone} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" dir="ltr" />
        </div>
        <button disabled={pending} className="w-full rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white">{t.send}</button>
      </form>
      {google && (
        <div className="space-y-2 border-t border-slate-200 pt-4 text-center">
          <p className="text-xs text-slate-500">{t.alsoGoogle}</p>
          {google}
        </div>
      )}
    </div>
  );
}
