import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { MapPin, Search, Stethoscope } from "lucide-react";
import { ClinicCard } from "@/components/directory/clinic-card";
import { DirectoryShell } from "@/components/directory/directory-shell";
import { DIRECTORY_SPECIALTIES, directoryDict, isDirSpecialty, type DirSpecialty } from "@/lib/dict-directory";
import { CITIES, cityByKey } from "@/lib/directory/cities";
import { alternates, clinicPath, listPath } from "@/lib/directory/paths";
import { env } from "@/lib/env";
import { isLocale, type Locale } from "@/lib/locale";
import { directoryClinics, directoryCounts } from "@/server/directory";

export const dynamic = "force-dynamic";

const PER_PAGE = 24;

type Params = { lang: string; filters?: string[] };
type SP = { s?: string; c?: string; q?: string; page?: string };

/** /<lang>/clinics, /<lang>/clinics/<specialty>, /<lang>/clinics/<specialty|all>/<city>. Anything else is a 404. */
function parse(p: Params) {
  if (!isLocale(p.lang)) return null;
  const [a, b, ...rest] = p.filters ?? [];
  if (rest.length) return null;
  const specialty = a && a !== "all" ? a : undefined;
  if (specialty && !isDirSpecialty(specialty)) return null;
  if (a === "all" && !b) return null;
  if (b && !cityByKey(b)) return null;
  return { l: p.lang as Locale, specialty: specialty as DirSpecialty | undefined, city: b };
}

function heading(l: Locale, specialty?: DirSpecialty, city?: string) {
  const d = directoryDict[l];
  const cityLabel = city ? cityByKey(city)![l] : undefined;
  if (specialty && cityLabel) return d.in(d.specPlural[specialty], cityLabel);
  if (specialty) return d.specPlural[specialty];
  if (cityLabel) return d.clinicsIn(cityLabel);
  return d.home.title;
}

export async function generateMetadata({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<SP> }): Promise<Metadata> {
  const [p, sp] = await Promise.all([params, searchParams]);
  const f = parse(p);
  if (!f) return { title: "Not found", robots: { index: false } };
  const d = directoryDict[f.l];
  const root = !f.specialty && !f.city;
  const title = root ? d.home.metaTitle : `${heading(f.l, f.specialty, f.city)} | ${d.brand}`;
  const description = root ? d.home.metaDesc : d.listMeta(heading(f.l, f.specialty, f.city));
  const base = env.appUrl.replace(/\/$/, "");
  const path = (l: Locale) => listPath(l, f);
  // search results, later pages and empty listings stay out of the index
  const indexable = !sp.q && !sp.page && (root || (await directoryClinics({ specialty: f.specialty, city: f.city })).length > 0);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: base + path(f.l), languages: alternates(path, base) },
    openGraph: { title, description, type: "website", url: base + path(f.l), siteName: "KeClinic", locale: f.l },
    robots: indexable ? { index: true, follow: true } : { index: false, follow: true },
  };
}

