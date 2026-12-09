import { toggleLocale } from "@/server/actions/locale";
import { Languages } from "lucide-react";

export function LangToggle({ label }: { label: string }) {
  return (
    <form action={toggleLocale}>
      <button type="submit" className="btn-ghost px-3 py-2 text-xs">
        <Languages className="size-4" aria-hidden />
        {label}
      </button>
    </form>
  );
}
