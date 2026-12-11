#!/usr/bin/env node
/**
 * Sandbox for the integrations, so the whole flow can be tested before KeChat and
 * KePixel give us real credentials. Starts three tiny servers:
 *   :4010  KeChat   (OAuth + PKCE, /api/v1/*, and the webhook URL it hands us at /hooks)
 *   :4011  KePixel  (OAuth + PKCE, signed /events, /connection, /reports)
 *   :4012  A clinic's own webhook endpoint (for "Webhooks & API"), checks signatures
 * Run:   node apps/platform/scripts/mock-partners.mjs
 * Then start the app with the env in docs/integrations/sandbox.md. Every request is logged to stdout.
 */
import http from "node:http";
import { createHmac, timingSafeEqual } from "node:crypto";

const KECHAT_OUT = process.env.MOCK_KECHAT_WEBHOOK_SECRET || "kc_outbound_secret";
const KEPIXEL_SIGN = process.env.MOCK_KEPIXEL_SIGNING_SECRET || "kp_sign";
const CLINIC_SECRET = process.env.MOCK_CLINIC_WEBHOOK_SECRET || "";
const sig = (s, ts, b) => "sha256=" + createHmac("sha256", s).update(`${ts}.${b}`).digest("hex");
const same = (a = "", b = "") => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const log = (svc, line) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${svc.padEnd(7)} ${line}`);

function serve(port, name, handler) {
  http
    .createServer((req, res) => {
      let body = "";
      req.on("data", (c) => (body += c));
      req.on("end", () => {
        const url = new URL(req.url, `http://localhost:${port}`);
        const send = (code, obj, headers = {}) => {
          log(name, `${req.method} ${url.pathname} -> ${code}`);
          res.writeHead(code, { "Content-Type": "application/json", ...headers });
          res.end(JSON.stringify(obj));
        };
        const redirect = (to) => {
          log(name, `${req.method} ${url.pathname} -> 302`);
          res.writeHead(302, { Location: to });
          res.end();
        };
        try {
          handler({ req, url, body, send, redirect });
        } catch (e) {
          send(500, { error: "mock_error", message: String(e) });
        }
      });
    })
    .listen(port, () => log(name, `listening on http://localhost:${port}`));
}

/* ------------------------------------------------------------------ KeChat */
serve(4010, "kechat", ({ req, url, body, send, redirect }) => {
  const p = url.pathname;
  if (p === "/oauth/authorize") {
    const ok = url.searchParams.get("code_challenge_method") === "S256" && url.searchParams.get("code_challenge");
    return redirect(`${url.searchParams.get("redirect_uri")}?code=${ok ? "kc_code" : "bad"}&state=${url.searchParams.get("state")}`);
  }
  if (p === "/oauth/token") {
    const f = new URLSearchParams(body);
    if (f.get("grant_type") === "authorization_code" && f.get("code") === "kc_code" && f.get("code_verifier"))
      return send(200, { access_token: "kca_test", token_type: "Bearer", expires_in: 3600, refresh_token: "kcr_test", scope: "messages:send", workspace_id: "ws_kc_1", workspace: { name: "Sandbox clinic WhatsApp", domain: "sandbox.kechat.online" }, phone_numbers: [], setup_url: "http://localhost:4010/setup", keclinic: { webhook_url: "http://localhost:4010/hooks", webhook_secret: KECHAT_OUT } });
    if (f.get("grant_type") === "refresh_token") return send(200, { access_token: "kca_test2", refresh_token: "kcr_test2", expires_in: 3600, workspace_id: "ws_kc_1" });
    return send(400, { error: "invalid_grant" });
  }
  if (p === "/oauth/revoke") return send(200, {});
  if (p === "/hooks") {
    const ok = same(req.headers["x-keclinic-signature"], sig(KECHAT_OUT, req.headers["x-keclinic-timestamp"], body));
    log("kechat", `  webhook ${req.headers["x-keclinic-event"]} signature ${ok ? "OK" : "BAD"}`);
    return send(ok ? 200 : 401, { ok });
  }
  if (!/^Bearer kca_test/.test(req.headers.authorization ?? "")) return send(401, { error: "invalid_token" });
  if (p === "/api/v1/webhook") return send(200, { url: JSON.parse(body).url, secret: "kc_inbound_secret" });
  if (p === "/api/v1/integrations/keclinic") return send(200, { ok: true });
  if (p === "/api/v1/me") return send(200, { workspace: { name: "Sandbox clinic WhatsApp" }, phone_numbers: [{ id: "pn_1", phone: "+201001112223", kind: "qr", status: "connected" }] });
  if (p === "/api/v1/setup-link") return send(200, { url: "https://app.kechat.online/setup/sandbox" });
  if (p === "/api/v1/messages") {
    const m = JSON.parse(body);
    log("kechat", `  WhatsApp to ${m.to}: ${String(m.text).slice(0, 80)}`);
    return send(202, { id: "kcm_" + Date.now(), status: "sent", reference: m.reference });
  }
  send(404, { error: "not_found" });
});

/* ----------------------------------------------------------------- KePixel */
serve(4011, "kepixel", ({ req, url, body, send, redirect }) => {
  const p = url.pathname;
  if (p === "/integrations/partners/authorize") return redirect(`${url.searchParams.get("redirect_uri")}?code=kp_code&state=${url.searchParams.get("state")}`);
  if (p === "/api/v1/partners/keclinic/oauth/token") return new URLSearchParams(body).get("code_verifier") ? send(200, { access_token: "kpk_test", token_type: "Bearer", workspace: { id: "ws_kp_1", name: "Sandbox KePixel" } }) : send(400, { error: "pkce_required" });
  if (req.headers.authorization !== "Bearer kpk_test") return send(401, { error: "invalid_api_key" });
  if (!same(req.headers["x-kepixel-signature"], sig(KEPIXEL_SIGN, req.headers["x-kepixel-timestamp"], body))) return send(401, { error: "invalid_signature" });
  if (p === "/api/v1/partners/keclinic/events") {
    const ev = JSON.parse(body).events;
    log("kepixel", `  events: ${ev.map((e) => e.event_name).join(", ")}`);
    return send(200, { accepted: ev.length, duplicates: 0, rejected: [], workspace_active: true });
  }
  if (p === "/api/v1/partners/keclinic/connection") return send(200, {});
  if (p.startsWith("/api/v1/partners/keclinic/reports/campaigns")) return send(200, [{ platform: "meta", campaign_id: "c1", campaign_name: "Sandbox campaign", date: url.searchParams.get("from") || new Date().toISOString().slice(0, 10), spend: 420.5, currency: "EGP", clicks: 300, impressions: 12000 }]);
  send(404, { error: "not_found" });
});

/* ------------------------------------------------- a clinic's own endpoint */
serve(4012, "clinic", ({ req, url, body, send }) => {
  const ok = CLINIC_SECRET ? same(req.headers["x-keclinic-signature"], sig(CLINIC_SECRET, req.headers["x-keclinic-timestamp"], body)) : null;
  log("clinic", `  ${url.pathname} ${req.headers["x-keclinic-event"]} signature ${ok === null ? "(set MOCK_CLINIC_WEBHOOK_SECRET to check)" : ok ? "OK" : "BAD"}`);
  if (url.pathname === "/fail") return send(500, { error: "down" });
  send(ok === false ? 401 : 200, { ok: ok !== false });
});
