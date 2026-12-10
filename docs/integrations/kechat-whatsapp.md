# WhatsApp booking with KeChat

Status: KeChat agreed to Option A (see reply in the thread). KeClinic's side is built: public API (`api-v1.md`), OAuth connect, signed webhooks both ways, outbox worker. It switches on when `KECHAT_CLIENT_ID` / `KECHAT_CLIENT_SECRET` are set.

## What KeChat already has (from kechat.online, Dec 2026)

- WhatsApp by QR scan (like WhatsApp Web) or the official Meta Cloud API, plus Instagram, Messenger and Telegram.
- A shared inbox, flows, an AI agent that can book appointments, broadcasts to opted-in contacts, templates.
- A marketplace with WooCommerce, WordPress, Shopify and **Clinicea** (bookings send confirmations and reminders).
- REST API (`POST /api/v1/messages` with `to` + `template`), per-workspace API keys made in Settings, webhooks (`message.delivered`, incoming messages).
- Not public: auth header, full endpoint list, webhook signatures, rate limits. We need these from their team.
- Price: $19/month for one number, $29 for two, $49 unlimited. QR-number campaigns +$12/month.

## The doctor's flow (3 steps, under 2 minutes)

1. In KeClinic: **Integrations → KeChat → Connect WhatsApp**.
2. A KeChat popup opens: sign in, or create the workspace on the spot, then scan the QR with the clinic phone (or pick an official number). KeChat sends us back a token. No API key to copy.
3. Back in KeClinic: pick which doctors use this number and switch on the messages (confirmation, reminder 24h and 2h before, follow-up and review link). Done. A test message goes to the doctor's own phone.

One clinic number serves every doctor (bookings route by each doctor's schedule). A doctor with a private number repeats step 2 for that doctor only.

## Who builds what

Option A (preferred, matches how Clinicea works today): **KeChat adds "KeClinic" to its marketplace** and builds the booking flow on top of our API.
Option B: **we build it** on KeChat's public API and webhooks.

Either way the contract is the same:

| Direction | What | Notes |
|---|---|---|
| KeChat → KeClinic | OAuth-style connect: `GET /integrations/kechat/callback?code=…` | Returns workspace id + scoped token. Stored encrypted per clinic. |
| KeChat → KeClinic | `GET /api/v1/availability?doctor&service&date` | Free slots, so the bot or AI agent can offer buttons. |
| KeChat → KeClinic | `POST /api/v1/appointments` | Creates the booking (patient found or created by phone). |
| KeChat → KeClinic | `POST /api/v1/appointments/{id}/confirm` · `/reschedule` · `/cancel` | From the reminder buttons. |
| KeChat → KeClinic | Inbound chat from a new number | Calls `createLead(source: "whatsapp")` in the CRM. |
| KeClinic → KeChat | Webhook `appointment.created / updated / cancelled / completed` | KeChat schedules confirmation, reminders, follow-up. |
| KeClinic → KeChat | Outbox: rows in `crm_message` with status `queued` | A small worker sends them with `POST /api/v1/messages` and calls `markMessage`. |

Security: HMAC-signed webhooks both ways, tokens scoped to one clinic, patient consent recorded at first message (KeChat already records consent per contact).

Cost to us: no new server. The worker runs inside the existing app process (cron every minute), so hosting stays around $20/month.

## Explainer video (60 seconds, screen recording + voice in Egyptian Arabic)

| # | Screen | Voice |
|---|---|---|
| 1 | Doctor's phone: a patient message "عايز أحجز" | "مريضك بيكلمك على واتساب؟ خليه يحجز من هناك على طول." |
| 2 | KeClinic → Integrations → KeChat card | "من كي كلينك ادخل على التكاملات واختار كي شات." |
| 3 | Click "وصّل واتساب", KeChat popup, sign in | "سجّل دخول بحساب كي شات، أو اعمل حساب في ثانية." |
| 4 | QR on screen, phone scanning | "امسح الكود من موبايل العيادة، زي واتساب ويب." |
| 5 | Pick doctors + toggle messages, test message arrives | "اختار الدكاترة والرسايل، وجرّب رسالة على موبايلك." |
| 6 | Patient side: buttons for doctor, day, time; confirmation | "المريض يختار الدكتور والميعاد من أزرار، ويوصله تأكيد." |
| 7 | Calendar in KeClinic with the new booking | "والحجز ينزل في الكالندر لوحده." |
| 8 | Reminder with Confirm / Reschedule | "وقبل الميعاد بيوم يوصله تذكير. أقل غياب، أكتر حجوزات." |
| 9 | Logo lockup KeClinic × KeChat | "كي كلينك وكي شات. ابدأ ببلاش." |

We record it once the connector works; until then the in-app page (`/integrations/kechat`) shows the same three steps.
