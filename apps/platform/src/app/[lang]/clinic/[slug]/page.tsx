import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarCheck, Clock, MapPin, Phone, ShieldCheck, Sparkles, Stethoscope, UserRound } from "lucide-react";
import { bookHref, ClinicInitials } from "@/components/directory/clinic-card";
import { DirectoryShell, Stars } from "@/components/directory/directory-shell";
import { hoursLines } from "@/lib/clinic-profile";
import { accountDict } from "@/lib/dict-account";
import { directoryDict, type DirSpecialty } from "@/lib/dict-directory";
import { cityByKey, cityName } from "@/lib/directory/cities";
import { alternates, clinicPath, listPath } from "@/lib/directory/paths";
import { env } from "@/lib/env";
import { isLocale, type Locale } from "@/lib/locale";
import { formatMoney } from "@/lib/utils";
import { onlineDoctors, onlineServices, publicClinic } from "@/server/booking";
import { directoryClinic } from "@/server/directory";

export const dynamic = "force-dynamic";

type Params = { lang: string; slug: string };

async function load(p: Params) {
  if (!isLocale(p.lang)) return null;
  const c = await directoryClinic(p.slug);
  if (!c) return null;
  return { l: p.lang as Locale, c };
}

const describe = (l: Locale, c: NonNullable<Awaited<ReturnType<typeof directoryClinic>>>) => {
  const d = directoryDict[l];
  const spec = c.specialties.map((s) => d.spec[s as DirSpecialty]).join(", ");
  const place = [c.area, cityName(c.city, l)].filter(Boolean).join(l === "ar" ? "، " : ", ");
  return { spec, place };
};

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const r = await load(await params);
  if (!r) return { title: "Not found", robots: { index: false } };
  const { l, c } = r;
  const d = directoryDict[l];
  const { spec, place } = describe(l, c);
  const title = `${c.name}${spec ? ` | ${spec}` : ""}${place ? ` - ${place}` : ""}`;
  const description = (c.tagline || c.about || `${c.name}: ${d.page.bookHint}`).slice(0, 160);
  const base = env.appUrl.replace(/\/$/, "");
  const path = (x: Locale) => clinicPath(x, c.slug);
  return {
    title: { absolute: `${title} | ${d.brand}` },
    description,
    alternates: { canonical: base + path(l), languages: alternates(path, base) },
    openGraph: { title, description, type: "website", url: base + path(l), siteName: "KeClinic", locale: l, images: c.logo ? [c.logo] : undefined },
    robots: { index: true, follow: true },
  };
}

