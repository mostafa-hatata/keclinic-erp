import type { Dict } from "@/content/ar";
import { legal } from "@/content/legal";
import { PageHero } from "@/components/site/page-hero";
import { Shell } from "@/components/site/shell";

export function LegalPage({ d, kind }: { d: Dict; kind: "privacy" | "terms" }) {
  const doc = legal[d.locale as "ar" | "en"][kind];
  return (
    <Shell d={d} path={`/${kind}`} crumbs={[{ name: doc.title, path: `/${kind}` }]}>
      <PageHero eyebrow={d.footer.legal} title={doc.title} sub={d.legal.updated} />
      <article className="container-x max-w-3xl py-20">
        <p className="text-lg leading-relaxed text-muted">{doc.intro}</p>
        {doc.sections.map((s) => (
          <section key={s.h} className="mt-10">
            <h2 className="text-xl font-semibold">{s.h}</h2>
            {s.p.map((p) => <p key={p} className="mt-3 leading-relaxed text-ink/80">{p}</p>)}
          </section>
        ))}
      </article>
    </Shell>
  );
}
