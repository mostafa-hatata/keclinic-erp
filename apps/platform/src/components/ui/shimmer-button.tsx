import Link from "next/link";
import { cn } from "@/lib/utils";

const base =
  "group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-b from-brand-300 to-brand-400 px-4 py-2.5 text-sm font-semibold text-[#1a1400] shadow-[0_8px_24px_-8px] shadow-brand-400/70 transition active:scale-[0.98] hover:brightness-105";
const shine =
  "pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/50 to-transparent transition-transform duration-700 group-hover:translate-x-full";

/** Primary call to action with a sweeping shine (Magic UI ShimmerButton pattern). */
export function ShimmerLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={cn(base, className)}>
      <span aria-hidden className={shine} />
      <span className="relative inline-flex items-center gap-2">{children}</span>
    </Link>
  );
}

export function ShimmerButton({ className, children, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={cn(base, "disabled:opacity-50", className)} {...rest}>
      <span aria-hidden className={shine} />
      <span className="relative inline-flex items-center gap-2">{children}</span>
    </button>
  );
}
