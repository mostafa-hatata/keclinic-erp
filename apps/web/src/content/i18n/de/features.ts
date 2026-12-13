import type { DeepPartial } from "../merge";
import type { FeatureCopy, FeatureId } from "../../features";

export const deFeatures: Partial<Record<FeatureId, DeepPartial<FeatureCopy>>> = {
  calendar: {
    eyebrow: "Termine",
    title: "Ein Kalender für Ärzte, Geräte und Räume",
    body: "Der ganze Praxistag auf einem Bildschirm: eine Spalte für jeden Arzt und jedes Gerät oder jeden Raum. Überschneidende Buchungen werden vorher abgelehnt, und die Arbeitszeiten jedes Arztes werden eingehalten.",
    bullets: ["Tages- und Wochenansicht", "Gerät oder Raum zusammen mit dem Arzt buchen", "Status: bestätigt, angekommen, in Behandlung, fertig, nicht erschienen", "Gründe für Absagen und Nichterscheinen in der Patientenakte gespeichert"],
  },
  reception: {
    eyebrow: "Empfang",
    title: "Ein Empfangsbildschirm, eine nummerierte Warteschlange und ein TV-Display",
    body: "Alles, was der Empfang braucht, auf einem Bildschirm: Termine von heute, Anmeldung, Wartenummer, Patienten ohne Termin, schnelle Buchung und Zahlung. Ein Bildschirm im Wartezimmer ruft die nächste Nummer auf.",
    bullets: ["Termine von heute mit Status", "Anmeldung mit einem Tippen und Wartenummer", "Patienten ohne Termin", "Schnelle Buchung und Zahlung auf demselben Bildschirm", "TV-Display fürs Wartezimmer"],
  },
  booking: {
    eyebrow: "Online-Buchung",
    title: "Eine Online-Buchungsseite und ein Patientenportal",
    body: "Setzen Sie den Buchungslink in Ihr Profil oder Ihre Anzeige: Der Patient wählt Leistung, Arzt und Uhrzeit und sieht nur freie Termine. Jeder Patient bekommt außerdem ein Portal mit seinen Terminen, Paketen und Rechnungen.",
    bullets: ["Ein Buchungslink; der Patient wählt den Arzt", "Nur freie Termine, keine Überschneidungen", "Patienten sagen im Portal ab oder verschieben, nur auf freie Zeiten", "Pakete, Rechnungen und Saldo im Portal", "Ein Anamnesebogen, den der Patient vor dem Besuch ausfüllt", "Eigene Rezepte und Arztberichte, auf dem Handy öffnen und drucken", "Patienten bewerten ihren Besuch; eine schlechte Bewertung erzeugt eine Nachfass-Aufgabe", "Adresse, Kartenlink und Öffnungszeiten auf der Buchungsseite"],
  },
  billing: {
    eyebrow: "Rechnungen",
    title: "Rechnungen, Teilzahlungen und offene Beträge",
    body: "Leistungen, Produkte und Pakete auf einer Rechnung, mit Rabatt oder Steuer. Ein Patient zahlt einen Teil bar und einen Teil per InstaPay, der Rest wird ihm zugeordnet.",
    bullets: ["Bar, Karte, Überweisung, InstaPay, Wallets", "Rabatt und Steuer pro Rechnung (in Saudi-Arabien standardmäßig 15 %)", "Rechnungen drucken oder als PDF speichern", "Alle offenen Beträge an einem Ort"],
  },
  cash: {
    eyebrow: "Kasse",
    title: "Eine Tageskasse, die mit der Differenz schließt",
    body: "Öffnen Sie die Schicht mit einem Wechselgeldbestand; jede Barzahlung und jede Ausgabe wird darauf gebucht. Beim Abschluss zählen Sie die Kasse, und KeClinic zeigt Fehlbetrag oder Überschuss und wer verantwortlich ist.",
    bullets: ["Schichten öffnen und schließen", "Ausgaben nach Kategorien", "Einnahmen nach Zahlungsart", "Verlauf jeder Schicht"],
  },
  inventory: {
    eyebrow: "Lager",
    title: "Lager je Fachrichtung, das selbst zählt und früh warnt",
    body: "Verknüpfen Sie Verbrauchsmaterial mit Leistungen, und jede Behandlung bucht ab, was sie aus dem Lager ihrer Fachrichtung verbraucht hat: Dentalmaterial aus dem Zahnlager, Botox aus dem Ästhetiklager. Die Charge mit dem nächsten Ablaufdatum geht zuerst raus.",
    bullets: ["Ein Lager je Fachrichtung, mit Umbuchungen", "Materialien direkt an der Leistung hinterlegt, mit Materialkosten pro Behandlung und dem, was vom Preis übrig bleibt", "Chargen mit Ablaufdatum, zuerst ablaufend zuerst raus (FEFO)", "Hinweise bei niedrigem Bestand und bald ablaufenden Chargen", "Bestellungen und Wareneingang beim Lieferanten", "Bewegungsverlauf je Artikel", "Ärzte korrigieren, was ein Besuch tatsächlich verbraucht hat (Botox-Einheiten, eine zusätzliche Anästhesie-Karpule), und die Differenz wird abgebucht oder zurückgebucht", "Ein Hinweis am Empfang, wenn ein Besuch mehr verbraucht hat als im Lager war"],
  },
  packages: {
    eyebrow: "Pakete",
    title: "Behandlungspakete mit Restguthaben",
    body: "Verkaufen Sie 10 Physio-Sitzungen, 6 Lasersitzungen oder 4 Ernährungstermine auf einmal, und nach dem Besuch wird automatisch eine Sitzung abgebucht. Patient und Empfang wissen immer, was noch übrig ist.",
    bullets: ["Beliebig viele Sitzungen für jede Leistung", "Automatisch mit jedem Besuch abgebucht", "Bericht über bezahlte, noch nicht genutzte Sitzungen", "Patienten sehen das Restguthaben in ihrem Portal"],
  },
  medical: {
    eyebrow: "Patientenakte",
    title: "Eine Patientenakte je Fachrichtung und ein Überblick vor dem Termin",
    body: "Ein Zahnschema mit FDI-Nummerierung und Behandlungsplan, ein Ästhetikprotokoll mit Areal, Produkt, Einheiten und Charge sowie Rezepte und Vitalwerte für jede Fachrichtung. Vor dem Besuch zeigt ein Überblick, was zuletzt gemacht wurde und was ansteht.",
    bullets: ["Allergien, chronische Erkrankungen und aktuelle Medikation", "Zahnschema mit Befund und Behandlung je Zahn", "Injektions- und Laserprotokoll mit Einheiten, Charge und Gerät", "Rezepte, Diagnosen und Vitalwerte", "Rezepte auf Ihrem Briefkopf, gespeicherte Rezepte mit einem Klick und eine Warnung, wenn ein Medikament mit einer Allergie kollidiert", "Nummerierte Krankschreibungen, Arztberichte und Überweisungen, druckfertig", "Die Pflege erfasst Vitalwerte am Empfangsbildschirm vor dem Termin", "Vorher-nachher-Fotos und Röntgenbilder, nur für medizinisches Personal", "Nichts wird gelöscht: Korrekturen werden durchgestrichen und protokolliert"],
  },
  ai: {
    eyebrow: "KI-Assistent (Zusatz)",
    title: "Ein KI-Assistent, der den Besuch nach Diktat schreibt und aus den Zahlen Ihrer Praxis antwortet",
    body: "Der Arzt spricht, das System schreibt Befund und Rezept in die Patientenakte. Fragen Sie den Assistenten per Sprache oder Text alles über Ihre Praxis, beantwortet aus Ihren eigenen Daten. Und ein Finanzmanager schreibt Ihnen jede Woche einen Bericht: Umsatz, profitabelste Leistungen und was als Nächstes zu tun ist.",
    bullets: ["Sprachnotizen: Beschwerden, Befund, Diagnose, Vitalwerte und Rezept, von Ihnen vor dem Speichern geprüft", "Warnung, wenn ein Medikament mit einer Allergie kollidiert", "Fragen Sie: „Wer schuldet uns Geld?“, „Wer war seit 3 Monaten nicht da?“ oder „Welcher Tag ist am vollsten?“", "Wöchentlicher Finanzbericht: berechnet, eingenommen, Ausgaben, netto und Gewinn je Leistung nach Material", "Eine Zusammenfassung der Krankengeschichte vor dem Besuch", "Namen und Telefonnummern von Patienten gehen nie an die KI und werden nie zum Training verwendet", "Jede Person sieht nur, was ihre Rolle erlaubt", "Auf Arabisch, Englisch, Russisch oder Deutsch"],
  },
  crm: {
    eyebrow: "CRM & Recall",
    title: "Anfragen, Nachfassen, Recalls und der Ertrag jeder Kampagne",
    body: "Jede Anfrage aus einer Anzeige oder Empfehlung wird zum Lead, bis daraus ein Patient wird. Recall-Regeln je Fachrichtung zeigen, wer wiederkommen sollte (Botox nach 4 Monaten, Zahnreinigung nach 6), und ein Bericht zeigt, wie viele Patienten und wie viel Umsatz jede Kampagne gebracht hat.",
    bullets: ["Lead-Pipeline von der ersten Anfrage bis zum Patienten", "Aufgaben: Anruf, WhatsApp, Bitte um Bewertung", "Recall- und Nachsorgeregeln je Fachrichtung", "Patientensegmente (z. B. seit 6 Monaten nicht da)", "Ertrag nach Quelle und Kampagne über utm_campaign"],
  },
  reports: {
    eyebrow: "Berichte",
    title: "Berichte, die Ihre Fragen beantworten",
    body: "Welcher Arzt bringt am meisten ein? Welche Leistung lohnt sich? Instagram oder Google? Und wie hoch ist der Nettogewinn nach Ausgaben und Provisionen?",
    bullets: ["Umsatz nach Arzt, Leistung und Quelle", "Ausgaben und Nettogewinn", "Einnahmen nach Zahlungsart", "Übersichtliche Diagramme"],
  },
  patients: {
    eyebrow: "Patienten",
    title: "Ein vollständiges Profil für jeden Patienten",
    body: "Besuche, Rechnungen, Pakete, offene Beträge und Ausfälle, woher der Patient am ersten Tag kam, dazu Patientenakte und Nachfass-Aufgaben. Ein WhatsApp-Button öffnet sofort den Chat.",
    bullets: ["Schnellsuche nach Name oder Telefon", "Patientenquelle (Anzeige, Empfehlung, ohne Termin)", "Vollständiger Verlauf von Besuchen und Rechnungen", "Recall-Datum und offene Aufgaben im Profil", "Ein wichtiger Hinweis und Tags (VIP, Rollstuhl, ängstlich …), die das ganze Team sieht, auch am Empfang", "Bestehende Patienten aus Excel oder CSV mit fertiger Vorlage übernehmen, Dubletten und Fehler vor dem Speichern sehen", "Alle Patienten jederzeit als Excel oder CSV exportieren"],
  },
  team: {
    eyebrow: "Team & Provisionen",
    title: "Mehrere Ärzte, Arbeitszeiten und automatisch berechnete Provisionen",
    body: "Fügen Sie Ärzte, Empfang und Buchhaltung hinzu, jeweils mit eigenen Rechten. Jeder Arzt sieht nur seine eigenen Termine, hat eigene Arbeitszeiten (auch geteilte Schichten), und seine Provision auf Leistungen und Paketsitzungen wird automatisch berechnet.",
    bullets: ["Fertige Rollen: Inhaber, Admin, Arzt, Pflege, Empfang, Buchhaltung", "Ärzte sehen nur ihre eigenen Termine und Patienten", "Arbeitszeiten je Arzt, mit geteilten Schichten", "Ein Provisionssatz je Arzt, auf Leistungen und Paketsitzungen", "Ein lesbares Aktivitätsprotokoll: wer hat was wann gemacht", "Anmeldung mit Google", "Abwesenheiten von Ärzten an bestimmten Tagen, automatisch für die Online-Buchung gesperrt", "Praxisstandorte mit eigener Adresse, Telefonnummer und Kartenlink", "Hell- und Dunkelmodus, jedes Teammitglied wählt selbst", "Bei der Anmeldung 4 Fragen (wer, Fachrichtung, Teamgröße, Öffnungszeiten), und die Praxis richtet sich selbst ein: Leistungen, Räume, Geräte, Einwilligungen und Recalls", "Kurze Anleitungsvideos in der App mit arabischen und englischen Untertiteln: App-Tour, Preise, Patienten, Terminbuchung, Kasse und Rechnungen, Lager und Ihr Team", "Oberfläche auf Arabisch, Englisch, Russisch und Deutsch: Jedes Teammitglied wählt seine Sprache"],
  },
  freelance: {
    eyebrow: "Freiberufliche Ärzte",
    title: "Ein Konto für Ärzte, die an mehreren Orten arbeiten",
    body: "Ein Arzt in mehreren Praxen bekommt ein Konto auf seinen Namen: einen Kalender für alle Termine, monatliche Einnahmen je Standort und einen eigenen Buchungslink, über den Patienten Ort und Zeit wählen. Die Patientenakten bleiben bei den Praxen.",
    bullets: ["Ein Kalender über alle KeClinic-Praxen", "Arbeitsorte außerhalb von KeClinic mit Vergütungsregel (Anteil oder Pauschale pro Besuch)", "Monatliche Einnahmen je Standort", "Ein eigener Buchungslink mit WhatsApp-Button", "Patientenakten nur mit Einwilligung und für begrenzte Zeit geteilt"],
  },
  integrations: {
    eyebrow: "Integrationen",
    title: "Webhooks und API: die Praxis mit allem verbinden",
    body: "Die Integrationsseite in der App bietet Webhooks und eine API, damit Sie die Praxis mit Zapier, Make, n8n, Ihrer Website oder jedem System verbinden, und jede Buchung oder Zahlung kommt in Echtzeit an.",
    bullets: ["Signierte Webhooks für jede Buchung, Absage, Zahlung und Anfrage, für Zapier, Make und n8n", "API-Schlüssel, damit Ihre Website oder jede App direkt aus den Arztkalendern bucht", "Ein Zustellprotokoll je Integration mit automatischen Wiederholungen einen ganzen Tag lang"],
  },
  waitlist: {
    eyebrow: "Warteliste & Serientermine",
    title: "Ein Termin wurde abgesagt? Sehen Sie, wer ihn bekommen sollte",
    body: "Patienten, die einen früheren Termin möchten, kommen mit passender Leistung, passendem Arzt und passender Uhrzeit auf die Warteliste. Wird ein Termin abgesagt, sehen Sie, wer passt, und bieten ihn mit einem Tippen per WhatsApp an. Für Behandlungsserien buchen Sie alle Sitzungen auf einmal.",
    bullets: ["Warteliste nach Leistung, Arzt, Datum und Tageszeit", "Abgesagte Termine der nächsten zwei Wochen und wer zu jedem passt", "Den Termin mit einer fertigen WhatsApp-Nachricht anbieten", "Serientermine: wöchentlich, alle 2 oder 4 Wochen, bis zu 30-mal", "Überschneidet sich ein Datum der Serie, wird nichts gebucht"],
  },
  plans: {
    eyebrow: "Behandlungspläne",
    title: "Ein Behandlungsplan mit Preisen, den der Patient am Handy freigibt",
    body: "Kalkulieren Sie mehrere Sitzungen oder Eingriffe: Implantate und Kronen, eine Laserserie, Knie-Physiotherapie. Der Patient bekommt einen WhatsApp-Link, prüft den Plan und unterschreibt mit dem Finger, und Sie verfolgen, was erledigt ist, und rechnen es ab.",
    bullets: ["Positionen aus Ihren Leistungen oder frei eingegeben, mit Zahn oder Areal und Phase", "Planrabatt und Gültigkeitsdatum des Preises", "Freigabe per E-Signatur über den Link oder am Praxis-Tablet", "Status der Positionen: geplant, erledigt, storniert", "Ausgewählte Positionen zu Planpreisen abrechnen", "Annahmequote und Wert der Pläne"],
  },
  consents: {
    eyebrow: "Elektronische Einwilligung",
    title: "Einwilligungen, unterschrieben am Tablet oder auf dem Handy des Patienten",
    body: "Schluss mit Papier: fertige Einwilligungsvorlagen je Fachrichtung (Injektionen, Laser, Zahnmedizin, Physiotherapie, Fotos, Kinder), die Sie anpassen können. Patienten unterschreiben mit dem Finger in der Praxis oder vorab über einen Link, und das Formular wird mit Unterschrift und Uhrzeit in ihrer Akte gespeichert.",
    bullets: ["Fertige Vorlagen für Ihre Fachrichtungen mit einem Klick", "Eigene Vorlagen schreiben und bearbeiten", "Unterschrift am Praxis-Tablet oder über einen WhatsApp-Link", "Gespeichert mit exaktem Text, Unterschrift, Zeitpunkt und Art der Unterzeichnung", "Das unterschriebene Formular drucken"],
  },
  labs: {
    eyebrow: "Labor & Patientendateien",
    title: "Laboraufträge verfolgen, Befunde und Bilder in der Patientenakte",
    body: "Jeder Auftrag an ein externes Labor (Zahntechnik, Blutuntersuchungen, Bildgebung) wird mit Fälligkeitsdatum und Kosten erfasst, und verspätete fallen sofort auf. Laborbefunde, Bilder, Berichte, Ausweis und Versichertenkarte werden in die Patientenakte hochgeladen.",
    bullets: ["Laboraufträge mit Zähnen, Farbe, Arbeit und Fälligkeitsdatum", "Verspätete Aufträge markiert", "Kosten mit einem Klick als Ausgabe erfassen", "PDFs oder Bilder in die Patientenakte hochladen", "Klinische Dateien nur für medizinisches Personal sichtbar"],
  },
  insurance: {
    eyebrow: "Versicherung",
    title: "Anteil der Versicherung, Anteil des Patienten und die Forderung bis zur Zahlung",
    body: "Legen Sie Versicherer mit ihrer Deckung an und die Police jedes Patienten. Aus der Rechnung fordern Sie den Anteil der Versicherung an, und der Patient zahlt nur seinen Teil. Verfolgen Sie jede Forderung: wartend, genehmigt, abgelehnt, bezahlt.",
    bullets: ["Versicherer mit Deckungsquote und Höchstbetrag pro Forderung", "Eine Police je Patient mit Nummer und Ablaufdatum", "Anteil der Versicherung automatisch aus der Rechnung anfordern", "Geringeren Betrag genehmigen, mit Grund ablehnen, Zahlung auf der Rechnung erfassen", "Verspätete Forderungen und offene Beträge der Versicherer"],
  },
  promos: {
    eyebrow: "Gutscheincodes",
    title: "Gutscheincodes für Aktionen und Influencer, automatisch berechnet",
    body: "Erstellen Sie einen Code für eine Feiertagsaktion, einen Influencer oder eine Kampagne: Prozent oder Betrag, Mindestrechnung und Höchstrabatt, Anzahl der Einlösungen, einmal pro Patient oder nur für Neupatienten. Der Empfang gibt ihn auf der Rechnung ein, Rabatt und Steuer werden berechnet.",
    bullets: ["Prozent- oder Festbetragsrabatt, mit Obergrenze", "Mindestrechnung und Anzahl der Einlösungen", "Einmal pro Patient oder nur für Neupatienten", "Start- und Enddatum", "Einlösungen und Gesamtrabatt je Code"],
  },
  loyalty: {
    eyebrow: "Punkte, Empfehlungen & Patientenguthaben",
    title: "Patienten sammeln Punkte und empfehlen Freunde, Anzahlungen werden zu Guthaben",
    body: "Patienten sammeln Punkte auf ihre Zahlungen, und wenn eine von ihnen empfohlene Person zum ersten Mal zahlt, bekommen beide Bonuspunkte. Punkte werden zu Guthaben. Anzahlungen und Vorauszahlungen werden als Patientenguthaben geführt, mit dem jede Rechnung bezahlt oder das erstattet werden kann.",
    bullets: ["Punkte auf jede Zahlung zum von Ihnen gewählten Satz", "Ein Bonus für den Empfehlenden und den neuen Patienten", "Punkte in Guthaben umwandeln", "Anzahlungen und Vorauszahlungen in der Kasse erfasst", "Jede Rechnung mit Guthaben bezahlen und Guthaben erstatten", "Top-Patienten nach Punkten und neueste Empfehlungen"],
  },
  website: {
    eyebrow: "Praxis-Website (Zusatzmodul)",
    title: "Eine Website für Ihre Praxis in Minuten: 5 Designs, Ihre Farben, Texte für Ihr Fachgebiet",
    body: "Wählen Sie eines von 5 Designs und Ihre Markenfarben, und die Website füllt sich mit Leistungen, Preisen, Ärzten, Öffnungszeiten und Adresse aus dem System. Die Texte passen sich Ihrem Fachgebiet an, der Termin-Button führt zur Online-Buchung und jede Anfrage landet im CRM.",
    bullets: ["5 Designs, fertige Farbpaletten oder eigene Farben", "Texte und FAQ für Ihr Fachgebiet", "Leistungen, Preise, Ärzte und Zeiten aus dem System", "Online-Buchung und Anfrageformular auf jeder Seite", "Für das Handy gebaut, mit Termin-Button unten", "349 EGP oder 129 SAR im Monat"],
  },
  marketing: {
    eyebrow: "Marketing & Analysen (Zusatzmodule)",
    title: "10 Marketing-Werkzeuge und Berichte, aktivieren Sie nur, was Sie brauchen",
    body: "Google-Bewertungen, Kurzlinks und QR-Codes, Anfrageformulare, ein Posting-Kalender, Geburtstags- und Feiertagsnachrichten, Rückgewinnung inaktiver Patienten und Berichte darüber, woher Patienten kommen und wie lange sie bleiben. Jedes Werkzeug lässt sich einzeln aktivieren.",
    bullets: ["Nach jedem Besuch um eine Google-Bewertung bitten; unzufriedene Patienten erreichen zuerst Sie", "Kurzlinks und QR-Codes mit Klickzählung", "Ein Formular für jede Website; jede Antwort wird ein CRM-Lead", "Post-Ideen für Ihr Fachgebiet und ein Kalender", "Geburtstags- und Feiertagsgrüße mit dem Namen des Patienten", "Patienten ohne Besuch seit 3, 6 oder 12 Monaten und wer zurückkam", "Analysen: neue Patienten und Quellen, Bindung, Website und Buchungen", "Ab 69 EGP oder 25 SAR im Monat pro Werkzeug; alle zehn für 699 EGP oder 249 SAR", "15% Rabatt ab 3 Werkzeugen, 25% ab 5 Werkzeugen"],
  },
};
