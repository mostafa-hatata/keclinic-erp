import type { Locale } from "@/lib/locale";
import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { env } from "@/lib/env";
import type { AiInput } from "@/lib/medical/ai-input";
import type { ChartMode } from "@/lib/medical/chart";

/**
 * Claude call for the patient history summary. Cheap by design: small model, low effort,
 * one short request per click, and the result is cached in `ai_summary` until the record
 * changes. Requests go to the API only; Anthropic does not train on API data.
 */

export const SummarySchema = z.object({
  summary: z.string().max(4000),
  lastTime: z.array(z.string().max(400)).max(10),
  nextSteps: z.array(z.string().max(400)).max(10),
  watchOuts: z.array(z.string().max(400)).max(10),
});
export type Summary = z.infer<typeof SummarySchema>;

const JSON_SCHEMA = {
  type: "object",
  properties: {
    summary: { type: "string", description: "3 to 5 sentences: who this patient is clinically and the story of their care so far." },
    lastTime: { type: "array", items: { type: "string" }, description: "What was done at the most recent visits, with exact products, units, areas, teeth, settings or drugs when recorded." },
    nextSteps: { type: "array", items: { type: "string" }, description: "What is due or sensible to check or do today, with due dates when known." },
    watchOuts: { type: "array", items: { type: "string" }, description: "Allergies, contraindications, interactions, reactions or anything risky. Empty if none." },
  },
  required: ["summary", "lastTime", "nextSteps", "watchOuts"],
  additionalProperties: false,
} as const;

const FOCUS: Record<ChartMode, string> = {
  dental:
    "Dental chart: teeth use FDI numbering. Mention each tooth by number with what was done and what is still planned in the treatment plan, multi-visit procedures in progress (e.g. root canal awaiting crown), and the cleaning/check-up recall.",
  aesthetics:
    "Aesthetics chart: for each treatment give the last date, product, units or syringes, areas, lot, and device settings (fluence, spot size) when present, session number in a course, the usual interval and whether the patient is due or early. Mention skin type for laser and peels and any reaction noted.",
  general:
    "General chart: active diagnoses, current medications and recent prescriptions, the latest vitals and their trend, and pending follow-ups or tests.",
};

function systemPrompt(modes: ChartMode[], locale: Locale) {
  return [
    "You help a doctor in a clinic prepare for a patient who is back. You receive the patient's recorded history as JSON (no identity data).",
    "Write a brief the doctor can read in 20 seconds before seeing the patient: what was done last time, what is due now, and what to watch out for.",
    ...modes.map((m) => FOCUS[m]),
    "Use only facts in the record. Never invent doses, dates or findings; if something important is missing (e.g. units not recorded), say it is not recorded. Do not diagnose or prescribe; you may point out what is due by the clinic's own recorded dates or typical intervals and say they are typical.",
    "Keep each list item to one short line. Dates as written in the record (YYYY-MM-DD).",
    locale === "ar"
      ? "Write in clear, simple Arabic that doctors in Egypt and Saudi Arabia use. Keep drug, product, device and procedure names in English as recorded."
      : locale === "ru"
        ? "Write in clear, simple Russian. Keep drug, product, device and procedure names as recorded."
        : locale === "de"
          ? "Write in clear, simple German. Keep drug, product, device and procedure names as recorded."
          : "Write in clear, simple English.",
  ].join("\n");
}

export class AiError extends Error {
  constructor(public code: "not_configured" | "refused" | "failed") {
    super(code);
  }
}

export async function summarizeHistory(input: AiInput, modes: ChartMode[], locale: Locale) {
  if (!env.anthropicApiKey) throw new AiError("not_configured");
  const client = new Anthropic({ apiKey: env.anthropicApiKey, maxRetries: 1, timeout: 60_000 });
  let res: Anthropic.Message;
  try {
    res = await client.messages.create({
      model: env.aiModel,
      max_tokens: 4000,
      system: systemPrompt(modes, locale),
      output_config: { effort: "low", format: { type: "json_schema", schema: JSON_SCHEMA } },
      messages: [{ role: "user", content: JSON.stringify(input) }],
    });
  } catch (err) {
    console.error("[ai] request failed", err instanceof Anthropic.APIError ? `${err.status} ${err.message}` : err);
    throw new AiError("failed");
  }
  if (res.stop_reason === "refusal") throw new AiError("refused");
  const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
  let parsed: Summary;
  try {
    parsed = SummarySchema.parse(JSON.parse(text));
  } catch {
    console.error("[ai] unparseable output", res.stop_reason);
    throw new AiError("failed");
  }
  return { summary: parsed, model: res.model, inputTokens: res.usage.input_tokens, outputTokens: res.usage.output_tokens };
}
