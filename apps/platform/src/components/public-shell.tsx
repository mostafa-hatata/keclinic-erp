import { LangToggle } from "@/components/lang-toggle";

/** Frame for the patient-facing pages (booking, portal): clinic name on top, small footer. */
export function PublicShell({ clinic, langLabel, footer, children }: { clinic: string; langLabel: string; footer: string; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-gradient-to-b from-brand-50/60 to-white">
      <header className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-5">
        <p className="text-lg font-bold">{clinic}</p>
        <LangToggle label={langLabel} />
      </header>
      <main className="mx-auto max-w-2xl space-y-5 px-4 pb-16">{children}</main>
      <footer className="pb-8 text-center text-xs text-muted">{footer}</footer>
    </div>
  );
}
