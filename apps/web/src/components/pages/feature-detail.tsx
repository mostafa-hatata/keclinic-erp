import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarDays, Check } from "lucide-react";
import type { Dict } from "@/content/ar";
import { getPost } from "@/content/blog";
import { featurePages, featureGroups } from "@/content/feature-pages";
import { featureCopy, type FeatureId } from "@/content/features";
import { faqPage } from "@/lib/schema";
import { appLinks, DEMO_URL, href, type Locale } from "@/lib/site";
import { cn } from "@/lib/cn";
import { BlurFade } from "@/components/magic/blur-fade";
import { BrowserFrame } from "@/components/magic/browser-frame";
import { ModuleMock } from "@/components/mock/mocks";
import { PostCard } from "@/components/blog/post-card";
import { CtaBand } from "@/components/site/cta-band";
import { Faq } from "@/components/site/faq";
import { featureIcons } from "@/components/site/feature-icons";
import { Shell } from "@/components/site/shell";

/** /features/<id>: one module with its own search title, mock, what works today, what's coming, FAQ and guides. */
export function FeatureDetailPage({ d, id }: { d: Dict; id: FeatureId }) {
  const l = d.locale as Locale;
  const all = featureCopy(l);
  const f = all.find((x) => x.id === id)!;
  const page = featurePages[id];
  const copy = page[l];
  const group = featureGroups.find((g) => g.key === page.group)!;
  const siblings = all.filter((x) => x.id !== id && featurePages[x.id].group === page.group);
  const posts = page.posts.map(getPost).filter((p) => !!p);
  const Arrow = d.dir === "rtl" ? ArrowLeft : ArrowRight;
  const Icon = featureIcons[id];
  const fp = d.featurePage;
  return (
    <Shell d={d} path={`/features/${id}`} crumbs={[{ name: d.nav.features, path: "/features" }, { name: f.eyebrow, path: `/features/${id}` }]} ld={[faqPage(copy.faq)]}>
      <section className="relative overflow-hidden bg-ink pb-20 pt-32 text-white sm:pt-36">
        <div aria-hidden className="grid-bg mask-radial absolute inset-0" />
        <div aria-hidden className="absolute -top-40 start-1/3 h-[28rem] w-[40rem] animate-glow rounded-full bg-brand-500/20 blur-3xl" />
        <div className="container-x relative grid items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <nav aria-label="breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-white/50">
              <Link href={href(l, "/features")} className="hover:text-white">{d.nav.features}</Link>
              <span aria-hidden>/</span>
              <span>{group[l].name}</span>
            </nav>
            <BlurFade>
              <span className="mt-5 flex flex-wrap items-center gap-2">
                <span className="eyebrow-dark"><Icon className="size-3.5" />{f.eyebrow}</span>
                {f.status === "soon" ? <span className="soon">{d.common.soon}</span> : f.isNew ? <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">{d.common.new}</span> : null}
              </span>
            </BlurFade>
            <BlurFade delay={0.05}>
              <h1 className="h-display mt-5">{f.title}</h1>
            </BlurFade>
            <BlurFade delay={0.1}>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-white/60 sm:text-lg">{f.body}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href={appLinks.signUp} className="btn-brand px-6">{d.common.startFree}<Arrow className="size-4" /></a>
                <a href={DEMO_URL} target="_blank" rel="noopener" className="btn-ghost-dark px-6"><CalendarDays className="size-4" />{d.common.bookDemo}</a>
              </div>
              <p className="mt-4 text-xs text-white/40">{d.common.trialNote}</p>
            </BlurFade>
          </div>
          <BlurFade delay={0.1} y={30}>
            <BrowserFrame className="mx-auto max-w-lg text-ink">
              <ModuleMock id={id} m={d.mock} l={l} />
            </BrowserFrame>
            <p className="mt-3 text-center text-[11px] text-white/35">{d.common.illustration}</p>
          </BlurFade>
        </div>
      </section>

      <section className="container-x grid gap-6 py-20 lg:grid-cols-2">
        {f.bullets.length > 0 && (
          <div className="card p-8">
            <h2 className="text-xl font-semibold tracking-tight">{fp.today}</h2>
            <ul className="mt-5 space-y-3">
              {f.bullets.map((b) => (
                <li key={b} className="flex items-start gap-3 text-sm leading-relaxed">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700"><Check className="size-3" /></span>
                  {b}
                </li>
              ))}
            </ul>
          </div>
        )}
        {f.soon.length > 0 && (
          <div className={cn("rounded-3xl border border-violet-200 bg-violet-50/60 p-8", f.bullets.length === 0 && "lg:col-span-2")}>
            <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">{fp.coming} <span className="soon">{d.common.soon}</span></h2>
            <ul className="mt-5 space-y-3">
              {f.soon.map((b) => (
                <li key={b} className="flex items-start gap-3 text-sm leading-relaxed text-ink/75">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-violet-400" />
                  {b}
                </li>
              ))}
            </ul>
          </div>
        )}
        {f.soon.length === 0 && (
          <div className="rounded-3xl bg-ink p-8 text-white">
            <h2 className="text-xl font-semibold tracking-tight">{fp.connected}</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/60">{fp.connectedBody}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {siblings.slice(0, 4).map((s) => {
                const SIcon = featureIcons[s.id];
                return (
                  <Link key={s.id} href={href(l, `/features/${s.id}`)} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/80 hover:bg-white/10">
                    <SIcon className="size-3.5" />{s.eyebrow}
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <section className="container-x grid gap-10 pb-20 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h2 className="h-section text-3xl sm:text-3xl lg:text-3xl">{fp.faq}</h2>
          <p className="mt-3 text-muted">{fp.faqSub}</p>
        </div>
        <Faq items={copy.faq} />
      </section>

      {posts.length > 0 && (
        <section className="border-y border-line bg-white py-20">
          <div className="container-x">
            <h2 className="text-2xl font-semibold tracking-tight">{fp.guides}</h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {posts.slice(0, 3).map((p) => <PostCard key={p!.slug} p={p!} d={d} />)}
            </div>
          </div>
        </section>
      )}

      <section className="container-x py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-2xl font-semibold tracking-tight">{fp.more}</h2>
          <Link href={href(l, "/features")} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800">{fp.all}<Arrow className="size-4" /></Link>
        </div>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {all.filter((x) => x.id !== id).slice(0, 8).map((x) => {
            const XIcon = featureIcons[x.id];
            return (
              <Link key={x.id} href={href(l, `/features/${x.id}`)} className="card flex items-center gap-3 p-4 text-sm font-medium transition hover:-translate-y-0.5 hover:shadow-md">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-100 text-brand-800"><XIcon className="size-4.5" /></span>
                {x.eyebrow}
                {x.status === "soon" && <span className="soon ms-auto">{d.common.soon}</span>}
              </Link>
            );
          })}
        </div>
      </section>
      <CtaBand d={d} />
    </Shell>
  );
}
