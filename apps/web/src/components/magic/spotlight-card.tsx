"use client";
/** Magic UI MagicCard pattern (MIT): a soft spotlight follows the pointer. */
import { useRef } from "react";
import { cn } from "@/lib/cn";

export function SpotlightCard({ children, className, dark = false }: { children: React.ReactNode; className?: string; dark?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      onPointerMove={(e) => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - r.left}px`);
        el.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
      className={cn(
        "group relative overflow-hidden transition duration-300 before:pointer-events-none before:absolute before:inset-0 before:z-0 before:opacity-0 before:transition before:duration-300 hover:before:opacity-100",
        dark
          ? "card-dark before:bg-[radial-gradient(380px_circle_at_var(--mx)_var(--my),rgb(245_158_11/0.14),transparent_70%)]"
          : "card hover:-translate-y-0.5 hover:shadow-xl hover:shadow-stone-900/5 before:bg-[radial-gradient(380px_circle_at_var(--mx)_var(--my),rgb(254_243_199/0.9),transparent_70%)]",
        className,
      )}
    >
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
