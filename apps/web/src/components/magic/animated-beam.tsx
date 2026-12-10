"use client";
/** Magic UI AnimatedBeam (MIT): an animated gradient travelling along a curve between two elements. */
import { useEffect, useId, useState, type RefObject } from "react";
import { motion } from "motion/react";

export function AnimatedBeam({
  containerRef,
  fromRef,
  toRef,
  curvature = 0,
  reverse = false,
  duration = 4,
  delay = 0,
  pathColor = "#a8a29e",
  pathOpacity = 0.25,
  from = "#f59e0b",
  to = "#fde68a",
}: {
  containerRef: RefObject<HTMLElement | null>;
  fromRef: RefObject<HTMLElement | null>;
  toRef: RefObject<HTMLElement | null>;
  curvature?: number;
  reverse?: boolean;
  duration?: number;
  delay?: number;
  pathColor?: string;
  pathOpacity?: number;
  from?: string;
  to?: string;
}) {
  const id = useId();
  const [d, setD] = useState("");
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const update = () => {
      const c = containerRef.current, a = fromRef.current, b = toRef.current;
      if (!c || !a || !b) return;
      const cr = c.getBoundingClientRect(), ar = a.getBoundingClientRect(), br = b.getBoundingClientRect();
      setSize({ w: cr.width, h: cr.height });
      const sx = ar.left - cr.left + ar.width / 2, sy = ar.top - cr.top + ar.height / 2;
      const ex = br.left - cr.left + br.width / 2, ey = br.top - cr.top + br.height / 2;
      setD(`M ${sx},${sy} Q ${(sx + ex) / 2},${(sy + ey) / 2 - curvature} ${ex},${ey}`);
    };
    const ro = new ResizeObserver(update);
    if (containerRef.current) ro.observe(containerRef.current);
    update();
    return () => ro.disconnect();
  }, [containerRef, fromRef, toRef, curvature]);

  const g = reverse ? { x1: ["90%", "-10%"], x2: ["100%", "0%"] } : { x1: ["10%", "110%"], x2: ["0%", "100%"] };
  return (
    <svg aria-hidden fill="none" width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`} className="pointer-events-none absolute inset-0">
      <path d={d} stroke={pathColor} strokeWidth={2} strokeOpacity={pathOpacity} strokeLinecap="round" />
      <path d={d} stroke={`url(#${id})`} strokeWidth={2} strokeLinecap="round" />
      <defs>
        <motion.linearGradient
          id={id}
          gradientUnits="userSpaceOnUse"
          initial={{ x1: "0%", x2: "0%", y1: "0%", y2: "0%" }}
          animate={{ x1: g.x1, x2: g.x2, y1: ["0%", "0%"], y2: ["0%", "0%"] }}
          transition={{ delay, duration, ease: [0.16, 1, 0.3, 1], repeat: Infinity }}
        >
          <stop stopColor={from} stopOpacity="0" />
          <stop stopColor={from} />
          <stop offset="32.5%" stopColor={to} />
          <stop offset="100%" stopColor={to} stopOpacity="0" />
        </motion.linearGradient>
      </defs>
    </svg>
  );
}
