"use client";
/** Magic UI NumberTicker (MIT): counts up once when scrolled into view. Locale-aware digits. */
import { intlTag } from "@/lib/site";
import { useEffect, useRef } from "react";
import { animate, useInView, useReducedMotion } from "motion/react";

export function NumberTicker({ value, locale, prefix = "", suffix = "", decimals = 0 }: { value: number; locale: string; prefix?: string; suffix?: string; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();
  const fmt = new Intl.NumberFormat(intlTag(locale), { maximumFractionDigits: decimals, minimumFractionDigits: decimals });
  useEffect(() => {
    if (!inView || reduce) return;
    const c = animate(0, value, {
      duration: 1.4,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = prefix + fmt.format(v) + suffix;
      },
    });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, value]);
  return (
    <span ref={ref} className="tabular-nums">
      {prefix + fmt.format(value) + suffix}
    </span>
  );
}
