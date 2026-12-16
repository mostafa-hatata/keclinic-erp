# Clinical workflow: doctor screen, EMR, unit stock, labs, reports (Dec 2026)

Mostafa sent 11 items (stock tied to the invoice, moving an away doctor's bookings, doctor screen and EMR with case sheets per service, print layout, lab tests, prescriptions, cancellation stats, patient uploads, HIPAA, reports, Botox and ascorbic booster stock) and asked to match everything Clinicea does, per clinic specialty, with test cases. This file maps each item to where it lives and what was checked.

## Where things live

| Area | Code |
|---|---|
| Schema | `packages/db/src/schema-workflow.ts` (open_container, appointment_reassign, case_sheet_template, case_sheet, lab_test, lab_order_item, print_layout, security_setting), product columns pack_size / open_life_hours / shared_open / dilutable / default_dilution_ml, stock movement type `waste`; migration `0022_clinical_workflow` |
| Unit stock rules | `packages/db/src/modules/units.ts` (planUnitUse, useProductUnits, setVisitProductUse, reservedStock, bookingStockCheck) |
| Reassign, case values, lab flags, cancellations | `packages/db/src/modules/workflow.ts` |
| Built-in case sheets (14) and lab tests (~39, panels per specialty) | `packages/db/src/clinical-templates.ts` |
| Server actions | `apps/platform/src/server/actions/workflow.ts` |
| Reports (40) | `apps/platform/src/server/reports.ts`, `/reports`, `/reports/<key>`, CSV at `/api/reports/<key>` |
| Texts | `apps/platform/src/lib/dict-workflow.ts` |

## The 11 items

1. **Stock follows the invoice.** Product lines deduct (unit products through open vials), service lines deduct the service's materials unless a booked visit will do it, voiding returns `sale` movements to their lot. Bookings *hold* materials (free = on hand minus held) and the desk gets an amber warning when stock no longer covers open bookings. Actual deduction happens when the doctor records use or the visit completes, so cancellations never touch stock.
2. **Move bookings** (`/reassign`): anyone with appointment:update requests, reception / admin / owner approve. Approval re-checks clashes and time off. Time off with clashes links straight to it. WhatsApp "tell the patient" link after approval.
3. **Doctor screen + EMR** (`/visit/<id>`): patient snapshot (visits, no-shows, cancellations, balance, allergies), case sheet picked by service, copy last, compare with previous, sign to lock, materials used, labs ordered and their trends, files the patient uploaded. Case sheet templates per specialty at `/case-sheets` (only the clinic's own specialties plus general are added), clinic templates with a simple line format.
4. **"Set layout"** was read as the print layout (`/settings/print`): paper A4 / A5 / 80 mm, letterhead mode, margins, font size, header and footer lines, logo and signature switches. Applied to every printed page through `PrintStyle` in the clinic layout.
5. **Labs**: catalog with units and ranges (by sex where they differ), panels ordered by specialty, order a panel from the doctor screen, sample code and time, results flagged (low / high / critical / abnormal) with trends, and a no-account link for the outside lab (`/lab/<token>`, shows first name + initial only, closes when all results are in).
6. **Prescriptions** already existed (QR prescriptions, PR #45); the doctor screen and reports link to them.
7. **Cancellations**: badge on reception cards and the patient page ("cancelled 2 times", "cancels often"), level rules in `cancellationStats` (watch at 2 missed, repeat at 3 missed or 2 last-minute), and the "patients who cancel more than once" report.
8. **Patient uploads**: `/p/<token>/upload` (PDF or photo, 2.5 MB, 10 a day), reviewed from the patient page or the doctor screen; the clinic can turn it off.
9. **HIPAA**: role-based access, record-view log (`patient.viewed`, at most once per person per patient per 10 min), who-opened panel on the patient page, idle screen lock (default 30 min), export reason option, export log, locked case sheets. A formal HIPAA certification or attestation needs an outside auditor; the app only provides the technical safeguards.
10. **Reports**: 40 reports in Clinicea's groups (calendar, patients, EMR, finance, inventory, labs, team, security), date range, CSV with BOM and formula-injection guard, every run and export logged.
11. **Botox and booster**: see the 50 cases below.

## Botox dilution, how it works

A product is "unit-dosed" when it has a pack size (Botox 100 U, booster 5 ml). If it is also `dilutable`, the doctor can record the dose in ml: units = ml × (vial units ÷ dilution ml). A new vial asks how many ml it was reconstituted with; if the doctor leaves it empty the product's usual dilution is used, and if there is none the action refuses with "how many ml did you dilute it with?". Each open vial keeps its own dilution, so 1 ml across an old 2 ml vial and a new 2.5 ml vial converts per vial. Example checked in the running app: patient A 1 ml = 40 U, patient B 0.7 ml = 28 U (20 from vial 1, 8 from vial 2).

## The 50 inventory cases

`packages/db/src/modules/inventory-cases.test.ts`. INV-01..30 are pure rules, INV-31..50 run against Postgres.

Vials: first patient opens the lot expiring first (01), next patient shares it (02), finish + open new (03), past 24 h becomes waste (04), soonest use-by first (05), filler syringe per patient (06, 07), booster 5 ml ampoule with 2 h life (08, 09), expired lot skipped (10), short last vial (11), out of stock reported not blocked (12), bad doses refused (13), non-vial products (14).
Dilution: 1 ml = 40 U (15), 0.7 ml = 28 U (16), per-vial dilution (17), asks when unknown (18), refused for non-dilutable (19), clinic default (20), impossible dilution refused (21), Dysport 300 U / 1.5 ml (22), across two vials (23), short vial gets proportional saline (24), shortage counted through dilution (25).
Money and counting: cost per dose (26), packs and loose units (27), free stock = on hand − held (28), case sheet sums units per area (29), use-by exactly now is expired (30).
In the clinic: receive 300 U (31), booking holds 20 U + 2 gauze (32), over-booking warns (33), cancel frees (34), doctor records 1 ml (35), Botox no longer held once recorded (36), extra gauze added in the visit (37), completing adds nothing twice (38), next patient 0.7 ml (39), Botox sold per unit on the invoice (40), void returns it (41), service sold at the desk without a visit (42), prepaid booking takes nothing until completed (43), billing a done visit doesn't double (44), dental anaesthetic from the dental store (45), next day waste (46), dropped vial (47), booster per patient wasted after 2 h (48), case sheet corrects units up and down (49), retail can't go negative but a visit can (50).

## Clinicea comparison (read-only study, 16 Dec 2026)

Built to match: unit stock with open-vial history, authorisation for moves, case sheets per service with copy / compare / print, clinical groups per section, investigations with item parameters and reference ranges, patient snapshot on the EMR, security log of EMR views and report runs, report library by category with export.
Where KeClinic goes further: dilution-aware ml dosing, booking-time stock holds, outside-lab result link, patient uploads from the portal, cancellation levels on the desk, specialty-filtered templates and panels.
Still on Clinicea only (candidates for later): immunisation schedules, insurance pre-authorisation workflow, quotations, custom dropdown lists per field, resource/asset maintenance, stock-take sheets, multi-step permission matrix per field.
