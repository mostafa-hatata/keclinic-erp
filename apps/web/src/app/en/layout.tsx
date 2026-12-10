import type { Metadata, Viewport } from "next";
import { baseMeta } from "@/lib/meta";
import "../globals.css";

export const metadata: Metadata = baseMeta;
export const viewport: Viewport = { themeColor: "#0b0b10" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>{children}</body>
    </html>
  );
}