export default async function DirectoryPage({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<SP> }) {
  const [p, sp] = await Promise.all([params, searchParams]);
  const f = parse(p);
  if (!f) notFound();
  const { l, specialty, city } = f;
  const d = directoryDict[l];

  // the search form sends ?s=&c=&q=; specialty and city get their own clean URL
  const s = sp.s && isDirSpecialty(sp.s) ? sp.s : undefined;
  const c = sp.c && cityByKey(sp.c) ? sp.c : undefined;
  if (sp.s !== undefined || sp.c !== undefined) {
    const q = sp.q?.trim();
    redirect(listPath(l, { specialty: s, city: c }) + (q ? `?q=${encodeURIComponent(q)}` : ""));
  }

  const q = sp.q?.trim().slice(0, 80) || undefined;
  const [list, counts] = await Promise.all([directoryClinics({ specialty, city, q }), directoryCounts()]);
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Number(sp.page) || 1));
  const shown = list.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const title = heading(l, specialty, city);
  const base = env.appUrl.replace(/\/$/, "");
  const here = (x: Locale) => listPath(x, { specialty, city });
  const pageHref = (n: number) => `${here(l)}?${new URLSearchParams({ ...(q ? { q } : {}), ...(n > 1 ? { page: String(n) } : {}) }).toString()}`;

  const specLinks = DIRECTORY_SPECIALTIES.filter((x) => (city ? counts.pairs.get(`${x}/${city}`) : counts.specialties.get(x)));
  const cityLinks = CITIES.filter((x) => (specialty ? counts.pairs.get(`${specialty}/${x.key}`) : counts.cities.get(x.key)));

  const crumbs = [
    { name: d.allClinics, url: base + listPath(l) },
    ...(specialty ? [{ name: d.specPlural[specialty], url: base + listPath(l, { specialty }) }] : []),
    ...(city ? [{ name: title, url: base + here(l) }] : []),
  ];
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: title,
      numberOfItems: list.length,
      itemListElement: shown.map((x, i) => ({ "@type": "ListItem", position: (page - 1) * PER_PAGE + i + 1, url: base + clinicPath(l, x.slug), name: x.name })),
    },
    ...(crumbs.length > 1
      ? [{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.name, item: x.url })) }]
      : []),
  ];

  return (
    <DirectoryShell l={l} path={here}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <section className="space-y-5">
        {crumbs.length > 1 && (
          <nav aria-label="breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
            {crumbs.slice(0, -1).map((x) => (
              <span key={x.url} className="flex items-center gap-1.5">
                <Link href={x.url.slice(base.length)} className="hover:text-brand-700 hover:underline">{x.name}</Link>
                <span aria-hidden>/</span>
              </span>
            ))}
          </nav>
        )}
        <div className="max-w-3xl space-y-2">
          <h1 className="text-3xl font-bold leading-tight sm:text-4xl">{title}</h1>
          {!specialty && !city && <p className="text-lg text-muted">{d.home.sub}</p>}
        </div>

        <form action={listPath(l)} method="get" className="card grid gap-3 p-4 sm:grid-cols-[1fr_1fr_1.3fr_auto] sm:items-end">
          <div>
            <label className="label" htmlFor="dir-s">{d.search.specialty}</label>
            <select id="dir-s" name="s" defaultValue={specialty ?? ""} className="input">
              <option value="">{d.search.anySpecialty}</option>
              {DIRECTORY_SPECIALTIES.map((x) => <option key={x} value={x}>{d.spec[x]}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="dir-c">{d.search.city}</label>
            <select id="dir-c" name="c" defaultValue={city ?? ""} className="input">
              <option value="">{d.search.anyCity}</option>
              {(["EG", "SA"] as const).map((country) => (
                <optgroup key={country} label={d.country[country]}>
                  {CITIES.filter((x) => x.country === country).map((x) => <option key={x.key} value={x.key}>{x[l]}</option>)}
                </optgroup>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="dir-q">{d.search.q}</label>
            <input id="dir-q" name="q" defaultValue={q} className="input" maxLength={80} />
          </div>
          <button className="btn-primary gap-2 py-2.5"><Search className="size-4" />{d.search.go}</button>
        </form>
      </section>

      <section className="space-y-4">
        <p className="text-sm font-medium text-muted">{d.results(list.length)}</p>
        {list.length === 0 ? (
          <div className="card space-y-2 p-10 text-center">
            <p className="text-lg font-semibold">{d.none}</p>
            <p className="text-muted">{d.noneHint}</p>
            {(specialty || city || q) && <Link href={listPath(l)} className="btn-outline mt-3 inline-flex">{d.seeAll}</Link>}
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((x) => <ClinicCard key={x.id} c={x} l={l} />)}
          </ul>
        )}
        {pages > 1 && (
          <nav className="flex items-center justify-center gap-3 text-sm" aria-label="pagination">
            {page > 1 && <Link href={pageHref(page - 1)} rel="prev" className="btn-outline">{d.prev}</Link>}
            <span className="text-muted">{d.pageN(page)} / {pages}</span>
            {page < pages && <Link href={pageHref(page + 1)} rel="next" className="btn-outline">{d.next}</Link>}
          </nav>
        )}
      </section>

      {specLinks.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-lg font-semibold"><Stethoscope className="size-5 text-brand-600" />{d.bySpecialty}</h2>
          <ul className="flex flex-wrap gap-2">
            {specLinks.map((x) => (
              <li key={x}>
                <Link href={listPath(l, { specialty: x, city })} aria-current={x === specialty ? "page" : undefined} className={x === specialty ? "badge bg-brand-600 px-3 py-1.5 text-sm text-white" : "badge bg-white px-3 py-1.5 text-sm ring-1 ring-line hover:ring-brand-300"}>
                  {city ? d.in(d.specPlural[x], cityByKey(city)![l]) : d.specPlural[x]}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {cityLinks.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-lg font-semibold"><MapPin className="size-5 text-brand-600" />{d.byCity}</h2>
          <ul className="flex flex-wrap gap-2">
            {cityLinks.map((x) => (
              <li key={x.key}>
                <Link href={listPath(l, { specialty, city: x.key })} aria-current={x.key === city ? "page" : undefined} className={x.key === city ? "badge bg-brand-600 px-3 py-1.5 text-sm text-white" : "badge bg-white px-3 py-1.5 text-sm ring-1 ring-line hover:ring-brand-300"}>
                  {specialty ? d.in(d.specPlural[specialty], x[l]) : d.clinicsIn(x[l])}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </DirectoryShell>
  );
}
