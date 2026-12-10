# KeClinic public API v1 (for partners)

Base URL: `https://app.keclinic.online/api/v1`
Auth: `Authorization: Bearer kck_…` (one key per clinic connection; KeClinic gives it to KeChat on connect, see below).
Errors: `{ "error": "<code>", "message": "…" }`. Limit: 120 requests/min per key (`429 rate_limited` + `Retry-After`).
Times are ISO 8601 UTC (`starts_at`), plus `local_date` / `local_time` in the clinic's `timezone`. Money is a number in the clinic `currency` (EGP / SAR).

## Endpoints

| Method | Path | What |
|---|---|---|
| GET | `/clinic` | `{ name, country, city, phone, timezone, currency, today }` |
| GET | `/doctors` | `{ doctors: [Doctor] }`: bookable doctors (only the ones the clinic picked for this number, if any) |
| GET | `/availability/days?service_id&doctor_id=(id\|any)&from=YYYY-MM-DD&days=7` | `{ timezone, service_id, days: [{ date, free_slots }] }` (max 14 days, only days with slots) |
| GET | `/availability?service_id&date=YYYY-MM-DD&doctor_id=(id\|any)` | `{ date, timezone, service_id, duration_minutes, slots: [Slot] }` |
| POST | `/appointments` | Book. Body `{ phone, name?, service_id, doctor_id? ("any"), starts_at, source? ("whatsapp"), notes? }` → `201 Appointment`. Header `Idempotency-Key` makes retries return the same booking (`200`, `Idempotent-Replay: true`). |
| GET | `/appointments?phone=+20…` | `{ appointments: [Appointment] }` upcoming (booked/confirmed) for that phone |
| GET | `/appointments/{id}` | `Appointment` |
| POST | `/appointments/{id}/confirm` | → `Appointment` (status `confirmed`). Safe to repeat. |
| POST | `/appointments/{id}/reschedule` | Body `{ starts_at, doctor_id? }` → `Appointment` (back to `booked`) |
| POST | `/appointments/{id}/cancel` | Body `{ reason? }` → `Appointment` (status `cancelled`). Safe to repeat. |
| POST | `/leads` | Unknown number wrote in. Body `{ phone, name?, message?, source? ("whatsapp"), ctwa_clid?, kp_ref?, utm? }` → `201 { id, created: true }` or `200 { id, created: false }` (deduped by phone) |

Error codes: `invalid_token` 401, `clinic_suspended` 403, `invalid_query` / `invalid_body` / `invalid_phone` / `invalid_starts_at` 400, `service_not_found` / `doctor_not_found` / `appointment_not_found` 404, `slot_taken` / `too_many_bookings` / `not_open` 409, `rate_limited` 429.
Phones: send E.164 (`+201001234567`); local Egyptian `01…` and Saudi `05…` are also accepted.

## Shapes

```jsonc
// Doctor
{ "id": "usr_…", "name": "Dr. Mona", "title": "Dermatologist",
  "services": [{ "id": "svc_…", "name_ar": "استشارة تجميل", "name_en": "Aesthetic consultation", "specialty": "aesthetics",
                 "duration_minutes": 15, "price": 500, "currency": "EGP" }] }

// Slot
{ "doctor_id": "usr_…", "starts_at": "2026-12-12T10:00:00.000Z", "ends_at": "2026-12-12T10:15:00.000Z", "local_time": "12:00" }

// Appointment
{ "id": "apt_…", "status": "booked|confirmed|arrived|in_session|completed|cancelled|no_show",
  "starts_at": "…Z", "ends_at": "…Z", "local_date": "2026-12-12", "local_time": "12:00", "timezone": "Africa/Cairo",
  "doctor": { "id": "usr_…", "name": "Dr. Mona" },
  "service": { "id": "svc_…", "name_ar": "…", "name_en": "…", "duration_minutes": 15 },
  "price": 500, "currency": "EGP",
  "patient": { "id": "pat_…", "name": "Mona", "phone": "+201007778889" },
  "source": "whatsapp", "notes": null,
  "clinic": { "name": "…", "city": "Cairo", "phone": "…" } }
```

## Webhooks KeClinic sends (to the URL KeChat gives in the token response)

Events: `appointment.created`, `appointment.updated` (confirmed, moved, or doctor changed), `appointment.cancelled`, `appointment.completed`, `appointment.no_show`, `invoice.paid`.
Only for doctors the clinic picked for that number.

Headers: `X-KeClinic-Event-Id` (dedupe key, stable across retries), `X-KeClinic-Event`, `X-KeClinic-Timestamp` (unix seconds), `X-KeClinic-Signature: sha256=<hex HMAC-SHA256(secret, timestamp + "." + raw_body)>`.
Retries on non-2xx or 10 s timeout: 1 m, 5 m, 15 m, 1 h, 3 h, 6 h, 12 h, 24 h, then dropped.

```jsonc
{ "id": "iev_…", "type": "appointment.created", "created_at": "…Z", "clinic_id": "org_…", "connection_id": "icn_…",
  "notify": { "confirmation": true, "reminder24h": true, "reminder2h": true, "followUp": true },  // the clinic's switches
  "data": Appointment }          // invoice.paid: { id, number, status, total, paid, currency, appointment_id, patient, issued_at, paid_at }
```

## Webhooks KeClinic receives from KeChat

`https://app.keclinic.online/api/integrations/kechat/webhook/{connection_id}` (we register it with `PUT /api/v1/webhook` on connect and keep the secret).
Verified with `X-KeChat-Signature` / `X-KeChat-Timestamp` (5-minute window), deduped by `X-KeChat-Event-Id`.
Handled: `message.received` (unknown number → CRM lead with `ctwa_clid` from `referral` and any `KP-XXXXXXXX` code in the text; known patient → note on their timeline), `message.delivered` / `message.read` / `message.failed` (by `reference` = our message id), `contact.opted_out` (audit log). Others are accepted and ignored.

## How KeClinic gets the key to KeChat

Right after the OAuth token exchange KeClinic calls, with the doctor's KeChat token:
`POST https://app.kechat.online/api/v1/integrations/keclinic`
```json
{ "api_base_url": "https://app.keclinic.online/api/v1", "api_key": "kck_…", "clinic_id": "org_…", "connection_id": "icn_…" }
```
If that call fails (not live yet), KeClinic issues a fresh key and retries every 5 minutes while the connection waits.

## Outbound messages from KeClinic

CRM recalls and campaigns go through `POST /api/v1/messages` (`type: "text"`, `reference` = our message id, `Idempotency-Key` = the same id).

## Webhooks to a clinic's own endpoints (Zapier, Make, n8n)

Clinics add up to 5 endpoints in Integrations → Webhooks & API, and choose events (none = all):
`appointment.created`, `appointment.updated`, `appointment.cancelled`, `appointment.completed`, `appointment.no_show`, `invoice.paid`, `lead.created`. A "Send test" button posts `ping`.

Body: `{ id, type, created_at, clinic_id, connection_id, data }`, with `data` in the same shapes as above. Headers and signature are the same as KeChat's: `X-KeClinic-Event`, `X-KeClinic-Event-Id`, `X-KeClinic-Timestamp`, `X-KeClinic-Signature: sha256=<hex HMAC-SHA256(secret, timestamp + "." + raw body)>`. The secret (`whsec_…`) is shown once. Any 2xx is success; anything else is retried on the same schedule (1m … 24h), and redirects are not followed. Only public https URLs are accepted.

Clinics can also create clinic-wide API keys there (`kck_…`, shown once, revocable) for the endpoints above.
