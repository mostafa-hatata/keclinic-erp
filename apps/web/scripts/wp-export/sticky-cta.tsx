/** WordPress export build only (kc.js shows it on scroll). Phones only: once the hero's buttons scroll away, a slim bar keeps the sign-up button in reach. */
import { ArrowLeft, ArrowRight } from "lucide-react";
import { appLinks } from "@/lib/site";

export function StickyCta({ label, note, rtl }: { label: string; note: string; rtl: boolean }) {
  const Arrow = rtl ? ArrowLeft : ArrowRight;
  return (
        <div
          data-kc-sticky
          className="fixed inset-x-3 bottom-3 z-30 me-[4.5rem] rounded-2xl border border-white/10 bg-ink/95 p-2 shadow-2xl shadow-black/30 backdrop-blur md:hidden"
        >
          <a href={appLinks.signUp} className="btn-brand w-full justify-center py-3 text-sm">
            {label}
            <Arrow className="size-4" />
          </a>
          <p className="mt-1 text-center text-[10px] text-white/50">{note}</p>
        </div>
  );
}
