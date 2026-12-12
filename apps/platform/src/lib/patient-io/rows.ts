/**
 * Turns spreadsheet rows into patients: finds the columns by their header (Arabic or English,
 * any order), cleans every value, and sorts rows into new, already in the clinic, repeated in
 * the file, or not usable. Pure functions; the server action supplies the clinic's phones.
 */
import { latinDigits, parsePhone, type Country } from "./phone";

export const MAX_ROWS = 5000;

export type Field = "fullName" | "phone" | "email" | "gender" | "birthDate" | "source" | "tags" | "notes";
export const FIELDS: Field[] = ["fullName", "phone", "email", "gender", "birthDate", "source", "tags", "notes"];

/** Header text people use for each column. Matched after normalising (see `norm`). */
const ALIASES: Record<Field | "firstName" | "lastName", string[]> = {
  fullName: ["الاسم", "اسم المريض", "الاسم بالكامل", "الاسم الكامل", "اسم العميل", "العميل", "المريض", "name", "full name", "patient", "patient name", "client", "client name", "customer", "customer name", "имя", "фио", "пациент", "name des patienten", "vollständiger name", "patient"],
  firstName: ["الاسم الاول", "first name", "given name", "firstname", "vorname"],
  lastName: ["الاسم الاخير", "اسم العائله", "last name", "surname", "family name", "lastname", "nachname", "фамилия"],
  phone: ["الموبايل", "رقم الموبايل", "الموبيل", "رقم الموبيل", "التليفون", "رقم التليفون", "الهاتف", "رقم الهاتف", "الجوال", "رقم الجوال", "الرقم", "واتساب", "رقم الواتساب", "mobile", "mobile number", "phone", "phone number", "tel", "telephone", "cell", "whatsapp", "телефон", "мобильный", "telefon", "handy", "mobilnummer"],
  email: ["الايميل", "البريد الالكتروني", "البريد", "ايميل", "email", "e-mail", "mail", "email address", "почта", "e-mail-adresse"],
  gender: ["النوع", "الجنس", "gender", "sex", "пол", "geschlecht"],
  birthDate: ["تاريخ الميلاد", "الميلاد", "تاريخ الولاده", "birth date", "birthdate", "date of birth", "dob", "birthday", "дата рождения", "geburtsdatum"],
  source: ["عرفنا منين", "عرفتنا منين", "المصدر", "مصدر المريض", "source", "lead source", "how did you hear", "referral source", "источник", "quelle"],
  tags: ["تاجز", "تاغز", "الوسوم", "تصنيف", "التصنيف", "tags", "labels", "метки", "tags/labels"],
  notes: ["ملاحظات", "ملاحظه", "notes", "note", "comments", "remarks", "заметки", "notizen", "bemerkungen"],
};

/** Lowercase, Arabic letter variants unified, punctuation and extra spaces gone. */
export function norm(s: string): string {
  return latinDigits(String(s ?? ""))
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, "") // harakat and tatweel
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[*:_()\[\]\-./\\]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const ALIAS_INDEX = new Map<string, keyof typeof ALIASES>();
for (const [f, list] of Object.entries(ALIASES) as [keyof typeof ALIASES, string[]][]) for (const a of list) ALIAS_INDEX.set(norm(a), f);
/** Template headers in every language count too (people re-upload an exported file). */
export function registerHeaders(labels: Record<Field, string>) {
  for (const f of FIELDS) ALIAS_INDEX.set(norm(labels[f]), f);
}

export type Mapping = Partial<Record<keyof typeof ALIASES, number>>;

/** Finds the header row among the first 10 rows (some sheets have a title above it). */
export function findHeader(rows: string[][]): { headerRow: number; map: Mapping } | null {
  for (let r = 0; r < Math.min(rows.length, 10); r++) {
    const map: Mapping = {};
    (rows[r] ?? []).forEach((cell, i) => {
      const f = ALIAS_INDEX.get(norm(cell));
      if (f && map[f] === undefined) map[f] = i;
    });
    const hasName = map.fullName !== undefined || map.firstName !== undefined;
    if (hasName && map.phone !== undefined) return { headerRow: r, map };
  }
  return null;
}

