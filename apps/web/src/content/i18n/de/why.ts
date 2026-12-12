import type { DeepPartial } from "../merge";
import type { FeatureId } from "../../features";
import type { WhyCopy, WhyRow } from "../../why";

export const deWhyRows: Partial<Record<FeatureId, DeepPartial<WhyRow["en"]>>> = {
  calendar: { k: "Termine", old: "Ein Notizbuch und eine WhatsApp-Gruppe; Überschneidungen fallen erst auf, wenn der Patient da ist", ke: "Ein Kalender je Arzt, Stuhl, Raum und Gerät; Überschneidungen werden vorher abgelehnt" },
  booking: { k: "Online-Buchung", old: "Den ganzen Tag Anrufe und Nachrichten", ke: "Eine Buchungsseite nur mit freien Terminen, nach den Arbeitszeiten der Ärzte" },
  reception: { k: "Empfang", old: "„Wie lange noch?“ alle fünf Minuten", ke: "Anmeldung, nummerierte Warteschlange und Wartebildschirm" },
  medical: { k: "Patientenakte", old: "Papier im Schrank oder Fotos auf dem Handy des Arztes", ke: "Eine Akte je Fachrichtung mit Rezepten, Vitalwerten, Zahnschema und Fotos, nur für medizinisches Personal" },
  billing: { k: "Rechnungen", old: "Handgeschriebene Quittungen; offene Beträge aus dem Gedächtnis", ke: "Rechnungen mit Rabatten, MwSt. und Teilzahlungen; offene Beträge in der Patientenakte" },
  cash: { k: "Kasse", old: "Abends fehlt Geld, und niemand weiß warum", ke: "Ein täglicher Abschluss mit Differenz und verantwortlicher Person" },
  packages: { k: "Pakete", old: "Eine Papierkarte, die verloren geht, und Streit um Sitzungen", ke: "Restliche Sitzungen sichtbar und automatisch abgebucht; Patienten sehen sie im Portal" },
  inventory: { k: "Lager", old: "Artikel gehen aus oder laufen unbemerkt ab", ke: "Abbuchung mit jeder Behandlung, mit Hinweisen zu Menge und Ablaufdatum" },
  crm: { k: "Patientenbindung", old: "Patienten kommen wieder, wenn sie daran denken", ke: "Recall-Regeln je Fachrichtung und eine wöchentliche Liste der Fälligen" },
  reports: { k: "Gewinn", old: "Eine Summe auf dem Taschenrechner am Monatsende", ke: "Nettogewinn je Arzt, Leistung und Quelle, nach Ausgaben und Provisionen" },
  team: { k: "Team & Provisionen", old: "Manuelle Listen und Streit", ke: "Rechte je Rolle, und die Provision jedes Arztes wird für Sie berechnet" },
  integrations: { k: "Automatische WhatsApp-Erinnerungen", old: "Der Empfang verschickt sie einzeln", ke: "Mit KeChat (in Arbeit). Bis dahin ein WhatsApp-Button in der Patientenakte" },
};

export const deWhy: DeepPartial<WhyCopy> = {
  meta: { title: "Warum KeClinic? Im Vergleich zu Papier, Excel und WhatsApp", description: "Ein praktischer Vergleich: eine Praxis mit Papier, Excel und WhatsApp-Gruppen führen oder mit KeClinic. Termine, Akten, Rechnungen, Kasse, Lager, Recall und Gewinn." },
  eyebrow: "Warum KeClinic",
  title: "Von Notizbüchern und Excel zu einem System",
  sub: "Die meisten Praxen starten mit einem Notizbuch, einer WhatsApp-Gruppe und einer Tabelle. Das funktioniert, bis die Praxis wächst. Hier der Vergleich, ohne Übertreibung.",
  colOld: "Papier, Excel & WhatsApp",
  colKe: "KeClinic",
  principlesTitle: "Wie wir KeClinic bauen",
  principles: [
    { t: "Arabisch als Grundlage", b: "Von Anfang an auf Arabisch gebaut, nicht übersetzt. Die Oberfläche gibt es auch auf Englisch, Russisch und Deutsch." },
    { t: "Gemacht für Ägypten und Saudi-Arabien", b: "Pfund und Riyal, bar, Karte, InstaPay und Wallets, und in Saudi-Arabien werden 15 % MwSt. automatisch berechnet." },
    { t: "Für jede Fachrichtung", b: "Zehn Fachrichtungen mit fertigen Vorlagen; Gemeinschaftspraxen wählen mehrere auf einmal." },
    { t: "Alles hier funktioniert", b: "Jede Funktion auf dieser Website funktioniert heute im Produkt, und Sie können sie selbst ausprobieren." },
  ],
  switchTitle: "Der Wechsel ist einfach",
  switchItems: ["Registrieren und Fachrichtung wählen; die Leistungen werden für Sie angelegt", "Schicken Sie uns Patienten und Leistungen (Excel), unser Team hilft beim Umzug", "Team mit Rechten hinzufügen und noch am selben Tag Termine buchen"],
  chooseTitle: "Sie vergleichen mehrere Systeme?",
  chooseBody: "Wir haben einen Ratgeber mit den Fragen geschrieben, die Sie jedem Anbieter vor der Wahl stellen sollten, auch wenn Sie sich nicht für uns entscheiden.",
  chooseCta: "Ratgeber lesen (Englisch)",
};
