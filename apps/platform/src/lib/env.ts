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
  /** Claude API key for the AI assistant module. Without it the module stays hidden. */
  anthropicApiKey: process.env.ANTHROPIC_API_KEY || undefined,
  aiModel: process.env.AI_MODEL || "claude-haiku-5-5",
  /** Max AI summaries a clinic can generate per calendar month (cost guard). */
  aiMonthlyLimit: Number(process.env.AI_MONTHLY_LIMIT_PER_CLINIC || 300),
  /** Overrides the per-doctor monthly AI spend cap in USD (default by country in lib/pricing.ts). */
  aiUsdCapPerDoctor: process.env.AI_USD_CAP_PER_DOCTOR ? Number(process.env.AI_USD_CAP_PER_DOCTOR) : undefined,
  /** Model prices in USD per million tokens, used to track spend (defaults: Claude Haiku 5.5). */
  aiPriceInPerMTok: Number(process.env.AI_PRICE_IN_PER_MTOK || 0.1),
  aiPriceOutPerMTok: Number(process.env.AI_PRICE_OUT_PER_MTOK || 0.5),
  superAdminEmails: (process.env.SUPER_ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean),
};

export const googleEnabled = Boolean(env.googleClientId && env.googleClientSecret);

export const aiConfigured = Boolean(env.anthropicApiKey);

export function isSuperAdmin(email: string | null | undefined) {
  return !!email && env.superAdminEmails.includes(email.toLowerCase());
}