/* ------------------------------------------------------------ cleaning */

/** Removes direction marks and zero-width characters Excel and WhatsApp leave in names. */
export const cleanText = (s: string) =>
  String(s ?? "")
    .replace(/[​-‏‪-‮⁦-⁩﻿­]/g, "")
    .replace(/\s+/g, " ")
    .trim();

const MALE = new Set(["ذكر", "رجل", "راجل", "ولد", "m", "male", "man", "boy", "м", "муж", "мужской", "männlich", "mann"].map(norm));
const FEMALE = new Set(["انثي", "انثى", "انسه", "ست", "سيده", "بنت", "مدام", "f", "female", "woman", "girl", "ж", "жен", "женский", "weiblich", "frau", "w"].map(norm));

export function parseGender(raw: string): "male" | "female" | null | undefined {
  const n = norm(raw);
  if (!n) return undefined;
  if (MALE.has(n)) return "male";
  if (FEMALE.has(n)) return "female";
  return null; // filled but not understood
}

const pad = (n: number) => String(n).padStart(2, "0");

/** YYYY-MM-DD, DD/MM/YYYY (day first, as in Egypt and Saudi Arabia) or an Excel date number. */
export function parseBirthDate(raw: string, today = new Date()): string | null | undefined {
  const s = latinDigits(cleanText(raw));
  if (!s) return undefined;
  let y: number, m: number, d: number;
  let mt: RegExpMatchArray | null;
  if (/^\d{1,5}(\.\d+)?$/.test(s)) {
    const serial = Math.floor(Number(s));
    if (serial < 1 || serial > 80000) return null;
    const dt = new Date(Date.UTC(1899, 11, 30) + serial * 86_400_000);
    [y, m, d] = [dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate()];
  } else if ((mt = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[ T].*)?$/))) {
    [y, m, d] = [Number(mt[1]), Number(mt[2]), Number(mt[3])];
  } else if ((mt = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})(?:[ T].*)?$/))) {
    [d, m, y] = [Number(mt[1]), Number(mt[2]), Number(mt[3])];
    // 03/25/1990 can only be month first.
    if (m > 12 && d <= 12) [d, m] = [m, d];
  } else return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  if (y < 1900 || dt.getTime() > today.getTime()) return null;
  return `${y}-${pad(m)}-${pad(d)}`;
}

const SOURCES: [string, string[]][] = [
  ["instagram", ["instagram", "insta", "ig", "انستجرام", "انستاجرام", "انستغرام", "انستا"]],
  ["facebook", ["facebook", "fb", "فيسبوك", "فيس بوك", "فيس"]],
  ["tiktok", ["tiktok", "tik tok", "تيك توك", "تيكتوك"]],
  ["google", ["google", "جوجل", "قوقل", "خرائط جوجل"]],
  ["snapchat", ["snapchat", "snap", "سناب", "سناب شات"]],
  ["referral", ["referral", "ترشيح", "صديق", "صاحب", "معرفه", "قريب"]],
  ["walk_in", ["walk in", "walk_in", "walkin", "زياره", "معدي", "من الشارع"]],
  ["whatsapp", ["whatsapp", "واتساب", "واتس"]],
];
const SOURCE_INDEX = new Map<string, string>();
for (const [k, list] of SOURCES) for (const a of list) SOURCE_INDEX.set(norm(a), k);

export const parseSource = (raw: string) => {
  const s = cleanText(raw).slice(0, 60);
  return s ? SOURCE_INDEX.get(norm(s)) ?? s : null;
};

export const parseTags = (raw: string) =>
  [...new Set(cleanText(raw).split(/[,،;|]/).map((t) => t.trim().slice(0, 30)).filter(Boolean))].slice(0, 10);

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* ---------------------------------------------------------------- rows */

