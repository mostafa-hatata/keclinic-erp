# Around the visit: what each person needs

Built from walking through each person's day (December 2026). Code: `packages/db/src/schema-care.ts`, `apps/platform/src/server/actions/care.ts` (staff), `apps/platform/src/server/actions/portal-care.ts` (patient, no sign-in), `apps/platform/src/lib/care.ts` (pure helpers, tested), texts in `lib/dict-care.ts`.

| Who | Need | Where |
|---|---|---|
| Patient | Fill in allergies, conditions, medicines and the complaint before coming | Portal → `/p/<token>/intake`. Max 3 unreviewed forms per patient. |
| Patient | Move a visit without calling | Portal → `/p/<token>/reschedule/<id>`: same doctor and duration, free times only, ≥2 h ahead, next 14 days. |
| Patient | Get their prescription and papers again | Portal lists prescriptions and non-void documents, each printable. |
| Patient | Say how the visit went | Portal asks to rate completed visits of the last 30 days, once each. ≤3 stars opens a CRM task (if CRM is on). |
| Doctor | Write a prescription fast and safely | `/patients/<id>/rx`: up to 12 lines, saved prescriptions ("favorites") per doctor, allergy check against the standing profile (direct names + drug families: penicillin, sulfa, NSAIDs, cephalosporins, local anaesthetics) that needs an explicit "I'm sure". Lines are `medical_entry` rows of kind `prescription` sharing `data.rxId`. |
| Doctor | Sick leave, medical report, referral letter | `/patients/<id>/documents`, numbered per clinic (`counter` key `medical_document`), voided not deleted. |
| Doctor | Days off | `/time-off`. A doctor adds their own; owners/admins anyone. `daySlots()` returns nothing on those days, so online booking, KeChat API booking and portal rescheduling skip them. Clashing booked visits are counted on the page. |
| Nurse / assistant | Prepare the patient | New role `nurse`: patient read/update, all appointments, medical read/write, no money. Vitals form on waiting/inside cards at `/reception`, saved as a `vitals` entry linked to the visit. |
| Reception | Know who needs special care | Patient alert + tags (`patient.alert`, `patient.tags`) on the profile and on reception cards. Reception also sees "form ready" when an intake is waiting. |
| Owner | Satisfaction per doctor | `/feedback` (report:read): average, net satisfaction, per doctor, unhappy list with "we called them". |
| Owner | Who did what | `/activity` (team:manage): the audit log with area and person filters, 100 per page. |

## No-show prediction and QR prescriptions (December 2026)

Code: `lib/no-show.ts` (score, pure, tested), `server/no-show.ts`, `lib/rx-schedule.ts` (medicine times, tested), `server/rx.ts`, `server/actions/noshow-rx.ts`, texts in `lib/dict-noshow-rx.ts`, schema `schema-noshow.ts` and `schema-rx.ts` (migration 0015).

| Who | Need | Where |
|---|---|---|
| Reception / owner | Know which visits will likely be missed and act | `/no-show` (appointment:read_all): score 0-100 with reasons, extra confirmation, deposit request, waitlist standby. Badge on `/reception` cards. Settings: auto-confirm, high-risk and deposit levels (`no_show_setting`). |
| Patient | Confirm attendance | Portal button "Confirm I'm coming" sets the visit to `confirmed`. |
| Automation | Extra confirmation the day before | Minute tick (`noShowAutoTick`, every 15 min): high-risk, unconfirmed visits 18-30 h away get one WhatsApp through KeChat. Only for clinics with an active KeChat connection. |
| Doctor | Prescription the pharmacy can verify | Every sheet has a `prescription` record (number per clinic, QR code). `issuePrescription()` in `packages/db` is the one way to issue one (form, voice, AI). Older sheets get a record on first view (`ensurePrescription`). |
| Pharmacy | Check and dispense | `/v/<code>` (public): clinic, doctor, date, first name + initial, medicines; "Mark as dispensed" with the pharmacy name. Voided lines void the sheet. |
| Patient | Prescription on WhatsApp and medicine reminders | Through KeChat (falls back to a wa.me link for sending). Reminders read frequency/duration ("مرتين يومياً", "كل 8 ساعات", "أسبوع"), max 30 days / 90 messages, dropped if more than an hour late. The patient can stop them from the portal. |
