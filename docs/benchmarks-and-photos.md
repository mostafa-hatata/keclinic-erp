# Market benchmarks and before/after photos

## Market benchmarks (`/benchmarks`, under Reports)

A clinic sees its numbers next to the median and the top quarter of clinics in the same specialty
(first entry of `clinic_settings.specialties`) and country, in its city when the city has enough clinics.

- Metrics: occupancy (last 30 days, booked minutes / opening hours x doctors), return rate (new
  patients 3-15 months ago who came back within 90 days), no-show rate, average invoice and new
  patients a month (last 90 days). Service prices are matched on the service's English name.
- Privacy rules live in `apps/platform/src/lib/benchmarks.ts` and are unit tested:
  at least `MIN_PEERS` (5) other clinics per number, never the clinic itself, only median and
  quartile, clinics with fewer than `MIN_APPOINTMENTS` (30) appointments in 90 days are not counted.
- Opt-out: `clinic_feature` row `benchmark_optout`. A clinic that opts out is not counted and does
  not see benchmarks (give to get).
- `server/benchmarks.ts` reads every clinic with a few grouped queries and caches the result in
  memory for 6 hours.
- Gated by the `reports` feature and the `report:read` permission. No extra price.

## Before/after photos

- A case (`case_photo`, migration 0016) pairs a before photo and an after photo that already exist
  in the patient's medical record (`patient_photo`). Deleting either photo deletes the case.
- Publishing consent: the `photos_publish` preset in `lib/consent-templates.ts`, created as a normal
  consent form (`/s/<token>` to sign, WhatsApp link to send) and linked to the case.
- A case is public only while: published, consent form signed, consent not withdrawn
  (`lib/photos/status.ts`). Public photo URLs (`/site/<slug>/photos/<case>/<before|after>`) re-check
  this on every request and are cached 5 minutes at most.
- Publishing needs `settings:update`, medical read access, and the `mkt_website` add-on. The website
  shows them in a "Real results" section with a before/after slider (toggle `show.cases`).
- JPEG uploads to the medical record now have EXIF/XMP/IPTC metadata (GPS, camera serials) stripped
  on the server (`lib/photos/strip.ts`).
