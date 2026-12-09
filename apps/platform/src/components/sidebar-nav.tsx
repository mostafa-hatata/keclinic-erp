"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, LayoutDashboard, Settings, Stethoscope, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/dashboard", key: "dashboard", icon: LayoutDashboard },
  { href: "/appointments", key: "appointments", icon: CalendarDays },
  { href: "/patients", key: "patients", icon: Users },
  { href: "/services", key: "services", icon: Stethoscope },
  { href: "/settings", key: "settings", icon: Settings },
] as const;

export function SidebarNav({ labels }: { labels: Record<(typeof items)[number]["key"], string> }) {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto md:flex-col">
      {items.map(({ href, key, icon: Icon }) => {
        const on = path === href || path.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
              on ? "bg-brand-600 text-white shadow-sm" : "text-ink/70 hover:bg-black/5 hover:text-ink",
            )}
          >
            <Icon className="size-4.5" aria-hidden />
            {labels[key]}
          </Link>
        );
      })}
    </nav>
  );
}
