# Dateien von KlassenKompass

Erzeugt mit `node tools/docs-gen.mjs` aus dem ersten Kommentar jeder Datei – nicht von Hand ändern.

## App (`js/`)

| Datei | Aufgabe |
|---|---|
| `js/account.js` | Konten mit Ende-zu-Ende-Verschlüsselung (Supabase als Speicher). |
| `js/animals.js` | Feste Tiernamen und Tiersymbole für das Kartenquiz. |
| `js/app.js` | App-Rahmen: Navigation, Datenmenü, Installation, Offline-Betrieb |
| `js/arbeitsstand.js` | Bereich Arbeitsstand (seit 2.77.0, Lehrkraft 13.12.2026: |
| `js/backup.js` | Verschlüsselte Sicherungsdatei: AES-256-GCM, Schlüssel per PBKDF2-SHA-256 aus einem eigenen Passwort. Ohne Passwort ist die Datei nicht lesbar – auch dann nicht, wenn sie in falsche Hände gerät. |
| `js/calmart.js` | Ruhe-Welten (seit 2.31.0): eigene, schlichte Zeichnungen für Ozean und Weltall. Jede Figur schaut nach links; schwimmt sie nach rechts, wird sie gespiegelt. art(kind, i) liefert das SVG, KINDS die Reihenfolge, in der die |
| `js/cards.js` | Antwortkarten für das Kartenquiz: |
| `js/checkin.js` | Check-in (seit 2.40.0): alle Check-ins aus den PowerPoint-Vorlagen und Stunden von KWS (Technik und Informatik) – Stimmungsbilder 1–5, Material-Check-ins, Entweder–oder und offene Fragen – plus eigene Zeilen. Die Zufalls |
| `js/cleanup.js` | Aufräumhilfe (seit 2.64.0, Lehrkraft 11.12.2026): |
| `js/clock.js` | Gemeinsame Uhr (seit 2.30.1): Timer, Stundenablauf, Stationen, Glücksrad und Zufallsauswahl speichern feste Zeitpunkte (z. B. „endet um 10:42:13“). Jedes Gerät rechnet sie mit seiner eigenen Uhr um – geht ein PC 5 s vor, |
| `js/cloudimages.js` | Quiz-Bilder im Konto: verschlüsselt im Supabase-Dateispeicher (Bucket „quiz-images“, je Konto ein Ordner). - Hochladen: jedes Bild, das in Fragen oder Ergebnissen vorkommt und im Konto noch fehlt. - Holen: fehlt ein Bild |
| `js/config.js` | Zugangsdaten der Supabase-Datenbank (öffentliche Werte; |
| `js/delaycam.js` | Delay-Cam: Kamerabild mit einstellbarer Verzögerung zeigen (z. B. Sport: Bewegung ausführen, umdrehen, sich selbst sehen). Wiederholung in Zeitlupe, Einzelbilder, Spiegeln, Kamerawechsel. Nichts wird gespeichert oder übe |
| `js/detect.js` | Antwortkarten in einem Kamerabild finden (eigene Umsetzung, ohne Bibliotheken). |
| `js/drag.js` | Ziehen und Ablegen mit Maus, Finger und Stift (seit 2.1.0), ohne HTML5-Drag-and-Drop (geht auf Tablets nicht zuverlässig). |
| `js/driveimg.js` | Bilder aus Google Drive (seit 2.80.0, für die Hilfehefte): |
| `js/engine.js` | Verteilungslogik für Gruppen, Teams, Turniere und Ranglisten |
| `js/errlog.js` | Fehlerprotokoll (seit 2.64.0): Fehler der App (z. B. im Unterricht) gehen mit Version, Bereich und Gerätart an das Konto (public.error_log), damit sie sich ohne Beschreibung nachvollziehen lassen. Keine Inhalte: Text in  |
| `js/export.js` | Folien einer Stunde herunterladen (seit 2.50.0) – für die Unterrichtsskizze: |
| `js/groups.js` | Lerngruppen (seit 2.0.0): eine gemeinsame Liste für Gruppen (Sitzordnung und Teams), Turniere und Quiz. Gespeichert wird weiter wie bisher: der Sitzordnungsteil in technik.classes, der Sportteil (Teams, Turniere, Ranglis |
| `js/gruppen.js` | Bereich Gruppen (seit 2.0.0): eine Lerngruppe in zwei Ansichten – Sitzordnung (Raum, Tische, Organisationsformen) und Teams (Sport). Beide nutzen dieselben Kinder und dieselbe Anwesenheit (js/groups.js). |
| `js/hall.js` | Hallenplaner (Bereich Hallenpläne): |
| `js/hallen.js` | Bereich Hallenpläne (seit 2.0.0): |
| `js/hallfloor.js` | Hallenfläche des Hallenplaners: Maße, Umrechnung Meter → Zeichenfläche, Spielfeldmarkierungen. Standardhalle 27 m × 15 m (lange Seite quer), schräg von oben gesehen wie die Geräte (hallgear.js): Tiefe nach hinten = nach  |
| `js/hallgear.js` | Gerätekatalog für den Hallenplaner: |
| `js/hallplan.js` | Hallenplan ohne Browser: Zeichnung (SVG), Maße in Metern und Austauschformat. Dieses Modul braucht weder document noch Speicher und läuft deshalb auch in Node (tools/hallplan.mjs erzeugt damit Schüleransicht und PNG). |
| `js/hatch.js` | Ei-Timer: Was schlüpft aus dem Ei? Eigene Zeichnungen (echte und erfundene Tiere). Jedes Tier ist ein Kopf, der aus der unteren Eihälfte schaut: Mitte (60, 56), Radius 20, sichtbar bis etwa y = 68. Welches Tier schlüpft, |
| `js/heftformat.js` | Format der Hilfehefte (seit 2.80.0, js/hilfehefte.js): |
| `js/hilfehefte.js` | Bereich Hilfehefte (seit 2.80.0, Lehrkraft 16.12.2026: |
| `js/images.js` | Bilder für das Kartenquiz: liegen auf jedem Gerät in IndexedDB. Mit Konto werden sie zusätzlich verschlüsselt im Supabase-Dateispeicher abgelegt und fehlende Bilder von dort geholt (siehe cloudimages.js). Fragen speicher |
| `js/importer.js` | Gemeinsamer Import (seit 2.4.0): |
| `js/importformat.js` | Austauschformat für Inhalte (ohne Browser-Abhängigkeit, auch von tools/import-check.mjs genutzt): |
| `js/inbox.js` | Eingang (seit 2.63.0): Stunden und Fragensätze, die jemand für dieses Konto vorbereitet hat (z. B. Claude über tools/eingang.mjs), landen verschlüsselt in Supabase (public.inbox) und erscheinen unter „Heute“ mit Vorschau |
| `js/jeopardy.js` | Bereich Quiz → Jeopardy (seit 2.20.0): |
| `js/lessonformat.js` | Format der Stunden (lessons) – ohne Browser lesbar (seit 2.61.0). |
| `js/lessons.js` | Bereich Stunden (seit 2.42.0): Unterrichtsstunden mit Phasen wie in den KWS-PowerPoint-Vorlagen – Ankommen, Heute im Angebot, Check-in, Impuls, Vor der praktischen Arbeit, Arbeitsphase, Kurztest, Vortrag, Aufräumen + Die |
| `js/lgwidget.js` | Bildschirm-Objekt „Lerngruppe“ (seit 2.52.0): |
| `js/links.js` | Direktlinks (seit 2.35.0): Ein Link, z. B. aus einer PowerPoint-Folie, öffnet gleich das Richtige. #/quiz?satz=Werkzeugkunde Kartenquiz mit diesem Fragensatz (und seiner Quiz-Klasse) gewählt #/jeopardy?brett=Holz Jeopard |
| `js/lock.js` | App-Sperre: Die Daten auf diesem Gerät werden mit einem eigenen Passwort verschlüsselt (AES-256-GCM, Schlüssel per PBKDF2-SHA-256 mit 600 000 Durchläufen). Der Schlüssel liegt nur im Arbeitsspeicher; nach dem Neuladen od |
| `js/merge.js` | Zusammenführen zweier Stände (seit 2.34.0, js/account.js): |
| `js/micsync.js` | Handy als Mikrofon (seit 2.27.0): |
| `js/modeart.js` | Bilder der Arbeitsformen (seit 2.26.0): |
| `js/more.js` | „Mehr“ (seit 2.46.0): alles, was man zum Vorbereiten braucht und nicht täglich im Unterricht – Stunden (seit 2.48.0, seit 2.57.0 auch Lerngruppen), Quiz und Jeopardy, für Sport Turniere und Hallenpläne, dazu Stundenplan  |
| `js/muster.js` | Musterfolien als Phasen-Vorlagen (seit 2.45.0, Bilder der POTM seit 2.49.0 als „potm:name“ = img/potm/name.webp): |
| `js/offline.js` | Offline bereit? (seit 2.41.0) – damit der Unterricht auch ohne Internet läuft: |
| `js/probe.js` | Probelauf (seit 2.61.0): Adresse mit ?probe=1 (z. B. https://…/klassenkompass/?probe=1#/heute). Die App startet dann mit Beispieldaten in einem eigenen Speicher nur für diesen Tab (sessionStorage): ohne Konto, ohne App-S |
| `js/qr.js` | QR-Code-Erzeugung direkt im Browser (Byte-Modus, Fehlerkorrektur M). |
| `js/quiz.js` | Bereich Quiz: Kartenquiz mit gedruckten Antwortkarten (Fragen, Klassen, Kartendruck, Beamer-Ansicht, Scannen, Ergebnisse) |
| `js/room.js` | Raumplaner (seit 2.7.0, neu gegliedert in 2.8.0). |
| `js/roomart.js` | Zeichnungen der Raumteile (seit 2.9.0): |
| `js/scan.js` | Scanner: Kamera öffnen, Antwortkarten laufend erkennen und Antworten melden. provider liefert den Stand (Frage, Klasse, Antworten) und nimmt Antworten und Befehle entgegen: provider.state() → { title, index, total, text, |
| `js/screen.js` | Bereich Bildschirm: frei anordnbare Timer, Stoppuhren, Intervalltimer und QR-Codes |
| `js/slides.js` | Objekt „Folie“ (seit 2.43.0): die Bildfolien der KWS-PowerPoint-Vorlagen auf dem Bildschirm – entsteht aus einer Phase im Bereich Stunden (lessons.js), nicht über die Leiste des Bildschirms. abcd Wiederholung A–D: Frage, |
| `js/sound.js` | Signaltöne werden im Browser erzeugt (Web Audio), keine Audiodateien nötig. |
| `js/stoffformat.js` | Stoffverteilungsplan (seit 2.69.0, Lehrkraft 12.12.2026) – Format ohne Browser (auch von tools/import-check.mjs genutzt). |
| `js/stoffplan.js` | Bereich Stoffverteilungsplan (seit 2.69.0, Lehrkraft 12.12.2026: |
| `js/store.js` | Datenhaltung: alles bleibt im Browser dieses Geräts (localStorage) – mit App-Sperre nur verschlüsselt. |
| `js/tabs.js` | Nur ein Tab steuert (seit 2.61.0). |
| `js/theme.js` | Design hell/dunkel. Die Wahl gilt nur für dieses Gerät (localStorage) und wird nicht über das Konto abgeglichen. Die gleiche Auswertung steht als kleines Skript in index.html, damit beim Start nichts hell aufblitzt. |
| `js/timerart.js` | Timer-Bilder (seit 2.31.0): Mochi, das Biss für Biss gegessen wird, und eine Maus, die nach und nach ihren Käse frisst. Eigene, schlichte Zeichnungen. Jede Zeichnung bekommt eine eigene Kennung (Masken dürfen sich bei me |
| `js/timetable.js` | Stundenplan (seit 2.41.0): Stundenzeiten und Unterricht je Wochentag. Die App weiß damit, welche Stunde gerade läuft oder als Nächstes kommt, zeigt das in der Leiste „Jetzt“ unter der Kopfzeile und wechselt auf Wunsch vo |
| `js/today.js` | Startseite „Heute“ (seit 2.44.0): |
| `js/toolart.js` | Werkzeugbilder für die Auftragskarte (seit 2.39.0): |
| `js/turniere.js` | Bereich Turniere (seit 2.0.0): Turniere (Jeder gegen jeden, K.-o. mit Platzierung, King of the Court) und Einzelranglisten einer Lerngruppe. Die Teams kommen aus Gruppen → Teams (js/gruppen.js). |
| `js/ui.js` | Kleine Hilfen für Oberfläche und Dialoge |
| `js/widgets.js` | Weitere Objekte für den Unterrichtsbildschirm (seit 2.5.0): |
| `js/workformat.js` | Format des Arbeitsstands (seit 2.77.0, js/arbeitsstand.js): |

Außerdem: `index.html` (Seite), `styles.css` (Gestaltung), `sw.js` (Offline-Speicher, Dateiliste und VERSION), `manifest.webmanifest` (Installation), `img/potm/` (Bilder der PowerPoint-Vorlage), `checkin/` (Check-in-Bilder), `supabase/setup.sql` (Datenbank).

## Werkzeuge (`tools/`, gehören nicht zur App)

| Datei | Aufgabe |
|---|---|
| `tools/check.mjs` | Alle Prüfungen vor einem Update (seit 2.62.0) – läuft auch bei jedem Push auf GitHub (.github/workflows/checks.yml). |
| `tools/docs-gen.mjs` | Erzeugt die Übersichten in docs/ aus dem Code (seit 2.62.0), damit sie nie veralten: |
| `tools/eingang.mjs` | Legt Stunden und Fragensätze verschlüsselt in den Eingang eines Kontos (seit 2.63.0, siehe js/inbox.js). |
| `tools/hallplan.mjs` | Hallenplan-Werkzeug: prüft eine Plan-Datei und erzeugt mit der Zeichnung der App je Plan „Hallenplan - <Titel> - Schüleransicht.pdf“ (A4 quer, zum Zeigen oder Drucken; mit Spielregeln auf Seite 2, falls angelegt), „Halle |
| `tools/import-check.mjs` | Prüft Import-Dateien für KlassenKompass mit denselben Regeln wie die App und nennt, was beim Import entstehen würde: |
| `tools/inbox-test.mjs` | Prüft den Eingang ohne Netz (seit 2.63.0): |
| `tools/micsync-test.mjs` | Prüft die Übertragung Handy → PC (js/micsync.js) mit simuliertem Netz: |
| `tools/probe-run.mjs` | Probelauf automatisch (seit 2.61.0): |
| `tools/stoffplan.py` | Stoffverteilungspläne aus Excel einmalig nach KlassenKompass übernehmen (seit 2.69.0). |
| `tools/stunden-link.py` | Import-Link für den Bereich Stunden (KlassenKompass 2.44.0) – seit 2.77.1 auch für den Arbeitsstand |
| `tools/sync-test.mjs` | Prüft den Konto-Abgleich (js/account.js) mit zwei nachgestellten Geräten (Beamer-PC und Handy) gegen einen nachgebauten Supabase-Speicher: |
