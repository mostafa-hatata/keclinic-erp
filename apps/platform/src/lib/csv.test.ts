import { test } from "node:test";
import assert from "node:assert/strict";
import { toCsv } from "./csv";

test("CSV starts with a BOM so Excel reads Arabic", () => {
  assert.ok(toCsv(["الاسم"], [["منى"]]).startsWith("﻿"));
});

test("CSV quotes commas, quotes and new lines", () => {
  const out = toCsv(["a"], [['x, "y"\nz']]);
  assert.equal(out.split("\r\n")[1], '"x, ""y""\nz"');
});

test("CSV blocks formula injection but keeps negative numbers", () => {
  const out = toCsv(["a", "b", "c"], [["=HYPERLINK(1)", "-12.5", "@cmd"]]);
  assert.equal(out.split("\r\n")[1], "'=HYPERLINK(1),-12.5,'@cmd");
});

test("CSV writes empty for null and ISO for dates", () => {
  const out = toCsv(["a", "b"], [[null, new Date("2026-01-02T03:04:05Z")]]);
  assert.equal(out.split("\r\n")[1], ",2026-01-02T03:04:05.000Z");
});
