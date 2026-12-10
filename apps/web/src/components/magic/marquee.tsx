/** Magic UI Marquee (MIT), RTL-aware: content scrolls toward the reading start. */
import { cn } from "@/lib/cn";

export function Marquee({
  children,
  className,
  repeat = 3,
  reverse = false,
  rtl = false,
  pauseOnHover = true,
  duration = "40s",
}: {
  children: React.ReactNode;
  className?: string;
  repeat?: number;
  reverse?: boolean;
  rtl?: boolean;
  pauseOnHover?: boolean;
  duration?: string;
}) {
  const dirRtl = rtl !== reverse;
  return (
    <div
      dir="ltr"
      style={{ ["--duration" as string]: duration, ["--gap" as string]: "0.75rem" }}
      className={cn("group flex gap-(--gap) overflow-hidden mask-fade-x", className)}
    >
      {Array.from({ length: repeat }).map((_, i) => (
        <div
          key={i}
          aria-hidden={i > 0}
          className={cn(
            "flex shrink-0 justify-around gap-(--gap)",
            "animate-marquee",
            dirRtl && "[animation-direction:reverse]",
            pauseOnHover && "group-hover:[animation-play-state:paused]",
          )}
        >
          {children}
        </div>
      ))}
    </div>
  );
}
