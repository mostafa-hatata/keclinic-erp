"use client";
import { useEffect } from "react";
import { authClient } from "@/lib/auth-client";

/** Signs out after N idle minutes (clinic setting): a shared reception PC doesn't stay open on a patient's record. */
export function IdleLock({ minutes }: { minutes: number }) {
  useEffect(() => {
    if (!minutes) return;
    const limit = minutes * 60_000;
    const key = "kc_last_active";
    const touch = () => localStorage.setItem(key, String(Date.now()));
    touch();
    const events = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    let last = 0;
    const onAct = () => {
      // write at most every 15 s; other tabs share the same clock
      if (Date.now() - last > 15_000) {
        last = Date.now();
        touch();
      }
    };
    events.forEach((e) => window.addEventListener(e, onAct, { passive: true }));
    const timer = setInterval(async () => {
      const seen = Number(localStorage.getItem(key) ?? Date.now());
      if (Date.now() - seen > limit) {
        clearInterval(timer);
        await authClient.signOut().catch(() => undefined);
        window.location.href = `/sign-in?next=${encodeURIComponent(location.pathname)}&locked=1`;
      }
    }, 30_000);
    return () => {
      clearInterval(timer);
      events.forEach((e) => window.removeEventListener(e, onAct));
    };
  }, [minutes]);
  return null;
}
