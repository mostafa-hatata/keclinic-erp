# KeClinic ERP: Product requirements (draft v0.1, 9 Dec 2026)

## 1. Vision
The easiest clinic system in the region: a clinic signs up, picks its specialty, and is booking patients the same day.
Its edge over Clinicea, Zenoti, Jane and Clinicy is one connected journey: **ad, booking, visit, follow-up, return on spend**,
in Arabic, on WhatsApp (KeChat) with tracking (KePixel).

## 2. Who it is for
- Any outpatient clinic, single doctor to multi-branch chains.
- Start: aesthetics (derma, laser, injectables, slimming) and dental.
- Then: dermatology, physiotherapy, ophthalmology, pediatrics, OB/GYN, general practice, nutrition, psychology.
- Markets: Egypt (EGP, Egyptian Tax Authority e-receipt) and Saudi Arabia (SAR, VAT 15%, ZATCA e-invoicing, NPHIES insurance).

## 3. Users and their one main screen
| Role | Main screen | Top jobs |
|---|---|---|
| Receptionist | Today board | Book, confirm, check in, take payment |
| Doctor | My day (mobile first) | See patient, chart, prescribe, plan next session |
| Nurse / assistant | Session sheet | Consumables used, photos, vitals |
| Call center / sales | Leads inbox | Answer WhatsApp, convert lead to booking |
| Clinic owner | Owner dashboard | Revenue, no-shows, cost per patient by channel |
| Accountant | Cashbox and invoices | Daily close, tax invoices, doctor commissions |

## 4. Onboarding (target: under 10 minutes)
1. Sign up with phone number (WhatsApp OTP) or email.
2. Choose country (Egypt / Saudi), language (Arabic / English), currency set automatically.
3. **Choose specialty (one or more)**: aesthetics, dental, derma, physio, general, ... Each choice loads a ready template:
   services with typical durations, chart forms, consent forms, packages, reminder messages, reports.
4. Add doctors and rooms/devices (or skip, edit later).
5. Connect WhatsApp (KeChat) and optional tracking (KePixel).
6. Optional import: Excel, or directly from Clinicea.
7. Land on a pre-filled calendar with a guided first booking.
See [onboarding-specialties.md](onboarding-specialties.md).

## 5. Modules
### Phase 1 (MVP)
1. **Calendar and appointments**: drag and drop, doctors, rooms, devices, waitlist, walk-ins, colour by status.
2. **Patients**: profile, visits, balance, source (campaign), tags, family links.
3. **Front desk**: today board, check-in, queue, one-screen booking (3 clicks).
4. **Billing and cashbox**: services, packages/session bundles, discounts, deposits, split payments, daily close, refunds.
5. **WhatsApp automation (KeChat)**: confirm, remind (24h and 2h), reschedule link, no-show follow-up.
6. **Lead source (KePixel)**: every lead and booking tied to the ad/campaign; leads inbox.
7. **Reports**: revenue, appointments, no-shows, doctor performance, cost per patient and return per channel.

### Phase 2
- Clinical records per specialty: aesthetic face chart (site, product, units, lot), dental odontogram and treatment plans, templates for other specialties.
- Before/after photos with side-by-side comparison and marketing consent.
- Digital consent and intake forms sent before the visit.
- Online booking page and patient portal.
- CRM: follow-up after visit, recall by treatment interval (e.g. botox 10-12 weeks, dental cleaning 6 months), reviews, rebooking.
- Inventory and consumables deducted per session, lot and expiry tracking.
- Doctor commissions, multi-branch, roles and permissions, audit log.

### Phase 3
- Saudi: ZATCA e-invoicing, NPHIES insurance claims and eligibility.
- Egypt: Egyptian Tax Authority e-receipt; insurance company contracts and claims.
- Accounting (chart of accounts, expenses, P&L), purchasing, HR and payroll.
- Mobile apps (patient, doctor), Arabic AI assistant that answers WhatsApp and books.
- Lab orders (dental labs), e-prescription where allowed.

## 6. "Very friendly" rules
- Arabic first, built right-to-left, not translated. English as a switch.
- Every frequent task in 3 clicks or less; no setting needed before the first booking.
- Templates over empty forms; sensible defaults per specialty and country.
- Works on a phone for doctors and owners.
- Plain words, no jargon; undo instead of "are you sure?".

## 7. Compliance and data
- Multi-tenant SaaS, data separated per clinic; hosting choice must respect Saudi data residency (PDPL) for Saudi clinics.
- Egypt Personal Data Protection Law; medical data access by role, full audit log.
- Tax: VAT 15% Saudi; Egypt VAT/e-receipt phases. Confirm scope with an accountant before Phase 3.

## 8. Open questions
- Tech stack and team (who builds and maintains it).
- Pricing model (per doctor per month like Clinicea, or per clinic).
- Hosting region for Saudi clinics.
- Which Zenoti and Clinicea screens to match first (from live walkthroughs).
