import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { env } from "@/lib/env";
import { stablePrompt, volatilePrompt, type StableInput, type VolatileInput } from "@/lib/secretary/prompt";

/**
 * The secretary's model loop: Claude Haiku (cheap), low effort, a handful of tools.
 * Tools run in our process (server/secretary/tools.ts) and never see other patients.
 */
export type ToolHandler = (name: string, input: Record<string, unknown>) => Promise<unknown>;

export type AgentTurn = { role: "user" | "assistant"; text: string };

export type AgentResult = { reply: string | null; inputTokens: number; outputTokens: number; toolsUsed: string[]; refused: boolean };

const obj = (properties: Record<string, unknown>, required: string[]) => ({ type: "object" as const, properties, required, additionalProperties: false });
const str = (description: string) => ({ type: "string", description });

export const TOOL_DEFS: Record<string, Anthropic.Tool> = {
  find_slots: {
    name: "find_slots",
    description:
      "Free appointment times for a service. Without date: the next days that have free times (and the times of the first one). With date (YYYY-MM-DD): that day's free times. doctor_id 'any' or a doctor id.",
    input_schema: obj({ service_id: str("Service id from the list"), date: { type: ["string", "null"], description: "YYYY-MM-DD or null" }, doctor_id: str("'any' or a doctor id") }, ["service_id", "date", "doctor_id"]),
    strict: true,
  },
  book_appointment: {
    name: "book_appointment",
    description: "Books a free time from find_slots for this WhatsApp number, after the patient said yes to the summary.",
    input_schema: obj({ service_id: str("Service id"), starts_at: str("starts_at exactly as returned by find_slots"), doctor_id: str("doctor_id from the slot, or 'any'"), patient_name: { type: ["string", "null"], description: "Full name for a new patient, else null" } }, ["service_id", "starts_at", "doctor_id", "patient_name"]),
    strict: true,
  },
  my_appointments: {
    name: "my_appointments",
    description: "Upcoming appointments of this WhatsApp number (ids, service, doctor, local date and time, status).",
    input_schema: obj({}, []),
    strict: true,
  },
  confirm_appointment: {
    name: "confirm_appointment",
    description: "Marks one of this number's upcoming appointments as confirmed by the patient.",
    input_schema: obj({ appointment_id: str("id from my_appointments") }, ["appointment_id"]),
    strict: true,
  },
  cancel_appointment: {
    name: "cancel_appointment",
    description: "Cancels one of this number's upcoming appointments, after the patient clearly asked to cancel.",
    input_schema: obj({ appointment_id: str("id from my_appointments"), reason: str("Short reason in the patient's words") }, ["appointment_id", "reason"]),
    strict: true,
  },
  reschedule_appointment: {
    name: "reschedule_appointment",
    description: "Moves one of this number's upcoming appointments to a free time from find_slots.",
    input_schema: obj({ appointment_id: str("id from my_appointments"), starts_at: str("starts_at from find_slots"), doctor_id: str("doctor_id from the slot, or 'any'") }, ["appointment_id", "starts_at", "doctor_id"]),
    strict: true,
  },
  hand_off: {
    name: "hand_off",
    description: "Passes the chat to a person at the clinic (they get a task and see the chat). After this you stop answering until they hand it back.",
    input_schema: obj({ reason: str("One line for the front desk, in English or Arabic"), urgent: { type: "boolean", description: "true for emergencies or very upset patients" } }, ["reason", "urgent"]),
    strict: true,
  },
  flag_followup: {
    name: "flag_followup",
    description: "Records how the patient answered the clinic's follow-up message. concern and urgent alert the doctor.",
    input_schema: obj({ status: { type: "string", enum: ["ok", "concern", "urgent"] }, summary: str("One short line for the doctor, in the patient's language") }, ["status", "summary"]),
    strict: true,
  },
  send_payment_link: {
    name: "send_payment_link",
    description: "Creates a payment link (card, wallet, Fawry or InstaPay) for a deposit, a package or the balance of an appointment. Put the returned url in your reply.",
    input_schema: obj({ appointment_id: { type: ["string", "null"], description: "id from my_appointments or the booking, or null" }, purpose: { type: "string", enum: ["deposit", "package", "balance"] } }, ["appointment_id", "purpose"]),
    strict: true,
  },
  submit_instapay_proof: {
    name: "submit_instapay_proof",
    description: "The patient sent an InstaPay transfer screenshot. Ask first which InstaPay address or phone they paid from and the amount, then call this. The clinic checks it; tell the patient it's being confirmed.",
    input_schema: obj({ appointment_id: { type: ["string", "null"], description: "Their appointment id, or null" }, amount: { type: "number" }, sender_handle: str("InstaPay address or phone the patient paid from"), image_message_id: { type: ["string", "null"], description: "id of the screenshot message ([image id=...]) or null" } }, ["appointment_id", "amount", "sender_handle", "image_message_id"]),
    strict: true,
  },
};

