"use server";
import { revalidatePath } from "next/cache";
import { and, eq, inArray } from "drizzle-orm";
import { db, newId, schema } from "@keclinic/db";
import { checkRows, type CheckedRow, type RowStatus } from "@/lib/patient-io/rows";
import { audit } from "@/server/audit";
import { existingByPhone, readUpload } from "@/server/patient-io";
import { requirePermission } from "@/server/tenant";

export type PreviewRow = Pick<CheckedRow, "line" | "status" | "name" | "phone" | "errors" | "warnings" | "matchName" | "firstLine">;

export type CheckFileResult =
  | { ok: true; rows: PreviewRow[]; counts: Record<RowStatus, number>; warnings: number }
  | { ok: false; error: string };

export type ImportResult = { ok: true; added: number; updated: number; skipped: number } | { ok: false; error: string };

async function check(form: FormData) {
  const ctx = await requirePermission("patient", "import");
  const file = await readUpload(form.get("file"));
  if (!file.ok) return { ctx, res: { ok: false as const, error: file.error } };
  const existing = await existingByPhone(ctx.orgId, ctx.settings.country);
  return { ctx, res: checkRows(file.rows, ctx.settings.country, existing) };
}

/** Step 1: read the file and say what would happen to every row. Saves nothing. */
export async function checkPatientFile(form: FormData): Promise<CheckFileResult> {
  const { res } = await check(form);
  if (!res.ok) return res;
  return {
    ok: true,
    counts: res.counts,
    warnings: res.warnings,
    rows: res.rows.map(({ line, status, name, phone, errors, warnings, matchName, firstLine }) => ({ line, status, name, phone, errors, warnings, matchName, firstLine })),
  };
}

/**
 * Step 2: the same file again (nothing is kept between the steps, so the check runs again).
 * New patients are added; with mode=update, patients already in the clinic get their empty
 * fields filled from the file and its tags added. Nothing already written is overwritten.
 */
export async function importPatientFile(form: FormData): Promise<ImportResult> {
  const { ctx, res } = await check(form);
  if (!res.ok) return res;
  const update = form.get("mode") === "update";

  const fresh = res.rows.filter((r) => r.status === "new" && r.data);
  let added = 0;
  for (let i = 0; i < fresh.length; i += 500) {
    const chunk = fresh.slice(i, i + 500);
    const inserted = await db
      .insert(schema.patient)
      .values(
        chunk.map(({ data: d }) => ({
          id: newId("pat"),
          organizationId: ctx.orgId,
          fullName: d!.fullName,
          phone: d!.phone,
          email: d!.email,
          gender: d!.gender,
          birthDate: d!.birthDate,
          source: d!.source,
          tags: d!.tags,
          notes: d!.notes,
        })),
      )
      // Someone at the desk may add the same number while the import runs.
      .onConflictDoNothing({ target: [schema.patient.organizationId, schema.patient.phone] })
      .returning({ id: schema.patient.id });
    added += inserted.length;
  }

  let updated = 0;
  if (update) {
    const matches = res.rows.filter((r) => r.status === "existing" && r.data && r.matchId);
    for (let i = 0; i < matches.length; i += 500) {
      const chunk = matches.slice(i, i + 500);
      const current = await db
        .select()
        .from(schema.patient)
        .where(and(eq(schema.patient.organizationId, ctx.orgId), inArray(schema.patient.id, chunk.map((r) => r.matchId!))));
      const byId = new Map(current.map((p) => [p.id, p]));
      for (const r of chunk) {
        const p = byId.get(r.matchId!);
        const d = r.data!;
        if (!p) continue;
        const tags = [...new Set([...p.tags, ...d.tags])].slice(0, 20);
        const set = {
          ...(p.email ? {} : d.email ? { email: d.email } : {}),
          ...(p.gender ? {} : d.gender ? { gender: d.gender } : {}),
          ...(p.birthDate ? {} : d.birthDate ? { birthDate: d.birthDate } : {}),
          ...(p.source ? {} : d.source ? { source: d.source } : {}),
          ...(p.notes ? {} : d.notes ? { notes: d.notes } : {}),
          ...(tags.length !== p.tags.length ? { tags } : {}),
        };
        if (Object.keys(set).length === 0) continue;
        await db
          .update(schema.patient)
          .set({ ...set, updatedAt: new Date() })
          .where(and(eq(schema.patient.id, p.id), eq(schema.patient.organizationId, ctx.orgId)));
        updated++;
      }
    }
  }

  const skipped = res.rows.length - added - updated;
  await audit({
    organizationId: ctx.orgId,
    userId: ctx.user.id,
    action: "patient.imported",
    entity: "patient",
    data: { added, updated, skipped, rows: res.rows.length },
  });
  revalidatePath("/patients");
  return { ok: true, added, updated, skipped };
}
