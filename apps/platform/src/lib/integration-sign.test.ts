import assert from "node:assert/strict";
import { test } from "node:test";
import { e164, hashPhone, pkcePair, signBody, verifySignature } from "./integration-sign";
import { createHash } from "node:crypto";

test("signature: our own signature verifies, within 5 minutes only", () => {
  const body = JSON.stringify({ a: 1 });
  const now = 1_800_000_000;
  const sig = signBody("s3cret", now, body);
  assert.match(sig, /^sha256=[0-9a-f]{64}$/);
  assert.ok(verifySignature({ secret: "s3cret", timestamp: String(now), signature: sig, body, now: now + 60 }));
  assert.ok(!verifySignature({ secret: "s3cret", timestamp: String(now), signature: sig, body, now: now + 301 }));
  assert.ok(!verifySignature({ secret: "other", timestamp: String(now), signature: sig, body, now }));
  assert.ok(!verifySignature({ secret: "s3cret", timestamp: String(now), signature: sig, body: body + " ", now }));
  assert.ok(!verifySignature({ secret: "s3cret", timestamp: null, signature: sig, body, now }));
});

test("phones become E.164 for Egypt and Saudi", () => {
  assert.equal(e164("01001234567", "EG"), "+201001234567");
  assert.equal(e164("0020 100 123 4567", "EG"), "+201001234567");
  assert.equal(e164("0501234567", "SA"), "+966501234567");
  assert.equal(e164("+966501234567", "EG"), "+966501234567");
  assert.equal(hashPhone("01001234567", "EG"), createHash("sha256").update("+201001234567").digest("hex"));
});

test("PKCE challenge is the S256 of the verifier", () => {
  const { verifier, challenge } = pkcePair();
  assert.ok(verifier.length >= 43);
  assert.equal(challenge, createHash("sha256").update(verifier).digest("base64url"));
});
