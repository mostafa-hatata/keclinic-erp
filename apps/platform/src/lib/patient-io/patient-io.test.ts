import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePhone, phoneKey } from "./phone";
import { parseCsv, toCsv, decodeText, safeCell } from "./csv";
import { readXlsx, writeXlsx } from "./xlsx";
import { checkRows, findHeader, parseBirthDate, parseGender, parseSource, parseTags } from "./rows";

test("Egyptian numbers in every common shape share one key", () => {
  const forms = ["01012345678", "+20 101 234 5678", "00201012345678", "201012345678", "1012345678", "٠١٠١٢٣٤٥٦٧٨", "010-1234-5678", "1012345678.0", "+20 0101 234 5678"];
  for (const f of forms) assert.deepEqual(parsePhone(f, "EG"), { key: "201012345678", stored: "01012345678" }, f);
});

test("Saudi numbers, and each country's numbers seen from the other clinic", () => {
  assert.deepEqual(parsePhone("0512345678", "SA"), { key: "966512345678", stored: "0512345678" });
  assert.deepEqual(parsePhone("512345678", "SA"), { key: "966512345678", stored: "0512345678" });
  assert.deepEqual(parsePhone("+966 51 234 5678", "SA"), { key: "966512345678", stored: "0512345678" });
  assert.deepEqual(parsePhone("0512345678", "EG"), { key: "966512345678", stored: "+966512345678" });
  assert.deepEqual(parsePhone("01012345678", "SA"), { key: "201012345678", stored: "+201012345678" });
  assert.deepEqual(parsePhone("+971501234567", "EG"), { key: "971501234567", stored: "+971501234567" });
  assert.deepEqual(parsePhone("0223456789", "EG"), { key: "20223456789", stored: "0223456789" });
});

test("bad phones are refused", () => {
  for (const f of ["", "abc", "1.01234E+10", "12345", "0123"]) assert.equal(parsePhone(f, "EG"), null, f);
  assert.equal(phoneKey("010 1234 5678", "EG"), "201012345678");
});

test("dates: ISO, day first, Excel numbers; nonsense and the future refused", () => {
  assert.equal(parseBirthDate("1990-03-25"), "1990-03-25");
  assert.equal(parseBirthDate("25/03/1990"), "1990-03-25");
  assert.equal(parseBirthDate("03/25/1990"), "1990-03-25");
  assert.equal(parseBirthDate("٢٥/٠٣/١٩٩٠"), "1990-03-25");
  assert.equal(parseBirthDate("32874"), "1990-01-01");
  assert.equal(parseBirthDate("1990-03-25 00:00:00"), "1990-03-25");
  assert.equal(parseBirthDate(""), undefined);
  assert.equal(parseBirthDate("31/02/1990"), null);
  assert.equal(parseBirthDate("2999-01-01"), null);
  assert.equal(parseBirthDate("soon"), null);
});

test("gender, source and tags in Arabic and English", () => {
  assert.equal(parseGender("أنثى"), "female");
  assert.equal(parseGender("ذكر"), "male");
  assert.equal(parseGender("F"), "female");
  assert.equal(parseGender(""), undefined);
  assert.equal(parseGender("؟"), null);
  assert.equal(parseSource("انستجرام"), "instagram");
  assert.equal(parseSource("Dr. Ali"), "Dr. Ali");
  assert.deepEqual(parseTags("VIP، كرسي متحرك, VIP"), ["VIP", "كرسي متحرك"]);
});

test("CSV: BOM, quotes, semicolons, cp1256 and formula guarding", () => {
  const text = toCsv([["الاسم", "الموبايل"], ["منى, أحمد", "01012345678"], ["=HYPERLINK(1)", "+201012345678"]]);
  assert.ok(text.startsWith("﻿"));
  const back = parseCsv(decodeText(new TextEncoder().encode(text)));
  assert.deepEqual(back, [["الاسم", "الموبايل"], ["منى, أحمد", "01012345678"], ["'=HYPERLINK(1)", "+201012345678"]]);
  assert.deepEqual(parseCsv("name;phone\nAli;010"), [["name", "phone"], ["Ali", "010"]]);
  // "محمد" in windows-1256
  assert.equal(decodeText(new Uint8Array([0xe3, 0xcd, 0xe3, 0xcf])), "محمد");
  assert.equal(safeCell("-5"), "-5");
  assert.equal(safeCell("@x"), "'@x");
});

test("xlsx: what we write reads back, Arabic and numbers included", () => {
  const buf = writeXlsx([
    { name: "المرضى", rows: [["الاسم", "الموبايل", "رقم"], ["سارة <&> علي", "01012345678", 42], [], ["Omar", null, 1012345678]], textCols: [1], rtl: true, header: true, widths: [20, 16, 8] },
    { name: "اقرأني", rows: [["x"]] },
  ]);
  assert.equal(buf.readUInt32LE(0), 0x04034b50);
  const rows = readXlsx(buf);
  assert.deepEqual(rows, [["الاسم", "الموبايل", "رقم"], ["سارة <&> علي", "01012345678", "42"], [], ["Omar", "", "1012345678"]]);
});

test("checkRows sorts new, existing, repeated and broken rows", () => {
  const rows = [
    ["قائمة المرضى"],
    ["الاسم", "رقم الموبايل", "النوع", "تاريخ الميلاد", "عرفنا منين", "الايميل"],
    ["منى أحمد", "1012345678", "أنثى", "1/2/1990", "فيسبوك", "mona@example.com"],
    ["  ", ""],
    ["علي حسن", "01112345678", "?", "x", "", "not-an-email"],
    ["منى تاني", "+20 101 234 5678", "", "", "", ""],
    ["", "01212345678"],
    ["Omar", "12"],
  ];
  const existing = new Map([["201112345678", { id: "pat_1", name: "Ali Hassan" }]]);
  const r = checkRows(rows, "EG", existing);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.deepEqual(r.counts, { new: 1, existing: 1, repeat: 1, error: 2 });
  assert.equal(r.rows[0]!.line, 3);
  assert.deepEqual(r.rows[0]!.data, { fullName: "منى أحمد", phone: "01012345678", phoneKey: "201012345678", email: "mona@example.com", gender: "female", birthDate: "1990-02-01", source: "facebook", tags: [], notes: null });
  assert.equal(r.rows[1]!.status, "existing");
  assert.equal(r.rows[1]!.matchId, "pat_1");
  assert.deepEqual(r.rows[1]!.warnings, ["genderUnknown", "dateInvalid", "emailInvalid"]);
  assert.equal(r.rows[2]!.status, "repeat");
  assert.equal(r.rows[2]!.firstLine, 3);
  assert.deepEqual(r.rows[3]!.errors, ["nameMissing"]);
  assert.deepEqual(r.rows[4]!.errors, ["phoneInvalid"]);
  assert.equal(r.warnings, 1);
});

test("headers: English, split names, and files without the needed columns", () => {
  assert.deepEqual(findHeader([["First Name", "Last Name", "Mobile"]])?.map, { firstName: 0, lastName: 1, phone: 2 });
  const r = checkRows([["First Name", "Last Name", "Mobile"], ["Sara", "Ali", "0512345678"]], "SA", new Map());
  assert.ok(r.ok && r.rows[0]!.data?.fullName === "Sara Ali");
  assert.deepEqual(checkRows([["a", "b"], ["c", "d"]], "EG", new Map()), { ok: false, error: "noHeader" });
  assert.deepEqual(checkRows([["الاسم", "الموبايل"]], "EG", new Map()), { ok: false, error: "empty" });
});