export default async function DirectoryClinicPage({ params }: { params: Promise<Params> }) {
  const r = await load(await params);
  if (!r) notFound();
  const { l, c } = r;
  const d = directoryDict[l];
  const ad = accountDict[l];
  const [clinic, services, doctors] = await Promise.all([publicClinic(c.slug), onlineServices(c.id), onlineDoctors(c.id)]);
  if (!clinic) notFound();
  const prof = clinic.settings.profile ?? {};
  const lines = prof.hours && Object.keys(prof.hours).length ? hoursLines(prof.hours, ad.days, l, d.page.closed) : [];
  const { place } = describe(l, c);
  const phone = prof.whatsapp || clinic.settings.phone;
  const base = env.appUrl.replace(/\/$/, "");
  const svcName = (s: (typeof services)[number]) => (l === "ar" ? s.nameAr : s.nameEn || s.nameAr);
  const book = bookHref(l, c.slug);
  const firstSpec = c.specialties[0] as DirSpecialty | undefined;
  const fmt = (n: number) => n.toLocaleString(l === "ar" ? "ar-EG" : l);

  const DAY: Record<string, string> = { sat: "Saturday", sun: "Sunday", mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday" };
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": c.specialties.length === 1 && c.specialties[0] === "dental" ? "Dentist" : "MedicalClinic",
      name: c.name,
      url: base + clinicPath(l, c.slug),
      ...(c.logo ? { image: c.logo } : {}),
      ...(c.tagline || c.about ? { description: c.tagline || c.about } : {}),
      ...(clinic.settings.phone ? { telephone: clinic.settings.phone } : {}),
      address: {
        "@type": "PostalAddress",
        ...(prof.address ? { streetAddress: prof.address } : {}),
        ...(c.city ? { addressLocality: cityByKey(c.city)?.en } : {}),
        addressCountry: c.country,
      },
      ...(prof.mapsUrl ? { hasMap: prof.mapsUrl } : {}),
      ...(c.ratings > 0 && c.rating !== null ? { aggregateRating: { "@type": "AggregateRating", ratingValue: c.rating, ratingCount: c.ratings, bestRating: 5, worstRating: 1 } } : {}),
      ...(prof.hours
        ? {
            openingHoursSpecification: Object.entries(prof.hours).map(([day, h]) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: `https://schema.org/${DAY[day]}`, opens: h!.open, closes: h!.close })),
          }
        : {}),
      potentialAction: { "@type": "ReserveAction", target: base + book },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: d.allClinics, item: base + listPath(l) },
        ...(firstSpec ? [{ "@type": "ListItem", position: 2, name: c.city ? d.in(d.specPlural[firstSpec], cityName(c.city, l)) : d.specPlural[firstSpec], item: base + listPath(l, { specialty: firstSpec, city: c.city ?? undefined }) }] : []),
        { "@type": "ListItem", position: firstSpec ? 3 : 2, name: c.name, item: base + clinicPath(l, c.slug) },
      ],
    },
  ];

  return (
    <DirectoryShell l={l} path={(x) => clinicPath(x, c.slug)} wide={false}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav aria-label="breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
        <Link href={listPath(l)} className="hover:text-brand-700 hover:underline">{d.allClinics}</Link>
        {firstSpec && (
          <>
            <span aria-hidden>/</span>
            <Link href={listPath(l, { specialty: firstSpec, city: c.city ?? undefined })} className="hover:text-brand-700 hover:underline">
              {c.city ? d.in(d.specPlural[firstSpec], cityName(c.city, l)) : d.specPlural[firstSpec]}
            </Link>
          </>
        )}
      </nav>

      <section className="card space-y-5 p-6">
        <div className="flex items-start gap-4">
          <ClinicInitials name={c.name} logo={c.logo} size="size-16" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <h1 className="text-2xl font-bold leading-tight sm:text-3xl">{c.name}</h1>
            {c.tagline && <p className="text-muted">{c.tagline}</p>}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {c.specialties.map((s) => (
                <Link key={s} href={listPath(l, { specialty: s, city: c.city ?? undefined })} className="badge bg-brand-50 text-brand-800 hover:bg-brand-100">{d.spec[s as DirSpecialty]}</Link>
              ))}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          {place && <span className="flex items-center gap-1.5 text-muted"><MapPin className="size-4 text-brand-600" />{place}</span>}
          {c.ratings > 0 && c.rating !== null ? (
            <span className="flex items-center gap-2" title={d.page.ratingHint}>
              <Stars value={c.rating} />
              <span className="font-medium">{d.page.rating(fmt(c.rating), c.ratings)}</span>
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-muted"><Sparkles className="size-4 text-amber-500" />{d.card.newOnKeclinic}</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2 rounded-2xl bg-brand-50/70 p-4">
          <div className="min-w-0 flex-1 basis-60">
            <p className="font-semibold">{d.page.book}</p>
            <p className="text-sm text-muted">{d.page.bookHint}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href={book} className="btn-primary gap-2 px-5 py-2.5 text-base"><CalendarCheck className="size-5" />{d.card.book}</Link>
            {phone && <a href={`tel:${phone}`} className="btn-outline gap-2" dir="ltr"><Phone className="size-4" />{d.page.call}</a>}
          </div>
        </div>
      </section>

      <section className="card space-y-3 p-6">
        <h2 className="flex items-center gap-2 text-lg font-semibold"><Stethoscope className="size-5 text-brand-600" />{d.page.services}</h2>
        <ul className="divide-y divide-line">
          {services.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 py-2.5">
              <span>
                <span className="block font-medium">{svcName(s)}</span>
                <span className="block text-xs text-muted">{d.page.minutes(s.duration)}</span>
              </span>
              <span className="flex items-center gap-3">
                <span className="text-sm font-medium tabular-nums">{Number(s.price) > 0 ? formatMoney(s.price, c.currency, l) : <span className="text-muted">{d.page.priceOnVisit}</span>}</span>
                <Link href={`${book}&s=${s.id}`} className="text-sm font-medium text-brand-700 hover:underline">{d.card.book}</Link>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {doctors.length > 0 && (
        <section className="card space-y-3 p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold"><UserRound className="size-5 text-brand-600" />{d.page.doctors}</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {doctors.map((x) => (
              <li key={x.id} className="flex items-center gap-3 rounded-xl border border-line p-3">
                <span className="grid size-10 place-items-center rounded-full bg-brand-100 font-semibold text-brand-800">{x.name.slice(0, 1)}</span>
                <span><span className="block font-medium">{x.name}</span>{x.title && <span className="block text-xs text-muted">{x.title}</span>}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(prof.about || prof.address || lines.length > 0) && (
        <section className="grid gap-4 sm:grid-cols-2">
          {prof.about && (
            <div className="card space-y-2 p-6 sm:col-span-2">
              <h2 className="text-lg font-semibold">{d.page.about}</h2>
              <p className="whitespace-pre-line text-muted">{prof.about}</p>
            </div>
          )}
          {(prof.address || prof.mapsUrl) && (
            <div className="card space-y-2 p-6">
              <h2 className="flex items-center gap-2 font-semibold"><MapPin className="size-4 text-brand-600" />{d.page.address}</h2>
              {prof.address && <p className="text-muted">{prof.address}</p>}
              {prof.mapsUrl && <a href={prof.mapsUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-brand-700 hover:underline">{d.page.map}</a>}
            </div>
          )}
          {lines.length > 0 && (
            <div className="card space-y-2 p-6">
              <h2 className="flex items-center gap-2 font-semibold"><Clock className="size-4 text-brand-600" />{d.page.hours}</h2>
              <ul className="space-y-1 text-sm">{lines.map((x) => <li key={x.days}><span className="font-medium">{x.days}</span>: <span className="text-muted">{x.text}</span></li>)}</ul>
            </div>
          )}
        </section>
      )}

      <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted"><ShieldCheck className="size-4" />{d.page.ratingHint}</p>
    </DirectoryShell>
  );
}
