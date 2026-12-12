import { test } from "node:test";
import assert from "node:assert/strict";
import { intlTag, pick, toLocale, withFallback } from "./locale";
import { plural } from "./i18n/ru/plural";

test("withFallback keeps English for keys that have no translation", () => {
  const en = { a: "A", nested: { b: "B", c: "C" }, list: ["x", "y"], fn: (n: number) => `${n} items` };
  const out = withFallback(en, { nested: { b: "Б" }, list: ["икс"] });
  assert.equal(out.a, "A");
  assert.equal(out.nested.b, "Б");
  assert.equal(out.nested.c, "C");
  assert.deepEqual(out.list, ["икс"]);
  assert.equal(out.fn(2), "2 items");
});

test("toLocale accepts the four languages and falls back to Arabic", () => {
  assert.equal(toLocale("ru"), "ru");
  assert.equal(toLocale("de"), "de");
  assert.equal(toLocale("fr"), "ar");
  assert.equal(toLocale(undefined, "en"), "en");
});

test("pick and intlTag", () => {
  assert.equal(pick("de", { ar: "ا", en: "e" }), "e");
  assert.equal(pick("ru", { ar: "ا", en: "e", ru: "р" }), "р");
  assert.equal(intlTag("ru"), "ru-RU");
  assert.equal(intlTag("de"), "de-DE");
  assert.equal(intlTag("ar"), "ar-EG");
});

test("Russian plural forms", () => {
  const f = (n: number) => plural(n, "день", "дня", "дней");
  assert.deepEqual([1, 2, 5, 11, 12, 21, 22, 25, 111].map(f), ["день", "дня", "дней", "дней", "дней", "день", "дня", "дней", "дней"]);
});
