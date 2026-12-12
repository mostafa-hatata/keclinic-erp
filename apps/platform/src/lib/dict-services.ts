/** Texts for editing a service and the materials it uses (Services page). */
import { withFallback } from "./locale";
import { ruServices } from "./i18n/ru/services";
import { deServices } from "./i18n/de/services";
const ar = {
  edit: "تعديل",
  editTitle: "تعديل الخدمة",
  back: "كل الخدمات",
  general: "عام (من غير تخصص)",
  active: "الخدمة شغالة وبتظهر في الحجز",
  saved: "اتحفظ",
  materials: "الخامات",
  materialsTitle: "الخامات اللي الخدمة بتستهلكها",
  materialsHint: "لما الزيارة تتعلم إنها خلصت، الكميات دي بتتخصم لوحدها من مخزن التخصص. والدكتور يقدر يعدّل اللي استخدمه فعلاً في كل زيارة.",
  noMaterials: "مفيش خامات مربوطة بالخدمة دي لسه",
  none: "—",
  count: (n: number) => (n === 1 ? "خامة واحدة" : n === 2 ? "خامتين" : `${n} خامات`),
  product: "الصنف",
  quantity: "الكمية في الجلسة",
  add: "ضيف خامة",
  remove: "شيل",
  pick: "اختار صنف من المخزن",
  saveMaterials: "احفظ الخامات",
  costPerVisit: "تكلفة الخامات في الجلسة",
  margin: "الباقي من السعر بعد الخامات",
  noProducts: "مفيش أصناف في المخزن لسه.",
  addProducts: "ضيف أصناف من صفحة المخزن",
  inventoryOff: "شغّل موديول المخزون عشان تربط الخامات بالخدمات.",
  newCreated: "الخدمة اتعملت. ضيف الخامات اللي بتستهلكها لو ليها خامات.",
  errors: { invalid: "راجع البيانات", not_found: "الخدمة مش موجودة", duplicate_product: "الصنف متكرر", default: "حصل خطأ، جرب تاني" },
};

const en: typeof ar = {
  edit: "Edit",
  editTitle: "Edit service",
  back: "All services",
  general: "General (no specialty)",
  active: "Active and shown in booking",
  saved: "Saved",
  materials: "Materials",
  materialsTitle: "Materials this service uses",
  materialsHint: "When a visit is marked completed these quantities come out of the specialty's store automatically. Doctors can still correct what each visit actually used.",
  noMaterials: "No materials linked to this service yet",
  none: "—",
  count: (n: number) => (n === 1 ? "1 item" : `${n} items`),
  product: "Item",
  quantity: "Quantity per session",
  add: "Add material",
  remove: "Remove",
  pick: "Pick an item from stock",
  saveMaterials: "Save materials",
  costPerVisit: "Materials cost per session",
  margin: "Price left after materials",
  noProducts: "There are no stock items yet.",
  addProducts: "Add items on the Stock page",
  inventoryOff: "Turn on the inventory module to link materials to services.",
  newCreated: "Service created. Add the materials it uses, if any.",
  errors: { invalid: "Check the details", not_found: "Service not found", duplicate_product: "That item is listed twice", default: "Something went wrong, try again" },
};

export type ServicesDict = typeof ar;
export const servicesDict = { ar, en, ru: withFallback(en, ruServices), de: withFallback(en, deServices) };
