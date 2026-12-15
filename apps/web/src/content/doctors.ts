import type { Locale } from "@/lib/site";
import type { PhotoKey } from "./photos";

/**
 * Homepage copy written around how doctors decide: they skim, they want to see their own day
 * (the consult, the front desk, the money, the patient) and only believe what works today.
 * Every bullet here is a live feature (content/features.ts); nothing from `soon`.
 */
type Role = { key: string; photo: PhotoKey; who: string; title: string; points: string[] };
type Copy = {
  team: { eyebrow: string; title: string; sub: string; roles: Role[] };
  everything: { groupCta: string };
  hero: { today: string; todayValue: string; noClash: string };
};

const ar: Copy = {
  team: {
    eyebrow: "لكل اللي في عيادتك",
    title: "كل واحد في العيادة يومه أسهل",
    sub: "الدكتور يركز في المريض، والاستقبال ميتلخبطش، وصاحب العيادة يعرف فلوسه راحت فين، والمريض يرجع تاني.",
    roles: [
      { key: "doctor", photo: "consultation", who: "الدكتور", title: "وقتك للمريض، مش للورق", points: ["ملف المريض وزياراته وحساسيته قدامك قبل ما يدخل", "روشتة مطبوعة بلوجو عيادتك في ثواني", "ملف طبي على تخصصك: خريطة أسنان، جلسات، قياسات"] },
      { key: "desk", photo: "front-desk", who: "الاستقبال", title: "طابور واضح من غير زحمة", points: ["حجز في ثواني، والنظام بيمنع التعارض", "مين وصل ومين مستني ومين جوه، على شاشة واحدة", "رسالة تأكيد جاهزة على واتساب بضغطة"] },
      { key: "owner", photo: "doctor-desk", who: "صاحب العيادة", title: "تعرف كسبت كام ومنين", points: ["خزنة بتتقفل كل يوم بالفرق واسم اللي استلم", "الإيراد لكل دكتور وخدمة ومصدر", "صلاحيات لكل واحد، وكل تعديل متسجل"] },
      { key: "patient", photo: "patient-chat", who: "المريض", title: "تجربة تخليه يرجع لك", points: ["يحجز لوحده ٢٤ ساعة ويشوف المواعيد الفاضية بس", "ميستناش كتير، وميعاده محترم", "متابعة ومواعيد رجوع على حسب تخصصك"] },
    ],
  },
  everything: { groupCta: "كل مميزات" },
  hero: { today: "مواعيد النهارده", todayValue: "٢٤ موعد · من غير تعارض", noClash: "الكرسي محجوز في الوقت ده" },
};

const en: Copy = {
  team: {
    eyebrow: "For everyone in your clinic",
    title: "An easier day for everyone in the clinic",
    sub: "The doctor focuses on patients, the front desk stays calm, the owner knows where the money went, and patients come back.",
    roles: [
      { key: "doctor", photo: "consultation", who: "Doctors", title: "Your time goes to patients, not paperwork", points: ["The patient's file, visits and allergies in front of you before they walk in", "Prescriptions printed on your letterhead in seconds", "A record shaped for your specialty: dental chart, sessions, measurements"] },
      { key: "desk", photo: "front-desk", who: "Front desk", title: "A clear queue, no crowding", points: ["Book in seconds; clashes are blocked", "Who arrived, who's waiting and who's inside, on one screen", "A ready WhatsApp confirmation in one tap"] },
      { key: "owner", photo: "doctor-desk", who: "Clinic owners", title: "Know what you earned, and from where", points: ["The cash drawer closes daily with the difference and who handled it", "Revenue by doctor, service and source", "Permissions for each person, and every change logged"] },
      { key: "patient", photo: "patient-chat", who: "Patients", title: "An experience that brings them back", points: ["They book themselves 24/7 and only see free slots", "Shorter waits, and their time is respected", "Follow-ups and recalls set for your specialty"] },
    ],
  },
  everything: { groupCta: "All features in" },
  hero: { today: "Today's appointments", todayValue: "24 visits · no clashes", noClash: "The chair is booked at this time" },
};

