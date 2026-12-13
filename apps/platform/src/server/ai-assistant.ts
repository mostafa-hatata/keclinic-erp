import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { env } from "@/lib/env";
import type { Locale } from "@/lib/locale";
import type { AiReportContent } from "@keclinic/db/schema";
import { AiError } from "./ai";

/**
 * Claude calls for the AI assistant add-on: voice visit notes, "ask your clinic" and the
 * weekly financial report. Same cheap model as the history summary (env.aiModel, Claude
 * Haiku 5.5 by default), low effort, short outputs. Patients never reach the model by name:
 * tools return patient ids, and the server swaps them for names when it shows the answer.
 */

function client() {
  if (!env.anthropicApiKey) throw new AiError("not_configured");
  return new Anthropic({ apiKey: env.anthropicApiKey, maxRetries: 1, timeout: 60_000 });
}

const LANG: Record<Locale, string> = {
  ar: "Write in simple Egyptian/Gulf-friendly Arabic that clinic staff use every day. Keep drug, product and device names in English.",
  en: "Write in clear, simple English.",
  ru: "Write in clear, simple Russian. Keep drug and product names as written.",
  de: "Write in clear, simple German. Keep drug and product names as written.",
};

function textOf(res: Anthropic.Message) {
  return res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
}

async function call(params: Anthropic.MessageCreateParamsNonStreaming): Promise<Anthropic.Message> {
  let res: Anthropic.Message;
  try {
    res = await client().messages.create(params);
  } catch (err) {
    if (err instanceof AiError) throw err;
    console.error("[ai] request failed", err instanceof Anthropic.APIError ? `${err.status} ${err.message}` : err);
    throw new AiError("failed");
  }
  if (res.stop_reason === "refusal") throw new AiError("refused");
  return res;
}

export type AiCallUsage = { model: string; inputTokens: number; outputTokens: number };

/* --------------------------------------------------------- voice notes */

export const RxLineSchema = z.object({
  drug: z.string().max(120),
  dose: z.string().max(80),
  frequency: z.string().max(80),
  duration: z.string().max(80),
});

export const DictationSchema = z.object({
  complaint: z.string().max(1000),
  findings: z.string().max(2000),
  diagnoses: z.array(z.string().max(160)).max(8),
  plan: z.string().max(2000),
  prescriptions: z.array(RxLineSchema).max(12),
  followUpDays: z.number().int().min(0).max(730),
  vitals: z.object({ bp: z.string().max(10), pulse: z.string().max(5), temp: z.string().max(5), weight: z.string().max(6), spo2: z.string().max(5), sugar: z.string().max(5) }),
});
export type Dictation = z.infer<typeof DictationSchema>;

const str = (description: string) => ({ type: "string", description });
const DICTATION_JSON = {
  type: "object",
  properties: {
    complaint: str("Chief complaint and history in 1-3 short sentences. Empty string if not said."),
    findings: str("Examination findings as said. Empty string if not said."),
    diagnoses: { type: "array", items: { type: "string" }, description: "Each diagnosis or impression the doctor said, short. Empty if none." },
    plan: str("Plan, advice, tests or procedures ordered, as said. Empty string if not said."),
    prescriptions: {
      type: "array",
      description: "Only medicines the doctor actually prescribed. Empty if none.",
      items: {
        type: "object",
        properties: {
          drug: str("Brand or generic name with strength, e.g. 'Augmentin 1g'. Latin letters."),
          dose: str("e.g. '1 tablet'. Empty if not said."),
          frequency: str("e.g. 'every 12 hours'. Empty if not said."),
          duration: str("e.g. '7 days'. Empty if not said."),
        },
        required: ["drug", "dose", "frequency", "duration"],
        additionalProperties: false,
      },
    },
    followUpDays: { type: "integer", description: "Days until the follow-up visit the doctor asked for (e.g. 'after a week' = 7). 0 if none." },
    vitals: {
      type: "object",
      description: "Vitals the doctor said, digits only. Empty string for each one not said.",
      properties: { bp: str("e.g. 120/80"), pulse: str("beats per minute"), temp: str("Celsius"), weight: str("kg"), spo2: str("%"), sugar: str("mg/dL") },
      required: ["bp", "pulse", "temp", "weight", "spo2", "sugar"],
      additionalProperties: false,
    },
  },
  required: ["complaint", "findings", "diagnoses", "plan", "prescriptions", "followUpDays", "vitals"],
  additionalProperties: false,
} as const;

