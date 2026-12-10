# KeClinic × KeChat: WhatsApp booking integration brief

Hi, this is the KeClinic team (clinic management system in KeFamily, live at app.keclinic.online, Next.js + Postgres, clinics in Egypt and Saudi). We want WhatsApp booking for our clinics to run through KeChat, the same way your Clinicea integration works, but deeper (two-way booking, not just reminders). Please review this and answer the questions at the end.

## Goal for the doctor: connect in 3 steps, under 2 minutes
1. In KeClinic: Integrations → KeChat → "Connect WhatsApp".
2. A KeChat window opens: sign in (or create a workspace right there), scan the QR with the clinic phone or choose an official Meta number. KeChat redirects back to KeClinic with an authorization code. No API key copying.
3. Back in KeClinic: pick which doctors use this number and switch on messages (confirmation, reminder 24h and 2h before, post-visit follow-up and Google review link). A test message goes to the doctor's phone.

One clinic number serves all doctors (we route by each doctor's schedule). A doctor with a private number can connect it for themself only.

## What we need from KeChat
1. **OAuth-style connect**: `GET https://app.kechat.online/oauth/authorize?client_id&redirect_uri&state&scope=messages:send contacts:write webhooks:manage` → redirect to `https://app.keclinic.online/integrations/kechat/callback?code&state` → `POST /oauth/token` returns `{ access_token, refresh_token, workspace_id, phone_numbers[] }`. Token scoped to one workspace.
2. **Send messages**: full docs for `POST /api/v1/messages` (auth header, template variables, interactive buttons, media), error codes, rate limits.
3. **Templates**: an endpoint to create/list templates so we can install the clinic's confirmation/reminder templates on connect (and submit them to Meta for official numbers).
4. **Webhooks to us**: `message.received`, `message.delivered`, `message.read`, `message.failed`, `button.clicked` (with our payload id), `contact.opted_out`. HMAC-SHA256 signature header, retries with backoff, an event id for dedupe.
5. **Booking flow in KeChat** (Option A): a ready "KeClinic booking" flow / AI agent tool that calls our API below.

## What KeClinic exposes to KeChat (per clinic, with the token from step 1)
| Endpoint | Purpose |
|---|---|
| `GET /api/v1/doctors` | Doctors with their services |
| `GET /api/v1/availability?doctor_id&service_id&date` | Free slots for buttons |
| `POST /api/v1/appointments` `{ phone, name?, doctor_id, service_id, starts_at, source:"whatsapp" }` | Create booking; patient found or created by phone |
| `POST /api/v1/appointments/{id}/confirm` · `/reschedule` · `/cancel` | From reminder buttons |
| `POST /api/v1/leads` `{ phone, name?, message, source:"whatsapp" }` | Inbound chat from an unknown number goes to our CRM |
| Webhook to KeChat: `appointment.created/updated/cancelled/completed`, `invoice.paid` | So KeChat schedules confirmation, reminders, follow-up |

All signed with HMAC both ways. We also keep an outbox (`crm_message`) for recalls and campaigns that we send through `POST /api/v1/messages`.

## Who builds what (pick one)
- **Option A (our preference)**: KeChat adds "KeClinic" to its marketplace and builds the booking flow/agent on our API. We build our API, webhooks and the connect screen.
- **Option B**: We build everything on KeChat's public API; KeChat only provides OAuth + full API/webhook docs.

## Business
Every connected clinic is a new KeChat subscriber (from $19/month). We show KeChat as the recommended WhatsApp option in our marketplace. Our hosting must stay ~$20/month, so nothing heavy on our side: a cron worker in the app process.

## Please answer
1. Option A or B? Rough timeline?
2. Do you have (or can you add) OAuth connect? If not, what's the auth header and key format?
3. Full API + webhook docs link, rate limits, signature scheme.
4. Can the AI agent call external tools (our availability/booking endpoints)?
5. QR numbers: any limits on interactive buttons or template messages vs. official numbers?
6. Can we get a test workspace + client_id/secret for app.keclinic.online?
