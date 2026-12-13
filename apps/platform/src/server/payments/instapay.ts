import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@keclinic/db";
import { costMicroUsd } from "@/lib/ai-cost";
import { env } from "@/lib/env";

/**
 * Reads an InstaPay receipt screenshot with Claude (small model, one short call, about a
 * fifth of a US cent). Returns what it saw; the rules in lib/payments.ts decide if it matches.
 * No patient identity is sent besides the screenshot itself.
 */

export type ReceiptRead = { isInstapay: boolean; amount: number | null; receiver: string | null; sender: string | null; reference: string | null; date: string | null; looksEdited: boolean };

const SCHEMA = {
  type: "object",
  properties: {
    isInstapay: { type: "boolean", description: "True if this is a successful InstaPay (or Egyptian bank app IPN) transfer confirmation." },
    amount: { type: ["number", "null"], description: "Amount transferred, as a number in EGP. Null if not readable." },
    receiver: { type: ["string", "null"], description: "Receiver InstaPay address (xxx@instapay), phone or account as shown." },
    sender: { type: ["string", "null"], description: "Sender InstaPay address, phone or name as shown." },
    reference: { type: ["string", "null"], description: "Transaction reference / ID number as shown." },
    date: { type: ["string", "null"], description: "Transfer date and time in ISO 8601 if shown." },
    looksEdited: { type: "boolean", description: "True if text looks pasted, misaligned or the image looks altered." },
  },
  required: ["isInstapay", "amount", "receiver", "sender", "reference", "date", "looksEdited"],
  additionalProperties: false,
} as const;

const MONTHLY_CAP = Number(process.env.INSTAPAY_AI_MONTHLY_LIMIT || 1000);

export async function readReceipt(orgId: string, image: { bytes: Buffer; contentType: string }): Promise<(ReceiptRead & { model: string }) | null> {
  if (!env.anthropicApiKey) return null;
  const type = image.contentType as "image/png" | "image/jpeg" | "image/webp";
  if (!["image/png", "image/jpeg", "image/webp"].includes(type)) return null;
  const month = new Date().toISOString().slice(0, 7);
  const key = `ai:instapay:${month}`;
  const [used] = await db.select({ v: schema.counter.value }).from(schema.counter).where(and(eq(schema.counter.organizationId, orgId), eq(schema.counter.key, key)));
  if ((used?.v ?? 0) >= MONTHLY_CAP) return null;
  const client = new Anthropic({ apiKey: env.anthropicApiKey, maxRetries: 1, timeout: 45_000 });
  try {
    const res = await client.messages.create({
      model: env.aiModel,
      max_tokens: 600,
      system: "You read payment receipt screenshots for a clinic in Egypt. Report only what is visible. Digits may be Arabic-Indic; convert them to Western digits.",
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
      messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: type, data: image.bytes.toString("base64") } }, { type: "text", text: "Read this transfer receipt." }] }],
    });
    const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    const out = JSON.parse(text) as ReceiptRead;
    const micro = costMicroUsd(res.usage.input_tokens, res.usage.output_tokens, env.aiPriceInPerMTok, env.aiPriceOutPerMTok);
    for (const [k, v] of [[key, 1], [`ai$:instapay:${month}`, micro]] as const) {
      await db.insert(schema.counter).values({ organizationId: orgId, key: k, value: v }).onConflictDoUpdate({ target: [schema.counter.organizationId, schema.counter.key], set: { value: sql`${schema.counter.value} + ${v}` } });
    }
    return { ...out, model: res.model };
  } catch (e) {
    console.error("[payments] receipt read failed", e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e);
    return null;
  }
}
