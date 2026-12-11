import path from "node:path";
import type { NextConfig } from "next";

/**
 * WP_EXPORT=1 builds a static-friendly copy of the site for the WordPress move (scripts/wp-export):
 * motion renders final states and interactive parts render every state, so kc.js can run them.
 */
const wpExport = process.env.WP_EXPORT === "1";
const wp = (f: string) => `./scripts/wp-export/${f}`;

const nextConfig: NextConfig = {
  output: "standalone",
  ...(wpExport
    ? {
        distDir: ".next-wp",
        turbopack: {
          resolveAlias: {
            "motion/react": wp("motion-shim.tsx"),
            "@/components/site/header": wp("header.tsx"),
            "@/components/sections/tour": wp("tour.tsx"),
            "@/components/site/sticky-cta": wp("sticky-cta.tsx"),
            "@/components/sections/calculator": wp("calculator.tsx"),
            "./priced-plans": wp("priced-plans.tsx"),
            "./header": wp("header.tsx"),
            "./contact": wp("contact.tsx"),
          },
        },
      }
    : {}),
  outputFileTracingRoot: path.resolve(process.cwd(), "../.."),
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
        ],
      },
    ];
  },
};

export default nextConfig;
