import type { Metadata } from "next";
import "../globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://keclinic.online"),
  title: "كي كلينك · نظام إدارة العيادات",
  description: "مواعيد، ملفات مرضى، خدمات وباقات، وفريقك كله في نظام واحد سهل. جرّب مجاناً ١٤ يوم.",
  alternates: { canonical: "/", languages: { ar: "/", en: "/en" } },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
