import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { db, DomainError, schema } from "@keclinic/db";
import { randomToken, sha256Hex } from "./crypto";

/**
 * Public API plumbing (/api/v1): Bearer keys for partners, JSON errors in the same
 * shape KeChat uses ({ error, message }), and a small per-key rate limit.
 */
export type ApiContext = {
  orgId: string;
  keyId: string;
  connectionId: string | null;
  clinicName: string;
  timezone: string;
  currency: string;
  country: "EG" | "SA";
  /** Doctors the clinic chose for this connection; empty = all bookable doctors */
  doctorIds: string[];
};

export const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers } });

export const apiError = (error: string, message: string, status: number, headers: Record<string, string> = {}) => json({ error, message }, status, headers);

/** Creates a key for a partner; the plain key is returned once and only its hash is stored. */
export async function createApiKey(input: { orgId: string; connectionId: string | null; name: string }) {
  const plain = `kck_${randomToken(32)}`;
  const id = `key_${randomToken(12)}`;
  await db.insert(schema.integrationApiKey).values({ id, organizationId: input.orgId, connectionId: input.connectionId, name: input.name, prefix: plain.slice(0, 10), hash: sha256Hex(plain) });
  return { id, key: plain };
}

const WINDOW = 60_000;
const LIMIT = 120;
const hits = new Map<string, { start: number; n: number }>();
function limited(keyId: string): number | null {
  const now = Date.now();
  const h = hits.get(keyId);
  if (!h || now - h.start > WINDOW) {
    hits.set(keyId, { start: now, n: 1 });
    if (hits.size > 5000) for (const [k, v] of hits) if (now - v.start > WINDOW) hits.delete(k);
    return null;
  }
  h.n += 1;
  return h.n > LIMIT ? Math.ceil((h.start + WINDOW - now) / 1000) : null;
}

async function authenticate(req: Request): Promise<ApiContext | Response> {
  const m = /^Bearer\s+(kck_[A-Za-z0-9_-]{20,80})$/.exec(req.headers.get("authorization") ?? "");
  if (!m) return apiError("invalid_token", "Send Authorization: Bearer <KeClinic API key>.", 401);
  const [row] = await db
    .select({ key: schema.integrationApiKey, settings: schema.clinicSettings, org: schema.organization, conn: schema.integrationConnection })
    .from(schema.integrationApiKey)
    .innerJoin(schema.clinicSettings, eq(schema.clinicSettings.organizationId, schema.integrationApiKey.organizationId))
    .innerJoin(schema.organization, eq(schema.organization.id, schema.integrationApiKey.organizationId))
    .leftJoin(schema.integrationConnection, eq(schema.integrationConnection.id, schema.integrationApiKey.connectionId))
    .where(and(eq(schema.integrationApiKey.hash, sha256Hex(m[1]!)), isNull(schema.integrationApiKey.revokedAt)))
    .limit(1);
  if (!row) return apiError("invalid_token", "Unknown or revoked API key.", 401);
  if (row.settings.plan === "suspended") return apiError("clinic_suspended", "This clinic's account is suspended.", 403);
  if (row.conn && row.conn.status === "disconnected") return apiError("invalid_token", "This connection was disconnected.", 401);
  const retry = limited(row.key.id);
  if (retry) return apiError("rate_limited", "Too many requests: 120 per minute per key.", 429, { "Retry-After": String(retry) });
  if (!row.key.lastUsedAt || Date.now() - row.key.lastUsedAt.getTime() > 5 * 60_000) {
    await db.update(schema.integrationApiKey).set({ lastUsedAt: new Date() }).where(eq(schema.integrationApiKey.id, row.key.id));
  }
  const s = (row.conn?.settings ?? {}) as { doctorIds?: string[] };
  return {
    orgId: row.key.organizationId,
    keyId: row.key.id,
    connectionId: row.key.connectionId,
    clinicName: row.org.name,
    timezone: row.settings.timezone,
    currency: row.settings.currency,
    country: row.settings.country,
    doctorIds: Array.isArray(s.doctorIds) ? s.doctorIds : [],
  };
}

const domainStatus: Record<string, number> = { not_found: 404, already_paid: 409, expired: 409, provider_off: 409, too_large: 413, slot_taken: 409, already_completed: 409, too_late: 409, invalid_phone: 400, reason_required: 400 };

/** Wraps a route handler: authenticates, runs, and turns thrown errors into JSON. */
export function withApi<P = Record<string, string>>(fn: (req: Request, ctx: ApiContext, params: P) => Promise<Response>) {
  return async (req: Request, route: { params: Promise<P> }) => {
    try {
      const ctx = await authenticate(req);
      if (ctx instanceof Response) return ctx;
      return await fn(req, ctx, await route.params);
    } catch (e) {
      if (e instanceof ApiError) return apiError(e.code, e.message, e.status);
      if (e instanceof DomainError) return apiError(e.code, e.message, domainStatus[e.code] ?? 400);
      console.error("[api/v1]", e);
      return apiError("server_error", "Something went wrong on our side. Retry later.", 500);
    }
  };
}

export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

/** Reads a JSON body, or throws a 400. */
export async function body<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    const b = await req.json();
    if (!b || typeof b !== "object" || Array.isArray(b)) throw new Error();
    return b as T;
  } catch {
    throw new ApiError("invalid_body", "Send a JSON object.", 400);
  }
}
