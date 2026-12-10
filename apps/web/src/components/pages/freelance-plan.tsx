import { Check, Stethoscope } from "lucide-react";
import { freelanceCopy } from "@/content/pricing-freelance";

/** Freelance doctor plan card on the pricing page. */
export function FreelancePlan({ locale, href }: { locale: string; href: string }) {
  const f = freelanceCopy(locale);
  return (
    <div className="card mx-auto mt-4 grid max-w-5xl gap-6 p-8 lg:grid-cols-[1fr_1.3fr]">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800"><Stethoscope className="size-3.5" />{f.eyebrow}</span>
        <h2 className="mt-3 text-lg font-semibold">{f.name}</h2>
        <p className="mt-1 text-sm text-muted">{f.tagline}</p>
        <p className="brand-gradient-text mt-6 text-4xl font-semibold tracking-tight">{f.free}</p>
        <p className="mt-2 text-sm text-muted">{f.after}</p>
        <a href={href} className="btn-brand mt-6">{f.cta}</a>
      </div>
      <div>
        <ul className="grid gap-2.5 text-sm sm:grid-cols-2">
          {f.features.map((x) => (
            <li key={x} className="flex items-start gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />{x}</li>
          ))}
        </ul>
        <p className="mt-5 text-xs text-muted">{f.note}</p>
      </div>
    </div>
  );
}