/** Turns what the doctor said (speech-to-text, often Egyptian Arabic mixed with English) into a visit note. */
export async function structureDictation(transcript: string, opts: { locale: Locale; specialties: string[]; allergies: string[] }): Promise<{ draft: Dictation } & AiCallUsage> {
  const system = [
    "You are a medical scribe in a clinic. The doctor dictated a visit out loud; you get the speech-to-text transcript, which can mix Egyptian or Gulf Arabic with English drug names and may have recognition mistakes.",
    "Fill the visit note. Use only what the doctor said: never add a diagnosis, drug, dose or test they did not say. Fix obvious recognition errors in drug names only when you are sure (e.g. 'اوجمنتين' = Augmentin). Leave a field empty rather than guess.",
    "Numbers in Arabic words or Arabic digits become Western digits in vitals and doses.",
    `Clinic specialties: ${opts.specialties.join(", ") || "general"}.`,
    LANG[opts.locale] + " Write the text fields in that language.",
  ].join("\n");
  const res = await call({
    model: env.aiModel,
    max_tokens: 3000,
    system,
    output_config: { effort: "low", format: { type: "json_schema", schema: DICTATION_JSON } },
    messages: [{ role: "user", content: transcript }],
  });
  let draft: Dictation;
  try {
    draft = DictationSchema.parse(JSON.parse(textOf(res)));
  } catch {
    console.error("[ai] unparseable dictation", res.stop_reason);
    throw new AiError("failed");
  }
  return { draft, model: res.model, inputTokens: res.usage.input_tokens, outputTokens: res.usage.output_tokens };
}

/* --------------------------------------------------- ask your clinic */

export type ChatTurn = { role: "user" | "assistant"; text: string };
export type ToolRunner = (name: string, input: unknown) => Promise<unknown>;

const MAX_STEPS = 6;

/**
 * Answers a question from the clinic's own data. The model can only call the read-only tools it
 * is given (already filtered by the person's permissions); each tool result is the clinic's data.
 */