const MAX_STEPS = 6;

export async function runAgent(opts: {
  stable: StableInput;
  volatile: VolatileInput;
  history: AgentTurn[];
  tools: string[];
  handle: ToolHandler;
}): Promise<AgentResult> {
  if (!env.anthropicApiKey) throw new Error("ai_not_configured");
  const client = new Anthropic({ apiKey: env.anthropicApiKey, maxRetries: 2, timeout: 45_000 });
  const tools = opts.tools.map((t) => TOOL_DEFS[t]!).filter(Boolean);
  const system: Anthropic.TextBlockParam[] = [
    { type: "text", text: stablePrompt(opts.stable), cache_control: { type: "ephemeral" } },
    { type: "text", text: volatilePrompt(opts.volatile) },
  ];
  const messages: Anthropic.MessageParam[] = [];
  for (const h of opts.history) {
    const last = messages[messages.length - 1];
    if (last && last.role === h.role && typeof last.content === "string") last.content += "\n" + h.text;
    else messages.push({ role: h.role, content: h.text });
  }
  if (messages[0]?.role === "assistant") messages.unshift({ role: "user", content: "(The clinic started this chat.)" });
  if (!messages.length || messages[messages.length - 1]!.role !== "user") return { reply: null, inputTokens: 0, outputTokens: 0, toolsUsed: [], refused: false };

  let inputTokens = 0;
  let outputTokens = 0;
  const toolsUsed: string[] = [];
  for (let step = 0; step < MAX_STEPS; step++) {
    const res = await client.messages.create({
      model: env.aiModel,
      max_tokens: 2000,
      system,
      tools,
      tool_choice: { type: "auto" },
      output_config: { effort: "low" },
      messages,
    });
    inputTokens += res.usage.input_tokens + (res.usage.cache_read_input_tokens ?? 0) * 0.1 + (res.usage.cache_creation_input_tokens ?? 0) * 1.25;
    outputTokens += res.usage.output_tokens;
    if (res.stop_reason === "refusal") return { reply: null, inputTokens, outputTokens, toolsUsed, refused: true };
    const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n").trim();
    const calls = res.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
    if (res.stop_reason !== "tool_use" || !calls.length) return { reply: text || null, inputTokens: Math.round(inputTokens), outputTokens, toolsUsed, refused: false };
    messages.push({ role: "assistant", content: res.content });
    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const c of calls) {
      toolsUsed.push(c.name);
      try {
        const out = await opts.handle(c.name, (c.input ?? {}) as Record<string, unknown>);
        results.push({ type: "tool_result", tool_use_id: c.id, content: JSON.stringify(out ?? { ok: true }) });
      } catch (e) {
        results.push({ type: "tool_result", tool_use_id: c.id, content: JSON.stringify({ error: (e as Error).message.slice(0, 300) }), is_error: true });
      }
    }
    messages.push({ role: "user", content: results });
  }
  return { reply: null, inputTokens: Math.round(inputTokens), outputTokens, toolsUsed, refused: false };
}
