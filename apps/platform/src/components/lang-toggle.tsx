"use client";
import { useEffect, useState } from "react";
import { Languages } from "lucide-react";
import { setLocale } from "@/server/actions/locale";
import { LOCALES, LOCALE_NAMES, LOCALE_SHORT, toLocale, type Locale } from "@/lib/locale";
import { cn } from "@/lib/utils";

/** The four interface languages as a compact row: ع · EN · RU · DE. `label` is the accessible name. */
export function LangToggle({ label, current }: { label: string; current?: Locale }) {
  const [active, setActive] = useState<Locale | undefined>(current);
  useEffect(() => {
    if (!current) setActive(toLocale(document.documentElement.lang));
  }, [current]);
  return (
    <div role="group" aria-label={label} className="flex items-center gap-1 px-1.5 py-1">
      <Languages className="mx-1 size-4 shrink-0 text-muted" aria-hidden />
      {LOCALES.map((l) => (
        <form key={l} action={setLocale}>
          <input type="hidden" name="locale" value={l} />
          <button
            type="submit"
            onClick={() => setActive(l)}
            lang={l}
            title={LOCALE_NAMES[l]}
            aria-pressed={active === l}
            className={cn(
              "rounded-lg px-2 py-1 text-xs font-medium transition",
              active === l ? "bg-brand-600 text-white" : "text-muted hover:bg-black/5 hover:text-ink",
            )}
          >
            {LOCALE_SHORT[l]}
          </button>
        </form>
      ))}
    </div>
  );
}
