import path from "node:path";
import type { NextConfig } from "next";

const baseHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
];
const securityHeaders = [{ key: "X-Frame-Options", value: "DENY" }, ...baseHeaders];

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: path.resolve(process.cwd(), "../.."),
  transpilePackages: ["@keclinic/db"],
  poweredByHeader: false,
  // Patient photos are resized in the browser first; this leaves room for an X-ray at full quality.
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
  async headers() {
    return [
      // Lead forms (/f/<id>) are meant to be embedded in the clinic's own site; clinic websites
      // (/site/<slug>) are previewed in the website builder, inside the app.
      { source: "/((?!f/|site/).*)", headers: securityHeaders },
      { source: "/f/:path*", headers: [...baseHeaders, { key: "Content-Security-Policy", value: "frame-ancestors *" }] },
      { source: "/site/:path*", headers: [...baseHeaders, { key: "X-Frame-Options", value: "SAMEORIGIN" }] },
    ];
  },
};

export default nextConfig;