export type PatientRow = {
  fullName: string;
  phone: string;
  phoneKey: string;
  email: string | null;
  gender: "male" | "female" | null;
  birthDate: string | null;
  source: string | null;
  tags: string[];
  notes: string | null;
};

export type RowError = "nameMissing" | "phoneMissing" | "phoneInvalid";
export type RowWarning = "genderUnknown" | "dateInvalid" | "emailInvalid";
export type RowStatus = "new" | "existing" | "repeat" | "error";

export type CheckedRow = {
  /** Line number in the file, as the clinic sees it in Excel */
  line: number;
  status: RowStatus;
  name: string;
  phone: string;
  data: PatientRow | null;
  errors: RowError[];
  warnings: RowWarning[];
  /** For "existing": the patient already in the clinic; for "repeat": the first line with this phone */
  matchId?: string;
  matchName?: string;
  firstLine?: number;
};

export type CheckResult =
  | { ok: false; error: "empty" | "noHeader" | "tooMany" }
  | { ok: true; rows: CheckedRow[]; counts: Record<RowStatus, number>; warnings: number };

const get = (r: string[], i: number | undefined) => (i === undefined ? "" : String(r[i] ?? ""));

export function checkRows(
  rows: string[][],
  country: Country,
  existing: Map<string, { id: string; name: string }>,
): CheckResult {
  const found = findHeader(rows);
  if (!found) return { ok: false, error: rows.some((r) => r.some((c) => cleanText(c))) ? "noHeader" : "empty" };
  const { headerRow, map } = found;
  const body = rows
    .map((r, i) => ({ r, line: i + 1 }))
    .slice(headerRow + 1)
    .filter(({ r }) => r.some((c) => cleanText(c)));
  if (body.length === 0) return { ok: false, error: "empty" };
  if (body.length > MAX_ROWS) return { ok: false, error: "tooMany" };

  const seen = new Map<string, number>();
  const out: CheckedRow[] = body.map(({ r, line }) => {
    let name = cleanText(get(r, map.fullName));
    if (!name) name = cleanText(`${get(r, map.firstName)} ${get(r, map.lastName)}`);
    name = name.slice(0, 120);
    const rawPhone = cleanText(get(r, map.phone));
    const errors: RowError[] = [];
    const warnings: RowWarning[] = [];
    if (name.length < 2) errors.push("nameMissing");
    const phone = rawPhone ? parsePhone(rawPhone, country) : null;
    if (!rawPhone) errors.push("phoneMissing");
    else if (!phone) errors.push("phoneInvalid");

    const gender = parseGender(get(r, map.gender));
    if (gender === null) warnings.push("genderUnknown");
    const birthDate = parseBirthDate(get(r, map.birthDate));
    if (birthDate === null) warnings.push("dateInvalid");
    let email: string | null = cleanText(get(r, map.email)).toLowerCase().slice(0, 254) || null;
    if (email && !EMAIL.test(email)) { warnings.push("emailInvalid"); email = null; }

    const base = { line, name, phone: phone?.stored ?? rawPhone, errors, warnings };
    if (errors.length || !phone) return { ...base, status: "error" as const, data: null };
    const data: PatientRow = {
      fullName: name,
      phone: phone.stored,
      phoneKey: phone.key,
      email,
      gender: gender ?? null,
      birthDate: birthDate ?? null,
      source: parseSource(get(r, map.source)),
      tags: parseTags(get(r, map.tags)),
      notes: cleanText(get(r, map.notes)).slice(0, 2000) || null,
    };
    const first = seen.get(phone.key);
    if (first !== undefined) return { ...base, status: "repeat" as const, data, firstLine: first };
    seen.set(phone.key, line);
    const ex = existing.get(phone.key);
    if (ex) return { ...base, status: "existing" as const, data, matchId: ex.id, matchName: ex.name };
    return { ...base, status: "new" as const, data };
  });

  const counts: Record<RowStatus, number> = { new: 0, existing: 0, repeat: 0, error: 0 };
  for (const r of out) counts[r.status]++;
  return { ok: true, rows: out, counts, warnings: out.filter((r) => r.warnings.length).length };
}
