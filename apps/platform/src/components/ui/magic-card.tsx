"use client";
import { useRef } from "react";
import { cn } from "@/lib/utils";

/** Card with a soft spotlight that follows the pointer (Magic UI MagicCard pattern). */
export function MagicCard({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      onPointerMove={(e) => {
        const r = ref.current?.getBoundingClientRect();
        if (!r) return;
        ref.current!.style.setProperty("--mx", `${e.clientX - r.left}px`);
        ref.current!.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
      className={cn(
        "card group relative overflow-hidden transition duration-300 hover:-translate-y-0.5 hover:shadow-lg",
        "before:pointer-events-none before:absolute before:inset-0 before:opacity-0 before:transition-opacity before:duration-300 hover:before:opacity-100",
        "before:bg-[radial-gradient(260px_circle_at_var(--mx)_var(--my),oklch(0.94_0.04_175/0.9),transparent_70%)]",
        className,
      )}
      {...rest}
    >
      <div className="relative">{children}</div>
    </div>
  );
}
