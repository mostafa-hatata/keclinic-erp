import { ToggleRight } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Bar } from "@/components/admin/ui";
import { getAdminI18n, listClinics } from "@/server/admin";
import { adminBulkFeature } from "@/server/actions/admin";
import { FEATURES, FREE_LAUNCH, OPT_IN_FEATURES, PLAN_FEATURES, type Plan } from "@/server/plans";

export const dynamic = "force-dynamic";
export const metadata = { title: "Features" };

/** Every clinic needs these; switching them off for everyone would break the app, so no bulk switch. */
const CORE = ["appointments", "patients", "services", "team"] as const;

export default async function AdminFeatures() {
  const [{ a, n, list }, clinics] = await Promise.all([getAdminI18n(), listClinics()]);
  const f = a.featureFlags;
  const total = clinics.length;
  const plans = Object.keys(PLAN_FEATURES).filter((p) => p !== "suspended") as Plan[];

  const btn = (feature: string, mode: "on" | "off" | "reset", label: string, cls: string, title?: string) => (
    <form action={adminBulkFeature}>
      <input type="hidden" name="feature" value={feature} />
      <input type="hidden" name="mode" value={mode} />
      <button title={title} className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${cls}`}>{label}</button>
    </form>
  );

  return (
    <div className="space-y-6">
      <PageHeader title={f.title} subtitle={f.sub} icon={ToggleRight} />
      {FREE_LAUNCH && <p className="rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-900">{f.launchNote}</p>}
      <div className="card overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>{f.feature}</th>
              <th>{f.plans}</th>
              <th className="w-56">{f.on}</th>
              <th className="text-end">{f.overridesOn}</th>
              <th className="text-end">{f.overridesOff}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {FEATURES.map((key) => {
              const on = clinics.filter((c) => c.features.has(key)).length;
              const ovOn = clinics.filter((c) => c.overrides.some((o) => o.feature === key && o.enabled)).length;
              const ovOff = clinics.filter((c) => c.overrides.some((o) => o.feature === key && !o.enabled)).length;
              const optIn = (OPT_IN_FEATURES as readonly string[]).includes(key);
              const core = (CORE as readonly string[]).includes(key);
              const inPlans = plans.filter((p) => PLAN_FEATURES[p].includes(key));
              return (
                <tr key={key}>
                  <td>
                    <p className="font-semibold">{a.features[key] ?? key}</p>
                    <p className="font-mono text-[11px] text-muted" dir="ltr">{key}</p>
                  </td>
                  <td className="text-xs text-muted">{optIn ? f.optIn : inPlans.length ? list(inPlans.map((p) => a.plans[p])) : "—"}</td>
                  <td>
                    <div className="mb-1 text-xs tabular-nums text-muted">{f.clinicsCount(n(on), n(total))}</div>
                    <Bar value={on} max={total} />
                  </td>
                  <td className="text-end tabular-nums">{n(ovOn)}</td>
                  <td className="text-end tabular-nums">{n(ovOff)}</td>
                  <td>
                    <div className="flex justify-end gap-1">
                      {!optIn && !core && btn(key, "on", f.enableAll, "bg-emerald-50 text-emerald-700 hover:bg-emerald-100")}
                      {!optIn && !core && btn(key, "off", f.disableAll, "bg-zinc-100 text-zinc-600 hover:bg-zinc-200")}
                      {(ovOn > 0 || ovOff > 0) && !optIn && btn(key, "reset", f.reset, "text-brand-700 hover:bg-brand-50", f.resetHint)}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
