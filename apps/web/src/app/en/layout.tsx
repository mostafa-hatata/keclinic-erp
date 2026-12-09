import type { Metadata } from "next";
import "../globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://keclinic.online"),
  title: "KeClinic · Clinic management software",
  description: "Appointments, patient records, services and your whole team in one simple system. Free for 14 days.",
  alternates: { canonical: "/en", languages: { ar: "/", en: "/en" } },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>{children}</body>
    </html>
  );
}
