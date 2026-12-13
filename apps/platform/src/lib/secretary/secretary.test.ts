import { test } from "node:test";
import assert from "node:assert/strict";
import { followupDue, followupTemplatesFor, renderFollowup, FOLLOWUP_TEMPLATES } from "./followups";
import { calendarLines, stablePrompt, volatilePrompt } from "./prompt";
import { SECRETARY_COST_PER_CONVERSATION_USD, SECRETARY_PRICES, USD_RATE, secretaryBill } from "../pricing-secretary";

test("the secretary keeps a 90% margin over its AI cost, included and extra conversations", () => {
  for (const c of ["EG", "SA"] as const) {
    const p = SECRETARY_PRICES[c];
    const costLocal = SECRETARY_COST_PER_CONVERSATION_USD * USD_RATE[c];
    assert.ok((p.included * costLocal) / p.monthly <= 0.1 + 1e-9, `${c} included`);
    assert.ok(costLocal / p.extra <= 0.1 + 1e-9, `${c} extra`);
  }
});

test("bill: base covers the included conversations, then extra per conversation", () => {
  assert.deepEqual(secretaryBill("EG", 40), { base: 199, included: 90, extraConversations: 0, extraCost: 0, total: 199 });
  assert.equal(secretaryBill("EG", 130).total, 199 + 80);
  assert.equal(secretaryBill("SA", 310).extraCost, 1.5);
});

test("follow-up templates: by specialty, generic when none match, every key unique", () => {
  assert.deepEqual(followupTemplatesFor(["dental"]).map((t) => t.key), ["dental.d1", "dental.d7"]);
  assert.deepEqual(followupTemplatesFor(["unknown"]).map((t) => t.key), ["any.d1"]);
  assert.equal(new Set(FOLLOWUP_TEMPLATES.map((t) => t.key)).size, FOLLOWUP_TEMPLATES.length);
});

test("follow-up text uses the first name and fills the variables", () => {
  assert.equal(renderFollowup("أهلاً {name} من {clinic} بعد {service}", { name: "Mona Ali", clinic: "Smile", service: "تنظيف" }), "أهلاً Mona من Smile بعد تنظيف");
  assert.deepEqual(followupDue("2026-12-30", 3), { date: "2027-01-02", time: "11:00" });
});

test("prompt lists services with ids and hides empty prices, and maps weekdays to dates", () => {
  const p = stablePrompt({ clinicName: "Smile", country: "EG", city: "Cairo", clinicPhone: null, currency: "EGP", services: [{ id: "svc_1", name: "كشف", specialty: "dental", minutes: 20, price: 0 }], doctors: [], notes: "Parking behind the building", canBook: true, canPay: false });
  assert.match(p, /svc_1 \| كشف \| dental \| 20 \| ask the clinic/);
  assert.match(p, /Egyptian Arabic/);
  assert.match(p, /123/);
  assert.match(p, /Parking behind/);
  assert.doesNotMatch(p, /payment link/);
  const lines = calendarLines(new Date("2026-12-13T22:30:00Z"), "Africa/Cairo");
  assert.equal(lines[1], "Today = Monday 2026-12-14");
  assert.equal(lines[2], "Tomorrow = Tuesday 2026-12-15");
  const v = volatilePrompt({ now: new Date(), timeZone: "Asia/Riyadh", patientName: null, knownPatient: false, followup: { sentAt: "2026-12-12", message: "How are you?", service: "Botox" }, testMode: true });
  assert.match(v, /flag_followup/);
  assert.match(v, /TEST MODE/);
});
