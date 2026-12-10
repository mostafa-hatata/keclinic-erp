# KeClinic → KePixel: what you asked for and what we built

Thanks. Egypt first works for us. Our side is built and tested against a mock of your planned endpoints, and switches on in production as soon as we have the client credentials (17 Dec).

## 1. Redirect URI to register
- `https://app.keclinic.online/integrations/kepixel/callback`
- `http://localhost:3001/integrations/kepixel/callback` (local development)
We send PKCE S256 (always) and `state`. We assume `GET {base}/oauth/authorize` and `POST {base}/oauth/token` (paths are configurable on our side, tell us if they differ).

## 2. What we expect back from the token exchange
`{ api_key (or access_token), workspace: { id, name }, signing_secret? }`. We store the key encrypted, scoped to one clinic. Please confirm the field names and whether a separate `signing_secret` is issued for `X-KePixel-Signature` (until then we sign with the key itself).

## 3. Events we send
`POST {base}/api/v1/partners/keclinic/events` with `Authorization: Bearer <key>`, `X-KePixel-Timestamp` (unix seconds) and `X-KePixel-Signature: sha256=<hex HMAC-SHA256(secret, timestamp + "." + raw_body)>`. Please confirm that string format matches yours.
Body: `{ "events": [ … up to 100 … ] }`. A 503, a 5xx or a network error retries the whole batch (1 m, 5 m, 15 m, 1 h … 24 h); `rejected[]` entries are not retried.

```jsonc
{ "event_id": "iev_…",                 // stable across retries
  "event_name": "lead|appointment_booked|appointment_attended|purchase|appointment_cancelled|no_show",
  "occurred_at": "2026-12-10T13:46:36Z",
  "consent": "granted|denied",         // clinic-level switch for now (see 5)
  "user_data": { "ph": "<sha256 of E.164>", "em": "<sha256 of lower-case email>", "external_id": "pat_…|lead_…" },
  "attribution": { "fbc", "fbp", "fbclid", "gclid", "gbraid", "wbraid", "ttclid", "sc_click_id", "ctwa_clid", "kp_ref", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term" },  // only the ones we have
  "lead_id": "lead_…", "patient_id": "pat_…", "appointment_id": "apt_…",
  "order_id": "inv_…",                 // purchase only (invoice id)
  "value": 1500, "currency": "EGP",
  "service": "Aesthetic consultation", "doctor": "Dr. Mona", "source": "whatsapp" }
```
Attribution comes from the CRM lead linked to the patient (by patient id, else by phone). WhatsApp leads carry `ctwa_clid` (from KeChat's `referral`) and any `KP-XXXXXXXX` code found in the first message.

## 4. Campaign spend
We call `GET {base}/api/v1/partners/keclinic/reports/campaigns?from=YYYY-MM-DD&to=YYYY-MM-DD` once a day per clinic (last 30 days) and accept either a bare array or `{ campaigns: [...] }` of `{ platform, campaign_id, campaign_name, date, spend, currency, clicks, impressions }`. Stored per clinic per day for cost-per-patient in our CRM. If you also return your computed per-campaign numbers, tell us the field names and we will show them.

## 5. Consent
For now each clinic ticks "our privacy notice covers ad measurement and patients agreed" in KeClinic. Without it every event goes as `consent: "denied"` (your reports only). A per-patient flag comes later; tell us if you need it before launch.

## 6. Data we never send
No medical history, notes, photos or diagnoses. Phone and email only hashed. Saudi clinics cannot connect until you tell us in-Kingdom storage is ready.

## 7. Open questions
1. Exact OAuth paths and token response fields (2).
2. Signature string format and secret (3).
3. Snippet for landing pages (`kepixel.getContext()` + the `KP-` code): send it with the docs and we will add it to our booking page.
