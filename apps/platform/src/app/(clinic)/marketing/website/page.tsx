import { eq } from "drizzle-orm";
import { AppWindow, ExternalLink } from "lucide-react";
import { db, schema } from "@keclinic/db";
import { PageHeader } from "@/components/ui/page-header";
import { marketingDict } from "@/lib/dict-marketing";
import { getI18n } from "@/lib/i18n";
import { PALETTES, SPECIALTY_CONTENT, paletteFor, siteSpecialty } from "@/lib/marketing/site-content";
import { can } from "@/lib/permissions";
import { CopyLink } from "../../doctor/copy-link";
import { publishSite } from "@/server/actions/marketing";
import { publicUrl, requireTool } from "@/server/marketing";
import { SiteEditor } from "./site-editor";

export const metadata = { title: "Clinic website" };

export default async function WebsiteBuilderPage() {
  const [ctx, { locale }] = await Promise.all([requireTool("mkt_website"), getI18n()]);
  const d = marketingDict[locale];
  const [org] = await db.select({ slug: schema.organization.slug }).from(schema.organization).where(eq(schema.organization.id, ctx.orgId)).limit(1);
  const [site] = await db.select().from(schema.clinicSite).where(eq(schema.clinicSite.organizationId, ctx.orgId)).limit(1);
  const c = site?.content ?? {};
  const specialty = siteSpecialty(c.specialty, ctx.settings.specialties);
  const pal = paletteFor(specialty);
  const lang = c.lang ?? (ctx.settings.defaultLocale === "en" ? "en" : "ar");
  const manage = can(ctx.role, "settings", "update");
  const url = org?.slug ? publicUrl(`/site/${org.slug}`) : null;
  const defaults = Object.fromEntries(Object.entries(SPECIALTY_CONTENT).map(([k, v]) => [k, { ar: { headline: v.ar.headline, sub: v.ar.sub, about: v.ar.about }, en: { headline: v.en.headline, sub: v.en.sub, about: v.en.about }, palette: PALETTES.find((p) => p.key === v.palette)! }]));

  return (
    <div className="space-y-6">
      <PageHeader title={d.site.title} subtitle={d.site.sub} icon={AppWindow} />
      <section className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <p className="flex items-center gap-2 font-semibold">
            <span className={`size-2.5 rounded-full ${site?.published ? "bg-emerald-500" : "bg-zinc-400"}`} />
            {site?.published ? d.site.published : d.site.draft}
          </p>
          {url ? (
            <a href={url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-sm text-brand-700 hover:underline" dir="ltr">
              {url.replace(/^https?:\/\//, "")}
              <ExternalLink className="size-3.5" />
            </a>
          ) : (
            <p className="mt-1 text-sm text-muted">{d.site.noSlug}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {url && <CopyLink url={url} label={d.common.copy} />}
          {manage && url && (
            <form action={publishSite}>
              <input type="hidden" name="on" value={String(!site?.published)} />
              <button className={site?.published ? "btn-outline" : "btn-primary"}>{site?.published ? d.site.unpublishBtn : d.site.publishBtn}</button>
            </form>
          )}
        </div>
      </section>
      <SiteEditor
        slug={org?.slug ?? null}
        editable={manage}
        initial={{
          template: (site?.template as never) ?? "classic",
          primary: site?.primaryColor ?? pal.primary,
          accent: site?.accentColor ?? pal.accent,
          specialty,
          lang,
          headline: c.headline ?? "",
          subheadline: c.subheadline ?? "",
          about: c.about ?? "",
          show: { prices: true, doctors: true, hours: true, faq: true, form: true, cases: true, ...c.show },
        }}
        palettes={PALETTES}
        defaults={defaults}
        t={{ ...d.site, save: d.common.save, saved: d.common.saved, errors: d.errors }}
      />
    </div>
  );
}
