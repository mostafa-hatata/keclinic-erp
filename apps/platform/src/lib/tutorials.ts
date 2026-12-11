import type { TutorialId } from "@/lib/dict-tutorials";

/**
 * The how-to videos in public/tutorials, made by scripts/tutorials/record.mjs.
 * booking, cash, inventory and team are scripted in scenes.mjs but wait for
 * ElevenLabs credits: record them, then add them here.
 */
export type Tutorial = { id: TutorialId; seconds: number };

export const TUTORIALS: Tutorial[] = [
  { id: "welcome", seconds: 38 },
  { id: "services", seconds: 29 },
  { id: "patients", seconds: 24 },
];

export const tutorialSrc = (id: TutorialId) => ({
  video: `/tutorials/${id}.mp4`,
  poster: `/tutorials/${id}.jpg`,
  en: `/tutorials/${id}.en.vtt`,
  ar: `/tutorials/${id}.ar.vtt`,
});

export const tutorialFor = (id: TutorialId) => TUTORIALS.find((t) => t.id === id);
