import { desc, eq } from "drizzle-orm";
import { Download, QrCode } from "lucide-react";
import { renderSVG } from "uqr";
import { db, schema } from "@keclinic/db";
import { ActionForm } from "@/components/action-form";
import { EmptyState, PageHeader, Section } from "@/components/ui/page-header";
import { marketingDict } from "@/lib/dict-marketing";
import { getI18n } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { addLink, toggleLink } from "@/server/actions/marketing";
import { publicUrl, requireTool } from "@/server/marketing";
import { CopyLink } from "../../doctor/copy-link";
import { LinkTarget } from "./link-target";

export const metadata = { title: "Tracked links" };

export default async function LinksPage() {
  const [ctx, { locale }] = await Promise.all([requireTool("mkt_links"), getI18n()]);
  const d = marketingDict[locale];
  const l = d.links;
  const [links, forms] = await Promise.all([
    db.select().from(schema.mktLink).where(eq(schema.mktLink.organizationId, ctx.orgId)).orderBy(desc(schema.mktLink.active), desc(schema.mktLink.clicks)),
    ctx.features.has("mkt_forms") ? db.select({ id: schema.mktForm.id, name: schema.mktForm.name }).from(schema.mktForm).where(eq(schema.mktForm.organizationId, ctx.orgId)) : Promise.resolve([]),
  ]);
  const manage = can(ctx.role, "crm", "manage");
  const targets = { ...l.targets } as Record<string, string>;
  if (!ctx.features.has("mkt_reviews")) delete targets.review;
  if (!ctx.features.has("mkt_website")) delete targets.site;

  return (
    <div className="space-y-6">
      <PageHeader title={l.title} subtitle={l.sub} icon={QrCode} />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Section>
          {links.length === 0 ? (
            <EmptyState icon={QrCode} title={l.empty} hint={l.emptyHint} />
          ) : (
            <ul className="divide-y divide-line">
              {links.map((k) => {
                const url = publicUrl(`/go/${k.code}`);
                const svg = renderSVG(url, { border: 2, ecc: "M" });
                return (
                  <li key={k.id} className={`flex flex-wrap items-center gap-4 p-4 ${k.active ? "" : "opacity-60"}`}>
                    <div className="size-20 shrink-0 rounded-lg border border-line bg-white p-1" dangerouslySetInnerHTML={{ __html: svg }} />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{k.name}</p>
                      <p className="text-xs text-muted">{l.targets[k.target as keyof typeof l.targets]} · {l.channels[k.channel as keyof typeof l.channels] ?? k.channel}</p>
                      <p className="mt-1 font-mono text-xs text-brand-700" dir="ltr">{url.replace(/^https?:\/\//, "")}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold tabular-nums">{new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en").format(k.clicks)}</p>
                      <p className="text-xs text-muted">{l.clicks}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <CopyLink url={url} label={d.common.copy} />
                      <a className="btn-outline gap-1.5" download={`qr-${k.code}.svg`} href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}>
                        <Download className="size-4" />
                        {l.download}
                      </a>
                      {manage && (
                        <form action={toggleLink}>
                          <input type="hidden" name="id" value={k.id} />
                          <input type="hidden" name="on" value={String(!k.active)} />
                          <button className="btn-ghost text-xs text-muted">{k.active ? d.hub.stop : d.hub.activate}</button>
                        </form>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>
        {manage && (
          <section className="card h-fit p-5">
            <h2 className="mb-4 font-semibold">{l.add}</h2>
            <ActionForm action={addLink} submitLabel={d.common.add} pendingLabel="…" errors={d.errors} className="grid gap-3">
              <div>
                <label className="label" htmlFor="name">{l.name}</label>
                <input id="name" name="name" required maxLength={80} className="input" placeholder={l.namePh} />
              </div>
              <LinkTarget targets={targets} forms={forms} t={l} />
              <div>
                <label className="label" htmlFor="channel">{l.channel}</label>
                <select id="channel" name="channel" className="input">
                  {Object.entries(l.channels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
            </ActionForm>
          </section>
        )}
      </div>
    </div>
  );
}
