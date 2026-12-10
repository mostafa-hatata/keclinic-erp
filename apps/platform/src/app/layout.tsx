import type { Metadata } from "next";
import { getI18n } from "@/lib/i18n";
import { getTheme } from "@/lib/theme";
import { themeScript } from "@/lib/theme-shared";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "KeClinic", template: "%s · KeClinic" },
  description: "Clinic management made simple",
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [{ locale, dir }, theme] = await Promise.all([getI18n(), getTheme()]);
  return (
    <html lang={locale} dir={dir} className={theme === "dark" ? "dark" : undefined} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
