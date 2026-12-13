/**
 * Cities patients can filter the directory by. The key is the URL slug (/ar/clinics/dental/cairo).
 * `aliases` match the free-text city clinics typed at sign-up, so a new listing starts with the right city.
 */
import type { Locale } from "@/lib/locale";

export type City = { key: string; country: "EG" | "SA"; ar: string; en: string; ru: string; de: string; aliases?: string[] };

export const CITIES: City[] = [
  // Egypt
  { key: "cairo", country: "EG", ar: "القاهرة", en: "Cairo", ru: "Каир", de: "Kairo", aliases: ["القاهره", "مصر الجديدة", "مدينة نصر", "المعادي", "التجمع", "القاهرة الجديدة", "new cairo", "nasr city", "maadi", "heliopolis"] },
  { key: "giza", country: "EG", ar: "الجيزة", en: "Giza", ru: "Гиза", de: "Gizeh", aliases: ["الجيزه", "المهندسين", "الدقي", "الهرم", "mohandessin", "dokki", "haram"] },
  { key: "6th-of-october", country: "EG", ar: "٦ أكتوبر والشيخ زايد", en: "6th of October & Sheikh Zayed", ru: "6 Октября и Шейх-Зайед", de: "6. Oktober & Sheikh Zayed", aliases: ["6 أكتوبر", "اكتوبر", "أكتوبر", "الشيخ زايد", "زايد", "october", "6th october", "sheikh zayed", "zayed"] },
  { key: "alexandria", country: "EG", ar: "الإسكندرية", en: "Alexandria", ru: "Александрия", de: "Alexandria", aliases: ["الاسكندرية", "اسكندرية", "إسكندرية", "alex"] },
  { key: "mansoura", country: "EG", ar: "المنصورة", en: "Mansoura", ru: "Мансура", de: "Mansura", aliases: ["المنصوره", "الدقهلية"] },
  { key: "tanta", country: "EG", ar: "طنطا", en: "Tanta", ru: "Танта", de: "Tanta", aliases: ["الغربية", "المحلة"] },
  { key: "zagazig", country: "EG", ar: "الزقازيق", en: "Zagazig", ru: "Загазиг", de: "Zagazig", aliases: ["الشرقية"] },
  { key: "ismailia", country: "EG", ar: "الإسماعيلية", en: "Ismailia", ru: "Исмаилия", de: "Ismailia", aliases: ["الاسماعيلية"] },
  { key: "port-said", country: "EG", ar: "بورسعيد", en: "Port Said", ru: "Порт-Саид", de: "Port Said", aliases: ["بور سعيد"] },
  { key: "suez", country: "EG", ar: "السويس", en: "Suez", ru: "Суэц", de: "Sues" },
  { key: "damietta", country: "EG", ar: "دمياط", en: "Damietta", ru: "Думьят", de: "Damiette" },
  { key: "banha", country: "EG", ar: "بنها", en: "Banha", ru: "Бенха", de: "Banha", aliases: ["القليوبية", "شبرا الخيمة"] },
  { key: "shebin-el-kom", country: "EG", ar: "شبين الكوم", en: "Shebin El Kom", ru: "Шибин-эль-Ком", de: "Schibin el-Kom", aliases: ["المنوفية"] },
  { key: "kafr-el-sheikh", country: "EG", ar: "كفر الشيخ", en: "Kafr El Sheikh", ru: "Кафр-эш-Шейх", de: "Kafr asch-Schaich" },
  { key: "damanhour", country: "EG", ar: "دمنهور", en: "Damanhour", ru: "Даманхур", de: "Damanhur", aliases: ["البحيرة"] },
  { key: "fayoum", country: "EG", ar: "الفيوم", en: "Fayoum", ru: "Эль-Файюм", de: "Fayyum" },
  { key: "beni-suef", country: "EG", ar: "بني سويف", en: "Beni Suef", ru: "Бени-Суэйф", de: "Beni Suef" },
  { key: "minya", country: "EG", ar: "المنيا", en: "Minya", ru: "Эль-Минья", de: "Minya" },
  { key: "assiut", country: "EG", ar: "أسيوط", en: "Assiut", ru: "Асьют", de: "Asyut", aliases: ["اسيوط"] },
  { key: "sohag", country: "EG", ar: "سوهاج", en: "Sohag", ru: "Сохаг", de: "Sohag" },
  { key: "qena", country: "EG", ar: "قنا", en: "Qena", ru: "Кена", de: "Qena" },
  { key: "luxor", country: "EG", ar: "الأقصر", en: "Luxor", ru: "Луксор", de: "Luxor", aliases: ["الاقصر"] },
  { key: "aswan", country: "EG", ar: "أسوان", en: "Aswan", ru: "Асуан", de: "Assuan", aliases: ["اسوان"] },
  { key: "hurghada", country: "EG", ar: "الغردقة", en: "Hurghada", ru: "Хургада", de: "Hurghada", aliases: ["البحر الأحمر"] },
  { key: "sharm-el-sheikh", country: "EG", ar: "شرم الشيخ", en: "Sharm El Sheikh", ru: "Шарм-эль-Шейх", de: "Scharm El-Scheich", aliases: ["جنوب سيناء"] },
  // Saudi Arabia
  { key: "riyadh", country: "SA", ar: "الرياض", en: "Riyadh", ru: "Эр-Рияд", de: "Riad" },
  { key: "jeddah", country: "SA", ar: "جدة", en: "Jeddah", ru: "Джидда", de: "Dschidda", aliases: ["جده", "jedda"] },
  { key: "makkah", country: "SA", ar: "مكة المكرمة", en: "Makkah", ru: "Мекка", de: "Mekka", aliases: ["مكة", "mecca"] },
  { key: "madinah", country: "SA", ar: "المدينة المنورة", en: "Madinah", ru: "Медина", de: "Medina", aliases: ["المدينة", "medina"] },
  { key: "dammam", country: "SA", ar: "الدمام", en: "Dammam", ru: "Даммам", de: "Dammam" },
  { key: "khobar", country: "SA", ar: "الخبر", en: "Al Khobar", ru: "Эль-Хубар", de: "Chobar", aliases: ["al khobar", "الظهران", "dhahran"] },
  { key: "al-ahsa", country: "SA", ar: "الأحساء", en: "Al Ahsa", ru: "Эль-Хаса", de: "al-Ahsa", aliases: ["الاحساء", "الهفوف", "hofuf"] },
  { key: "taif", country: "SA", ar: "الطائف", en: "Taif", ru: "Таиф", de: "Taif" },
  { key: "buraydah", country: "SA", ar: "بريدة", en: "Buraydah", ru: "Бурайда", de: "Buraida", aliases: ["القصيم", "qassim"] },
  { key: "abha", country: "SA", ar: "أبها", en: "Abha", ru: "Абха", de: "Abha", aliases: ["ابها", "خميس مشيط", "khamis mushait"] },
  { key: "tabuk", country: "SA", ar: "تبوك", en: "Tabuk", ru: "Табук", de: "Tabuk" },
  { key: "hail", country: "SA", ar: "حائل", en: "Hail", ru: "Хаиль", de: "Hail" },
  { key: "jazan", country: "SA", ar: "جازان", en: "Jazan", ru: "Джизан", de: "Dschāzān", aliases: ["جيزان"] },
  { key: "najran", country: "SA", ar: "نجران", en: "Najran", ru: "Наджран", de: "Nadschran" },
  { key: "jubail", country: "SA", ar: "الجبيل", en: "Jubail", ru: "Эль-Джубайль", de: "Dschubail" },
];