export async function askClinic(
  history: ChatTurn[],
  tools: Anthropic.Tool[],
  run: ToolRunner,
  ctx: { locale: Locale; today: string; weekday: string; timezone: string; currency: string; clinicName: string; role: string; specialties: string[]; page?: string },
): Promise<{ answer: string } & AiCallUsage> {
  const patientOnPage = ctx.page ? /^\/patients\/(pat_[A-Za-z0-9_-]{4,40})(?:\/|$)/.exec(ctx.page)?.[1] : undefined;
  const system = [
    `You are the AI assistant inside KeClinic, the clinic management system of "${ctx.clinicName}". You answer the clinic team's questions about their own clinic: money, visits, patients, services, team and stock.`,
    "Always get numbers from the tools; never invent or estimate figures. If no tool can answer, say what you can't see and suggest where in KeClinic to look. Pick sensible dates when the question has none (e.g. 'this month').",
    "Patients appear in tool results only by id (pat_...). When you mention a patient write their id in double brackets, e.g. [[pat_abc123]]; the app shows the name. Never ask for or write patient names or phones.",
    "You give business and admin help, not medical advice for a specific patient.",
    "Be short and useful: lead with the answer, then at most 5 bullets ('- '). When it helps, end with one practical suggestion. Money in " + ctx.currency + " with thousands separators.",
    `Today is ${ctx.weekday} ${ctx.today} (${ctx.timezone}). Weeks start on Saturday. The person asking is a ${ctx.role}. Specialties: ${ctx.specialties.join(", ") || "general"}.`,
    LANG[ctx.locale] + " Answer in the language of the question.",
    ...(ctx.page ? [`The person is on the KeClinic page ${ctx.page}.` + (patientOnPage ? ` "This patient" means [[${patientOnPage}]]; look them up with the tools.` : "")] : []),
  ].join("\n");

  const messages: Anthropic.MessageParam[] = history.map((t) => ({ role: t.role, content: t.text }));
  let inputTokens = 0;
  let outputTokens = 0;
  let model = env.aiModel;
  for (let step = 0; step < MAX_STEPS; step++) {
    const last = step === MAX_STEPS - 1;
    const res = await call({
      model: env.aiModel,
      max_tokens: 4000,
      system,
      tools,
      ...(last ? { tool_choice: { type: "none" as const } } : {}),
      output_config: { effort: "low" },
      messages,
    });
    inputTokens += res.usage.input_tokens;
    outputTokens += res.usage.output_tokens;
    model = res.model;
    const uses = res.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
    if (res.stop_reason !== "tool_use" || uses.length === 0) {
      return { answer: textOf(res).trim(), model, inputTokens, outputTokens };
    }
    messages.push({ role: "assistant", content: res.content });
    const results: Anthropic.ToolResultBlockParam[] = await Promise.all(
      uses.map(async (u) => {
        try {
          return { type: "tool_result" as const, tool_use_id: u.id, content: JSON.stringify(await run(u.name, u.input)) };
        } catch (err) {
          return { type: "tool_result" as const, tool_use_id: u.id, is_error: true, content: err instanceof Error ? err.message : "failed" };
        }
      }),
    );
    messages.push({ role: "user", content: results });
  }
  throw new AiError("failed");
}

/* ------------------------------------------- weekly financial report */

export const ReportSchema = z.object({
  headline: z.string().max(400),
  wins: z.array(z.string().max(300)).max(5),
  watch: z.array(z.string().max(300)).max(5),
  actions: z.array(z.string().max(300)).max(5),
});

const REPORT_JSON = {
  type: "object",
  properties: {
    headline: str("One sentence: how the week went in money, with the key number and the change from last week."),
    wins: { type: "array", items: { type: "string" }, description: "2-3 things that went well, each with its number." },
    watch: { type: "array", items: { type: "string" }, description: "1-3 things to watch (falling revenue, no-shows, unpaid invoices, rising expenses, low stock), each with its number. Empty if nothing." },
    actions: { type: "array", items: { type: "string" }, description: "3 concrete things to do this week, specific to these numbers (e.g. call the patients with unpaid invoices, push the most profitable service, fill weak days)." },
  },
  required: ["headline", "wins", "watch", "actions"],
  additionalProperties: false,
} as const;

/** The "AI financial manager": reads one week's numbers and writes what happened and what to do. */
export async function writeWeeklyReport(metrics: unknown, opts: { locale: Locale; currency: string; clinicName: string }): Promise<{ content: AiReportContent } & AiCallUsage> {
  const system = [
    `You are the financial manager of the clinic "${opts.clinicName}". Every week you write the owner a short report from the numbers they give you (JSON, money in ${opts.currency}).`,
    "Use only these numbers; never invent one. Compare with the previous week when it helps. 'profit' on a service = its revenue minus the consumables it uses (not salaries or rent).",
    "Be direct and practical, like a good accountant who knows clinics. Each line short, with its number.",
    LANG[opts.locale],
  ].join("\n");
  const res = await call({
    model: env.aiModel,
    max_tokens: 3000,
    system,
    output_config: { effort: "low", format: { type: "json_schema", schema: REPORT_JSON } },
    messages: [{ role: "user", content: JSON.stringify(metrics) }],
  });
  let content: AiReportContent;
  try {
    content = ReportSchema.parse(JSON.parse(textOf(res)));
  } catch {
    console.error("[ai] unparseable report", res.stop_reason);
    throw new AiError("failed");
  }
  return { content, model: res.model, inputTokens: res.usage.input_tokens, outputTokens: res.usage.output_tokens };
}
