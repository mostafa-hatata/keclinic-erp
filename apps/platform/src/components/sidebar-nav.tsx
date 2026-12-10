"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { navIcons, type NavIcon } from "./shell/icons";

export type { NavIcon };
export type NavGroup = { label?: string; items: { href: string; label: string; icon: NavIcon; badge?: number }[] };

export function isActive(path: string, href: string) {
  return path === href || path.startsWith(href + "/");
}

/** Dark sidebar navigation with an animated amber indicator (Animate UI highlight pattern). */
export function SidebarNav({ groups, collapsed = false, onNavigate }: { groups: NavGroup[]; collapsed?: boolean; onNavigate?: () => void }) {
  const path = usePathname();
  // Only the most specific matching item is active (/crm/leads should not also light up /crm).
  const best = groups.flatMap((g) => g.items.map((i) => i.href)).filter((h) => isActive(path, h)).sort((a, b) => b.length - a.length)[0];
  return (
    <nav className="flex flex-col gap-5">
      {groups.map((g, gi) => (
        <div key={gi} className="flex flex-col gap-0.5">
          {g.label && (
            <p className={cn("px-3 pb-1 text-[10.5px] font-semibold uppercase tracking-wider text-white/35 transition-opacity", collapsed && "h-0 overflow-hidden pb-0 opacity-0")}>{g.label}</p>
          )}
          {g.items.map(({ href, label, icon, badge }) => {
            const Icon = navIcons[icon];
            const on = href === best;
            return (
              <Link
                key={href}
                href={href}
                onClick={onNavigate}
                title={collapsed ? label : undefined}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                  on ? "text-white" : "text-white/60 hover:bg-white/[0.06] hover:text-white",
                  collapsed && "justify-center px-0",
                )}
              >
                {on && (
                  <motion.span layoutId="nav-active" className="absolute inset-0 rounded-xl bg-white/[0.09] ring-1 ring-white/10" transition={{ type: "spring", bounce: 0.18, duration: 0.45 }}>
                    <span className="absolute inset-y-2 start-0 w-[3px] rounded-full bg-gradient-to-b from-brand-200 to-brand-400" />
                  </motion.span>
                )}
                <Icon className={cn("relative size-[18px] shrink-0", on && "text-brand-300")} aria-hidden />
                {!collapsed && <span className="relative truncate">{label}</span>}
                {!!badge && (
                  <span className={cn("relative rounded-full bg-red-500/90 px-1.5 text-[10.5px] font-semibold tabular-nums text-white", collapsed ? "absolute -top-0.5 end-1 px-1" : "ms-auto")}>{badge}</span>
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
