import "server-only";
import { env } from "@/lib/env";

/**
 * Partner app settings. An integration is "live" only when its OAuth client id and
 * secret are set, so production keeps showing "in progress" until the partner gives
 * us credentials. Base URLs can point at a partner's sandbox.
 */
const trim = (u: string) => u.replace(/\/+$/, "");

export const kechat = {
  base: trim(process.env.KECHAT_BASE_URL || "https://app.kechat.online"),
  clientId: process.env.KECHAT_CLIENT_ID || "",
  clientSecret: process.env.KECHAT_CLIENT_SECRET || "",
  scope: "messages:send contacts:write templates:manage webhooks:manage",
  get live() {
    return Boolean(this.clientId && this.clientSecret);
  },
  redirectUri: () => `${trim(env.appUrl)}/integrations/kechat/callback`,
};

export const kepixel = {
  base: trim(process.env.KEPIXEL_BASE_URL || "https://app.kepixel.online"),
  authorizePath: process.env.KEPIXEL_AUTHORIZE_PATH || "/integrations/partners/authorize",
  tokenPath: process.env.KEPIXEL_TOKEN_PATH || "/api/v1/partners/keclinic/oauth/token",
  connectionPath: "/api/v1/partners/keclinic/connection",
  eventsPath: process.env.KEPIXEL_EVENTS_PATH || "/api/v1/partners/keclinic/events",
  reportsPath: process.env.KEPIXEL_REPORTS_PATH || "/api/v1/partners/keclinic/reports/campaigns",
  clientId: process.env.KEPIXEL_CLIENT_ID || "",
  clientSecret: process.env.KEPIXEL_CLIENT_SECRET || "",
  /** One app-wide secret KePixel gives us to sign every call (never the clinic key). */
  signingSecret: process.env.KEPIXEL_SIGNING_SECRET || "",
  /** KePixel starts with Egypt; Saudi waits for its in-Kingdom storage. */
  markets: ["EG"] as const,
  get live() {
    return Boolean(this.clientId && this.clientSecret && this.signingSecret);
  },
  redirectUri: () => `${trim(env.appUrl)}/integrations/kepixel/callback`,
};

/** Base URL partners call (our public API). */
export const apiBase = () => `${trim(env.appUrl)}/api/v1`;

/** Background worker runs inside the app unless INTEGRATIONS_WORKER=off. */
export const workerEnabled = () => process.env.INTEGRATIONS_WORKER !== "off";
