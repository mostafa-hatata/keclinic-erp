"use client";
import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { applyTheme, type Theme } from "@/lib/theme-shared";
import { cn } from "@/lib/utils";

const icons = { light: Sun, dark: Moon, system: Monitor } as const;

/** Three cards for the settings and profile pages. */
export function ThemePicker({ initial, labels }: { initial: Theme; labels: Record<Theme, string> & { hints: Record<Theme, string> } }) {
  const [t, setT] = useState<Theme>(initial);
  return (
    <div role="radiogroup" className="grid gap-3 sm:grid-cols-3">
      {(["light", "dark", "system"] as const).map((k) => {
        const Icon = icons[k];
        return (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={t === k}
            onClick={() => {
              applyTheme(k);
              setT(k);
            }}
            className={cn(
              "flex flex-col items-start gap-2 rounded-xl border p-4 text-start transition",
              t === k ? "border-brand-500 bg-brand-50/60 ring-2 ring-brand-200" : "border-line hover:border-brand-300",
            )}
          >
            <span className="flex w-full items-center gap-2">
              <span className={cn("grid size-9 place-items-center rounded-lg", k === "dark" ? "bg-night text-brand-300" : k === "light" ? "bg-brand-100 text-brand-700" : "bg-zinc-100 text-zinc-700")}>
                <Icon className="size-4.5" />
              </span>
              <span className="font-semibold">{labels[k]}</span>
            </span>
            <span className="text-xs text-muted">{labels.hints[k]}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Light / Dark / System as one segmented control, for the account menu. */
export function ThemeSegment({ initial, labels }: { initial: Theme; labels: Record<Theme, string> }) {
  const [t, setT] = useState<Theme>(initial);
  return (
    <div role="radiogroup" className="grid grid-cols-3 gap-1.5">
      {(["light", "dark", "system"] as const).map((k) => {
        const Icon = icons[k];
        return (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={t === k}
            onClick={() => {
              applyTheme(k);
              setT(k);
            }}
            className={cn(
              "flex flex-col items-center gap-1 rounded-lg border py-2 text-xs font-medium transition",
              t === k ? "border-brand-400 bg-brand-50 text-brand-800" : "border-line text-muted hover:border-brand-200 hover:text-ink",
            )}
          >
            <Icon className="size-4" />
            {labels[k]}
          </button>
        );
      })}
    </div>
  );
}

/** One icon button that flips light and dark, for the sign-in and sign-up pages. */
export function ThemeIconButton({ labels }: { labels: { toDark: string; toLight: string } }) {
  // the server can't know a "system" choice, so read the real state after mount
  const [dark, setDark] = useState<boolean | null>(null);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  const label = dark ? labels.toLight : labels.toDark;
  return (
    <button
      type="button"
      onClick={() => {
        const next = !document.documentElement.classList.contains("dark");
        applyTheme(next ? "dark" : "light");
        setDark(next);
      }}
      aria-label={label}
      title={label}
      className="btn-ghost size-9 p-0"
    >
      <Sun className="size-4 dark:hidden" aria-hidden />
      <Moon className="hidden size-4 dark:block" aria-hidden />
    </button>
  );
}
