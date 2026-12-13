import Link from "next/link";
import { CalendarCheck, MapPin, Sparkles } from "lucide-react";
import { directoryDict } from "@/lib/dict-directory";
import { cityName } from "@/lib/directory/cities";
import { clinicPath } from "@/lib/directory/paths";
import type { Locale } from "@/lib/locale";
import { formatMoney } from "@/lib/utils";
import type { DirectoryClinic } from "@/server/directory";
import { Stars } from "./directory-shell";

export const bookHref = (l: Locale, slug: string) => `/book/${slug}?via=directory&lang=${l}`;

export function ClinicInitials({ name, logo, size = "size-14" }: { name: string; logo: string | null; size?: string }) {
  if (logo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={logo} alt="" className={`${size} shrink-0 rounded-2xl border border-line bg-white object-contain`} />;
  }
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
  return <span className={`${size} grid shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-100 to-brand-200 text-lg font-bold text-brand-800`}>{letters}</span>;
}

export function ClinicCard({ c, l }: { c: DirectoryClinic; l: Locale }) {
  const d = directoryDict[l];
  const fmt = (n: number) => n.toLocaleString(l === "ar" ? "ar-EG" : l);
  const place = [cityName(c.city, l), c.area].filter(Boolean).join(" · ");
  return (
    <li className="card flex flex-col gap-4 p-5 transition hover:border-brand-300 hover:shadow-md">
      <Link href={clinicPath(l, c.slug)} className="flex items-start gap-3">
        <ClinicInitials name={c.name} logo={c.logo} />
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-semibold leading-snug">{c.name}</span>
          {c.tagline && <span className="mt-0.5 line-clamp-2 block text-sm text-muted">{c.tagline}</span>}
        </span>
      </Link>
      <div className="flex flex-wrap gap-1.5">
        {c.specialties.map((s) => (
          <span key={s} className="badge bg-brand-50 text-brand-800">{d.spec[s as keyof typeof d.spec]}</span>
        ))}
      </div>
      <div className="mt-auto space-y-1.5 text-sm">
        {place && (
          <p className="flex items-center gap-1.5 text-muted">
            <MapPin className="size-4 shrink-0 text-brand-600" />
            {place}
          </p>
        )}
        {c.ratings > 0 && c.rating !== null ? (
          <p className="flex items-center gap-2">
            <Stars value={c.rating} />
            <span className="font-semibold tabular-nums">{fmt(c.rating)}</span>
            <span className="text-muted">({d.card.ratings(c.ratings)})</span>
          </p>
        ) : (
          <p className="flex items-center gap-1.5 text-muted">
            <Sparkles className="size-4 text-amber-500" />
            {d.card.newOnKeclinic}
          </p>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
        <span className="text-sm font-medium">{c.minPrice ? d.card.from(formatMoney(c.minPrice, c.currency, l)) : ""}</span>
        <Link href={bookHref(l, c.slug)} className="btn-primary gap-2">
          <CalendarCheck className="size-4" />
          {d.card.book}
        </Link>
      </div>
    </li>
  );
}
