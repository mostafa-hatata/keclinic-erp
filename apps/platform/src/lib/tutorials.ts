import type { TutorialId } from "@/lib/dict-tutorials";

/**
 * The how-to videos in public/tutorials, made by scripts/tutorials/record.mjs.
 * `voiced: false` = captions only (no ElevenLabs credits yet): the player turns
 * captions on for everyone. Re-record with a voice and flip it to true.
 */
export type Tutorial = { id: TutorialId; seconds: number; voiced: boolean };

export const TUTORIALS: Tutorial[] = [
  { id: "welcome", seconds: 38, voiced: true },
  { id: "services", seconds: 29, voiced: true },
  { id: "patients", seconds: 24, voiced: true },
  { id: "booking", seconds: 28, voiced: false },
  { id: "cash", seconds: 40, voiced: false },
  { id: "inventory", seconds: 37, voiced: false },
  { id: "team", seconds: 33, voiced: false },
];

export const tutorialSrc = (id: TutorialId) => ({
  video: `/tutorials/${id}.mp4`,
  poster: `/tutorials/${id}.jpg`,
  en: `/tutorials/${id}.en.vtt`,
  ar: `/tutorials/${id}.ar.vtt`,
});

export const tutorialFor = (id: TutorialId) => TUTORIALS.find((t) => t.id === id);
