/** Server-side configuration, read once. Throws early in production when a required value is missing. */
const isProd = process.env.NODE_ENV === "production";
const isBuild = process.env.NEXT_PHASE === "phase-production-build";

function required(name: string, devFallback: string): string {
  const v = process.env[name];
  if (v) return v;
  if (isProd && !isBuild) throw new Error(`Missing required env ${name}`);
  return devFallback;
}

export const env = {
  isProd,
  appUrl: required("BETTER_AUTH_URL", "http://localhost:3001"),
  authSecret: required("BETTER_AUTH_SECRET", "dev-only-secret-change-me-dev-only-secret"),
  adminHost: process.env.ADMIN_HOST ?? "admin.localhost",
  adminUrl: process.env.ADMIN_URL ?? "http://admin.localhost:3001",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  cookieDomain: process.env.COOKIE_DOMAIN || undefined,
  googleClientId: process.env.GOOGLE_CLIENT_ID || undefined,
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || undefined,
  superAdminEmails: (process.env.SUPER_ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean),
};

export const googleEnabled = Boolean(env.googleClientId && env.googleClientSecret);

export function isSuperAdmin(email: string | null | undefined) {
  return !!email && env.superAdminEmails.includes(email.toLowerCase());
}
