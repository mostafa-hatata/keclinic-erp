# KeClinic

Monorepo: `apps/platform` (the clinic app, app.keclinic.online), `apps/web` (marketing site, keclinic.online), `packages/db`.

## Every feature also ships on the website

When a change adds or finishes a feature in `apps/platform`, the same PR updates the marketing site so it stays honest and current:

1. `apps/web/src/content/features.ts`: add or update the feature (Arabic and English). Anything not working today goes in `soon`, which is kept in the data but never shown on the site. No "coming soon" and no "free" on the live site: show real prices from `content/pricing.ts`.
2. `apps/web/src/content/changelog.ts`: add a dated entry at the top.
3. New pages or articles: run `pnpm --filter @keclinic/web og` and commit the images.

Full steps: `docs/website-updates.md`. Copy on the site is Egyptian Arabic first, English second.

## Deploys

Coolify does not auto-deploy, and each deploy has ~15 s of downtime. Batch merges and ask for one redeploy.
