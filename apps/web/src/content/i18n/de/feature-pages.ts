import type { DeepPartial } from "../merge";
import type { FeatureId } from "../../features";
import type { FeatureGroup, FeaturePageCopy, GroupEntry } from "../../feature-pages";

export const deFeatureGroups: Partial<Record<FeatureGroup, DeepPartial<GroupEntry["en"]>>> = {
  frontdesk: { name: "Termine & Empfang", body: "Von der Buchung bis ins Behandlungszimmer" },
  clinical: { name: "Patienten & Patientenakte", body: "Alles, was der Arzt wissen muss" },
  money: { name: "Finanzen & Lager", body: "Rechnungen, Kasse, Lager und Gewinn" },
  growth: { name: "Wachstum & Team", body: "Neue Patienten, Recalls, Team und Integrationen" },
};

export const deFeaturePages: Partial<Record<FeatureId, DeepPartial<FeaturePageCopy>>> = {
  calendar: {
    title: "Terminsoftware ohne Doppelbuchungen für Ärzte und Geräte · KeClinic",
    description: "Ein Praxiskalender mit einer Spalte je Arzt, Gerät und Raum, der überschneidende Buchungen ablehnt, die Arbeitszeiten jedes Arztes beachtet und Terminausfälle erfasst. Für Praxen in Ägypten und Saudi-Arabien.",
    faq: [
      { q: "Kann ich Stuhl, Ultraschall oder Laser zusammen mit dem Arzt buchen?", a: "Ja. Jedes Gerät, jeder Raum und jeder Stuhl hat eine eigene Kalenderspalte; eine Leistung bucht Arzt und Gerät zusammen, und Überschneidungen werden abgelehnt." },
      { q: "Kennt KeClinic die Arbeitszeiten jedes Arztes?", a: "Ja. Jeder Arzt hat eigene Arbeitszeiten, auch geteilte Schichten, und Zeiten außerhalb davon werden nie zur Online-Buchung angeboten." },
      { q: "Werden Terminausfälle erfasst?", a: "Ja. Jeder Termin hat einen Status (bestätigt, angekommen, in Behandlung, fertig, nicht erschienen), und Gründe für Ausfall oder Absage werden in der Patientenakte gespeichert." },
    ],
  },
  reception: {
    title: "Empfangsbildschirm, nummerierte Warteschlange und Wartezimmer-TV · KeClinic",
    description: "Ein Bildschirm für den Empfang: Termine von heute, Anmeldung mit Wartenummer, Patienten ohne Termin, schnelle Buchung und Zahlung sowie ein TV-Display im Wartezimmer, das die nächste Nummer aufruft.",
    faq: [
      { q: "Braucht der Wartezimmer-Bildschirm spezielle Hardware?", a: "Nein. Jeder Fernseher mit Browser oder ein angeschlossener Mini-Computer öffnet die Wartezimmer-Seite." },
      { q: "Wie werden Patienten ohne Termin behandelt?", a: "Der Empfang trägt sie direkt am Empfangsbildschirm beim nächsten freien Arzt ein, und sie bekommen wie alle anderen eine Wartenummer." },
    ],
  },
  booking: {
    title: "Online-Terminbuchung für Praxen und Patientenportal · KeClinic",
    description: "Ein Buchungslink für Profil, Anzeigen und Google: Patienten wählen Leistung, Arzt und Uhrzeit aus wirklich freien Terminen und bekommen ein Portal mit ihren Terminen, Paketen und Rechnungen.",
    faq: [
      { q: "Kann ein Patient einen belegten Termin buchen?", a: "Nein. Die Buchungsseite zeigt nur wirklich freie Termine und beachtet die Zeiten von Ärzten und Geräten." },
      { q: "Wo sollte ich den Buchungslink platzieren?", a: "In Ihrem Instagram- und TikTok-Profil, in Anzeigen mit Kampagnencode, in Ihrem Google-Profil und in WhatsApp-Antworten." },
      { q: "Wie öffnen Patienten ihr Portal?", a: "Über einen persönlichen Link, den die Praxis ihnen schickt; dort sehen sie ihre Besuche, Rechnungen und Rezepte." },
    ],
  },
  billing: {
    title: "Praxisrechnungen, Teilzahlungen und offene Beträge · KeClinic",
    description: "Eine Rechnung für Leistungen, Produkte und Pakete, mit Rabatt und Steuer, Teilzahlungen mit jeder Zahlungsart (bar, Karte, InstaPay, Wallets) und alle offenen Beträge an einem Ort.",
    faq: [
      { q: "Wird die saudische Mehrwertsteuer unterstützt?", a: "Ja. Für Praxen in Saudi-Arabien werden 15 % Mehrwertsteuer automatisch berechnet." },
      { q: "Kann ein Patient einen Teil jetzt und den Rest später zahlen?", a: "Ja. Jede Zahlung wird mit Zahlungsart erfasst, und der offene Betrag erscheint in der Patientenakte und im Bericht über offene Beträge." },
    ],
  },
  cash: {
    title: "Tageskasse der Praxis: Schichten öffnen und schließen, Fehlbeträge finden · KeClinic",
    description: "Öffnen Sie eine Schicht mit Wechselgeld, buchen Sie jede Barzahlung und Ausgabe darauf, und beim Abschluss zeigt KeClinic Fehlbetrag oder Überschuss mit verantwortlichem Namen sowie die Einnahmen nach Zahlungsart.",
    faq: [
      { q: "Gehen Karten- und InstaPay-Zahlungen in die Kasse?", a: "Nein. Sie werden nach Zahlungsart in der Einnahmenübersicht erfasst; die Kasse zählt nur Bargeld, damit der Kassensturz stimmt." },
      { q: "Kann ich frühere Schichten ansehen?", a: "Ja. Es gibt einen Verlauf jeder Schicht mit Wechselgeld, Einnahmen, Ausgaben, Differenz und wer sie geschlossen hat." },
    ],
  },
  inventory: {
    title: "Praxislager mit Chargen, Ablaufdatum und automatischer Abbuchung · KeClinic",
    description: "Ein Lager je Fachrichtung, Chargen mit Ablaufdatum nach dem Prinzip „zuerst ablaufend, zuerst raus“, Verbrauchsmaterial wird mit jeder Behandlung abgebucht, Hinweise bei niedrigem Bestand und Bestellungen bei Lieferanten.",
    faq: [
      { q: "Wird Verbrauchsmaterial automatisch abgebucht?", a: "Ja. Verknüpfen Sie jede Leistung mit dem, was sie verbraucht; nach Abschluss des Besuchs wird es aus dem Lager der jeweiligen Fachrichtung abgebucht." },
      { q: "Werde ich gewarnt, bevor etwas abläuft?", a: "Ja. Es gibt Hinweise für Chargen kurz vor dem Ablaufdatum und für Artikel unter ihrem Mindestbestand." },
      { q: "Was, wenn der Arzt mehr oder weniger als üblich verbraucht hat?", a: "Nach dem Besuch korrigiert der Arzt die tatsächlich verbrauchte Menge direkt im Kalender. Mehrverbrauch wird abgebucht, der Rest geht zurück ins Lager, und ein Besuch, der mehr verbraucht hat als vorhanden war, wird am Empfang markiert." },
    ],
  },
  packages: {
    title: "Behandlungspakete mit Restguthaben: Physio, Laser, Ernährung · KeClinic",
    description: "Verkaufen Sie ein Paket mit 10 Physio-Sitzungen, 6 Lasersitzungen oder Ernährungsterminen: Sitzungen werden mit jedem Besuch automatisch abgebucht, Patient und Empfang sehen das Restguthaben, und ein Bericht zeigt bezahlte, noch nicht genutzte Sitzungen.",
    faq: [
      { q: "Wann wird eine Sitzung abgebucht?", a: "Automatisch, wenn der Besuch abgeschlossen ist, ohne dass der Empfang daran denken muss." },
      { q: "Kann jede Leistung ein Paket sein?", a: "Ja. Beliebig viele Sitzungen für jede Leistung: Physiotherapie, Laser, Ernährungsberatung, Therapiesitzungen, kieferorthopädische Termine und mehr." },
    ],
  },
  medical: {
    title: "Patientenakte je Fachrichtung: Rezepte, Vitalwerte, Zahnschema · KeClinic",
    description: "Patientenakten für Praxen: ein FDI-Zahnschema mit Behandlungsplan, ein Ästhetikprotokoll mit Areal, Produkt, Einheiten und Charge, Rezepte und Vitalwerte, Vorher-nachher-Fotos und ein Überblick vor dem Termin.",
    faq: [
      { q: "Wer kann die Patientenakte sehen?", a: "Nur medizinisches Personal (Inhaber, Admin und Ärzte). Empfang und Buchhaltung nicht." },
      { q: "Können Einträge bearbeitet oder gelöscht werden?", a: "Nichts wird gelöscht. Eine Korrektur streicht den Eintrag durch, lässt ihn sichtbar und protokolliert, wer es war, wie es sich für eine ordentliche Patientenakte gehört." },
      { q: "Wo werden Fotos gespeichert?", a: "In der Patientenakte in KeClinic, im täglichen Backup enthalten und nur für medizinisches Personal sichtbar." },
    ],
  },
  ai: {
    title: "KI-Assistent für Praxen: Sprachnotizen und Finanzmanager · KeClinic",
    description: "Der Arzt spricht, das System schreibt Befund und Rezept; ein Assistent antwortet aus den Zahlen Ihrer Praxis; dazu ein wöchentlicher Finanzbericht. Namen und Telefonnummern von Patienten gehen nie an die KI.",
    faq: [
      { q: "Was genau wird übertragen?", a: "Nur, was für die Antwort nötig ist: was der Arzt gesagt hat, die Zahlen (Umsatz, Besuche, Leistungen) oder die Krankengeschichte für eine Zusammenfassung. Nie Name, Telefonnummer, E-Mail, Geburtsdatum oder Fotos; Patienten erscheinen nur als Nummer." },
      { q: "Wie wird Sprache zu Text?", a: "Direkt im Browser (Chrome, Edge oder Safari), während Sie sprechen. Dann ordnet der Assistent Befund und Rezept, und Sie prüfen vor dem Speichern. Tippen geht auch." },
      { q: "Was kostet es?", a: "Ein Zusatz pro Arzt: 149 EGP im Monat in Ägypten oder 29 SAR in Saudi-Arabien, zusätzlich zu jedem Tarif. Enthalten sind Sprachnotizen, Assistent, Wochenbericht und Zusammenfassungen; das Monatskontingent pro Person reicht für etwa 480 Sprachnotizen." },
    ],
  },
  crm: {
    title: "Praxis-CRM: Anfragen, Nachfassen, Recalls und Kampagnenertrag · KeClinic",
    description: "Ein CRM für Praxen: Lead-Pipeline bis zum Patienten, Nachfass-Aufgaben, Recall-Regeln je Fachrichtung, Patientensegmente und der Ertrag jeder Quelle und Werbekampagne aus echten Rechnungen.",
    faq: [
      { q: "Was ist anders als bei einem allgemeinen CRM?", a: "Es ist mit Kalender, Rechnungen und Patientenakte verbunden und weiß daher, wer wiederkommen sollte und wie viele zahlende Patienten jede Kampagne gebracht hat." },
      { q: "Verschickt es WhatsApp-Nachrichten selbst?", a: "Es listet jeden Tag die Aufgaben, und Sie schreiben jedem Patienten mit einem Tippen über den WhatsApp-Button und einem fertigen Text." },
    ],
  },
  reports: {
    title: "Praxisberichte: Umsatz nach Arzt, Leistung und Quelle und Nettogewinn · KeClinic",
    description: "Berichte, die die Fragen von Praxisinhabern beantworten: welcher Arzt, welche Leistung und welche Quelle am meisten einbringen, Ausgaben, Nettogewinn und Einnahmen nach Zahlungsart.",
    faq: [
      { q: "Enthalten die Berichte Provisionen und Ausgaben?", a: "Ja. Der Nettogewinn wird nach Ausgaben angezeigt, und Provisionen werden je Arzt berechnet." },
      { q: "Kann ich sehen, was Instagram gebracht hat?", a: "Ja. Jeder Patient hat eine Quelle, und der Umsatz wird nach Quelle und Kampagne aufgeteilt." },
    ],
  },
  patients: {
    title: "Vollständige Patientenprofile: Besuche, Rechnungen, Pakete und Quelle · KeClinic",
    description: "Alles über einen Patienten auf einer Seite: Besuche, Rechnungen, Pakete, offene Beträge, Ausfälle, Quelle, Patientenakte und Nachfass-Aufgaben, mit einem WhatsApp-Button, der den Chat öffnet.",
    faq: [
      { q: "Kann ich meine Patienten aus Excel importieren?", a: "Ja. Auf der Seite „Patienten“ auf „Importieren“ tippen, Vorlage herunterladen oder Ihre alte Datei hochladen: Neue Patienten, Dubletten und Fehler sehen Sie vor dem Speichern. Dubletten werden über die Handynummer erkannt, auch wenn sie anders geschrieben ist. Unser Team hilft auch gern." },
      { q: "Wie funktioniert die Suche?", a: "Nach Name oder Telefonnummer, von überall in der App." },
    ],
  },
  team: {
    title: "Teamverwaltung für Praxen: Rollen, Arbeitszeiten und Arztprovisionen · KeClinic",
    description: "Fügen Sie Ärzte, Empfang und Buchhaltung mit Rechten nach Rolle hinzu, mit Arbeitszeiten je Arzt; jeder Arzt sieht nur seinen eigenen Kalender, und Provisionen auf Leistungen und Pakete werden automatisch berechnet.",
    faq: [
      { q: "Wie viele Nutzer kann ich anlegen?", a: "Der Komplett-Tarif umfasst bis zu 25 Nutzer; sprechen Sie uns an, wenn Sie mehr brauchen." },
      { q: "Sehen Ärzte die Finanzen der Praxis?", a: "Nein. Ärzte sehen ihre eigenen Termine und Patienten; die Zahlen sind für Inhaber, Admins und Buchhaltung." },
    ],
  },
  freelance: {
    title: "Software für Ärzte, die in mehreren Praxen arbeiten · KeClinic",
    description: "Ein Konto für freiberufliche Ärzte: ein Kalender über alle Arbeitsorte, monatliche Einnahmen je Standort, ein eigener Buchungslink mit WhatsApp und Patientenakten nur mit Einwilligung geteilt.",
    faq: [
      { q: "Sieht eine Praxis meine Termine woanders?", a: "Nein. Geteilt wird nur, dass Sie zu dieser Zeit belegt sind, um Überschneidungen zu vermeiden, ohne Details." },
      { q: "Wem gehören die Patientenakten?", a: "Die Praxen bleiben Eigentümer der Akten ihrer Patienten. Akten, die Sie in Ihrer eigenen Praxis auf KeClinic führen, gehören Ihnen." },
      { q: "Was kostet es?", a: "Der Tarif für freiberufliche Ärzte kostet 199 EGP im Monat in Ägypten oder 59 SAR in Saudi-Arabien. Wenn Sie nur in Praxen arbeiten, die KeClinic nutzen, zahlt die Praxis." },
    ],
  },
  integrations: {
    title: "Webhooks und API für Praxen: KeClinic mit allem verbinden",
    description: "Signierte Webhooks für jede Buchung, Absage und Zahlung sowie API-Schlüssel, damit Ihre Website direkt in die Arztkalender bucht. Verbinden Sie KeClinic mit Zapier, Make, n8n oder jedem System.",
    faq: [
      { q: "Kann ich KeClinic mit Zapier oder meiner Website verbinden?", a: "Ja, schon heute. Hinterlegen Sie auf der Integrationsseite eine Webhook-URL, und jede Buchung, Absage oder Zahlung kommt dort in Echtzeit an, oder erstellen Sie einen API-Schlüssel, damit Ihre Website direkt in die Arztkalender bucht." },
      { q: "Ihre Integration fehlt?", a: "Schreiben Sie uns per WhatsApp, was Sie brauchen; wir priorisieren nach den Wünschen der Praxen." },
    ],
  },
  waitlist: {
    title: "Warteliste für Praxen und Serientermine für Behandlungsserien · KeClinic",
    description: "Führen Sie eine Liste von Patienten, die einen früheren Termin möchten; wird ein Termin abgesagt, sehen Sie, wer passt, und bieten ihn per WhatsApp an. Buchen Sie eine ganze Behandlungsserie auf einmal, ohne Überschneidungen.",
    faq: [
      { q: "Woher weiß KeClinic, wer zu einem abgesagten Termin passt?", a: "Es gleicht den Termin mit Leistung, Arzt, Datum und Tageszeit ab, die jeder Patient auf der Warteliste gewählt hat, und zeigt die Treffer daneben an." },
      { q: "Kann ich 10 Physio-Sitzungen auf einmal buchen?", a: "Ja. Wählen Sie die Wiederholung (etwa wöchentlich) und die Anzahl, und jedes Datum wird auf Überschneidungen geprüft, bevor etwas gebucht wird." },
    ],
  },
  plans: {
    title: "Behandlungspläne und Kostenvoranschläge mit E-Freigabe durch den Patienten · KeClinic",
    description: "Erstellen Sie einen Behandlungsplan mit Preisen für mehrere Sitzungen oder Eingriffe, senden Sie ihn per WhatsApp zur Freigabe und Unterschrift auf dem Handy des Patienten, und verfolgen und abrechnen Sie dann, was erledigt ist.",
    faq: [
      { q: "Wie gibt der Patient den Plan frei?", a: "Er bekommt einen persönlichen WhatsApp-Link, sieht Positionen und Preis, gibt seinen Namen ein und unterschreibt mit dem Finger. Oder er unterschreibt am Praxis-Tablet." },
      { q: "Kann ich einen Teil des Plans abrechnen?", a: "Ja. Wählen Sie die erledigten Positionen und rechnen Sie sie zu Planpreisen ab; der Planrabatt wird anteilig darauf verteilt." },
    ],
  },
  consents: {
    title: "Elektronische Einwilligungen mit Patientenunterschrift für Praxen · KeClinic",
    description: "Fertige Einwilligungsvorlagen für Injektionen, Laser, Zahnmedizin, Physiotherapie und Fotos, unterschrieben am Tablet oder über einen WhatsApp-Link und mit Unterschrift und Uhrzeit in der Patientenakte gespeichert.",
    faq: [
      { q: "Sind die fertigen Vorlagen rechtsverbindlich?", a: "Sie sind ein verständlicher Ausgangspunkt. Prüfen Sie sie mit Ihrer Rechtsberatung und passen Sie sie an; der exakte Text, den der Patient unterschrieben hat, bleibt unverändert erhalten." },
      { q: "Ändern sich alte Formulare, wenn ich eine Vorlage bearbeite?", a: "Nein. Jedes Formular speichert eine Kopie des Textes vom Zeitpunkt der Erstellung, eine Änderung der Vorlage betrifft also nie bereits Unterschriebenes." },
    ],
  },
  labs: {
    title: "Laboraufträge verfolgen und Patientendateien für Befunde und Bilder · KeClinic",
    description: "Erfassen Sie jeden Auftrag an ein Dentallabor, medizinisches Labor oder Bildgebungszentrum mit Fälligkeit und Kosten, sehen Sie Verspätungen und laden Sie Befunde und Bilder in die Patientenakte hoch.",
    faq: [
      { q: "Wer sieht Laborbefunde und Bilder?", a: "Nur medizinisches Personal. Der Empfang kann Ausweis und Versichertenkarte hochladen und sehen, aber keine klinischen Dateien." },
      { q: "Wie groß darf eine Datei sein?", a: "Bis zu 2,5 MB pro Datei, PDF oder Bild." },
    ],
  },
  insurance: {
    title: "Krankenversicherung und Forderungsmanagement für Praxen · KeClinic",
    description: "Versicherer und ihre Deckung, die Police jedes Patienten, Forderungen für den Versicherungsanteil direkt aus der Rechnung und Verfolgung von Genehmigungen, Ablehnungen, Zahlungen und verspäteten Forderungen.",
    faq: [
      { q: "Was zahlt der Patient?", a: "Nur seinen Anteil. Sobald Sie eine Rechnung bei der Versicherung einreichen, wird deren Anteil für die Forderung reserviert, und Zahlungen am Empfang oder aus Guthaben decken den Rest." },
    ],
  },
  promos: {
    title: "Gutscheincodes für Praxisaktionen und Influencer · KeClinic",
    description: "Gutscheincodes in Prozent oder als Festbetrag mit Mindestwert und Obergrenze, begrenzten Einlösungen, einmal pro Patient oder nur für Neupatienten; Rabatt und Steuer werden auf der Rechnung berechnet.",
    faq: [
      { q: "Kann ich sehen, was jeder Code gebracht hat?", a: "Ja. Jeder Code zeigt, wie oft er eingelöst wurde und wie viel Rabatt insgesamt gewährt wurde." },
      { q: "Kann eine Rechnung mehr als einen Code haben?", a: "Nein, ein Code pro Rechnung, damit sich Rabatte nie addieren." },
    ],
  },
  loyalty: {
    title: "Treuepunkte, Empfehlungen, Guthaben und Anzahlungen für Patienten · KeClinic",
    description: "Punkte auf jede Zahlung, Belohnungen für Empfehlungen, Punkte als Guthaben und Anzahlungen und Vorauszahlungen als Patientenguthaben, mit dem jede Rechnung bezahlt werden kann.",
    faq: [
      { q: "Sammeln Patienten Punkte, wenn sie mit Guthaben zahlen?", a: "Nein, Punkte gibt es nur auf echtes Geld, damit Punkte nie Punkte bringen." },
      { q: "Erscheinen Anzahlungen in der Kasse?", a: "Ja. Bare Anzahlungen gehen in die offene Kassenschicht, und Barerstattungen werden daraus ausgezahlt." },
    ],
  },
  directory: {
    title: "KeClinic-Patientenverzeichnis: gefunden werden nach Fachrichtung und Stadt · KeClinic",
    description: "Zeigen Sie Ihre Klinik im öffentlichen KeClinic-Verzeichnis: Patienten in Ägypten und Saudi-Arabien suchen nach Fachrichtung und Stadt, sehen Preise und Bewertungen echter Besuche und buchen direkt in Ihren Kalender. Im Abo enthalten.",
    faq: [
      { q: "Kostet das Verzeichnis extra?", a: "Nein. Das Verzeichnis ist im KeClinic-Abo enthalten. Schalten Sie es in den Einstellungen ein; die Online-Buchung muss aktiv sein." },
      { q: "Wer bewertet die Klinik?", a: "Nur Patienten, die da waren, nach ihrem Besuch im Patientenportal." },
    ],
  },
  website: {
    title: "Praxis-Website: 5 Designs, Ihre Farben, Online-Buchung · KeClinic",
    description: "Eine Praxis-Website in Minuten: 5 Designs, Markenfarben, Texte für Ihr Fachgebiet, Leistungen und Ärzte aus dem System, Online-Buchung und Anfragen direkt im CRM.",
    faq: [
      { q: "Muss ich die Texte selbst schreiben?", a: "Nein. Texte und FAQ passen sich Ihrem Fachgebiet an, Leistungen, Preise, Ärzte und Zeiten kommen aus dem System. Jeder Text lässt sich ändern." },
      { q: "Wohin gehen Anfragen von der Website?", a: "Ins CRM als neuer Lead mit Quelle, und der Termin-Button führt zur Online-Buchung der Praxis." },
    ],
  },
  marketing: {
    title: "Marketing & Analysen für Praxen: Bewertungen, Links, Formulare, Rückgewinnung · KeClinic",
    description: "10 Marketing-Werkzeuge und Berichte für Praxen: Google-Bewertungen, QR-Codes, Formulare, Posting-Kalender, Grüße, Patientenrückgewinnung und Analysen zu Quellen und Bindung.",
    faq: [
      { q: "Muss ich alle Werkzeuge kaufen?", a: "Nein. Jedes Werkzeug wird einzeln aktiviert, alle zehn zusammen kosten 699 EGP oder 249 SAR im Monat." },
      { q: "Werden Nachrichten automatisch gesendet?", a: "Jede Nachricht öffnet sich in WhatsApp mit dem Namen des Patienten, und mit verbundenem KeChat lassen sich alle auf einmal senden." },
    ],
  },
  benchmarks: {
    title: "Praxis-Benchmarks: Auslastung, Preise und Wiederkehr im Vergleich · KeClinic",
    description: "Auslastung, Wiederkehrrate, Nichterscheinen, Durchschnittsrechnung und neue Patienten neben dem Median der Praxen Ihres Fachgebiets in Ihrer Stadt, und Ihre Preise neben dem Markt, ohne Namen.",
    faq: [
      { q: "Sehen andere Praxen meine Zahlen?", a: "Nein. Niemand sieht die Zahlen oder den Namen einer einzelnen Praxis. Gezeigt werden nur Median und bestes Viertel, jede Zahl aus mindestens 5 Praxen." },
      { q: "Kann ich das Teilen beenden?", a: "Ja, mit einem Klick auf der Vergleichsseite. Dann zählen Ihre Zahlen nicht mehr, und Sie sehen den Vergleich auch nicht." },
    ],
  },
  "before-after": {
    title: "Vorher-nachher-Fotos für Praxen, mit Einwilligung · KeClinic",
    description: "Vorher-nachher-Fälle aus den Fotos der Patientenakte, Einwilligung per E-Signatur über WhatsApp und ein Schieberegler auf Ihrer Praxis-Website ohne Patientennamen.",
    faq: [
      { q: "Kann ich Fotos ohne Einwilligung veröffentlichen?", a: "Nein. Veröffentlichen geht erst nach der Unterschrift, und bei Widerruf verschwinden die Fotos sofort von der Website." },
      { q: "Wird der Name gezeigt?", a: "Nein. Die Website zeigt nur die zwei Fotos, die Behandlung und eine kurze Beschreibung; versteckte Bilddaten werden entfernt." },
    ],
  },
  payments: {
    title: "Online-Zahlungen für Praxen: Anzahlungen und Pakete per Fawry und InstaPay · KeClinic",
    description: "Zahlungslinks für Anzahlungen, Pakete und offene Rechnungen per Karte, Wallet, Fawry-Code und InstaPay, mit Ratenzahlung über valU, Tabby und Tamara. Das Geld geht direkt auf das Praxiskonto.",
  },
  noshow: {
    title: "Nichterscheinen von Patienten vorhersagen und senken · KeClinic",
    description: "Eine No-Show-Wahrscheinlichkeit für jeden Termin aus der Historie von Patient und Praxis, mit Gründen. Zusatzbestätigung oder Anzahlung mit einem Tipp, Bestätigung vom Handy des Patienten.",
  },
};
