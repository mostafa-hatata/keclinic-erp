"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

/** Section tabs with a sliding highlight (Animate UI tabs pattern). */
export function TabsNav({ tabs, id = "tabs" }: { tabs: { href: string; label: string; exact?: boolean }[]; id?: string }) {
  const path = usePathname();
  return (
    <nav className="no-print inline-flex max-w-full gap-1 overflow-x-auto rounded-xl bg-black/[0.04] p-1">
      {tabs.map((t) => {
        const on = t.exact ? path === t.href : path === t.href || path.startsWith(t.href + "/");
        return (
          <Link key={t.href} href={t.href} className={cn("relative shrink-0 rounded-lg px-3.5 py-1.5 text-sm font-medium transition", on ? "text-ink" : "text-muted hover:text-ink")}>
            {on && <motion.span layoutId={id} className="absolute inset-0 rounded-lg bg-white shadow-sm" transition={{ type: "spring", bounce: 0.2, duration: 0.45 }} />}
            <span className="relative">{t.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
