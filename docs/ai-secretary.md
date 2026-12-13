# AI WhatsApp secretary and post-visit follow-ups (through KeChat)

Paid add-on `ai_secretary` (opt-in, like `ai_assistant`). Needs `ANTHROPIC_API_KEY` and a live KeChat connection.

## How a message flows

1. KeChat calls `POST /api/integrations/kechat/webhook/{connection}` with `message.received`.
2. The route keeps its old work (lead in the CRM, activity on the patient) and calls `recordInbound` (`server/secretary/inbox.ts`): the message is stored in `wa_message`, and 4 s later (patients send bursts) `processConversation` answers.
3. `processConversation` claims the chat (`locked_until`, so two instances never answer twice), checks the add-on, the clinic's switches, the monthly cap and the per-chat reply cap, then runs `runAgent` (`server/secretary/agent.ts`): Claude Haiku, effort low, up to 6 tool steps.
4. Tools (`server/secretary/tools.ts`) reuse the public API's booking functions (`server/integrations/booking-api.ts`), scoped to that phone number: the AI can only see, confirm, cancel or move this number's own upcoming appointments.
5. The reply goes back through `sendKeChatMessage` with our `wam_…` id as `reference` (delivery webhooks update it).
6. The worker (`integrationsTick`) answers anything missed after 15 s (`answerMissed`).

## Hand-off

`hand_off` tool, the monthly cap, a long chat (15 AI replies in 24 h) or no answer from the AI: the chat goes to mode `human`, a CRM task (type `whatsapp`) is created (assigned to `secretary_settings.handoff_user_id` if set; unknown numbers also become a lead). Staff answer from `/secretary/<id>`. The AI takes over again after 12 h without a staff message, or when someone presses "Hand back".

## Follow-ups

`followup_rule` per specialty (defaults in `lib/secretary/followups.ts`, loaded once per clinic by key). The worker plans one `followup_send` per rule per completed visit (last 14 days) and sends it at 11:00 clinic time, `after_days` after the visit. A reply within 4 days is read by the AI (`flag_followup`): `concern`/`urgent` create a CRM task for the visit's doctor and show on `/secretary/followups` and as a sidebar badge. While our follow-ups are on, the KeChat webhook body sends `notify.followUp = false` so KeChat doesn't send its own.

## Payments in the chat

`server/secretary/payments.ts` is an adapter: when the payments module registers (`setPaymentsAdapter`), the AI gets `send_payment_link` and `submit_instapay_proof` (InstaPay screenshot + the address/phone the patient paid from). Without it those tools are not offered.

## Price and cost

`lib/pricing-secretary.ts`: EG 199 EGP with 90 conversations then 2 EGP each; SA 49 SAR with 300 then 0.15 SAR. A conversation = one patient's 24 h with at least one AI reply. Estimated AI cost ≈ $0.004 a conversation, so cost stays ≤ 10% of the price (Mostafa's 90% margin rule; a test enforces it). Usage per month: `counter` keys `sec:conv:<YYYY-MM>` and `sec$:<YYYY-MM>` (micro-USD). The website card (`apps/web` `SECRETARY_ON_SITE`) stays hidden until KeChat is live.

## Testing without KeChat

Settings tab → "Test the secretary": the conversation uses phone `test:<userId>`; reads are real (free times, services), writes are simulated, nothing is sent.
