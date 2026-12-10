// Musterfolien als Phasen-Vorlagen (seit 2.45.0): die Musterfolien der KWS-POTM (Technik_Standardlayout.potm,
// Stand 10.12.2026) als fertige Phasen. Im Editor „Aus Vorlage“ einfügen und anpassen; eigene Phasen lassen sich
// mit „Als Vorlage speichern“ dazulegen (store.lessons.patterns) – eine eigene Vorlage mit gleichem Namen ersetzt die Vorgabe.
// Platzhalter in eckigen Klammern wie in der POTM: „[Frage zum ersten Lernziel]“.
const P = (group, name, kind, o = {}) => ({ id: 'potm-' + name.toLowerCase().replace(/[^a-z0-9äöüß]+/g, '-'), group, name, builtin: true, phase: { kind, title: o.title ?? name, min: o.min, must: '', extra: '', material: '', help: '', timer: '', set: '', note: '', imgs: [], cur: -1, sol: -1, grid: false, ...o } });
const L = (...a) => a.join('\n');

export const MUSTER = [
  // Ankommen (Layout 20)
  P('Ankommen', 'Ankommen', 'ankommen', { min: 2, must: L('Vor der Tür warten.', 'Nur das Mäppchen mitnehmen.', 'Den Raum nur mit der Lehrkraft betreten.', 'Leise hinein, alle Stühle herunter.', 'Der Lagerraumdienst verteilt die Kisten.') }),
  P('Ankommen', 'Ankommen nach der Pause', 'ankommen', { min: 2, must: L('Vor der Tür warten – ich schließe auf.', 'Leise an den eigenen Platz.', 'Werkstück aus der Box nehmen.', 'Auf die Arbeitsfolge schauen: Wo warst du?', 'Leise weiterarbeiten.') }),
  P('Ankommen', 'Ankommen mit Halbkreis', 'ankommen', { min: 3, must: L('Vor der Tür warten.', 'Nur das Mäppchen mitnehmen.', 'Leise eintreten, Stühle herunterstellen.', 'Mäppchen ablegen, dann in den Halbkreis.', 'Der Lagerraumdienst holt die Kisten.') }),
  P('Ankommen', 'Ankommen zur Klassenarbeit', 'ankommen', { min: 3, must: L('Vor der Tür warten.', 'Nur [Stifte, Lineal, Geodreieck] mitnehmen.', 'Handy aus und in den Rucksack – draußen.', 'Leise an deinen Platz, Stuhl herunter.', 'Blatt umgedreht lassen, bis ich „Los“ sage.') }),
  P('Ankommen', 'Ankommen im PC-Raum', 'ankommen', { min: 2, must: L('Vor der Tür auf die Lehrkraft warten.', 'Nur Mäppchen und Ordner mitnehmen.', 'Leise an einen eigenen PC setzen.', 'Nicht anmelden – Blick nach vorne.') }),
  // Einstieg
  P('Einstieg', 'Heute im Angebot', 'angebot', { min: 1 }),
  P('Einstieg', 'Check-in zufällig (Objekt)', 'checkin', { title: 'Check-in', min: 3 }),
  P('Einstieg', 'Check-in: Frage', 'checkin', { title: 'Check-in', min: 5, must: '[Offene Frage, z. B. Welche Superkraft hättest du gern?]', extra: 'Reihum ein Satz – „weiter“ sagen ist erlaubt.' }),
  P('Einstieg', 'Check-in: Entweder – oder', 'checkin', { title: 'Check-in', min: 3, must: L('Würdest du lieber …', 'A das Weltall erkunden', 'B die Meere erkunden'), extra: '1 Finger = A, 2 Finger = B. Ein Satz dazu ist freiwillig.' }),
  // Wiederholung (Layout 21 und 17)
  P('Wiederholung', 'Wiederholung A–D', 'wiederholung', { title: 'Wiederholung: A, B, C oder D?', min: 4, must: '[Frage]', extra: L('[Antwort A]', '[Antwort B]', '[Antwort C]', '[Antwort D]'), sol: 1 }),
  P('Wiederholung', 'Wiederholung: Fehler finden', 'frage', { min: 4, must: L('Wie viele Fehler findest du im Bild?', '→ Lösung: [Fehler 1] · [Fehler 2] · [Fehler 3]'), extra: 'Anzahl der Fehler mit den Fingern zeigen.' }),
  P('Wiederholung', 'Wiederholung: Reihenfolge', 'frage', { min: 4, must: L('In welcher Reihenfolge arbeitest du?', 'A Schleifen · B Anzeichnen · C Sägen', '→ B → C → A'), extra: 'Dem Partner zuflüstern – dann auflösen.' }),
  P('Wiederholung', 'Wiederholung: Was ist das?', 'frage', { min: 3, must: L('Welches Werkzeug siehst du ganz nah?', '→ [Lösung]'), extra: 'Dem Partner zuflüstern – dann auflösen.' }),
  P('Wiederholung', 'Wiederholung: Schätzen und prüfen', 'frage', { min: 4, must: L('Zeige mit den Händen, wie lang das ist: [Maß]', '→ Nachmessen: [Maß] = [cm]'), extra: 'Hände zeigen – stillhalten, bis gemessen ist.' }),
  P('Wiederholung', 'Wiederholung: Daumen-Check', 'frage', { min: 4, must: L('1. [Aussage]', '→ Richtig / Falsch – [Verbesserung]', '2. [Aussage]', '→ Richtig / Falsch – [Verbesserung]', '3. [Aussage]', '→ Richtig / Falsch – [Verbesserung]'), extra: 'Stimmt das? Daumen hoch oder runter. Danach falsche Aussagen verbessern.' }),
  P('Wiederholung', 'Wiederholung: Finde jemanden, der …', 'frage', { min: 5, must: L('Finde für jede Karte eine andere Person, die es dir erklärt.', '… [erklären kann, warum …]', '… [nennen kann, …]', '… [zeigen kann, wie …]'), extra: 'Auf mein Zeichen: aufstehen, fragen, zurück an den Platz.' }),
  P('Wiederholung', 'Wiederholung: Maß-Detektiv', 'frage', { min: 4, must: L('[Wie breit wird …?]', '1 [Maß] · 2 [Maß] · 3 [Maß] · 4 [Maß]', '→ Richtig: [Nummer] – [Rechenweg]'), extra: 'Erst still denken – auf Zeichen 1 bis 4 Finger.' }),
  P('Wiederholung', 'Wiederholung: Denken – Flüstern – Los', 'frage', { min: 4, must: L('[Warum-Frage zur letzten Stunde]', '→ [Musterantwort]'), extra: 'Still denken – flüstern – per Los antworten.' }),
  P('Wiederholung', 'Kartenquiz', 'quiz', { title: 'Wiederholung: Kartenquiz', min: 5 }),
  // Erarbeitung
  P('Erarbeitung', 'Werkstück heute', 'werkstueck', { min: 3, must: L('Anzeichnen', 'Sägen', 'Bohren', 'Ablängen', 'Schleifen', 'Montage'), extra: L('[Teil] · [Maße]', '[Teil] · [Maße]') }),
  P('Erarbeitung', 'Titel und Text', 'text', { title: '[Titel]', min: 5, must: L('[Text]', '[Frage an die Klasse]') }),
  P('Erarbeitung', 'Text und Bild', 'bild', { title: '[Titel]', min: 5, must: L('[Text]', '[Welche Teile erkennst du?]') }),
  P('Erarbeitung', 'Kariertes Tafelbild', 'bild', { title: '[Thema des Tafelbildes]', min: 8, must: L('[Definition, Merksatz oder Erklärung]', '[Skizze, Tabelle oder Rechenweg]'), grid: true }),
  P('Erarbeitung', 'Bildfolge / Schaubild', 'bild', { title: 'Bildfolge', min: 5, must: L('Messen und anzeichnen', 'Sägen', 'Schleifen') }),
  P('Erarbeitung', 'Vortrag', 'vortrag', { min: 3, must: L('[Thema]', 'Beispiel: [ … ]', 'Fazit: [ … ]') }),
  P('Erarbeitung', 'Das gehört in deinen Ordner', 'text', { title: 'Das gehört in deinen Ordner', min: 3, must: L('1. Inhaltsverzeichnis', '2. [Blatt] ([Datum])', '3. [Blatt] ([Datum])', '4. [Blatt] ([Datum])') }),
  // Arbeitsphase
  P('Arbeitsphase', 'Vor der praktischen Arbeit', 'vorarbeit', { min: 2 }),
  P('Arbeitsphase', 'Arbeitsfolge', 'arbeit', { title: 'Arbeitsfolge', min: 30, must: L('[Schritt und Ergebnis]', '[Schritt und Ergebnis]', '[Schritt und Ergebnis]', '[Schritt und Ergebnis]'), extra: '[Zusatzaufgabe und Ergebnis]', material: L('[Werkzeug]', '[Material]'), help: L('[Hilfeheft, S. …]', '[Arbeitsblatt, S. …]') }),
  P('Arbeitsphase', 'Heutige Ziele', 'arbeit', { title: 'Heutige Ziele', min: 30, must: L('Flächen von Hand schleifen. Ergebnis: glatte Oberfläche', 'Kanten prüfen, bei Bedarf nacharbeiten.'), material: L('Schleifpapier', 'Schleifklotz'), help: L('Hilfeheft, S. …', 'Arbeitsblatt, S. …') }),
  P('Arbeitsphase', 'Kurztest', 'kurztest', { min: 15, must: L('Allein arbeiten.', 'Aufgaben auf dem Testblatt bearbeiten.', 'Am Ende das Testblatt abgeben.') }),
  P('Arbeitsphase', 'Klassenarbeit', 'text', { title: 'Klassenarbeit', min: 45, must: L('Auf dem Tisch: [Stifte, Lineal, Geodreieck] – sonst nichts.', 'Erst den Namen schreiben, dann still arbeiten.') }),
  // Aufräumen
  P('Aufräumen', 'Aufräumen + Dienste', 'aufraeumen', { min: 15 }),
  P('Aufräumen', 'Aufräumen mit Brennpeter', 'aufraeumen', { min: 15, must: L('Brennpeter ausschalten – erst kalt einräumen.', 'Werkzeuge zurückbringen.', 'Werkstück und Ordner in die Box legen.', 'Schreibsachen in den Rucksack bringen.', 'Tisch mit dem Handfeger abkehren.', 'Stuhl hochstellen.') }),
  P('Aufräumen', 'Pause vorbereiten', 'aufraeumen', { title: 'Pause vorbereiten', min: 4, must: L('Werkstück mit Namen in die Box.', 'Werkzeug weg – nichts im Schraubstock.', 'Hände waschen.', 'Raus – ich schließe ab.', 'Um [Uhrzeit] geht es weiter.'), extra: ' ' }),
  P('Aufräumen', 'Pause', 'pause', { min: 15 }),
  // Abschluss (Layout 07 und 19)
  P('Abschluss', 'Abschluss: zwei Fragen', 'abschluss', { title: 'Abschluss', min: 5, must: L('[Frage zum ersten Lernziel]', '[Frage zum zweiten Lernziel]') }),
  P('Abschluss', 'Abschluss: Rückblick und Plan', 'frage', { min: 6, must: L('1. Arbeitsübersicht: nur Geprüftes ankreuzen.', '2. Erzähl deinem Partner:', '„Nächste Woche mache ich auf jeden Fall …“', '„Heute lief nicht so gut: …“', '„Mit meinem Fortschritt bin ich zufrieden / noch nicht zufrieden, weil …“'), extra: 'Alle: zu zweit erzählen – danach 2–3 Kinder per Los.' }),
  P('Abschluss', 'Abschluss: A oder B?', 'frage', { min: 5, must: L('1. [Frage] A [ … ] · B [ … ]', '→ [Lösung]', '2. [Frage] A [ … ] · B [ … ]', '→ [Lösung]'), extra: 'Erst still denken – dann zeigen alle gleichzeitig. Finger: A = 1, B = 2.' }),
  P('Abschluss', 'Abschluss: Daumen-Check', 'frage', { min: 5, must: L('1. [Aussage]', '→ Richtig / Falsch – [Begründung]', '2. [Aussage]', '→ Richtig / Falsch – [Begründung]'), extra: 'Stimmt das? Daumen hoch oder runter. Per Los verbessert ein Kind.' }),
  P('Abschluss', 'Abschluss: Denken – Flüstern – Los', 'frage', { min: 5, must: L('1. [Warum-Frage]', '→ [Musterantwort]', '2. [Wozu-Frage]', '→ [Musterantwort]'), extra: 'Erst denken alle still. Dem Partner zuflüstern – dann 2–3 Kinder per Los.' }),
  P('Abschluss', 'Abschluss: Ein Wort pro Kind', 'frage', { min: 5, must: L('1. Reihum: Nenne einen Fachbegriff von heute – keiner doppelt.', '2. Erkläre deinem Partner einen Begriff in einem Satz.', 'Wortspeicher: [Begriff] · [Begriff] · [Begriff]'), extra: 'Reihum – danach zu zweit erklären.' }),
  P('Abschluss', 'Abschluss: Hände-Maß', 'frage', { min: 4, must: L('1. [Teil]: [Maß]', '→ [Maß] = [cm]', '2. [Teil]: [Maß]', '→ [Maß] = [cm]'), extra: 'Alle zeigen gleichzeitig – ein Kind misst nach.' }),
  P('Abschluss', 'Abschluss: Fehlerbild', 'frage', { min: 5, must: L('1. Welche Stelle zeigt den Fehler? Finger: 1, 2 oder 3.', '2. Wie machst du es richtig?', '→ Lösung: [Stelle] – [so geht es richtig]'), extra: 'Finger zeigen – per Los erklärt ein Kind.' }),
  P('Abschluss', 'Abschluss: Nächster Schritt', 'frage', { min: 5, must: L('Heute: [Schritt]. Was kommt als Nächstes?', '1. [Woran erkennst du …?]', '→ [Antwort]', '2. Dein nächster Schritt – mit welchem Werkzeug?'), extra: 'Partner zuflüstern – dann 2–3 Kinder per Los.' }),
  P('Abschluss', 'Abschluss: Problem des Tages', 'frage', { min: 5, must: L('1. Welches Problem hattest du heute beim Arbeiten?', '2. Wie hast du es gelöst – oder was probierst du beim nächsten Mal?'), extra: 'Erzählt euch zu zweit. Danach 2 Beispiele per Los.' }),
  P('Abschluss', 'Abschluss: Kartenquiz', 'quiz', { title: 'Abschluss: Kartenquiz', min: 6 }),
  P('Abschluss', 'Abschluss: Alle auf drei', 'frage', { min: 4, must: L('1. [Frage – Antwort ein Wort]', '→ [Antwort]', '2. [Frage – Antwort ein Wort]', '→ [Antwort]'), extra: 'Alle auf „drei“ – per Los: Warum?' }),
  P('Abschluss', 'Abschluss: Zeig die Bewegung', 'frage', { min: 4, must: L('1. [Tätigkeit]', '→ [So geht es richtig]', '2. [Tätigkeit]', '→ [So geht es richtig]'), extra: 'Zeigt ohne Werkzeug, wie ihr heute gearbeitet habt. Per Los erklärt ein Kind.' }),
  P('Abschluss', 'Abschluss: 30 Sekunden erklären', 'frage', { min: 5, must: L('1. [Frage für A]', '→ [Musterantwort]', '2. [Frage für B]', '→ [Musterantwort]'), extra: 'Zu zweit: A erklärt Frage 1, B erklärt Frage 2. Danach per Los: Was hat dein Partner gesagt?' }),
  P('Abschluss', 'Abschluss: Finde meinen Fehler', 'frage', { min: 5, must: L('A [Satz]', 'B [Satz]', 'C [Satz]', '1. Welcher Satz ist falsch?', '→ Satz [ … ].', '2. Wie heißt der Satz richtig?', '→ [ … ]'), extra: 'Finger 1–3 – per Los verbessert ein Kind.' }),
  P('Abschluss', 'Klassenarbeit: Themen besprechen', 'frage', { min: 20, must: L('1. Kreuze an, was du ohne Blatt erklären kannst.', '2. Kartenquiz: Karte gleichzeitig hochhalten.', '3. Fragen klären.'), extra: 'Danach: Blatt abheften, Stuhl hoch.' }),
];
export const GROUPS = ['Ankommen', 'Einstieg', 'Wiederholung', 'Erarbeitung', 'Arbeitsphase', 'Aufräumen', 'Abschluss'];
