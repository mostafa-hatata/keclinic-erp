import Link from "next/link";
import { FileBarChart } from "lucide-react";
import { PageHeader, Section } from "@/components/ui/page-header";
import { workflowDict } from "@/lib/dict-workflow";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { REPORTS, mayRun, type ReportGroup } from "@/server/reports";
import { requirePermission } from "@/server/tenant";

export const metadata = { title: "Reports" };

const ORDER: ReportGroup[] = ["calendar", "patients", "emr", "finance", "inventory", "labs", "team", "security"];

export default async function ReportsHub({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const [ctx, { locale }, sp] = await Promise.all([requirePermission("report", "read"), getI18n(), searchParams]);
  const w = workflowDict[locale];
  const r = w.reports;
  const L = (x: { ar: string; en: string }) => (locale === "ar" ? x.ar : x.en);
  const q = (sp.q ?? "").trim().toLowerCase();
  const mine = REPORTS.filter((x) => mayRun(ctx.role, x)).filter((x) => !q || `${x.title.ar} ${x.title.en} ${x.hint.ar} ${x.hint.en}`.toLowerCase().includes(q));
  return (
    <div className="space-y-6">
      <PageHeader title={r.title} subtitle={r.subtitle} icon={FileBarChart} />
      <form className="flex max-w-md gap-2">
        <input name="q" defaultValue={sp.q} className="input" placeholder={r.search} aria-label={r.search} />
        <button className="btn-outline">{r.run}</button>
      </form>
      <div className="grid gap-6 lg:grid-cols-2">
        {ORDER.map((g) => {
          const list = mine.filter((x) => x.group === g);
          if (!list.length) return null;
          return (
            <Section key={g} title={`${r.groups[g]} (${list.length})`}>
              <ul className="divide-y divide-line">
                {list.map((x) => (
                  <li key={x.key}>
                    <Link href={`/reports/${x.key}`} className="block px-5 py-3 hover:bg-brand-50/50">
                      <span className="font-medium">{L(x.title)}</span>
                      <span className="block text-xs text-muted">{L(x.hint)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          );
        })}
      </div>
      {can(ctx.role, "report", "read") && ctx.features.has("reports") && (
        <p className="text-sm"><Link href="/finance/reports" className="text-brand-700 hover:underline">{r.groups.finance} →</Link></p>
      )}
    </div>
  );
}
