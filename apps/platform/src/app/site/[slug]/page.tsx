import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@keclinic/db";
import { ForceLight } from "@/components/marketing/force-light";
import { LeadForm } from "@/components/marketing/lead-form";
import { SiteView, type SiteData } from "@/components/marketing/site-view";
import { hoursLines } from "@/lib/clinic-profile";
import { marketingDict } from "@/lib/dict-marketing";
import { HEX, SITE_TEMPLATES, SPECIALTY_CONTENT, paletteFor, siteSpecialty, type SiteTemplate } from "@/lib/marketing/site-content";
import { formatMoney } from "@/lib/utils";
import { clinicWhatsapp, loadSite, logEvent, publicUrl, siteDoctors, siteServices, trafficSource } from "@/server/marketing";
import { insightsDict } from "@/lib/dict-insights";
import { publicCases } from "@/server/photos";
import { getSession } from "@/server/tenant";

export const dynamic = "force-dynamic";

type SP = { preview?: string; t?: string; p?: string; a?: string; utm_source?: string; utm_medium?: string; utm_campaign?: string };

/** Members of the clinic may preview a site that isn't live, with design overrides from the editor. */
async function resolve(slug: string, sp: SP) {
  const site = await loadSite(slug);
  if (!site) return null;
  let preview = false;
  if (sp.preview) {
    const s = await getSession();
    if (s) {
      const [m] = await db.select({ id: schema.member.id }).from(schema.member).where(and(eq(schema.member.organizationId, site.id), eq(schema.member.userId, s.user.id))).limit(1);
      preview = !!m;
    }
  }
  const live = !!site.site?.published && site.addonOn;
  if (!live && !preview) return null;
  return { site, preview };
}

export async function generateMetadata({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<SP> }): Promise<Metadata> {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const r = await resolve(slug, sp);
  if (!r) return { title: "Not found", robots: { index: false } };
  const { site } = r;
  const c = site.site?.content ?? {};
  const lang = c.lang ?? (site.settings.defaultLocale === "en" ? "en" : "ar");
  const copy = SPECIALTY_CONTENT[siteSpecialty(c.specialty, site.settings.specialties)][lang];
  const title = `${site.name} | ${copy.eyebrow}${site.settings.city ? ` - ${site.settings.city}` : ""}`;
  const description = c.subheadline || copy.sub;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: publicUrl(`/site/${slug}`) },
    openGraph: { title, description, type: "website", url: publicUrl(`/site/${slug}`) },
    robots: r.preview || sp.preview ? { index: false, follow: false } : { index: true, follow: true },
  };
}

export default async function ClinicSitePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<SP> }) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const r = await resolve(slug, sp);
  if (!r) notFound();
  const { site, preview } = r;
  const cfg = site.site;
  const c = cfg?.content ?? {};
  const lang = c.lang ?? (site.settings.defaultLocale === "en" ? "en" : "ar");
  const d = marketingDict[lang];
  const specialty = siteSpecialty(c.specialty, site.settings.specialties);
  const base = SPECIALTY_CONTENT[specialty];
  const pal = paletteFor(specialty);
  const template: SiteTemplate = (SITE_TEMPLATES as readonly string[]).includes(sp.t ?? "") && preview ? (sp.t as SiteTemplate) : ((cfg?.template as SiteTemplate) ?? "classic");
  const color = (v: string | undefined, saved: string | undefined, fallback: string) => (preview && v && HEX.test(`#${v}`) ? `#${v}` : saved && HEX.test(saved) ? saved : fallback);
  const primary = color(sp.p, cfg?.primaryColor, pal.primary);
  const accent = color(sp.a, cfg?.accentColor, pal.accent);
  const show = { prices: true, doctors: true, hours: true, faq: true, form: true, cases: true, ...c.show };

  const [services, doctors, cases] = await Promise.all([
    siteServices(site.id),
    show.doctors ? siteDoctors(site.id) : Promise.resolve([]),
    show.cases ? publicCases(site.id) : Promise.resolve([]),
  ]);
  const ph = insightsDict[lang].photos;
  const cur = site.settings.currency;
  const profile = site.settings.profile ?? {};
  const hasHours = profile.hours && Object.keys(profile.hours).length > 0;

  if (!preview) {
    const h = await headers();
    await logEvent(site.id, "site_view", { source: trafficSource(sp.utm_source, h.get("referer")), ua: h.get("user-agent") });
  }

  const data: SiteData = {
    name: site.name,
    lang,
    template,
    primary,
    accent,
    icon: base.icon,
    copy: { ...base[lang], headline: c.headline || base[lang].headline, sub: c.subheadline || base[lang].sub, about: c.about || profile.about || base[lang].about },
    services: services.map((s) => ({
      id: s.id,
      name: lang === "ar" ? s.nameAr : s.nameEn,
      price: Number(s.price) > 0 ? formatMoney(s.price, cur, lang) : null,
      duration: d.pub.minutes(new Intl.NumberFormat(lang === "ar" ? "ar-EG" : "en").format(s.duration)),
    })),
    doctors: doctors.map((x) => ({ name: x.name, title: x.title })),
    hours: hasHours ? hoursLines(profile.hours, d.pub.days, lang, d.pub.closed) : [],
    address: [profile.address, site.settings.city].filter(Boolean).join("، ") || null,
    mapsUrl: profile.mapsUrl || null,
    phone: site.settings.phone,
    whatsappUrl: clinicWhatsapp(site.settings),
    bookUrl: site.bookingOpen ? `/book/${slug}${sp.utm_source ? `?utm_source=${encodeURIComponent(sp.utm_source)}` : "?utm_source=website"}` : null,
    show,
    cases: cases.map((x) => ({
      id: x.id,
      title: x.title,
      caption: x.caption,
      before: `/site/${slug}/photos/${x.id}/before${preview ? "?preview=1" : ""}`,
      after: `/site/${slug}/photos/${x.id}/after${preview ? "?preview=1" : ""}`,
    })),
    casesT: { section: ph.site.section, sub: ph.site.sub, before: ph.before, after: ph.after, drag: ph.site.drag, note: ph.site.note },
    t: d.pub,
  };
  const utm = Object.fromEntries(Object.entries({ utm_source: sp.utm_source ?? "website", utm_medium: sp.utm_medium, utm_campaign: sp.utm_campaign }).filter(([, v]) => v)) as Record<string, string>;

  return (
    <>
      <ForceLight />
      {preview && !cfg?.published && <div className="sticky top-0 z-50 bg-amber-400 px-4 py-1.5 text-center text-xs font-semibold text-amber-950">{d.pub.previewBar}</div>}
      <SiteView
        d={data}
        form={
          <LeadForm
            kind="site"
            refId={slug}
            services={data.services.map((s) => ({ id: s.id, name: s.name }))}
            utm={utm}
            t={{ name: d.pub.name, phone: d.pub.phone, email: d.pub.email, service: d.pub.service, anyService: d.pub.anyService, message: d.pub.message, send: d.pub.send, sent: d.pub.sent }}
            errors={d.errors}
            dark={template === "elegant"}
          />
        }
      />
    </>
  );
}
