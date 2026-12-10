import { cn } from "@/lib/utils";

/** A light that travels around the border of its (relative, rounded) parent. */
export function BorderBeam({ size = 160, duration = 8, delay = 0, className }: { size?: number; duration?: number; delay?: number; className?: string }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 rounded-[inherit] border border-transparent [mask-clip:padding-box,border-box] [mask-composite:intersect] [mask-image:linear-gradient(transparent,transparent),linear-gradient(#000,#000)]"
    >
      <div
        className={cn(
          "absolute aspect-square animate-beam bg-gradient-to-l from-brand-500 via-brand-200 to-transparent",
          className,
        )}
        style={
          {
            width: size,
            offsetPath: `rect(0 auto auto 0 round ${size}px)`,
            "--beam-duration": `${duration}s`,
            animationDelay: `-${delay}s`,
          } as React.CSSProperties
        }
      />
    </div>
  );
}
