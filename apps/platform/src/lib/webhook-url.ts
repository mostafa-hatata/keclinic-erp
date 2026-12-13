/**
 * Pure checks for clinic webhook endpoints (no database, unit tested).
 * A clinic admin types a URL and our server POSTs to it, so we only allow public
 * https addresses: never localhost, private networks, link-local or metadata IPs.
 */
import { isIP } from "node:net";

export const WEBHOOK_EVENTS = ["appointment.created", "appointment.updated", "appointment.cancelled", "appointment.completed", "appointment.no_show", "invoice.paid", "payment.paid", "lead.created"] as const;
export type WebhookEvent = (typeof WEBHOOK_EVENTS)[number];

/** True for addresses a webhook must never reach. */
export function isPrivateIp(ip: string): boolean {
  const v = isIP(ip);
  if (v === 4) {
    const [a, b] = ip.split(".").map(Number) as [number, number];
    return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 198 && (b === 18 || b === 19)) || a >= 224;
  }
  if (v === 6) {
    const x = ip.toLowerCase();
    if (x === "::" || x === "::1") return true;
    const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(x);
    if (mapped) return isPrivateIp(mapped[1]!);
    return /^(fc|fd|fe8|fe9|fea|feb|ff)/.test(x);
  }
  return true;
}

/** Parses a webhook URL typed by a clinic. Returns the normalised URL or an error code. */
export function checkWebhookUrl(raw: string, opts: { allowHttp?: boolean } = {}): { ok: true; url: string } | { ok: false; error: "invalid_url" | "https_only" | "private_url" } {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return { ok: false, error: "invalid_url" };
  }
  if (u.protocol !== "https:" && !(opts.allowHttp && u.protocol === "http:")) return { ok: false, error: "https_only" };
  if (u.username || u.password || raw.length > 500) return { ok: false, error: "invalid_url" };
  const host = u.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (!opts.allowHttp && (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".internal") || host.endsWith(".local") || !host.includes(".") || (isIP(host) && isPrivateIp(host)))) {
    return { ok: false, error: "private_url" };
  }
  u.hash = "";
  return { ok: true, url: u.toString() };
}

/** Whether a webhook endpoint subscribed to this event type (empty list = all). */
export const wantsEvent = (events: readonly string[] | undefined, type: string) => !events?.length || events.includes(type);
