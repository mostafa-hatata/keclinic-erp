import { Plus } from "lucide-react";

export function Faq({ items }: { items: readonly { q: string; a: string }[] }) {
  return (
    <div className="divide-y divide-line rounded-3xl border border-line bg-white">
      {items.map((f) => (
        <details key={f.q} className="group px-6 py-1 [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-start font-medium">
            {f.q}
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-stone-100 transition group-open:rotate-45 group-open:bg-brand-100 group-open:text-brand-800">
              <Plus className="size-4" />
            </span>
          </summary>
          <p className="pb-5 text-sm leading-relaxed text-muted">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
