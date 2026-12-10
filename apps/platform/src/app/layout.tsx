import type { Metadata } from "next";
import { getI18n } from "@/lib/i18n";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "KeClinic", template: "%s · KeClinic" },
  description: "Clinic management made simple",
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { locale, dir } = await getI18n();
  return (
    <html lang={locale} dir={dir}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
