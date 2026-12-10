import { Languages } from "lucide-react";
import { cn } from "@/lib/utils";

/** Two buttons, العربي / English. `action` decides whose language it sets (mine or the clinic's). */
export function LanguagePicker({ value, action, disabled }: { value: "ar" | "en"; action: (form: FormData) => Promise<void>; disabled?: boolean }) {
  return (
    <div className="flex flex-wrap gap-2">
      {(["ar", "en"] as const).map((l) => (
        <form key={l} action={action}>
          <input type="hidden" name="locale" value={l} />
          <button
            disabled={disabled || value === l}
            aria-pressed={value === l}
            className={cn("btn border px-4", value === l ? "border-brand-500 bg-brand-50 text-brand-800 disabled:opacity-100" : "border-line bg-surface hover:border-brand-300")}
          >
            <Languages className="size-4" />
            {l === "ar" ? "العربي" : "English"}
          </button>
        </form>
      ))}
    </div>
  );
}
