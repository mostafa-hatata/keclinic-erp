"use client";
/** Phones only: once the hero's buttons scroll away, a slim bar keeps the sign-up button in reach. */
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { appLinks } from "@/lib/site";

export function StickyCta({ label, note, rtl }: { label: string; note: string; rtl: boolean }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => {
      const nearEnd = window.innerHeight + window.scrollY > document.body.scrollHeight - 900;
      setShow(window.scrollY > 900 && !nearEnd);
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const Arrow = rtl ? ArrowLeft : ArrowRight;
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 90, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 90, opacity: 0 }}
          transition={{ type: "spring", stiffness: 380, damping: 32 }}
          className="fixed inset-x-3 bottom-3 z-30 me-[4.5rem] rounded-2xl border border-white/10 bg-ink/95 p-2 shadow-2xl shadow-black/30 backdrop-blur md:hidden"
        >
          <a href={appLinks.signUp} className="btn-brand w-full justify-center py-3 text-sm">
            {label}
            <Arrow className="size-4" />
          </a>
          <p className="mt-1 text-center text-[10px] text-white/50">{note}</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
