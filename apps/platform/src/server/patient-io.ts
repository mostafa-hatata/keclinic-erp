import "server-only";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@keclinic/db";
import { patientIoDict } from "@/lib/dict-patient-io";
import type { Locale } from "@/lib/dictionaries";
import { decodeText, parseCsv, toCsv } from "@/lib/patient-io/csv";
import { phoneKey, type Country } from "@/lib/patient-io/phone";
import { FIELDS, registerHeaders } from "@/lib/patient-io/rows";
import { readXlsx, writeXlsx, type Sheet } from "@/lib/patient-io/xlsx";

// A file exported or downloaded in any app language is understood on the way back in.
for (const l of Object.keys(patientIoDict) as Locale[]) registerHeaders(patientIoDict[l].fields);

export const MAX_UPLOAD = 2 * 1024 * 1024;
export type Format = "xlsx" | "csv";

export type UploadError = "tooBig" | "type" | "unreadable";

/** Reads an uploaded .xlsx or .csv into rows of text. The file itself is never stored. */
export async function readUpload(file: unknown): Promise<{ ok: true; rows: string[][] } | { ok: false; error: UploadError }> {
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "unreadable" };
  if (file.size > MAX_UPLOAD) return { ok: false, error: "tooBig" };
  const buf = Buffer.from(await file.arrayBuffer());
  const name = file.name.toLowerCase();
  const isZip = buf.length > 4 && buf.readUInt32LE(0) === 0x04034b50;
  // Old binary .xls (and anything else Office-binary) starts with the OLE signature.
  const isOle = buf.length > 8 && buf.readUInt32LE(0) === 0xe011cfd0;
  try {
    if (isZip) return { ok: true, rows: readXlsx(buf) };
    if (isOle || name.endsWith(".xls") || name.endsWith(".xlsx")) return { ok: false, error: "type" };
    if (name.endsWith(".csv") || name.endsWith(".txt") || name.endsWith(".tsv") || file.type.startsWith("text/")) {
      return { ok: true, rows: parseCsv(decodeText(buf)) };
    }
    return { ok: false, error: "type" };
  } catch {
    return { ok: false, error: "unreadable" };
  }
}

/** Every patient of the clinic by phone key, to spot people who are already there. */
export async function existingByPhone(orgId: string, country: Country) {
  const rows = await db
    .select({ id: schema.patient.id, name: schema.patient.fullName, phone: schema.patient.phone })
    .from(schema.patient)
    .where(eq(schema.patient.organizationId, orgId));
  const map = new Map<string, { id: string; name: string }>();
  for (const r of rows) {
    const k = phoneKey(r.phone, country);
    if (!map.has(k)) map.set(k, { id: r.id, name: r.name });
  }
  return map;
}

const WIDTHS = [26, 16, 26, 10, 14, 16, 22, 36];
const PHONE_COL = FIELDS.indexOf("phone");

function fileOf(format: Format, sheets: Sheet[]) {
  if (format === "csv") return { body: new Uint8Array(Buffer.from(toCsv(sheets[0]!.rows), "utf8")), type: "text/csv; charset=utf-8" };
  return { body: new Uint8Array(writeXlsx(sheets)), type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" };
}

export function buildTemplate(locale: Locale, format: Format) {
  const d = patientIoDict[locale];
  const header = FIELDS.map((f) => d.fields[f]);
  return fileOf(format, [
    { name: d.sheet, rows: [header], widths: WIDTHS, textCols: [PHONE_COL], rtl: locale === "ar", header: true },
    { name: d.helpSheet, rows: d.help, widths: [16, 12, 60, 22], textCols: [3], rtl: locale === "ar", header: true },
  ]);
}

export async function buildExport(orgId: string, locale: Locale, format: Format) {
  const d = patientIoDict[locale];
  const rows = await db
    .select()
    .from(schema.patient)
    .where(eq(schema.patient.organizationId, orgId))
    .orderBy(asc(schema.patient.createdAt));
  const gender = (g: string | null) => (g === "male" ? (locale === "ar" ? "ذكر" : "Male") : g === "female" ? (locale === "ar" ? "أنثى" : "Female") : null);
  const sep = locale === "ar" ? "، " : ", ";
  const data = rows.map((p) => [
    p.fullName,
    p.phone,
    p.email,
    gender(p.gender),
    p.birthDate,
    p.source,
    p.tags.join(sep) || null,
    p.notes,
    p.createdAt.toISOString().slice(0, 10),
  ]);
  const header = [...FIELDS.map((f) => d.fields[f]), d.createdAt];
  return {
    count: rows.length,
    ...fileOf(format, [{ name: d.sheet, rows: [header, ...data], widths: [...WIDTHS, 14], textCols: [PHONE_COL], rtl: locale === "ar", header: true }]),
  };
}

export function download(file: { body: Uint8Array; type: string }, name: string) {
  return new Response(file.body as BodyInit, {
    headers: {
      "Content-Type": file.type,
      "Cache-Control": "private, no-store",
      "Content-Disposition": `attachment; filename="${name}"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
