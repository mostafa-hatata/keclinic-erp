/** Plain legal page layout shared by the privacy and terms pages. */
export function Legal({ title, updated, sections, back }: { title: string; updated: string; sections: { h: string; p: string }[]; back: { href: string; label: string } }) {
  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <a href={back.href} className="text-sm font-medium text-brand-700 hover:underline">{back.label}</a>
      <h1 className="mt-6 text-3xl font-bold">{title}</h1>
      <p className="mt-2 text-sm text-black/50">{updated}</p>
      <div className="mt-10 space-y-8">
        {sections.map((s) => (
          <section key={s.h}>
            <h2 className="text-lg font-semibold">{s.h}</h2>
            <p className="mt-2 leading-relaxed text-black/70">{s.p}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
