# Freelance doctors

A doctor who works at several places (KeClinic clinics, clinics not on KeClinic, hospitals) gets one account in their own name.

## What they get

| | Where |
|---|---|
| Sign up as "freelance doctor" (or open a practice later from the hub) | `/onboarding?as=doctor`, `/sign-up?as=doctor` |
| Their own practice: a solo workspace they own (`clinic_settings.kind = 'solo'`), role `owner,doctor`, booking link on | `createClinicWithTemplates({ kind: "solo" })` |
| One agenda of their own visits at every KeClinic workspace | `/doctor` |
| Earnings per place per month | `/doctor/earnings` |
| Places outside KeClinic with a pay rule (share %, fee per visit, or all theirs) and weekly hours per place | `/doctor/places`, table `doctor_workplace` |
| Personal booking link: patient picks service, then place, then time | `/book/<slug>` |
| WhatsApp button with their number on the booking page; KeChat for automatic WhatsApp booking | `lib/freelance.ts`, `/integrations/kechat` |
| Records shared with them by other clinics | `/doctor/shared` |

## Data ownership (privacy)

The clinic stays the owner of its patients and their records, as the privacy policy says.

- **Joining a clinic needs the doctor's yes.** When a clinic adds an email that already works elsewhere on KeClinic, it creates a `clinic_invite`; the doctor accepts or declines in their hub. Nothing is shared before that.
- **Access ends when they leave.** A doctor sees a clinic's patients only while they are a member. Leaving (`/doctor/places`) or being removed closes it at once. The clinic keeps every record.
- **The hub only reads the doctor's own rows**: their own visits (`provider_user_id = me`) and their own commission line. Never another doctor's data.
- **No double booking, no leak.** Free slots and new bookings check the doctor's visits at every KeClinic workspace, but only start and end times cross over (`busyElsewhere`, `daySlots`).
- **Portable records go through consent.** A clinic can share one patient's medical history with one doctor (`record_share`), read only, after recording how the patient agreed (signed form, witnessed verbal, or patient request). It ends on a date (7 days to 1 year), can be revoked any time, and every open is written to the clinic's audit log (`record_share.opened`). Photos are not shared.
- **Records the doctor writes in their own practice are theirs** (the practice is the data owner, like any clinic).

## Pricing (proposed, free now)

| | Egypt | Saudi |
|---|---|---|
| Freelance doctor plan, per month | 199 EGP | 59 SAR |
| Yearly (10 months) | 1,990 EGP | 590 SAR |
| AI assistant add-on | same per-doctor price as clinics | |

A doctor who only works inside KeClinic clinics pays nothing: the clinic's plan covers them.

### Market check (December 2026), cheapest single-doctor plans

| Product | Market | Price |
|---|---|---|
| [Clinicato](https://clinicato.com/en) | Egypt | 699 EGP / month (1 doctor) |
| [Tabbaba](https://tabbaba.com/en/pricing/) | Egypt | 799 EGP / month (1 doctor) + 2,500 setup; extra doctor 249 |
| [Namra](https://www.getnamra.com/blog/clinic-management-software) | Egypt | from 499 EGP / month |
| [Docistra](https://docistra.com/en) | Egypt | from 999 EGP / month |
| [TabeebPlus](https://tabeebplus.com/en/pricing) | Saudi / Gulf | Solo Doctor $49 / month (~184 SAR) |
| [Sina Clinical](https://sina.stetholink.app/pricing) | Saudi | 29-59 SAR per physician (AI notes only) |
| Clinicea | Saudi / Gulf | $59-89 per practitioner |

**Position**: under half of the cheapest solo plan in each market, and cheaper than one extra doctor seat at Tabbaba. None of these follow a doctor across clinics; they all sell to the clinic.

### Margin (> 95%)

- Variable cost per freelance account is about $0.05 a month (rows and page views on the shared server). 199 EGP ≈ $3.98 and 59 SAR ≈ $15.7, so the margin over variable cost is 98.7% and 99.7%.
- Hosting stays a fixed ~$20 a month for everything. It is carried at 95% by about 135 paying Egyptian freelance doctors or 28 Saudi ones on their own, and sooner together with paying clinics.
- WhatsApp message fees are passed through at cost; AI has its own 5% cap.
- Checked in `apps/platform/src/lib/pricing-freelance.test.ts`.
