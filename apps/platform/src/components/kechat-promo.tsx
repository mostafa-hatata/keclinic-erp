"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Bell, Bot, CalendarCheck, Inbox, Megaphone, Star, X } from "lucide-react";

export type KeChatPromoText = {
  title: string;
  sub: string;
  features: { t: string; h: string }[];
  chat: { patient: string; bot: string; reminder: string };
  price: string;
  cta: string;
  ctaSoon: string;
  later: string;
};

const icons = [CalendarCheck, Bell, Bot, Inbox, Megaphone, Star];
export const PROMO_COOKIE = "kc_promo_kechat";

/**
 * Invites the clinic to connect KeChat. Shown a few seconds after the page opens,
 * then hidden for `snoozeDays` once closed or clicked (a cookie the server also reads).
 */
export function KeChatPromo({ text, href, live, snoozeDays = 7, dir }: { text: KeChatPromoText; href: string; live: boolean; snoozeDays?: number; dir: "rtl" | "ltr" }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => {
    if (path.startsWith("/integrations") || path.startsWith("/onboarding")) return;
    // the layout stays mounted across pages, so check the snooze cookie here too
    if (document.cookie.split("; ").some((c) => c.startsWith(`${PROMO_COOKIE}=`))) return;
    const t = setTimeout(() => setOpen(true), 4000);
    return () => clearTimeout(t);
  }, [path]);

  const snooze = (days = snoozeDays) => {
    document.cookie = `${PROMO_COOKIE}=1; path=/; max-age=${days * 86_400}; samesite=lax`;
    setOpen(false);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => snooze()}>
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="kechat-promo-title"
            dir={dir}
            className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-2xl"
            initial={{ y: 24, scale: 0.97, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 16, opacity: 0 }}
            transition={{ type: "spring", bounce: 0.25, duration: 0.5 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button onClick={() => snooze()} aria-label={text.later} className="absolute end-4 top-4 z-10 grid size-8 place-items-center rounded-full bg-black/5 text-muted hover:text-ink"><X className="size-4" /></button>
            <div className="grid md:grid-cols-[1.25fr_1fr]">
              <div className="p-6 sm:p-8">
                <span className="badge bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">KeChat × KeClinic</span>
                <h2 id="kechat-promo-title" className="mt-3 text-2xl font-bold leading-snug tracking-tight">{text.title}</h2>
                <p className="mt-2 text-sm text-muted">{text.sub}</p>
                <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                  {text.features.map((f, i) => {
                    const Icon = icons[i % icons.length]!;
                    return (
                      <li key={i} className="flex gap-2.5">
                        <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><Icon className="size-4" /></span>
                        <div><p className="text-sm font-semibold">{f.t}</p><p className="text-xs text-muted">{f.h}</p></div>
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-5 text-xs text-muted">{text.price}</p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <a href={href} onClick={() => snooze(3)} className="btn-primary px-5 py-2.5">{live ? text.cta : text.ctaSoon}</a>
                  <button onClick={() => snooze()} className="btn-ghost px-4 py-2.5 text-sm">{text.later}</button>
                </div>
              </div>
              <div className="hidden flex-col justify-center gap-3 bg-[#e9f5ef] p-6 md:flex" aria-hidden="true">
                <div className="max-w-[85%] self-end rounded-2xl rounded-ee-sm bg-[#d9fdd3] px-3.5 py-2 text-sm shadow-sm">{text.chat.patient}</div>
                <div className="max-w-[85%] self-start rounded-2xl rounded-es-sm bg-white px-3.5 py-2 text-sm shadow-sm">{text.chat.bot}</div>
                <div className="flex gap-2 self-start">
                  {["12:00", "18:30"].map((t) => <span key={t} className="rounded-full bg-white px-3 py-1 text-xs font-medium text-emerald-700 shadow-sm ring-1 ring-emerald-200" dir="ltr">{t}</span>)}
                </div>
                <div className="max-w-[85%] self-start rounded-2xl rounded-es-sm bg-white px-3.5 py-2 text-sm shadow-sm">{text.chat.reminder}</div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
