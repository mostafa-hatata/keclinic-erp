import type { TutorialId } from "@/lib/dict-tutorials";

/** The how-to videos in public/tutorials, made by scripts/tutorials/record.mjs. */
export type Tutorial = { id: TutorialId; seconds: number };

export const TUTORIALS: Tutorial[] = [
  { id: "welcome", seconds: 38 },
  { id: "services", seconds: 29 },
  { id: "patients", seconds: 24 },
  { id: "booking", seconds: 25 },
  { id: "cash", seconds: 36 },
  { id: "inventory", seconds: 33 },
  { id: "team", seconds: 30 },
];

export const tutorialSrc = (id: TutorialId) => ({
  video: `/tutorials/${id}.mp4`,
  poster: `/tutorials/${id}.jpg`,
  en: `/tutorials/${id}.en.vtt`,
  ar: `/tutorials/${id}.ar.vtt`,
});

export const tutorialFor = (id: TutorialId) => TUTORIALS.find((t) => t.id === id)!;
