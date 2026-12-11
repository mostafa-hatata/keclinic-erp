import type { DeepPartial } from "../../locale";
import type { TutorialsDict } from "../../dict-tutorials";

export const deTutorials: DeepPartial<TutorialsDict> = {
  nav: "Video-Anleitungen",
  title: "Video-Anleitungen",
  sub: "Kurze Videos, die Schritt für Schritt zeigen, wie alles in KeClinic funktioniert.",
  watchTour: "Die 1-Minuten-Tour ansehen",
  watch: "Ansehen",
  close: "Schließen",
  credit: "Stimme von ElevenLabs",
  captions: "Arabische Untertitel",
  minutes: (s: number) => (s < 60 ? `${s} Sek.` : `1 Min. ${s - 60} Sek.`),
  items: {
    welcome: { t: "Eine Tour durch KeClinic", h: "Startseite, Menü und Schnellsuche" },
    services: { t: "Preise festlegen", h: "Leistungen Ihrer Fachrichtung sind angelegt; Preise ergänzen" },
    patients: { t: "Patient anlegen", h: "Name, Mobilnummer und wie er Sie gefunden hat" },
    booking: { t: "Termin buchen", h: "Im Kalender, ohne Überschneidungen" },
    cash: { t: "Kasse und Rechnungen", h: "Kasse öffnen, Rechnung stellen, kassieren" },
    inventory: { t: "Lager", h: "Artikel und Meldebestand anlegen" },
    team: { t: "Team hinzufügen", h: "Ärzte, Empfang und was jeder sieht" },
  },
};;
