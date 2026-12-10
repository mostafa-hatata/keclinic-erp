# KeClinic × KePixel: ad-to-booking attribution brief

Hi, this is the KeClinic team (clinic management system in KeFamily, live at app.keclinic.online, Next.js + Postgres, clinics in Egypt and Saudi). We want every clinic to see the **real cost per patient for each campaign**, and we want the ad platforms to optimise for real bookings and paid visits, not form fills. KePixel is the natural engine for this. Please review and answer the questions at the end.

## Goal for the doctor: connect in 2 steps
1. KeClinic → Integrations → KePixel → "Connect" → sign in to KePixel (or create an account) → redirect back with an authorization code.
2. Pick which ad accounts (Meta, Google, TikTok, Snap) belong to this clinic. Done. From then on the dashboard shows cost per lead, per booking and per paid patient for each campaign.

## Events KeClinic will send to KePixel (server-side)
| Event | When | Key fields |
|---|---|---|
| `lead` | New CRM lead (website form, WhatsApp, Meta lead form) | `lead_id`, phone, email?, source, utm_*, click ids |
| `appointment_booked` | Booking created | `appointment_id`, `lead_id?`, `patient_id`, service, doctor, value (price) |
| `appointment_attended` | Visit marked completed | `appointment_id` |
| `purchase` | Invoice paid | `invoice_id`, value, currency (EGP/SAR), items |
| `appointment_cancelled` / `no_show` | Status change | `appointment_id` |

Every event: `event_id` (for dedupe with any browser pixel), `event_time`, `clinic_id`, identity (SHA-256 normalised phone in E.164 and email), and the click ids and UTMs we captured on the first touch (`fbclid`/`fbc`/`fbp`, `gclid`/`gbraid`/`wbraid`, `ttclid`, `ScCid`, `utm_source/medium/campaign/content/term`). Consent flag per patient.

Proposed endpoint: `POST https://api.kepixel.online/v1/events` with a per-clinic token, batch of up to 100 events, HMAC signature, 2xx = accepted. We retry with backoff from an outbox table.

## What we need back from KePixel
1. **OAuth-style connect** (authorize → callback `https://app.keclinic.online/integrations/kepixel/callback` → token scoped to one KePixel workspace).
2. **Forwarding** of our events to Meta CAPI, Google Ads offline/enhanced conversions, TikTok Events API and Snap CAPI with proper mapping (`purchase` with value = paid invoice).
3. **Click-id capture**: a small JS snippet or redirect link for clinic landing pages and the WhatsApp "click to chat" button, so the click id travels into the lead (we store it on the lead).
4. **Spend back to us**: `GET /v1/reports/campaigns?from&to` → `[{ platform, campaign_id, campaign_name, spend, currency, clicks, impressions }]` per clinic, so KeClinic can compute cost per patient against its own bookings and revenue (or KePixel computes it and we just show it).
5. Docs for identity resolution and attribution window, so our numbers match yours.

## Business
Every connected clinic is a KePixel customer. KeClinic shows KePixel as the recommended analytics in its marketplace. Our hosting must stay ~$20/month, so we only push events from an outbox and pull a daily report.

## Please answer
1. Does `/v1/events` (or similar) exist today? Auth, schema, rate limits, docs link?
2. OAuth connect: exists or can be added? Timeline?
3. Which platforms do you forward to today, and with what value mapping?
4. Can you return campaign spend per clinic (or computed cost per booking/patient)?
5. Recommended way to capture click ids on WhatsApp click-to-chat ads.
6. A test workspace + client_id/secret for app.keclinic.online?
