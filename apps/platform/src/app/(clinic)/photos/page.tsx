import Link from "next/link";
import { Columns2 } from "lucide-react";
import { CaseCard } from "@/components/photos/cases";
import { PageHeader, Section } from "@/components/ui/page-header";
import { insightsDict } from "@/lib/dict-insights";
import { getI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { listCases } from "@/server/photos";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Before & after" };

const FILTERS = ["all", "published", "ready", "waiting"] as const;
type Filter = (typeof FILTERS)[number];

/** Every before/after case of the clinic, to review consents and choose what goes on the website. */
export default async function PhotosPage({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const [ctx, { locale }, sp] = await Promise.all([requirePermission("medical", "read"), getI18n(), searchParams]);
  const t = insightsDict[locale].photos;
  const f: Filter = (FILTERS as readonly string[]).includes(sp.f ?? "") ? (sp.f as Filter) : "all";
  const all = await listCases(ctx.orgId, { limit: 300 });
  const pick = (x: Filter) =>
    all.filter((c) =>
      x === "all" ? true : x === "published" ? c.published && c.consent === "signed" : x === "ready" ? c.consent === "signed" && !c.published : c.consent === "pending",
    );
  const shown = pick(f);
  const nf = new Intl.NumberFormat(locale === "ar" ? "ar-EG" : locale);

  return (
    <div className="space-y-6">
      <PageHeader title={t.title} subtitle={t.sub} icon={Columns2}>
        <div className="inline-flex gap-1 rounded-xl bg-black/[0.04] p-1">
          {FILTERS.map((x) => (
            <Link key={x} href={x === "all" ? "/photos" : `?f=${x}`} className={cn(x === f ? "tab-on" : "tab")}>
              {t.filter[x]} <span className="opacity-60">{nf.format(pick(x).length)}</span>
            </Link>
          ))}
        </div>
      </PageHeader>
      <Section>
        {shown.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted">{all.length === 0 ? t.emptyAll : t.empty}</p>
        ) : (
          <ul className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((c) => <CaseCard key={c.id} c={c} ctx={ctx} locale={locale} showPatient />)}
          </ul>
        )}
      </Section>
    </div>
  );
}
