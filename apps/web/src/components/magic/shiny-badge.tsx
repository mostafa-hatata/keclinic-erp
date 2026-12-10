/** Magic UI AnimatedShinyText pattern (MIT) as a badge. */
import { cn } from "@/lib/cn";

export function ShinyBadge({ children, className, dark = false }: { children: React.ReactNode; className?: string; dark?: boolean }) {
  return (
    <span className={cn(dark ? "eyebrow-dark" : "eyebrow", className)}>
      <span className="relative flex size-1.5">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-400 opacity-75" />
        <span className="relative inline-flex size-1.5 rounded-full bg-brand-500" />
      </span>
      {children}
    </span>
  );
}
