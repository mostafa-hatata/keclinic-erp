import { Logo } from "./logo";
import { LangToggle } from "./lang-toggle";

export function AuthShell({ brand, lang, children }: { brand: string; lang: string; children: React.ReactNode }) {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-4 py-10">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_0%,var(--color-brand-100),transparent)]" />
      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-5">
        <Logo name={brand} />
        <LangToggle label={lang} />
      </div>
      {children}
    </main>
  );
}
