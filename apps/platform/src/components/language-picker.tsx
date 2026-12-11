import { Languages } from "lucide-react";
import { cn } from "@/lib/utils";
import { LOCALES, LOCALE_NAMES, type Locale } from "@/lib/locale";

/**
 * One button per language. `action` decides whose language it sets (mine or the clinic's);
 * `options` limits the choice (the clinic's patient-message language is Arabic or English).
 */
export function LanguagePicker({ value, action, disabled, options = LOCALES }: { value: Locale; action: (form: FormData) => Promise<void>; disabled?: boolean; options?: readonly Locale[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((l) => (
        <form key={l} action={action}>
          <input type="hidden" name="locale" value={l} />
          <button
            lang={l}
            disabled={disabled || value === l}
            aria-pressed={value === l}
            className={cn("btn border px-4", value === l ? "border-brand-500 bg-brand-50 text-brand-800 disabled:opacity-100" : "border-line bg-surface hover:border-brand-300")}
          >
            <Languages className="size-4" />
            {LOCALE_NAMES[l]}
          </button>
        </form>
      ))}
    </div>
  );
}
