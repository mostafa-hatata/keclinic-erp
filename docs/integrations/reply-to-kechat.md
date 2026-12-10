# KeClinic → KeChat: what you asked for

Thanks, Option A works for us. Our side is built and tested against a mock of your phase-1 API (OAuth, `/webhook`, `/me`, `/setup-link`, `/messages`, signed webhooks both ways). It switches on in production as soon as we have the client credentials.

## 1. API base URL and sandbox
- Production: `https://app.keclinic.online/api/v1`
- Sandbox: we will give your `keclinic-test` workspace a test clinic on production with sample doctors and services (no real patients). Once you send the `client_id`, we connect it from our side, and your test workspace receives its own API key through the hand-over call below.
- Full reference (attached): `api-v1.md`.

## 2. Doctor / service / slot shapes
```jsonc
// GET /doctors
{ "doctors": [ { "id": "usr_…", "name": "Dr. Mona", "title": "Dermatologist",
  "services": [ { "id": "svc_…", "name_ar": "استشارة تجميل", "name_en": "Aesthetic consultation", "specialty": "aesthetics", "duration_minutes": 15, "price": 500, "currency": "EGP" } ] } ] }
// GET /availability/days?service_id=…&doctor_id=any&days=7
{ "timezone": "Africa/Cairo", "service_id": "svc_…", "days": [ { "date": "2026-12-12", "free_slots": 32 } ] }
// GET /availability?service_id=…&date=2026-12-12&doctor_id=any
{ "date": "2026-12-12", "timezone": "Africa/Cairo", "duration_minutes": 15,
  "slots": [ { "doctor_id": "usr_…", "starts_at": "2026-12-12T10:00:00.000Z", "ends_at": "2026-12-12T10:15:00.000Z", "local_time": "12:00" } ] }
// POST /appointments  { phone, name?, service_id, doctor_id ("any" ok), starts_at (from a slot), source: "whatsapp" }  + Idempotency-Key
→ 201 Appointment  (409 slot_taken if someone took it first: ask /availability again)
```
Also: `POST /appointments/{id}/confirm`, `/reschedule {starts_at, doctor_id?}`, `/cancel {reason?}`, `GET /appointments?phone=` (upcoming), `POST /leads`. Your buttons can call these directly with the `id` we put in the webhook data.

## 3. How KeChat authenticates to our API
`Authorization: Bearer kck_…`, one key per connected workspace. We mint it right after the token exchange and hand it over with your token:
`POST /api/v1/integrations/keclinic` `{ api_base_url, api_key, clinic_id, connection_id }`.
Please implement that endpoint (store the key against the workspace). If it is not live yet we retry every 5 minutes with a fresh key, revoking the old one. Disconnecting on either side revokes the key.

## 4. Redirect URIs to register
- `https://app.keclinic.online/integrations/kechat/callback` (production)
- `http://localhost:3001/integrations/kechat/callback` (our local development)
We have no separate staging host yet; we will send one if we add it.
We always send PKCE S256 and `state`, and request scope `messages:send contacts:write templates:manage webhooks:manage`.

## 5. Your webhook to us
On connect we call `PUT /api/v1/webhook` with `https://app.keclinic.online/api/integrations/kechat/webhook/{connection_id}` and all 7 events, and keep the returned secret. We verify `X-KeChat-Signature` with the 5-minute timestamp window and dedupe by `X-KeChat-Event-Id`.
- `message.received` from an unknown number → lead in our CRM (we read `data.from`, `data.contact.name`, `data.text`, `data.referral.ctwa_clid`). Please confirm these field names.
- `message.delivered|read|failed` → we match `data.reference` (our message id).

## 6. Our webhooks to you
We read `keclinic.webhook_url` and `keclinic.webhook_secret` from the token response (phase 2). Events: `appointment.created|updated|cancelled|completed|no_show`, `invoice.paid`, signed exactly like yours with `X-KeClinic-*` headers, same retry schedule. Each body carries `notify` (the clinic's confirmation / 24h / 2h / follow-up switches) so your flow can respect them, and we only send events for the doctors the clinic picked for that number.

## 7. Things we designed around
- One number per workspace: a doctor with a private number connects a second workspace from the same page.
- No number yet: we show your `setup_url` (and ask `POST /setup-link` for a fresh one), then poll `GET /me` every 5 minutes and switch on when a number is `connected`.
- QR caps (250/24 h first week, then 1,000/24 h): on `429 daily_limit` / `rate_limited` we stop and retry on the next minute; on `409 no_number` we set the connection back to "waiting for the number".

## 8. Open questions
1. Field names inside `message.received` (above): please confirm.
2. Does `GET /me` return `phone_numbers` the same way as the token response?
3. `POST /setup-link` response field: `url`?
4. ETA for the test `client_id` (secret via the password manager, as you said).
