/**
 * Pure helpers for partner signatures and keys (no database, so they are unit tested).
 * Both KeChat and KeClinic sign webhooks as: sha256=<hex HMAC-SHA256(secret, timestamp + "." + raw body)>.
 */
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const hmacHex = (secret: string, data: string) => createHmac("sha256", secret).update(data).digest("hex");
export const sha256Hex = (s: string) => createHash("sha256").update(s).digest("hex");
export const randomToken = (bytes = 32) => randomBytes(bytes).toString("base64url");

/** Signature header value for a body sent at `timestamp` (unix seconds). */
export function signBody(secret: string, timestamp: number | string, body: string) {
  return `sha256=${hmacHex(secret, `${timestamp}.${body}`)}`;
}

/**
 * Checks a partner webhook: signature matches and the timestamp is within 5 minutes.
 * `now` is unix seconds, for tests.
 */
export function verifySignature(opts: { secret: string; timestamp: string | null; signature: string | null; body: string; now?: number; toleranceSec?: number }): boolean {
  const { secret, timestamp, signature, body } = opts;
  if (!timestamp || !signature || !/^\d{9,11}$/.test(timestamp)) return false;
  const now = opts.now ?? Math.floor(Date.now() / 1000);
  if (Math.abs(now - Number(timestamp)) > (opts.toleranceSec ?? 300)) return false;
  const want = Buffer.from(signBody(secret, timestamp, body));
  const got = Buffer.from(signature.trim());
  return want.length === got.length && timingSafeEqual(want, got);
}

/** PKCE S256 verifier and challenge. */
export function pkcePair() {
  const verifier = randomBytes(48).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge };
}

/** E.164-ish phone: digits with a leading +. Egyptian 01xxxxxxxxx and Saudi 05xxxxxxxx become +20 / +966. */
export function e164(phone: string, country: "EG" | "SA" = "EG"): string {
  let p = phone.replace(/[^\d+]/g, "");
  if (p.startsWith("00")) p = "+" + p.slice(2);
  if (p.startsWith("+")) return p;
  if (country === "EG" && /^01\d{9}$/.test(p)) return "+2" + p;
  if (country === "SA" && /^05\d{8}$/.test(p)) return "+966" + p.slice(1);
  if (/^(20|966)\d{8,10}$/.test(p)) return "+" + p;
  return p;
}

/** SHA-256 of a normalised phone (E.164 digits with +) or a lower-cased email, as ad platforms expect. */
export const hashPhone = (phone: string, country: "EG" | "SA" = "EG") => sha256Hex(e164(phone, country));
export const hashEmail = (email: string) => sha256Hex(email.trim().toLowerCase());
