import type { DeepPartial } from "../../locale";
import type { TutorialsDict } from "../../dict-tutorials";

export const ruTutorials: DeepPartial<TutorialsDict> = {
  nav: "Видеоуроки",
  title: "Видеоуроки",
  sub: "Короткие видео, которые шаг за шагом показывают, как всё делать в KeClinic.",
  watchTour: "Обзор за 1 минуту",
  watch: "Смотреть",
  close: "Закрыть",
  credit: "Озвучка: ElevenLabs",
  captions: "Арабские субтитры",
  minutes: (s: number) => (s < 60 ? `${s} сек` : `1 мин ${s - 60} сек`),
  items: {
    welcome: { t: "Обзор KeClinic", h: "Главный экран, меню и быстрый поиск" },
    services: { t: "Укажите цены", h: "Услуги для вашей специализации уже готовы, добавьте цены" },
    patients: { t: "Добавьте пациента", h: "Имя, мобильный и откуда он о вас узнал" },
    booking: { t: "Запишите на приём", h: "Из календаря, без накладок" },
    cash: { t: "Касса и счета", h: "Откройте кассу, выставьте счёт, примите оплату" },
    inventory: { t: "Склад", h: "Добавьте товар и минимальный остаток" },
    team: { t: "Добавьте команду", h: "Врачи, ресепшн и что видит каждый" },
  },
};;
