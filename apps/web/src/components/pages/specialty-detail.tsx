import Link from "next/link";
import { ArrowLeft, ArrowRight, BellRing, CalendarDays, Check, Clock3, Hourglass, Stethoscope } from "lucide-react";
import type { Dict } from "@/content/ar";
import { specialties, specialtyList, specialtyPosts, type SpecialtySlug } from "@/content/specialties";
import { getPost } from "@/content/blog";
import { PostCard } from "@/components/blog/post-card";
import { appLinks, DEMO_URL, href, type Locale } from "@/lib/site";
import { faqPage } from "@/lib/schema";
import { BlurFade } from "@/components/magic/blur-fade";
import { BorderBeam } from "@/components/magic/border-beam";
import { BrowserFrame } from "@/components/magic/browser-frame";
import { ModuleMock } from "@/components/mock/mocks";
import { CtaBand } from "@/components/site/cta-band";
import { SectionHeading } from "@/components/site/section";
import { Shell } from "@/components/site/shell";
import { specialtyIcons } from "@/components/site/specialty-icons";

export function SpecialtyDetailPage({ d, slug }: { d: Dict; slug: SpecialtySlug }) {
  const sp = specialties[slug];
  const l = d.locale as Locale;
  const s = sp[l];
  const sh = d.specialtyShared;
  const Arrow = d.dir === "rtl" ? ArrowLeft : ArrowRight;
  const Icon = specialtyIcons[slug];
  const sep = l === "en" ? ", " : "، ";
  const faq = [
    { q: sh.faq.template(s.name), a: `${sh.faq.templateA} ${s.services.join(sep)}.` },
    { q: sh.faq.recall(s.name), a: `${sh.faq.recallA} ${s.recalls.join(sep)}.` },
    { q: sh.faq.price, a: sh.faq.priceA },
  ];
  const related = specialtyPosts[slug].map((x) => getPost(x)).filter((p) => p !== undefined);
  const others = specialtyList.filter((x) => x.slug !== slug);
  return (
    <Shell d={d} path={`/specialties/${slug}`} crumbs={[{ name: d.nav.specialties, path: "/specialties" }, { name: s.name, path: `/specialties/${slug}` }]} ld={[faqPage(faq)]}>
      <section className="relative overflow-hidden bg-ink pb-24 pt-36 text-white sm:pt-40">
        <div aria-hidden className="grid-bg mask-radial absolute inset-0" />
        <div aria-hidden className="absolute -top-32 end-0 size-[30rem] animate-glow rounded-full bg-brand-500/20 blur-3xl" />
        <div className="container-x relative grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <BlurFade>
              <span className="eyebrow-dark">
                <Icon className="size-3.5" />
                {s.eyebrow}
              </span>
            </BlurFade>
            <BlurFade delay={0.05}><h1 className="h-display mt-5">{s.title}</h1></BlurFade>
            <BlurFade delay={0.1}><p className="mt-5 max-w-xl text-lg leading-relaxed text-white/60">{s.sub}</p></BlurFade>
            <BlurFade delay={0.15}>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href={appLinks.signUp} className="btn-brand px-6">{d.common.startFree}<Arrow className="size-4" /></a>
                <a href={DEMO_URL} target="_blank" rel="noopener" className="btn-ghost-dark px-6"><CalendarDays className="size-4" />{d.common.bookDemo}</a>
              </div>
            </BlurFade>
            <BlurFade delay={0.2}>
              <div className="mt-8 flex flex-wrap gap-2">
                {s.tags.map((t) => <span key={t} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70">{t}</span>)}
              </div>
            </BlurFade>
          </div>
          <BlurFade delay={0.2} y={30}>
            <div className="relative">
              <BrowserFrame className="relative">
                <ModuleMock id={sp.mock} m={d.mock} l={l} />
              </BrowserFrame>
              <BorderBeam size={220} duration={10} />
            </div>
          </BlurFade>
        </div>
      </section>

      <section className="container-x py-24">
        <SectionHeading eyebrow={sh.painsEyebrow} title={sh.painsTitle(s.eyebrow)} />
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {s.pains.map((p, i) => (
            <BlurFade key={p.p} delay={(i % 3) * 0.06}>
              <div className="card h-full p-6">
                <p className="text-sm text-stone-500 line-through decoration-red-300">{p.p}</p>
                <p className="mt-3 flex items-start gap-2.5 font-medium">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700"><Check className="size-3" /></span>
                  {p.s}
                </p>
              </div>
            </BlurFade>
          ))}
        </div>
      </section>

      <section className="bg-white py-24">
        <div className="container-x grid items-start gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow={sh.templateEyebrow} title={sh.templateTitle(s.name)} sub={sh.editable} />
            <BlurFade delay={0.1}>
              <ul className="mt-8 grid gap-2 sm:grid-cols-2">
                {s.services.map((x) => (
                  <li key={x} className="flex items-center gap-2.5 rounded-2xl border border-line bg-canvas px-4 py-3 text-sm">
                    <Clock3 className="size-4 shrink-0 text-brand-600" />
                    {x}
                  </li>
                ))}
              </ul>
            </BlurFade>
            <BlurFade delay={0.12}>
              <div className="mt-6 rounded-3xl border border-sky-200 bg-sky-50/60 p-6">
                <p className="flex items-center gap-2 text-sm font-semibold text-sky-900"><BellRing className="size-4" />{sh.recallsTitle}</p>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {s.recalls.map((x) => <li key={x} className="rounded-full bg-white px-3 py-1.5 text-xs font-medium text-sky-900 ring-1 ring-sky-200">{x}</li>)}
                </ul>
                <Link href={href(l, "/features/crm")} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-sky-900 hover:underline">{d.common.learnMore}<Arrow className="size-4" /></Link>
              </div>
            </BlurFade>
          </div>
          <BlurFade delay={0.1}>
            <div className="rounded-3xl border border-emerald-200 bg-emerald-50/60 p-6">
              <p className="flex items-center gap-2 text-sm font-semibold text-emerald-800"><Stethoscope className="size-4" />{sh.clinicalTitle}</p>
              <ul className="mt-4 space-y-2.5 text-sm text-emerald-900/85">
                {s.clinical.map((x) => <li key={x} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />{x}</li>)}
              </ul>
              <Link href={href(l, "/features/medical")} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-emerald-800 hover:underline">{d.common.learnMore}<Arrow className="size-4" /></Link>
            </div>
            <div className="mt-4 rounded-3xl border border-line bg-canvas p-6">
              <p className="text-sm font-semibold">{sh.everyClinic}</p>
              <ul className="mt-4 grid gap-2 text-sm text-muted sm:grid-cols-2">
                {sh.everyClinicItems.map((x) => <li key={x.label}><Link href={href(l, `/features/${x.id}`)} className="flex items-center gap-2 hover:text-ink"><Check className="size-4 shrink-0 text-brand-600" />{x.label}</Link></li>)}
              </ul>
            </div>
            {s.soon.length > 0 && (
              <div className="mt-4 rounded-3xl border border-violet-200 bg-violet-50/60 p-6">
                <p className="flex items-center gap-2 text-sm font-semibold text-violet-800"><Hourglass className="size-4" />{d.common.soon}</p>
                <ul className="mt-4 space-y-2 text-sm text-violet-900/80">
                  {s.soon.map((x) => <li key={x} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-violet-400" />{x}</li>)}
                </ul>
              </div>
            )}
          </BlurFade>
        </div>
      </section>

      <section className="container-x py-24">
        <SectionHeading title={sh.faqTitle} />
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {faq.map((f) => (
            <div key={f.q} className="card p-6">
              <h3 className="font-semibold">{f.q}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      {related.length > 0 && (
        <section className="container-x pb-24">
          <SectionHeading eyebrow={d.nav.blog} title={sh.readMore} />
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {related.map((p) => <PostCard key={p.slug} p={p} d={d} />)}
          </div>
        </section>
      )}

      <section className="container-x pb-8">
        <p className="mb-4 text-sm font-semibold">{sh.otherTitle}</p>
        <div className="flex flex-wrap gap-2">
          {others.map((o) => {
            const I = specialtyIcons[o.slug];
            return (
              <Link key={o.slug} href={href(l, `/specialties/${o.slug}`)} className="chip px-3.5 py-2 text-sm hover:border-brand-300 hover:bg-brand-50">
                <I className="size-4 text-brand-700" />
                {o[l].name}
              </Link>
            );
          })}
        </div>
      </section>
      <CtaBand d={d} />
    </Shell>
  );
}
