# How-to videos (app.keclinic.online/tutorials)

Short screen recordings of the real app with an English ElevenLabs voice and
English + Arabic captions. They play from the getting-started card on the
dashboard and from **Video tutorials** in the sidebar.

- `scenes.mjs`: one entry per video. Each step has `say` (the English voice),
  `ar` (the Arabic caption) and `run` (what happens on screen while it's said).
- `record.mjs`: signs up a fresh clinic, goes through the real onboarding, then
  records every scene and writes `public/tutorials/<id>.mp4`, `.jpg`, `.en.vtt`
  and `.ar.vtt`.
- `helpers.mjs`: the on-screen cursor, click ripples, slow typing and spotlight.

## Re-record

1. Empty local database, migrated (`pnpm db:migrate`), and `next dev --port 3001`.
2. ElevenLabs key as `ELEVENLABS_API_KEY` (or a network secret that adds the
   `xi-api-key` header). Voice: `ELEVENLABS_VOICE_ID` (default "Sarah").
3. `NODE_USE_ENV_PROXY=1 node scripts/tutorials/record.mjs [--only booking,cash]`
   (`--dry` times the videos without a voice and costs no credits; videos are captions only unless `--voice welcome,services` names them).
4. Set `voiced` and the lengths in `src/lib/tutorials.ts`; captions-only videos show captions by default.


Voice lines are cached in `scripts/tutorials/.cache` by their text, so only new
or changed lines use credits (about 1 credit per character on
`eleven_multilingual_v2`; all 7 videos are about 2,900 characters).
Wait about a minute between runs: local sign-up is rate limited.

## Page tours

`tours.mjs` holds a short tour of every page (open it, then highlight what matters, one caption per step).
A step whose element is missing only skips its highlight, so check the log for lines starting with two spaces.
To add a page: add a `tour(...)` there, an id to `TutorialId` and `items` in `src/lib/dict-tutorials.ts`,
and a row in `src/lib/tutorials.ts` with its `section`, `path` and length. The page then gets a
"How this page works" button in the top bar.
