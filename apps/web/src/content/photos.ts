import type { Locale } from "@/lib/site";

/**
 * Real photos on the marketing site. Every one is a stock photo used under the Unsplash License
 * (https://unsplash.com/license): free for commercial use, no permission needed. They show doctors
 * and clinics in general and are never presented as KeClinic customers, so pages that show them
 * also show `photoNote`.
 *
 * Files live in public/photos/<key>-<width>.webp (cropped and encoded once, see `widths`).
 * Add a photo: download it from images.unsplash.com (never Unsplash+), crop it to the aspect below,
 * save each width as WebP (quality ~72), and add it here with its credit.
 */
export type PhotoKey = "two-doctors" | "consultation" | "front-desk" | "doctor-desk" | "patient-chat" | "doctor-coat";

type Photo = {
  /** Width / height of every file. */
  w: number;
  h: number;
  widths: number[];
  alt: Record<Locale, string>;
  credit: { name: string; url: string };
};

export const photos: Record<PhotoKey, Photo> = {
  "two-doctors": {
    w: 4,
    h: 5,
    widths: [480, 800, 1100],
    alt: {
      ar: "دكتورتين في بالطو أبيض واقفين في عيادة أسنان",
      en: "Two doctors in white coats standing in a dental clinic",
      ru: "Два врача в белых халатах в стоматологической клинике",
      de: "Zwei Ärztinnen in weißen Kitteln in einer Zahnklinik",
    },
    credit: { name: "Divaris Shirichena", url: "https://unsplash.com/photos/two-women-in-hijabs-standing-next-to-each-other-V9uMXVNGUYA" },
  },
  consultation: {
    w: 4,
    h: 3,
    widths: [480, 800],
    alt: {
      ar: "دكتورة بتكشف على مريض في مكتبها",
      en: "A doctor consulting with a patient at her desk",
      ru: "Врач консультирует пациента в кабинете",
      de: "Eine Ärztin im Gespräch mit einem Patienten",
    },
    credit: { name: "Vitaly Gariev", url: "https://unsplash.com/photos/doctor-consults-with-patient-in-medical-office-iyeUwItlIPk" },
  },
  "front-desk": {
    w: 4,
    h: 3,
    widths: [480, 800],
    alt: {
      ar: "موظفة استقبال بتخلّص دفع مريض عند مكتب الاستقبال في عيادة حديثة",
      en: "A receptionist taking a patient's payment at a modern clinic front desk",
      ru: "Администратор принимает оплату у пациента на ресепшене современной клиники",
      de: "Eine Empfangskraft nimmt am Empfang einer modernen Praxis eine Zahlung entgegen",
    },
    credit: { name: "Helcim Payments", url: "https://unsplash.com/photos/a-man-and-a-woman-standing-in-front-of-a-computer-screen-tliWB2gzzxc" },
  },
  "doctor-desk": {
    w: 4,
    h: 3,
    widths: [480, 800],
    alt: {
      ar: "دكتور مبتسم قاعد على مكتبه قدام اللابتوب",
      en: "A smiling doctor at his desk with a laptop",
      ru: "Улыбающийся врач за столом с ноутбуком",
      de: "Ein lächelnder Arzt am Schreibtisch mit Laptop",
    },
    credit: { name: "Vitaly Gariev", url: "https://unsplash.com/photos/doctor-wearing-a-stethoscope-sits-at-a-desk-JJEOuvnY1Tw" },
  },
  "patient-chat": {
    w: 4,
    h: 3,
    widths: [480, 800],
    alt: {
      ar: "دكتور أسنان بيتكلم مع مريضة مبسوطة في العيادة",
      en: "A dentist talking with a happy patient in a modern clinic",
      ru: "Стоматолог беседует с довольной пациенткой",
      de: "Ein Zahnarzt im Gespräch mit einer zufriedenen Patientin",
    },
    credit: { name: "Harold Hisona", url: "https://unsplash.com/photos/dentist-talking-to-patient-in-a-modern-dental-office-Bg81yWKZlMg" },
  },
  "doctor-coat": {
    w: 1,
    h: 1,
    widths: [480, 800],
    alt: {
      ar: "دكتور في بالطو أبيض وسماعة، مربّع إيديه",
      en: "A doctor in a white coat with a stethoscope, arms crossed",
      ru: "Врач в белом халате со стетоскопом, руки скрещены",
      de: "Ein Arzt im weißen Kittel mit Stethoskop, Arme verschränkt",
    },
    credit: { name: "Usman Yousaf", url: "https://unsplash.com/photos/man-in-white-dress-shirt-wearing-black-framed-eyeglasses-pTrhfmj2jDA" },
  },
};

/** Shown under photo sections: the people are stock photos, not KeClinic customers. */
export const photoNote: Record<Locale, string> = {
  ar: "صور توضيحية (Unsplash)، مش عملاء كي كلينك.",
  en: "Stock photos (Unsplash) for illustration, not KeClinic customers.",
  ru: "Фото со стока (Unsplash) для иллюстрации, это не клиенты KeClinic.",
  de: "Stockfotos (Unsplash) zur Illustration, keine KeClinic-Kunden.",
};
