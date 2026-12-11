import assert from "node:assert/strict";
import { test } from "node:test";
import { checkWebhookUrl, isPrivateIp, wantsEvent } from "./webhook-url";

test("private and special addresses are blocked", () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:10.0.0.1", "not-an-ip"]) assert.equal(isPrivateIp(ip), true, ip);
  for (const ip of ["8.8.8.8", "172.32.0.1", "41.33.1.1", "2a00:1450:4001::1"]) assert.equal(isPrivateIp(ip), false, ip);
});

test("webhook urls must be public https", () => {
  assert.deepEqual(checkWebhookUrl("https://hooks.example.com/kc#x"), { ok: true, url: "https://hooks.example.com/kc" });
  assert.equal(checkWebhookUrl("http://hooks.example.com").ok, false);
  assert.deepEqual(checkWebhookUrl("http://x.com", {}), { ok: false, error: "https_only" });
  assert.deepEqual(checkWebhookUrl("https://localhost/x"), { ok: false, error: "private_url" });
  assert.deepEqual(checkWebhookUrl("https://10.0.0.5/x"), { ok: false, error: "private_url" });
  assert.deepEqual(checkWebhookUrl("https://[::1]/x"), { ok: false, error: "private_url" });
  assert.deepEqual(checkWebhookUrl("https://db/x"), { ok: false, error: "private_url" });
  assert.deepEqual(checkWebhookUrl("https://user:pw@example.com"), { ok: false, error: "invalid_url" });
  assert.deepEqual(checkWebhookUrl("nope"), { ok: false, error: "invalid_url" });
  assert.equal(checkWebhookUrl("http://localhost:4010/h", { allowHttp: true }).ok, true);
});

test("event filter: empty means all", () => {
  assert.equal(wantsEvent([], "invoice.paid"), true);
  assert.equal(wantsEvent(undefined, "invoice.paid"), true);
  assert.equal(wantsEvent(["appointment.created"], "invoice.paid"), false);
});
