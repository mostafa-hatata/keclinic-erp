import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { organization } from "better-auth/plugins/organization";
import { db, schema } from "@keclinic/db";
import { env, googleEnabled } from "./env";
import { ac, roles } from "./permissions";

export const auth = betterAuth({
  appName: "KeClinic",
  baseURL: env.appUrl,
  secret: env.authSecret,
  trustedOrigins: [env.appUrl, env.adminUrl],
  database: drizzleAdapter(db, { provider: "pg", schema: { ...schema }, transaction: true }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    maxPasswordLength: 128,
    autoSignIn: true,
  },
  socialProviders: googleEnabled
    ? {
        google: {
          clientId: env.googleClientId!,
          clientSecret: env.googleClientSecret!,
          prompt: "select_account",
        },
      }
    : {},
  account: {
    // Google links to an existing account only when that account's email is verified,
    // so nobody can pre-register someone else's email and wait for them to use Google.
    accountLinking: { enabled: true },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 14,
    updateAge: 60 * 60 * 24,
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 120,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 3 },
    },
  },
  advanced: {
    useSecureCookies: env.isProd,
    crossSubDomainCookies: env.cookieDomain ? { enabled: true, domain: env.cookieDomain } : undefined,
    ipAddress: { ipAddressHeaders: ["cf-connecting-ip", "x-forwarded-for"] },
  },
  plugins: [
    organization({
      ac,
      roles,
      // Clinics are only created through the onboarding wizard (one transaction with templates).
      allowUserToCreateOrganization: false,
      creatorRole: "owner",
      membershipLimit: 50,
    }),
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
