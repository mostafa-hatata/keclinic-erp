import "server-only";
import { cookies } from "next/headers";
import { decrypt, encrypt, pkcePair, randomToken } from "./crypto";
import type { Provider } from "./connections";

/**
 * OAuth authorization-code flow with PKCE (S256). The state and verifier travel in an
 * encrypted, http-only cookie that lives 10 minutes, so no table is needed.
 */
type Pending = { state: string; verifier: string; orgId: string; userId: string; exp: number };

const cookieName = (p: Provider) => `kc_oauth_${p}`;

export async function beginOAuth(p: Provider, input: { authorizeUrl: string; clientId: string; redirectUri: string; scope?: string; orgId: string; userId: string }) {
  const { verifier, challenge } = pkcePair();
  const state = randomToken(24);
  const pending: Pending = { state, verifier, orgId: input.orgId, userId: input.userId, exp: Date.now() + 10 * 60_000 };
  (await cookies()).set(cookieName(p), encrypt(JSON.stringify(pending)), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: `/integrations/${p}`, maxAge: 600 });
  const url = new URL(input.authorizeUrl);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", input.clientId);
  url.searchParams.set("redirect_uri", input.redirectUri);
  url.searchParams.set("state", state);
  if (input.scope) url.searchParams.set("scope", input.scope);
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "S256");
  return url.toString();
}

/** Checks the returned state against the cookie and clears it. Returns the pending login or null. */
export async function finishOAuth(p: Provider, state: string | null): Promise<Pending | null> {
  const jar = await cookies();
  const raw = decrypt(jar.get(cookieName(p))?.value);
  jar.delete({ name: cookieName(p), path: `/integrations/${p}` });
  if (!raw || !state) return null;
  try {
    const pending = JSON.parse(raw) as Pending;
    return pending.state === state && pending.exp > Date.now() ? pending : null;
  } catch {
    return null;
  }
}

/** POSTs a form to a token endpoint and returns the JSON, or throws with the partner's error code. */
export async function tokenRequest(url: string, form: Record<string, string>) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams(form),
    signal: AbortSignal.timeout(15_000),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new PartnerError(String(data.error ?? `http_${res.status}`), String(data.error_description ?? data.message ?? ""), res.status);
  return data;
}

export class PartnerError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 0,
    public retryAfter?: number,
  ) {
    super(message || code);
  }
}