const ru: Copy = {
  team: {
    eyebrow: "Для всей клиники",
    title: "Проще день у каждого в клинике",
    sub: "Врач занят пациентом, ресепшен не путается, владелец знает, куда ушли деньги, а пациенты возвращаются.",
    roles: [
      { key: "doctor", photo: "consultation", who: "Врачу", title: "Время на пациента, а не на бумаги", points: ["Карта пациента, визиты и аллергии перед вами ещё до приёма", "Рецепт на бланке клиники за секунды", "Медкарта под вашу специальность: зубная формула, сеансы, замеры"] },
      { key: "desk", photo: "front-desk", who: "Ресепшену", title: "Понятная очередь без толкотни", points: ["Запись за секунды, накладки блокируются", "Кто пришёл, кто ждёт и кто на приёме — на одном экране", "Готовое подтверждение в WhatsApp в одно касание"] },
      { key: "owner", photo: "doctor-desk", who: "Владельцу", title: "Сколько заработали и откуда", points: ["Касса закрывается каждый день с разницей и ответственным", "Выручка по врачу, услуге и источнику", "Права для каждого и журнал всех изменений"] },
      { key: "patient", photo: "patient-chat", who: "Пациенту", title: "Опыт, после которого возвращаются", points: ["Запись самостоятельно 24/7, видны только свободные окна", "Меньше ожидания, уважение к его времени", "Контроль и повторные визиты под вашу специальность"] },
    ],
  },
  everything: { groupCta: "Все функции:" },
  hero: { today: "Записи на сегодня", todayValue: "24 визита · без накладок", noClash: "Кресло занято в это время" },
};

const de: Copy = {
  team: {
    eyebrow: "Für alle in Ihrer Praxis",
    title: "Ein leichterer Tag für alle in der Praxis",
    sub: "Die Ärztin konzentriert sich auf Patienten, der Empfang bleibt ruhig, die Inhaberin weiß, wohin das Geld geht, und Patienten kommen wieder.",
    roles: [
      { key: "doctor", photo: "consultation", who: "Ärztinnen und Ärzte", title: "Zeit für Patienten statt Papierkram", points: ["Akte, Besuche und Allergien vor sich, bevor der Patient eintritt", "Rezepte auf Ihrem Briefkopf in Sekunden", "Eine Akte für Ihr Fach: Zahnschema, Sitzungen, Messwerte"] },
      { key: "desk", photo: "front-desk", who: "Empfang", title: "Klare Warteschlange, kein Gedränge", points: ["Termine in Sekunden, Überschneidungen werden blockiert", "Wer da ist, wer wartet und wer drin ist, auf einem Bildschirm", "Fertige WhatsApp-Bestätigung mit einem Tipp"] },
      { key: "owner", photo: "doctor-desk", who: "Praxisinhaber", title: "Wissen, was Sie verdient haben und woher", points: ["Die Kasse schließt täglich mit Differenz und Verantwortlichem", "Umsatz nach Arzt, Leistung und Quelle", "Rechte für jede Person, jede Änderung protokolliert"] },
      { key: "patient", photo: "patient-chat", who: "Patienten", title: "Ein Erlebnis, das sie zurückbringt", points: ["Sie buchen selbst rund um die Uhr und sehen nur freie Termine", "Kürzere Wartezeit, ihre Zeit wird respektiert", "Kontrollen und Recalls passend zu Ihrem Fach"] },
    ],
  },
  everything: { groupCta: "Alle Funktionen:" },
  hero: { today: "Termine heute", todayValue: "24 Besuche · ohne Überschneidung", noClash: "Der Stuhl ist zu dieser Zeit belegt" },
};

export const doctorsCopy: Record<Locale, Copy> = { ar, en, ru, de };
