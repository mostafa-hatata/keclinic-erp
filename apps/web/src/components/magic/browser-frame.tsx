/** Magic UI Safari mockup pattern (MIT), simplified: a browser window frame for product shots. */
import { cn } from "@/lib/cn";

export function BrowserFrame({ url = "app.keclinic.online", children, className, dark = false }: { url?: string; children: React.ReactNode; className?: string; dark?: boolean }) {
  return (
    <div className={cn("overflow-hidden rounded-2xl border shadow-2xl", dark ? "border-white/10 bg-ink-2 shadow-black/40" : "border-line bg-white shadow-stone-900/10", className)}>
      <div className={cn("flex items-center gap-3 border-b px-4 py-2.5", dark ? "border-white/10" : "border-line bg-stone-50")} dir="ltr">
        <span className="flex gap-1.5">
          <i className="size-2.5 rounded-full bg-[#ff5f57]" />
          <i className="size-2.5 rounded-full bg-[#febc2e]" />
          <i className="size-2.5 rounded-full bg-[#28c840]" />
        </span>
        <span className={cn("mx-auto rounded-md px-10 py-0.5 text-[11px]", dark ? "bg-white/5 text-white/50" : "bg-white text-black/40 ring-1 ring-line")}>{url}</span>
        <span className="w-10" />
      </div>
      {children}
    </div>
  );
}
