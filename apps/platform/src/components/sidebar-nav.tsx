"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import {
  BarChart3,
  Boxes,
  CalendarDays,
  HandCoins,
  LayoutDashboard,
  LayoutGrid,
  Package,
  Receipt,
  Settings,
  ShoppingCart,
  Stethoscope,
  Users,
  Vault,
} from "lucide-react";
import { cn } from "@/lib/utils";

const icons = {
  dashboard: LayoutDashboard,
  appointments: CalendarDays,
  patients: Users,
  invoices: Receipt,
  cash: Vault,
  expenses: HandCoins,
  reports: BarChart3,
  stock: Boxes,
  purchases: ShoppingCart,
  services: Stethoscope,
  packages: Package,
  resources: LayoutGrid,
  settings: Settings,
} as const;
export type NavIcon = keyof typeof icons;
export type NavGroup = { label?: string; items: { href: string; label: string; icon: NavIcon; badge?: number }[] };

export function SidebarNav({ groups }: { groups: NavGroup[] }) {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto md:flex-col md:gap-5 md:overflow-visible">
      {groups.map((g, gi) => (
        <div key={gi} className="flex gap-1 md:flex-col">
          {g.label && <p className="hidden px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted/80 md:block">{g.label}</p>}
          {g.items.map(({ href, label, icon, badge }) => {
            const Icon = icons[icon];
            const on = path === href || path.startsWith(href + "/");
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "relative flex shrink-0 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                  on ? "text-white" : "text-ink/70 hover:bg-black/[0.04] hover:text-ink",
                )}
              >
                {on && (
                  <motion.span
                    layoutId="nav-active"
                    className="absolute inset-0 rounded-xl bg-gradient-to-l from-brand-600 to-brand-700 shadow-md shadow-brand-600/25"
                    transition={{ type: "spring", bounce: 0.18, duration: 0.5 }}
                  />
                )}
                <Icon className="relative size-4.5" aria-hidden />
                <span className="relative">{label}</span>
                {!!badge && (
                  <span className={cn("relative ms-auto rounded-full px-1.5 text-[11px] font-semibold tabular-nums", on ? "bg-white/25 text-white" : "bg-red-100 text-red-700")}>{badge}</span>
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
