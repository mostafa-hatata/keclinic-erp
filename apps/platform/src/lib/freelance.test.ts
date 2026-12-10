import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { roleHas, waLink, waNumber } from "./freelance";

describe("freelance helpers", () => {
  it("turns local numbers into WhatsApp numbers", () => {
    assert.equal(waNumber("010 1234 5678"), "201012345678");
    assert.equal(waNumber("0551234567"), "966551234567");
    assert.equal(waNumber("+20 101 234 5678"), "201012345678");
    assert.equal(waNumber("00966551234567"), "966551234567");
    assert.equal(waNumber("123"), null);
    assert.equal(waNumber(null), null);
  });
  it("builds a wa.me link with text", () => {
    assert.equal(waLink("01012345678", "hi there"), "https://wa.me/201012345678?text=hi%20there");
  });
  it("reads comma separated roles", () => {
    assert.ok(roleHas("owner, doctor", "doctor"));
    assert.ok(!roleHas("owner", "doctor"));
  });
});
