"use client";
import { intlTag } from "@/lib/locale";
import { useEffect, useRef } from "react";
import { animate, useInView } from "motion/react";

/** Counts up to `value` when it scrolls into view (Magic UI NumberTicker pattern). */
export function NumberTicker({
  value,
  locale = "ar",
  currency,
  decimals = 0,
  className,
}: {
  value: number;
  locale?: string;
  currency?: string;
  decimals?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px" });
  const fmt = new Intl.NumberFormat(intlTag(locale), {
    style: currency ? "currency" : "decimal",
    currency,
    maximumFractionDigits: decimals,
    minimumFractionDigits: decimals,
  });

  useEffect(() => {
    if (!inView) return;
    if (ref.current) ref.current.textContent = fmt.format(0);
    const controls = animate(0, value, {
      duration: 0.9,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = fmt.format(Number(v.toFixed(decimals)));
      },
      onComplete: () => {
        if (ref.current) ref.current.textContent = fmt.format(value);
      },
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, value]);

  return (
    <span ref={ref} className={className} style={{ fontVariantNumeric: "tabular-nums" }}>
      {fmt.format(value)}
    </span>
  );
}
