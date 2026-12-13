import { test } from "node:test";
import assert from "node:assert/strict";
import { caseConsent, isPublic } from "./status";

test("withdrawal wins over a signed form", () => {
  assert.equal(caseConsent("signed", new Date()), "withdrawn");
  assert.equal(caseConsent("signed", null), "signed");
  assert.equal(caseConsent(null, null), "none");
  assert.equal(caseConsent("void", null), "void");
});

test("public only when published with a signed consent", () => {
  assert.equal(isPublic({ published: true, consent: "signed" }), true);
  assert.equal(isPublic({ published: true, consent: "withdrawn" }), false);
  assert.equal(isPublic({ published: false, consent: "signed" }), false);
  assert.equal(isPublic({ published: true, consent: "pending" }), false);
  assert.equal(isPublic({ published: true, consent: "void" }), false);
});
