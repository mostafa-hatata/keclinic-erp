import "server-only";
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { env } from "@/lib/env";

/**
 * Secrets at rest: AES-256-GCM with a key from INTEGRATIONS_KEY (32+ chars), or derived
 * from the auth secret when that is not set. Output: v1.<iv>.<tag>.<data> in base64url.
 */
function key(): Buffer {
  const material = process.env.INTEGRATIONS_KEY || env.authSecret;
  return Buffer.from(hkdfSync("sha256", material, "keclinic", "integrations-v1", 32));
}

export function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return ["v1", iv.toString("base64url"), c.getAuthTag().toString("base64url"), data.toString("base64url")].join(".");
}

export function decrypt(box: string | null | undefined): string | null {
  if (!box) return null;
  const [v, iv, tag, data] = box.split(".");
  if (v !== "v1" || !iv || !tag || !data) return null;
  try {
    const d = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64url"));
    d.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([d.update(Buffer.from(data, "base64url")), d.final()]).toString("utf8");
  } catch {
    return null;
  }
}

export { hmacHex, pkcePair, randomToken, sha256Hex, signBody, verifySignature } from "@/lib/integration-sign";

