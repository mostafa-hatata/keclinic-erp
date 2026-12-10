import { cn } from "@/lib/utils";

/** KeClinic mark: the calendar-plus from the KeFamily KeClinic page, in the brand's amber gradient. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-8", className)} aria-hidden>
      <defs>
        <linearGradient id="kc-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fcd34d" />
          <stop offset="1" stopColor="#d97706" />
        </linearGradient>
      </defs>
      <rect x="2" y="5" width="36" height="33" rx="9" fill="url(#kc-mark)" />
      <rect x="11" y="1.5" width="4" height="8" rx="2" fill="#92400e" />
      <rect x="25" y="1.5" width="4" height="8" rx="2" fill="#92400e" />
      <path d="M18 16h4v5h5v4h-5v5h-4v-5h-5v-4h5z" fill="#1a1400" />
    </svg>
  );
}

/** Wordmark. `name` is kept for callers; the brand is always written KeClinic, like its sister products. */
export function Logo({ dark = false, className }: { name?: string; dark?: boolean; className?: string }) {
  return (
    <span dir="ltr" className={cn("inline-flex items-center gap-2 text-[1.1rem] tracking-tight", dark ? "text-white" : "text-ink", className)}>
      <LogoMark />
      <span>
        <span className="font-light">Ke</span>
        <span className="font-bold">Clinic</span>
      </span>
    </span>
  );
}
