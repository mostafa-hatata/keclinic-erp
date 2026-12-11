"use client";

import { useEffect, useRef } from "react";

/** Scrolls its scrollable parent so the "now" line (or the first appointment) sits near the top on first paint. */
export function ScrollToNow({ top }: { top: number | null }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const box = ref.current?.closest("[data-scroll-box]");
    if (box && top !== null) box.scrollTop = Math.max(0, top - 80);
  }, [top]);
  return <span ref={ref} hidden />;
}