const BY_KEY = new Map(CITIES.map((c) => [c.key, c]));

export const cityByKey = (key: string | null | undefined) => (key ? BY_KEY.get(key) : undefined);
export const cityName = (key: string | null | undefined, l: Locale) => {
  const c = cityByKey(key);
  return c ? c[l] : "";
};

/** Arabic letters that people write several ways (أ/ا, ة/ه, ى/ي), plus case and spaces. */
export function foldText(s: string) {
  return s
    .toLowerCase()
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[ً-ْـ]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** The directory city for a free-text city ("مدينة نصر", "Jedda"), or undefined. Prefers the clinic's country. */
export function guessCity(text: string | null | undefined, country?: "EG" | "SA"): string | undefined {
  if (!text) return undefined;
  const t = foldText(text);
  if (!t) return undefined;
  const pool = country ? [...CITIES.filter((c) => c.country === country), ...CITIES.filter((c) => c.country !== country)] : CITIES;
  for (const c of pool) {
    const names = [c.key.replace(/-/g, " "), c.ar, c.en, ...(c.aliases ?? [])].map(foldText);
    if (names.some((n) => n === t)) return c.key;
  }
  for (const c of pool) {
    const names = [c.ar, c.en, ...(c.aliases ?? [])].map(foldText).filter((n) => n.length >= 3);
    if (names.some((n) => t.includes(n) || n.includes(t))) return c.key;
  }
  return undefined;
}
