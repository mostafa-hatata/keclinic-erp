import { cn } from "@/lib/cn";
import { BlurFade } from "@/components/magic/blur-fade";

export function SectionHeading({ eyebrow, title, sub, center = false, dark = false, className }: { eyebrow?: string; title: string; sub?: string; center?: boolean; dark?: boolean; className?: string }) {
  return (
    <div className={cn("max-w-2xl", center && "mx-auto text-center", className)}>
      {eyebrow && (
        <BlurFade>
          <span className={dark ? "eyebrow-dark" : "eyebrow"}>{eyebrow}</span>
        </BlurFade>
      )}
      <BlurFade delay={0.05}>
        <h2 className={cn("h-section mt-4", dark && "text-white")}>{title}</h2>
      </BlurFade>
      {sub && (
        <BlurFade delay={0.1}>
          <p className={cn("mt-4 text-base leading-relaxed sm:text-lg", dark ? "text-white/60" : "text-muted")}>{sub}</p>
        </BlurFade>
      )}
    </div>
  );
}

export function SoonBadge({ label }: { label: string }) {
  return <span className="soon">{label}</span>;
}
