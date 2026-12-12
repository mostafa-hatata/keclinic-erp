/**
 * CSV the way Excel writes and reads it for Arabic: a UTF-8 BOM so Arabic opens right,
 * comma or semicolon or tab separated, and Windows Arabic (cp1256) files decoded too.
 */

export function decodeText(buf: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buf).replace(/^﻿/, "");
  } catch {
    // Excel on Arabic Windows saves "CSV" (not "CSV UTF-8") in windows-1256.
    return new TextDecoder("windows-1256").decode(buf);
  }
}

function detectDelimiter(text: string): string {
  const first = text.split(/\r?\n/, 1)[0] ?? "";
  const counts = [",", ";", "\t", "،"].map((d) => [d, first.split(d).length] as const);
  counts.sort((a, b) => b[1] - a[1]);
  return counts[0]![1] > 1 ? counts[0]![0] : ",";
}

export function parseCsv(text: string): string[][] {
  const d = detectDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += ch;
      continue;
    }
    if (ch === '"' && cell === "") quoted = true;
    else if (ch === d) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

/**
 * A cell that starts with = + - @ runs as a formula when the file is opened in Excel
 * (CSV injection), so such text gets a leading apostrophe. Phone numbers like +20... are
 * left alone: they are digits only.
 */
export function safeCell(v: string): string {
  if (/^[=+\-@\t\r]/.test(v) && !/^\+?[\d\s-]+$/.test(v)) return "'" + v;
  return v;
}

export function toCsv(rows: (string | number | null)[][]): string {
  const line = (r: (string | number | null)[]) =>
    r
      .map((v) => {
        const s = safeCell(v === null ? "" : String(v));
        return /[",\r\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      })
      .join(",");
  return "﻿" + rows.map(line).join("\r\n") + "\r\n";
}
