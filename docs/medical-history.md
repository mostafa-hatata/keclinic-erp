# Medical history and AI assistant

## What it is
The patient page (`/patients/[id]`) has a medical record for clinical staff (owner, admin, doctor; never reception or accountant, permission `medical`).

- **Standing info**: allergies, chronic conditions, current medications, blood type, skin type (Fitzpatrick) — `medical_profile`.
- **Timeline**: one line per thing done — `medical_entry`, with `specialty` (general / dental / aesthetics) and structured `data` per kind:
  - dental `tooth`: FDI teeth, condition (caries, filling, root canal, crown…), planned or done, surfaces → drives the tooth chart and the open treatment plan.
  - aesthetics `aesthetic`: areas, product, units, lot, device, fluence, spot, session number.
  - general: note, diagnosis, prescription (dose, frequency, duration), vitals.
  - Lines are never deleted, only struck out (`voided_at`) and audited.
- **Next due**: each line can carry `next_due_on`. If left empty, a typical interval is suggested from the title (Botox 4 months, filler 9, laser 6 weeks, scaling 6 months…; `lib/medical/chart.ts`).
- **Photos**: before / after / progress / X-ray, resized in the browser, stored in Postgres (`patient_photo`, so they're in the nightly backup), served only to clinical staff of the same clinic.
- Which charts a clinic sees comes from its specialties: dental → dental; aesthetics or dermatology → aesthetics; everyone gets general.

## "Before you see the patient" brief
Built with plain rules (`lib/medical/brief.ts`), free and instant: last visit, last time of each treatment with its details, what is due or overdue, open dental plan, diagnoses, recent prescriptions, latest vitals.

## AI summary (optional module `ai_assistant`)
- Off by default. Owner/admin turns it on in Settings; the super admin can also toggle it per clinic.
- Needs `ANTHROPIC_API_KEY` in Coolify (platform service). Model `AI_MODEL` (default `claude-haiku-5-5`).
- Runs only when a doctor presses the button. Cached per patient and language in `ai_summary`, keyed by a hash of the exact input: pressing again without changes costs nothing.
- Cost guards: a spend cap per doctor per month (`AI_USD_CAP` in `lib/pricing.ts`: $0.14 in Egypt, $0.50 in Saudi Arabia, i.e. 5% of the add-on price so margin stays above 95%; override with `AI_USD_CAP_PER_DOCTOR`), tracked in micro-dollars in `counter` (`ai$:<userId>:YYYY-MM`), plus `AI_MONTHLY_LIMIT_PER_CLINIC` (default 300 summaries). Each summary is roughly 2-5k input tokens and under 1k output, about $0.001 with Haiku, so $0.14 is ~150 summaries.
- Also set a monthly spend limit on the Claude Console as a hard stop.
- Privacy: `lib/medical/ai-input.ts` is the only place that builds what is sent. No name, phone, email, birth date (age only) or photos. Disclosed in the privacy policy.
