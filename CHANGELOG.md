# Änderungen in KlassenKompass

Neueste Fassung oben. Kurzüberblick und Bedienung: [README.md](README.md).

## Neu in 2.84.0

- **Mehr, Arbeitsstand, Quiz, Menü und Präsentieren übersichtlicher (Lehrkraft 17.12.2026, Paket C der Vorschläge „KlassenKompass übersichtlicher“):**
  - **Mehr:** neu gruppiert nach Aufgaben – „Unterricht vorbereiten“ (Lerngruppen, Stoffverteilungsplan, Hilfehefte, Arbeitsstand), „Abfragen und Spiele“ (Quiz, Jeopardy), „Für den Bildschirm“ (Delay-Cam, Ruhe-Welt), Sport, Einstellungen. Alle Kacheln gleich hoch, Text höchstens zwei Zeilen.
  - **Arbeitsstand:** über der Tabelle stehen die Schritte mit Nummer und vollem Namen (die gedrehten Spaltenköpfe sind oft abgeschnitten). Läuft gerade eine Stunde, deren Lerngruppe einen Arbeitsstand hat, ist diese Lerngruppe vorgewählt.
  - **Quiz:** Nicht beendete Quiz anderer Geräte, die älter als 3 Stunden sind, stehen in einer gedämpften Zeile mit „Alle als beendet markieren“ statt je in einer eigenen Warnzeile.
  - **Zahnrad-Menü:** Mit Konto sagt der Einleitungstext, dass die Daten abgeglichen werden (vorher „nur in diesem Browser“). „Alles zurücksetzen“ steht abgesetzt am Ende.
  - **Präsentieren:** Die Stundenleiste unten rechts wird bei Mausbewegung 3 s lang deutlich sichtbar. Hinweise (z. B. „Rückgängig“) erscheinen beim Präsentieren klein oben statt mitten über der Folie.
- Kein neuer Datenstand.

## Neu in 2.83.0

- **Stunden übersichtlicher (Lehrkraft 17.12.2026, Paket B der Vorschläge „KlassenKompass übersichtlicher“):**
  - **Stunde bearbeiten:** Oben steht eine feste Leiste, die beim Scrollen bleibt – Phasen, Minuten, Ende, „Abbrechen“, „Folien“, „Speichern und zeigen“, „Speichern“ – und darunter je Phase eine Sprungmarke (Nummer, Name, Minuten). Jede Phase lässt sich mit dem Pfeil links zuklappen (nur die Kopfzeile bleibt), „Alle zuklappen“ klappt alle auf einmal. Das Feld „Link (Video …)“ erscheint erst über „+ Video oder Link“ oder wenn schon ein Link eingetragen ist.
  - **Ablauf:** breiter Dialog mit den Folien im Raster (2–4 je Zeile, je nach Bildschirm) statt einer schmalen Spalte; eine Folie antippen startet die Stunde ab dieser Phase.
  - **Liste:** gegliedert nach Kalenderwochen („KW 51 · diese Woche“), oben ein Filter nach Lerngruppe (bei mehr als einer), ohne die lange Phasenkette.
  - **Woche:** eigenes Kalendersymbol (vorher dieselbe Uhr wie „Stundenplan“), Schrift eine Stufe größer; vergangene Stunden ohne Planung stehen grau als „nicht geplant“ statt orange „planen“.
  - **Heute:** vorbei gegangene Stunden sind kompakt (ohne Hinweise), „Stunde starten“ ist dort nicht mehr gefüllt.
- Kein neuer Datenstand.

## Neu in 2.82.0

- **Knöpfe, Umschalter und Begriffe einheitlich (Lehrkraft 17.12.2026: „überlege dir, wie man es noch weiter verbessern und übersichtlicher gestalten kann“, Paket A):** Alle Umschalter mit wenigen festen Möglichkeiten sehen jetzt gleich aus – Heute/Woche/Liste, Sitzordnung/Teams, Kartenquiz/Jeopardy, Klasse in den Hilfeheften, Fach im Stoffverteilungsplan, Einzeln/Bis hier im Arbeitsstand, Turniere: graue Leiste, die gewählte Möglichkeit gefüllt in der Bereichsfarbe, überall gleich hoch (Hell und Dunkel). Lerngruppen und Pläne stehen als Chips in derselben Höhe.
- **Stunden „Heute“:** Alle Knöpfe einer Zeile haben dieselbe Größe (auch in der Jetzt-Zeile), und je Zeile ist nur ein Knopf gefüllt – „Stunde starten“, nach einer Stunde, die noch nicht als gehalten eingetragen ist, „Gehalten“.
- **Stunden „Liste“:** Herunterladen, Kopieren und Löschen liegen im Menü „⋯“ am Zeilenende statt als drei kleine Symbole neben den Knöpfen.
- **Begriffe:** Seite und Auswahl heißen überall „Lerngruppe(n)“ (vorher „Gruppen“ bzw. „Deine Lerngruppe“). „Quiz-Klasse“ bleibt, weil Quiz-Klassen nur Kinderzahl und Tiere kennen. Im Stoffverteilungsplan steht das Fach nicht mehr doppelt („6ab · Technik · Technik“). Im Arbeitsstand sind Lerngruppen ohne Werkstück gestrichelt statt mit „·“.
- **Stoffverteilungsplan:** „Zu heute“ und „+ Termin“ stehen auf Höhe von Lerngruppe und Suche.
- Kein neuer Datenstand.

## Neu in 2.81.5

- **Stunden: Knopf „Unterlagen“ wie die anderen (Lehrkraft 17.12.2026: „der Ordner zu Drive ist ohne Schrift und kleiner, schaue, dass es einheitlich ist“):** Unter „Heute“ und in der Liste ist der Drive-Ordner jetzt ein beschrifteter Knopf „Unterlagen“ in derselben Größe wie „Starten“, „Ablauf“ und „Bearbeiten“; in der Liste ist auch „Ablauf“ beschriftet. Nur Herunterladen, Kopieren und Löschen bleiben kleine Symbole. Kein neuer Datenstand.

## Neu in 2.81.4

- **Drucken A5 wie früher zum beidseitigen Drucken und Zusammenlegen (Lehrkraft 17.12.2026: „so kann ich die Hilfehefte nicht beidseitig drucken und zusammenfügen – schaue dir an, wie es davor gemacht wurde“):** Die Seiten werden jetzt wie mit `a5_druck.py` aus dem Hilfeheft-Baukasten angeordnet („Schneiden und Stapeln“): bei N Seiten ⌈N/4⌉ Blätter, Blatt b vorn oben Seite 2b−1 und unten 2S+2b−1, hinten oben 2b und unten 2S+2b (leere Felder am Ende bleiben weiß). Beidseitig drucken (lange Kante), den Stapel waagerecht in der Mitte schneiden, die oberen Hälften auf die unteren legen – dann liegen die Seiten 1 bis N der Reihe nach. Schnittmarken am Rand der Vorderseiten statt der gestrichelten Linie. Kein neuer Datenstand.

## Neu in 2.81.3

- **Fotos im Hilfeheft Passbildhalter richtig herum (Lehrkraft 17.12.2026: „viele sind nicht richtig herum gedreht“):** Vier Fotos in Drive gedreht (gleiche Datei, gleiche ID): Biegen am Tisch und Sägen um 90° im Uhrzeigersinn, Feilen und Ziehklinge um 180°. Geräte, die die alten Fotos schon vorhalten, holen diese vier beim nächsten Öffnen einmal neu (Liste `CHANGED` in js/driveimg.js).
- **Mehr → „Bilder neu aus Drive laden“:** holt alle Bilder eines Hefts neu, z. B. nachdem ein Bild in Drive gedreht oder ersetzt wurde. Ist ein Bild nicht erreichbar, bleibt das bisherige auf dem Gerät. Kein neuer Datenstand.

## Neu in 2.81.2

- **„Alle Hilfehefte“ als großer Knopf (Lehrkraft 17.12.2026: „mache den Button ‚Alle Hilfehefte‘ größer und besser sichtbar“):** Im geöffneten Heft steht oben ein deutlicher Knopf in der Bereichsfarbe mit Pfeil statt des kleinen Links (Hell und Dunkel). Kein neuer Datenstand.

## Neu in 2.81.1

- **Hilfeheft-Kacheln einheitlich groß (Lehrkraft 17.12.2026: „mache die Hilfeheft-Kacheln einheitlich groß“):** Alle Kacheln der Übersicht haben dieselbe Höhe – Titelbild immer im selben Format, Name und Angaben in einer Zeile (zu lange enden mit „…“, der volle Name steht im Hinweis beim Darüberfahren), darunter genau zwei Zeilen Schritte. Kein neuer Datenstand.

## Neu in 2.81.0

- **Hilfeheft-Übersicht neu geordnet (Lehrkraft 17.12.2026: „mache die Hilfeheft-Übersicht besser und übersichtlicher“):** Die Hefte stehen nach Werkstoff gruppiert (Holz, Metall, Kunststoff, Elektro, Weitere), darin nach Klasse und Name; Konstruktionsaufgaben kommen in ihrer Gruppe zuletzt. Oben ein Suchfeld (findet Werkstück und Schritte, z. B. „Gewinde“) und ein Klassenfilter (Alle, Kl. 6, 7, 8 …), daneben die Zahl der Hefte je Werkstoff. Jede Kachel zeigt Titelbild auf hellem Grund, Klasse, bei Konstruktionsaufgaben ein lila Schild „Konstruktionsaufgabe“ und „Ohne Bauplan“, die Zahl der Schritte, den Stand und die ersten sechs Schritte mit Nummer. Im Heft stehen Werkstoff, Klasse und Art als Marken unter dem Titel.
- **Klasse, Werkstoff und Art je Heft:** einstellbar unter „Titelseite“ (Klasse frei, z. B. „6/8“; Werkstoff; Bauanleitung oder Konstruktionsaufgabe), im Import `"kl"`, `"stoff"`, `"art"` (docs/IMPORT.md). Für die vorhandenen Hefte kennt die App die Angaben selbst (Katamaran, Namensschild, Spardose, Padel-Schläger, Schreibtisch-Lieferwagen: Holz; Flaschenöffner, Fotohalter, Grillspieß: Metall; Passbildhalter: Kunststoff).
- **Vorlage der Heftseiten übersichtlicher (Lehrkraft 17.12.2026: „die Vorlage der Hilfehefte verbessern und übersichtlicher gestalten“):** Oben rechts auf jeder Schrittseite „Schritt n von N“ mit einem Balken je Schritt (erledigt grün, jetzt gelb). Zeilen in den Problemkarten beginnen mit einem Pfeil, die Nummernmarken der Karten sind größer. Die Titelseite zeigt neben „Hilfeheft“ (bzw. lila „Konstruktionsaufgabe“) Werkstoff und Klasse. Tabellen brechen lange Zellen um, Zellen dürfen 80 statt 40 Zeichen haben (vorher wurden z. B. Anforderungen abgeschnitten – solche Hefte einmal neu importieren und „ersetzen“). Teilefarben in der Nr.-Spalte nur noch bei Teiletabellen (Kopf mit „Teil“), nicht bei Anforderungslisten. Gilt auch für Druck und die Folie „Hilfeheft-Seite“.
- Neuer Datenstand 41 – ältere Fassungen würden Klasse, Werkstoff und Art beim Speichern verwerfen, bitte auf allen Geräten „Neue Version“ laden.

## Neu in 2.80.2

- **Hilfehefte schöner und übersichtlicher (Lehrkraft 17.12.2026: „mache sie schöner und übersichtlicher“):** „Weiter“ steht jetzt auf jeder Seite an derselben Stelle unten rechts – „Weiter mit“, darunter groß der nächste Schritt, die Seitenzahl als eigene Marke; auf der letzten Seite grün mit Haken („Zum Schluss“). Nummerierte Karten („1 Raspeln“, „2 Feilen“ …) zeigen die Nummer als runde Marke, so ist die Reihenfolge sofort sichtbar. Das Inhaltsverzeichnis der Titelseite ist größer, mit Nummernmarken, Seitenzahl rechtsbündig und Trennlinien (bis 12 Schritte in drei Spalten). Zweistellige Schrittnummern (10, 11 …) sitzen wieder mittig im Kasten. Gilt auch für Druck und die Folie „Hilfeheft-Seite“. Kein neuer Datenstand.

## Neu in 2.80.1

- **Folien als PDF/JPG sehen aus wie beim Präsentieren (Lehrkraft 17.12.2026: „beim Exportieren sind die Präsentationen nicht identisch in den PDFs“):** Die Seiten entstehen jetzt mit denselben Regeln wie die große Ansicht (1280 × 720) statt wie die kleine Vorschau im Editor. Behoben: fehlende Farben im PDF (Farbbänder, Nummernkreise, Karten – der Druckdialog ließ Hintergründe weg), leere Timer (jetzt mit voller Zeit), zu kleine Schrift auf Auftragskarten und bei Diensten, Timer oben rechts im Maßstab der Folie, Hallenpläne und Bilder aus Drive gefüllt.
- **Hilfeheft-Seite:** ergibt je Heftseite eine eigene PDF-Seite (wie „Weiter“ blättert), mit eingepasster Schrift. Ein stiller Impuls erscheint vollständig aufgedeckt.
- Kein neuer Datenstand.

## Neu in 2.80.0

- **Neuer Bereich Hilfehefte (Mehr → Hilfehefte, Lehrkraft 16.12.2026: „erstelle sie in der App wie die Präsentationen – Vorlagen, die man übertragen lassen, aber auch anpassen lassen kann“):** Je Werkstück ein Heft im bekannten Aufbau – Titelseite mit „So benutzt du das Heft“ und Inhalt, dann je Arbeitsschritt eine Seite A4 quer: Nummer oben links, links große Bilder (optional mit Hinweis), rechts Teiletabelle, Achtung, Problemkarten und „Weiter → nächster Schritt · Seite“. Die Schrift rechts wird wie im Baukasten bei viel Text kleiner (30 bis 15 pt).
- **Anpassen:** Seite antippen öffnet „Bearbeiten“ (Titel, Kurzname, Achtung, Karten, Hinweis, Bilder, Tabelle). Schritte verschieben, kopieren, einfügen, löschen; Titelseite mit Titelbild, Logo und den drei Sätzen. **Als Vorlage:** „Neues Heft“ mit „Kopie von …“ übernimmt alle Seiten eines vorhandenen Hefts.
- **Drucken:** A4 quer (eine Seite je Blatt) oder A5 (zwei Seiten untereinander auf A4 hochkant, in der Mitte schneiden). Fehlt ein Bild, steht dort ein Hinweis.
- **Bilder aus Google Drive statt aus dem Konto:** Seiten verweisen auf `drive:<Datei-ID>` (Ordner per Link freigegeben). Jedes Gerät lädt ein Bild einmal direkt von Google, verkleinert es und hält es vor – danach auch offline. Nichts davon läuft über Supabase; im Stand liegt nur der Text (alle sieben Hefte zusammen etwa 40 KB).
- **Übertragen:** Import und Eingang kennen `"hilfehefte"` (docs/IMPORT.md); „Mehr → Als Datei sichern“ gibt ein Heft im selben Format aus. **In den Arbeitsstand:** übernimmt die Schritte eines Hefts als Werkstück einer Lerngruppe (Nummern wie im Heft).
- **Hilfeheft-Seiten in der Präsentation (Lehrkraft 16.12.2026):** Neue Phase **Hilfeheft-Seite** in den Stunden. Sie zeigt Seiten eines Hefts als Folie, z. B. „6–7“ für die Schritte 6 und 7 oder „0“ für die Titelseite. „Weiter“ blättert Seite für Seite, danach kommt die nächste Phase. Ohne Auswahl nimmt sie das Heft, dessen Werkstück im Titel der Stunde steht. Import: `{ "kind": "heft", "set": "Katamaran", "must": "6-7" }`.
- Neuer Datenstand 40 (`hefte`) – ältere Fassungen würden die Hefte beim Speichern verwerfen, bitte auf allen Geräten „Neue Version“ laden.

## Neu in 2.79.2

- **Sofort-Übertragung des Bildschirms gepackt (Lehrkraft 16.12.2026, weniger Datenverkehr):** Ändert sich am Beamer oder Handy der Bildschirm, geht er wie bisher verschlüsselt über den Funkkanal an die anderen Geräte – jetzt vorher gepackt wie der Stand im Konto (etwa ein Viertel der Größe). Geräte mit älterer Fassung können das Paket nicht lesen und bekommen die Änderung wie früher über den normalen Abgleich (etwa 1–2 s später). Kein neuer Datenstand.

## Neu in 2.79.1

- **Neues Vorlagenbild `potm:rundstaebe_katamaran`:** Maßzeichnung der Rundstäbe für den Katamaran (Segelmast 1 × 80, Gummihalter 2 × 40, Ø 8) aus dem Hilfeheft, z. B. für eine kurze Bildfolie vor dem Ablängen. Kein neuer Datenstand.

## Neu in 2.79.0

- **Viel weniger Datenverkehr mit dem Konto (Lehrkraft 16.12.2026: „auf Supabase läuft mein Egress voll“):** Bisher holte jedes Gerät bei jedem Abgleich den ganzen verschlüsselten Stand aus dem Konto (rund 1,3 MB), alle 20 s und bei jedem Wechsel ins Fenster – auch wenn sich nichts geändert hatte. Das ergab etwa 200 MB pro Stunde und Gerät und füllte die 5 GB im Monat von Supabase fast. Jetzt fragt die App zuerst nur die Versionsnummer ab (wenige Bytes) und lädt den Stand nur, wenn ein anderes Gerät wirklich etwas gespeichert hat.
- **Stand im Konto gepackt:** Vor dem Verschlüsseln wird der Stand mit deflate gepackt; ein Abruf ist dadurch etwa 4-mal kleiner (1,3 MB → 0,35 MB). Ältere Fassungen können den gepackten Stand nicht lesen und melden „lässt sich nicht entschlüsseln“, ohne etwas zu ändern – **bitte auf allen Geräten (Beamer-PC, Handy) einmal „Neue Version“ laden.** Der Datenstand (Schema 39) bleibt gleich.
- **Eingang:** fragt jede Minute nur noch die Kennungen ab; den Inhalt lädt er nur für neue Einträge.
- Ein Abgleich, der während eines laufenden Abgleichs angestoßen wird, wartet jetzt, bis dieser fertig ist (vorher kam er sofort zurück).
- `tools/sync-test.mjs` prüft zusätzlich, dass Abgleiche ohne Änderung den Stand nicht erneut laden und dass er gepackt im Konto liegt.
## Neu in 2.78.1

- **Arbeitsstand im Abschluss im dunklen Design lesbar (Lehrkraft 16.12.2026):** Auf der Abschlussfolie standen die Namen im Dunkelmodus dunkel auf dunklem Grund. Die Tabelle nimmt jetzt die Folienfarben (Schrift, Linien, leere Felder) aus dem hellen bzw. dunklen Folien-Design.
- **Presenter wie in PowerPoint (z. B. Logitech R400):** Bild ab/auf blättern wie bisher. Neu: Die Taste „Bildschirmpräsentation“ (F5) lädt die Seite nicht mehr neu, sondern startet das Vollbild, der zweite Druck (Esc) beendet es; die Taste „Bildschirm schwarz“ („.“ bzw. B) macht im Vollbild den Bildschirm schwarz, jede Taste oder ein Klick holt die Folie zurück, ohne weiterzublättern.
- Kein neuer Datenstand.

## Neu in 2.78.0

- **Arbeitsstand im Abschluss der Stunde:** Hat die Lerngruppe einen Arbeitsstand, gibt es auf der Abschlussfolie neben „Arbeitsübersicht“ den Knopf **Arbeitsstand** (auch über die Pfeile erreichbar). Er zeigt die Tabelle der Klasse groß am Beamer; ein Tipp hakt ab, noch ein Tipp nimmt den Haken weg. Passt ein Werkstück zum Titel der Stunde (z. B. „Katamaran“), kommt es zuerst, sonst das zuletzt geänderte.
- **Stunde gehalten:** Sobald eine Stunde begonnen hat, steht unter „Heute“ der Knopf **Gehalten** und in der Woche „gehalten?“. Er trägt die Termine des Tages im Stoffverteilungsplan als „gehalten“ ein, auf Wunsch mit einer Notiz in einer Zeile („Gehalten 17.12.: …“ bei den Hinweisen). „Rückgängig“ direkt danach; ein Tipp auf „gehalten“ setzt wieder auf „geplant“. Nur bei Lerngruppen mit Stoffverteilungsplan. Kein neuer Datenstand.

## Neu in 2.77.2

- **Arbeitsstand im dunklen Design:** Die leeren Felder hatten kaum sichtbare Ränder; jetzt sind sie in Hell und Dunkel deutlich zu sehen. Kein neuer Datenstand.

## Neu in 2.77.1

- **Arbeitsstand mit den Nummern aus dem Hilfeheft:** Ein Schritt kann eine eigene Nummer haben (im Eingabefeld „3 Bug anzeichnen“, im Import `{ "nr": "3", "t": "Bug anzeichnen" }`). Die Tabelle zeigt dann dieselben Nummern wie Arbeitsübersicht und Hilfeheft (z. B. 3 bis 12 statt 1 bis 10); ohne Nummer zählt sie wie bisher 1, 2, 3 …
- **Import-Link für den Arbeitsstand:** `#/arbeitsstand?import=…` öffnet den Import mit Vorschau, übernommen wird erst mit „Importieren“. Erzeugt mit `tools/stunden-link.py` (erkennt `"arbeitsstand"` selbst).
- Kein neuer Datenstand.

## Neu in 2.77.0

- **Neuer Bereich Arbeitsstand (Mehr → Arbeitsstand, `#/arbeitsstand`, `js/arbeitsstand.js`; Lehrkraft 13.12.2026: „wo ich abhaken kann, wer wo ist – die Kinder haken auf der Liste ab und ich übertrage es“):** Je Lerngruppe und Werkstück eine Tabelle: Zeilen die Kinder, Spalten die Arbeitsschritte wie auf der Arbeitsübersicht. Ein Tipp hakt ab bzw. nimmt den Haken weg; mit „Bis hier“ hakt ein Tipp alle Schritte bis dorthin ab (schnelles Übertragen der Papierliste, ein zweiter Tipp auf den letzten Haken nimmt ihn weg). Orange umrandet ist der nächste offene Schritt jedes Kindes, rechts der Stand („5/9“) mit Balken, unten je Schritt, wie viele fertig sind. Kopfzeile, Namen und Summen bleiben beim Scrollen stehen.
- **Werkstück anlegen und ändern:** Titel und Schritte (eine Zeile je Schritt, Nummern am Zeilenanfang werden entfernt, höchstens 30). Beim Ändern behalten Schritte mit gleichem Text ihre Haken, auch in neuer Reihenfolge.
- **Import „arbeitsstand“** (Importieren, Import-Link, Eingang): `{ "arbeitsstand": [ { "title": "Katamaran", "group": "6ab · Technik", "steps": ["…"] } ] }` – siehe `docs/IMPORT.md`. Gleiches Werkstück in derselben Lerngruppe ersetzt nur die Schritte.
- Direktlink `#/arbeitsstand?gruppe=<Lerngruppe>`; `#/arbeitsuebersicht` leitet dorthin.
- Datenstand 39 (`work`, Format `js/workformat.js`). Ältere Fassungen speichern danach nichts mehr – alle Geräte einmal „Neue Version“ laden.

## Neu in 2.76.3

- **Kein ewiges „KlassenKompass wird geladen …“ mehr (Lehrkraft 13.12.2026):** Am 13.12. lieferte GitHub eine einzige Programmdatei (`js/drag.js`) kurz mit Fehler 503 aus; der Browser merkte sich den Fehler, die App startete nicht und blieb ohne Hinweis bei „wird geladen …“ stehen, auch nach Neuladen. Neu in `index.html` ein Startwächter: Schlägt beim Start eine Datei fehl, holt er die fehlerhaften Dateien einmal von selbst am Zwischenspeicher vorbei neu und lädt die Seite (im Test nach etwa 2 s wieder da). Klappt es dann noch nicht – oder ist nach 8 s noch nichts zu sehen –, steht dort „eine Datei kam nicht vollständig an“ mit dem Knopf „Neu laden“. Die Daten bleiben unberührt.
- **Woche zählt richtig:** Sport-Stunden ohne geplante Stunde zählen jetzt bei „noch nicht geplant“ mit (Sport-Stunden gibt es seit 2.58.0), auch unter Heute. Vergangene Wochen zeigen „n ohne Stunde“ statt „alles geplant“, wenn dort Stunden ohne Planung standen.
- **Prüfung `tools/check.mjs` findet Syntaxfehler wieder:** `node --check datei.js` meldete bei ES-Modulen ohne `package.json` Fehler nicht (Exit 0). Jetzt wird jede Datei mit fester Art (Modul bzw. bei `sw.js` Skript) geprüft.
- Kein neuer Datenstand.

## Neu in 2.76.2

- **Fehler behoben:** Folien mit A–D-Antworten und Lösungsknopf (z. B. Wiederholung mit Bild) stürzten seit 2.76.0 ab („upTo is not defined“). Der Knopf heißt dort wieder „Lösung zeigen“ bzw. „Lösung ausblenden“.

## Neu in 2.76.1

- **Kein Hänger mehr bei „Neue Version wird geladen …“ (Lehrkraft 13.12.2026: „bei meinem Handy hängt es sich auf bei neue version wird geladen“):**
  - **Ursache:** Die App lud neu, sobald die neue Version die Seite übernahm – da war sie aber noch mitten im Wechsel („activating“). Bis der Wechsel fertig ist (Seiten übernehmen, alte Speicher löschen), hält der Browser jeden Seitenaufruf an; auf dem Handy blieb das Neuladen dort stehen.
  - **`sw.js`:** Der Wechsel wartet auf nichts mehr – Seiten übernehmen und alte `kk-`-Speicher löschen laufen nebenher (Löschen 3 s später bzw. beim nächsten Aufruf). Das hilft schon beim Schritt von 2.76.0 auf 2.76.1.
  - **`js/app.js`:** Neu geladen wird erst, wenn die neue Version ganz übernommen hat (höchstens 3 s warten). Notausgang: Ist die Seite nach 15 s noch da, meldet die App den Service Worker ab und lädt frisch aus dem Netz; der Knopf „Jetzt neu laden“ (ab 8 s) macht dasselbe. Die Daten bleiben davon unberührt.
- Geprüft im Testbrowser mit Handy-Ansicht: 2.76.0 → 2.76.1 und 2.76.1 → nächste Version, auch mit 15 s langsamem Netz (neue Version nach etwa 5 s). Kein neuer Datenstand.

## Neu in 2.76.0

- **Dienste: alle Kinder verteilt (Lehrkraft 13.12.2026: „bei Dienste sollen immer alle Kinder verteilt sein … Mit Weiter sollten dann die Gruppen zur nächsten Station wechseln“):** Neuer Standard „alle Kinder, gleich viele je Dienst“. Die Anwesenden werden auf die Dienste aufgeteilt (Gruppengrößen unterscheiden sich höchstens um 1), „Weiter“ schickt jede Gruppe zum nächsten Dienst, „Zurück“ wieder zurück. Feste Einteilungen („Saugdienst: Filip, Tom“) bleiben fest. Die frühere Einteilung mit fester Anzahl je Dienst gibt es weiter unter Einstellungen → Verteilung.
- **Fragen Schritt für Schritt (Lehrkraft 13.12.2026: „wird wieder alles auf einmal eingeblendet und nicht Schritt für Schritt“):** Fragefolien mit Lösungen zeigen zuerst nur die erste Frage. Jeder Klick (oder „Weiter“ in der Präsentation) deckt die nächste Lösung auf und blendet die nächste Frage ein; zuletzt heißt der Knopf „Lösung ausblenden“.
- **„Heute im Angebot“ nicht mehr abgeschnitten (Lehrkraft 13.12.2026: „wird unten was abgeschnitten“):** Bei fünf oder sechs Phasen rücken die Zeilen enger zusammen, sodass das Thema unten auch im Breitformat ganz zu sehen ist.

## Neu in 2.75.1

- **Aktualisieren ohne Hänger (Lehrkraft 13.12.2026: „auf dem Tablet und dem Handy … hängt die App erstmal, dann muss ich sie schließen und wieder aufmachen“):**
  - **Schwaches WLAN:** Beim Neuladen wartete die App bisher, bis das Netz die Seite lieferte – bei schlechtem Empfang blieb sie weiß oder stand still, oft länger als eine halbe Minute. Jetzt nimmt der Service Worker nach höchstens 4 s die gespeicherte Seite (die neue Version liegt nach dem Herunterladen ja schon auf dem Gerät). Im Test mit 15 s langsamer Seite: neue Version nach etwa 5 s statt nach 19 s.
  - **Sichtbar:** Nach „Neu laden“ deckt „Neue Version wird geladen …“ die Seite ab, statt dass sie scheinbar hängt. Dauert es länger als 10 s, stehen dort „Jetzt neu laden“ und der Rat, die App ganz zu schließen.
  - **Genau einmal neu laden:** erst speichern (mit Konto verschlüsselt, höchstens 1,5 s warten), dann die gerade wartende Version aktivieren – nicht eine früher gemerkte, die eine neuere inzwischen überholt hat – und neu laden, sobald sie übernommen hat (spätestens nach 5 s). Kein doppeltes Neuladen mehr.
  - **Kein Neuladen mitten im Tippen:** Das automatische Laden in den ersten 8 s nach dem Öffnen entfällt, sobald man schon getippt hat (dann kommt der Hinweis), und es wird nicht wiederholt, wenn es eben erst versucht wurde (keine Schleife).
  - Handy und Tablet sehen beim Zurückholen der App (nach mindestens 10 min) nach einer neuen Version, nicht nur stündlich.
  - `sw.js`: beim Aktivieren zuerst die Seiten übernehmen, dann nur alte `kk-`-Speicher löschen; Dateien zuerst aus dem Speicher der eigenen Version.
- Schon beim Schritt von 2.75.0 auf 2.75.1 greift der neue Service Worker (Seite nach höchstens 4 s); Abdeckung, Einmal-Neuladen und Tipp-Schutz wirken ab dem nächsten Update. Kein neuer Datenstand.

## Neu in 2.75.0

- **Stunden übersichtlicher (Lehrkraft 12.12.2026: „recht unübersichtlich mit Wiederholungen … Die Schnellstarts brauche ich auch eigentlich nicht“):** Jede Stunde steht nur noch einmal je Reiter.
  - **Heute:** Neu für dich, Jetzt bzw. Als Nächstes, weitere Stunden heute und darunter nur noch der **nächste Unterrichtstag** („Morgen“) mit „Ganze Woche“. Die lange Wochenliste (die den Reiter „Woche“ wiederholte), der **Schnellstart** und der Kasten „Stoffverteilungsplan“ (wiederholte das Thema, das schon an jeder Stunde steht) sind weg. Die Themenzeile an der Stunde öffnet jetzt den Plan der Klasse.
  - **Ohne Phasenliste:** Die Phasen-Chips unter den Stunden entfallen („Ablauf“ zeigt sie). Gleiche Hinweise werden zusammengefasst („Phasen 3, 5, 7, 8, 9: Der Hallenplan fehlt.“ statt fünf Zeilen).
  - **Woche:** offene Stunden zeigen das Thema laut Stoffverteilungsplan („planen“ übernimmt es), geplante haben den Ordnerknopf (für vergangene Wochen, bisher unter Heute → „Vorige Woche“).
  - **Liste:** „Heute“ und „Kommende“ zu „Geplant · ab heute“ zusammengelegt; je Stunde „Starten“ und „Bearbeiten“, der Rest (Ablauf, Ordner, Herunterladen, Kopieren, Löschen) als kleine Symbole. Grün nur bei Stunden von heute.
  - **Kopf gleich in allen Reitern:** „Stunden“, Datum, Stundenplan, Bausteine, Importieren, Neue Stunde (auf dem Handy die drei ersten nur als Symbol).
- Direktlinks wie `#/bildschirm?neu=egg` funktionieren weiter. Kein neuer Datenstand.

## Neu in 2.74.0

- **Video-Folie: eigener Knopf „Vollbild“ (Lehrkraft 12.12.2026: „beim Video stimmt der Vollbildmodus noch nicht ganz und das in neuen Tab öffnen ist zu groß“):** Oben rechts im Video holt „Vollbild“ nur das Video auf den ganzen Bildschirm; noch ein Klick darauf (oder Esc) führt zurück. Läuft die Präsentation schon im Vollbild, bleibt sie es danach. Der Vollbild-Knopf im Drive-/YouTube-Player selbst ist aus, damit es nur einen Weg gibt. „In neuem Tab öffnen“ entfällt auf der Video-Folie.

## Neu in 2.73.0

- **Stoffverteilungsplan lesbarer (Lehrkraft 12.12.2026):** Abschnitte nach Überthema (z. B. „Holz: Katamaran“) mit Zeitraum, Zahl der Stunden und „gehalten“; vergangene Abschnitte sind zugeklappt, der laufende ist markiert. Darin eine Zeile je Termin: Datum links, Themen rechts (Doppelstunde mit gleichem Thema nur einmal, „1.–2.“), Medien und Hinweise hinter „Details“. Ferien und andere ganz entfallende Termine stehen als eine schmale Zeile („24.12.–7.1. Weihnachtsferien“). Oben „Als Nächstes“, je Termin kleine Knöpfe „planen“/„Stunde“ und ✕ für „Termin entfällt“.
- **Heute: Punkt „Stoffverteilungsplan“** – je Klasse der nächste Termin laut Plan mit Thema; ein Tipp öffnet den Plan dieser Klasse.

## Neu in 2.72.0

- **Video direkt auf der Folie (Lehrkraft 12.12.2026: „ist es möglich, dass du das Drive-Video direkt in der Folie anzeigst?“):** Hat eine Phase „Impuls / Erklärung“ oder eine Bildfolie einen Link zu einem Video in **Google Drive** oder auf **YouTube**, läuft das Video jetzt als großer Player auf der Folie (Pause, Spulen, Vollbild im Player). Die Stichpunkte der Phase stehen als eine Zeile darunter. Rechts unten bleibt „In neuem Tab öffnen“ als Ersatz.
- **Google Drive:** eingebettet wird `…/file/d/<ID>/preview`. Das klappt zuverlässig nur, wenn das Video in Drive auf **„Jeder, der über den Link verfügt“** (Betrachter) steht – Brave und andere Browser sperren die Google-Anmeldung in fremden Seiten. Sonst zeigt der Player „Anmelden“ bzw. „Kein Zugriff“; dann hilft der Knopf.
- **YouTube:** über `youtube-nocookie.com`, eine Startzeit im Link (`t=39`) bleibt erhalten.
- Phasen mit „Stück für Stück“ (stiller Impuls) und andere Links (z. B. ein Ordner) zeigen weiter nur den Knopf. Neues Folienlayout `video` (slides.js), `slides.embedUrl()`.
- Kein neuer Datenstand. Wechselt man nach dem Start in die große Ansicht, lädt der Player neu – erst groß schalten, dann abspielen.

## Neu in 2.71.0

- **Eingang mit einem Klick (Lehrkraft 12.12.2026: „nur einmal den Knopf drücken, ohne es anzusehen und nochmal zu bestätigen“):** Unter Heute → „Neu für dich“ übernimmt **„Übernehmen“** Stunden, Fragensätze, Spielbretter usw. sofort, ohne Import-Dialog und ohne zweite Bestätigung; eine Meldung sagt, was übernommen wurde. Gleiche Regeln wie beim Import (gleiche Lerngruppe und gleiches Datum ersetzt die Stunde, Ordnerlink bleibt).
- Nur wenn eine Angabe fehlt (z. B. Lerngruppe ohne Namen) oder eine Datei nicht passt, öffnet sich für diese Datei der gewohnte Dialog. Wer doch vorher schauen will: daneben **„Ansehen“** (der bisherige Weg).
- Intern: `lessons.applyLessons(text)` und `importer.applyText(text)` übernehmen ohne Dialog; die Import-Dialoge nutzen dieselben Funktionen.

## Neu in 2.70.0

- **Vergangene Stunden bleiben (Lehrkraft 12.12.2026: „nicht einfach löschen, sondern als Vorlage für die nächsten Jahre“):** „Aufräumen“ (Mehr und Vorlagen-Dialog) bietet nur noch alte Bildschirm-Vorlagen an, keine Stunden mehr. Bisher waren dort Stunden, die länger als 30 Tage her sind, schon angehakt.
- **Archiv statt „Vergangene“ (Stunden → Liste):** vergangene Stunden nach Schuljahr (ab 1. August) und Lerngruppe, das laufende Schuljahr aufgeklappt, mit Suche über Thema, Lerngruppe, Datum und Phasen.
- **„Als Vorlage verwenden“** an jeder Stunde im Archiv: legt eine Kopie ohne Datum und Beginn an (Datum und Lerngruppe neu wählen); das Original bleibt unverändert. Der Ordnerlink der alten Stunde bleibt in der Kopie, bis ein neuer nachgetragen wird.
- Löschen einer vergangenen Stunde einzeln fragt jetzt ausdrücklich nach („bleibt sonst als Vorlage im Archiv“).
- Kein neuer Datenstand.

## Neu in 2.69.0

- **Neuer Bereich Stoffverteilungsplan (Mehr → Stoffverteilungsplan, `#/stoffplan`, `js/stoffplan.js`, Format `js/stoffformat.js`):** Reiter je Fach (Technik, Sport, Informatik), darunter je Klasse ein Plan als Wochenliste mit Termin, Stunde, Überthema, Thema, Hinweisen (aufklappbar), Medien und Entfall. Die aktuelle Woche ist markiert, vergangene blass; Suche über alle Felder. KlassenKompass ist damit führend für die Stoffverteilung (Lehrkraft 12.12.2026), die Excel-Dateien werden einmal übernommen (`tools/stoffplan.py`).
- **Bearbeiten:** Thema antippen öffnet die Zeile (Datum, Stunde, Überthema, Thema, Hinweise, Medien, Gruppierung, Status geplant/gehalten/entfällt, löschen, darunter einfügen). „+ Termin“, „Neuer Plan“, Notizen zum Plan (Grundlage, Zeitplanung …).
- **Termin entfällt:** markiert alle Stunden des Tages als entfallen und rückt auf Wunsch alle folgenden Themen je einen Termin weiter (Ferien bleiben, was hinten überläuft, kommt zu „Datum offen“) – wie in der Regel zum Ausfall.
- **Mit den Stunden verknüpft:** Jeder Plan gehört zu einer Lerngruppe (beim Import geraten, sonst wählen). Je Termin „Stunde öffnen“ oder „Stunde planen“ (Thema aus dem Plan); unter „Heute“ und im Stunden-Editor steht das Thema laut Plan, „Stunde planen“ übernimmt es.
- **Drucken:** ganzer Plan oder „bis Datum“ (z. B. Anhang zum Unterrichtsentwurf), mit allen Hinweisen, auch als PDF.
- **Import:** `"stoffplan"` im gemeinsamen Import und im Eingang; gleicher Titel ersetzt den Plan, `"update": true` ändert nur die genannten Termine (docs/IMPORT.md).
- Datenstand 38 (`stoff`). Ältere Fassungen speichern danach nichts mehr – alle Geräte einmal „Neue Version“ laden.

## Neu in 2.68.0

- **Ordnerlink nachtragen, ohne die Stunde zu ersetzen:** Ein Eintrag in `lessons` ohne `phases`, aber mit `date`, `group` und `folder` setzt nur den Link „Unterlagen in Google Drive“ der vorhandenen Stunde (gleiche Lerngruppe, gleiches Datum). Phasen und Änderungen in der App bleiben unangetastet. Geht über Importieren, Import-Link und Eingang; die Vorschau zeigt „Ordnerlink nachtragen“, die Meldung danach, bei wie vielen Stunden er eingetragen wurde.
- **Ordnerlink bleibt beim Ersetzen:** Wird eine Stunde neu importiert und die neue Fassung hat kein `folder`, behält sie den bisherigen Ordnerlink.
- Damit öffnet der Ordnerknopf (Heute und Stunden) direkt den Stundenordner statt der Suche nach dem Datum (Lehrkraft 12.12.2026).
- **„Heute“ blättert auch zurück:** Neben „Nächste Woche“ steht jetzt „Vorige Woche“ (bis 30 Wochen zurück, „Ab morgen“ springt zurück). Vergangene Tage erscheinen blass wie in der Woche; Stunden lassen sich dort starten, bearbeiten und ihre Ordner öffnen.

## Neu in 2.67.0

- **Start immer auf „Stunden“:** Beim Öffnen der App (erstes Laden im Fenster) erscheint „Stunden“, auch wenn Browser oder installierte App die zuletzt offene Seite (z. B. „Mehr“) wiederherstellen. Neu laden im selben Fenster und Direktlinks behalten ihre Seite.
- **Kreis-Timer schlicht:** nur ein ruhiger Ring mit runden Enden (läuft im Uhrzeigersinn ab) und die große Zeit in der Mitte – keine Striche, kein Knopf, kein Rand.
- **Kreis-Timer bedienen:** Zahl antippen = Zeit ändern, Ring antippen = Start/Pause (bisher startete auch ein Tipp auf die Zahl).
- **Timer auf Stunden-Folien ohne Rahmen:** Sie gehören zur Folie und stehen frei darauf (ohne Karte, Rand und Schatten).

## Neu in 2.66.0

- **Timer größer:** Am Bildschirm und auf den Folien nutzen alle Timer ihr Objekt fast ganz (kein Platz mehr für versteckte Knöpfe, „Bereit“ und „läuft“ nur noch, wenn die Zeit abgelaufen ist). Ei-Timer: Ei und Zeit deutlich größer, Digital-Timer: Zahl so groß wie möglich.
- **Kreis-Timer neu gestaltet:** dicker Ring mit runden Enden, 60 Striche wie bei einer Uhr (alle 5 Min. länger), große Zeit in der Mitte. Die Restzeit läuft jetzt **im Uhrzeigersinn** ab: Die Kante mit dem Knopf wandert wie ein Uhrzeiger. In den letzten 10 Sekunden pulsiert der Ring.

## Neu in 2.65.1

- **Leere Quiz werden nicht mehr gespeichert:** Ein Durchgang ohne eine einzige Antwort wird verworfen statt als Ergebnis gespeichert, auch wenn er durch ein neues Quiz, „als beendet markieren“ oder einen späteren Abschnitt beendet wird. Schon gespeicherte Ergebnisse ohne Antworten verschwinden beim nächsten Öffnen des Quiz.

## Neu in 2.65.0

- **Timer nach der Restzeit der Stunde (`lessons.fitDuration`):** Am Tag der Stunde mit Anfangszeit soll die Stunde pünktlich enden (Anfangszeit + alle Phasen). Aufräumen, Abschluss und Pause behalten ihre Minuten. Die übrige Zeit bis zum Ende wird anteilig auf die laufende und die restlichen Phasen verteilt, mindestens 3 Min. je Phase. Bisher lief der Timer bis zur geplanten Endzeit der Phase und, wenn die schon vorbei war, wieder mit voller Länge. Weicht der Timer ab, steht auf der Fernbedienung zum Beispiel „Hinter dem Plan: Timer 20 statt 30 Min.“.

## Neu in 2.64.0

- **Fehlerprotokoll (`js/errlog.js`):** Fehler der App und gelbe Hinweise landen mit Bereich (z. B. „bildschirm (Folie)“), Gerät (PC oder Handy/Tablet mit Fenstergröße) und Version in `public.error_log` im eigenen Konto. Ohne Namen und ohne Inhalte: Text in Anführungszeichen und lange Kennungen werden entfernt, höchstens 20 Meldungen je Sitzung. Nicht im Probelauf und nicht ohne Konto. Datenbank: `supabase/setup.sql`, Abschnitt „Fehlerprotokoll“.
- **Aufräumen (`js/cleanup.js`, unter Mehr und im Vorlagen-Dialog des Bildschirms):** schlägt Bildschirm-Vorlagen vergangener Tage („<Lerngruppe> <TT.MM.> <Nr> <Phase>“) und vergangene Stunden zum Löschen vor. Alles mit Häkchen, vorgewählt sind alte Vorlagen und Stunden, die länger als 30 Tage her sind. Gelöscht wird erst mit dem Knopf, danach 7 Sekunden „Rückgängig“.
- **Handy:** Die Stundenliste ist auf dem Handy nicht mehr breiter als der Bildschirm (lange Titel), und die Vorschau in der Fernbedienung richtet sich nach der echten Breite.
- **Probelauf auch fürs Handy (`tools/probe-run.mjs`, Ansicht `handy`, 390 × 844):** prüft die Fernbedienung jeder Folie, die Hauptseiten und den „Ablauf“ auf seitliches Überstehen und Knöpfe außerhalb des Bildes. `--nur 16:9|breit|handy` wählt eine Ansicht.

## Neu in 2.63.0

- **Eingang „Neu für dich“ unter Heute (`js/inbox.js`):** Vorbereitete Stunden und Fragensätze (z. B. von Claude) kommen verschlüsselt ins Konto und stehen oben unter „Heute“ – mit „Ansehen und übernehmen“ (der gewohnte Import-Dialog mit Vorschau und Hinweisen, erst Fragensätze, dann Stunden) oder „Verwerfen“. Kein Datei-Herunterladen und Hochladen mehr. Die App erzeugt dafür einmal ein Schlüsselpaar: der öffentliche Teil liegt in `public.inbox_keys`, der private nur im verschlüsselten Stand (Datenstand 37, `inboxKey`). Der Server sieht nur Verschlüsseltes. Einlegen: `tools/eingang.mjs` (siehe Kopf der Datei); Datenbank: `supabase/setup.sql`, Abschnitt „Eingang“.
- **Ruhige Updates:** Während einer Stunde (Folien, Quiz, Jeopardy, Timer, Kamera, offener Dialog) erscheint kein Hinweis auf eine neue Version, er kommt erst danach. Liegt beim Öffnen schon eine neue Version bereit, lädt die App sie gleich selbst (nicht mit App-Sperre und nicht nach einem Direktlink).
- `tools/inbox-test.mjs` (in `tools/check.mjs`): verschlüsseln und öffnen ohne Netz.

## Neu in 2.62.0

- **Heute: großer Knopf „Stunde starten“** bei der nächsten Stunde.
- **Bereitschafts-Check unter jeder geplanten Stunde** (Heute und Woche, `lessons.readiness()`): Orange steht dort, was vor der Stunde noch fehlt – fehlender Fragensatz oder leerer Quiz-Abschnitt, fehlende Lerngruppe (bei Gruppen, Diensten, Quiz), unbekannte Bilder, fehlender Hallenplan, Phasen deutlich länger oder kürzer als die Stunde im Stundenplan.
- **Folien automatisch prüfen:** `tools/probe-run.mjs` meldet jetzt auch Objekte, die aus der Folie ragen, und abgeschnittene Inhalte (Text oder Bilder außerhalb ihres Objekts) – in 16:9 und im Breitformat.
- **Doku für die Mitarbeit:** README kurz (Bedienung und „wo steht was“), alle Änderungen in `CHANGELOG.md`, erzeugte Übersichten `docs/DATEIEN.md` und `docs/PHASEN.md` (`node tools/docs-gen.mjs`), Beispieldateien in `docs/beispiele/`.
- **Automatische Prüfungen:** `node tools/check.mjs` (Syntax, Versionsnummer, Offline-Liste, Bilderliste, Phasenarten, Doku aktuell, Beispielstunde, Abgleich-Tests). Läuft bei jedem Push auf GitHub (`.github/workflows/checks.yml`), dazu ein Probelauf der Beispielstunde mit Bildschirmfotos.

## Neu in 2.61.0

- **„Heute nicht da“ gilt auf allen Geräten:** Wer fehlt, wird jetzt gespeichert und mit dem Konto abgeglichen, also auf Beamer und Handy gleich (Lerngruppen, Teams, Gruppen einteilen, Jeopardy, Quiz-Klassen). Es gilt bis zum Ende des Tages. Neuer Datenstand 36 (`absent`, `store.absentSet()`).
- **Nur ein Tab steuert (`js/tabs.js`):** Ist die App in mehreren Tabs oder Fenstern desselben Browsers offen, steuert der zuletzt geöffnete. Die anderen zeigen „In einem anderen Tab aktiv“ mit „Hier weiterarbeiten“, speichern nichts und gleichen nichts ab. Damit können sich zwei Tabs nicht mehr gegenseitig Folien zurückschicken.
- **Probelauf (`?probe=1`, `js/probe.js`):** z. B. `…/klassenkompass/?probe=1#/heute`. Beispieldaten in einem eigenen Speicher nur für diesen Tab, ohne Konto, ohne App-Sperre. Nichts landet in den echten Daten, auch keine Quiz-Ergebnisse. Unten steht „Probelauf · nichts wird gespeichert · Beenden“.
- **Stunden prüfen ohne App:** `node tools/import-check.mjs Stunde.kk.json [Quiz.json]` prüft jetzt auch Stunden: Datum, Beginn, Phasenarten, unbekannte Felder (Tippfehler), Bilder (`potm:`-Namen), Längen und – mit der Quiz-Datei dazu – ob der Fragensatz der Quiz-Phase existiert. Dieselben Hinweise zeigt der Import-Dialog der App. Regeln in `js/lessonformat.js` (Phasenarten `KINDS` stehen jetzt dort).
- **Folien automatisch durchklicken:** `node tools/probe-run.mjs Stunde.kk.json [Quiz.json] --aus Ordner` öffnet den Probelauf, importiert, zeigt jede Phase groß und macht Bildschirmfotos in 1920 × 1080 und 2560 × 1080; meldet Fehler der Seite und Folien, die über den Bildschirm ragen.
- **Korrektur „Stück für Stück“:** In `docs/IMPORT.md` stand `cur: 0` – das schaltet es aber aus (`cur` zählt im Import ab 1). Neu und eindeutig: `"build": true`. Der Check warnt bei `cur: 0`.
- **Import übernimmt `folder` und `size`** einer Stunde (wurden bisher beim Import übergangen).

## Neu in 2.60.4

- **Ei-Timer füllt seinen Platz:** In breiten Objekten stehen Ei und Zeit nebeneinander und sind groß. In der Arbeitsphase einer Stunde reicht der Ei-Timer über die ganze Materialspalte.
- **Quiz, Kind hinzufügen:** „+“ auf dem Startbildschirm nimmt ohne Namenseingabe gleich das nächste Tier dazu. Fehlt laut Liste jemand, kannst du dieses Kind wieder dazuholen oder das nächste Tier nehmen.

## Neu in 2.60.3

- **Kartenquiz in der Stunde (große Ansicht):** Der Startbildschirm und die Fragen passen wieder ganz auf den Bildschirm, auch auf breiten Monitoren. Vorher saß der Startbildschirm unten und die Tiere waren abgeschnitten.
- **Zurück zum Startbildschirm:** Im laufenden Quiz führt der Knopf mit den Personen (im Bereich Quiz „Startbildschirm“) zurück zu den Tieren. Dort tippst du ein Kind an, das fehlt, oder holst es mit „+“ wieder dazu. „Weiter geht's“ macht an derselben Frage weiter, Punkte und Antworten bleiben.

## Neu in 2.60.2

- **Bildschirm springt nicht mehr zurück:** Waren zwei Tabs der App im selben Browser offen, konnte die Folie beim Weiterschalten kurz vorspringen und dann auf die vorige zurückfallen. Der zweite Tab schickte einen veralteten Stand ans Konto zurück. Jetzt behält der Tab mit dem Bildschirm seine Folie, und Übernahmen aus anderen Tabs gehen nicht erneut ans Konto.

## Neu in 2.60.1

- **Heute (`js/today.js`):** Unter dem heutigen Tag stehen nur noch die kommenden Schultage – ab morgen bis zum selben Wochentag der nächsten Woche (einschließlich), z. B. Dienstag bis nächsten Dienstag. Vergangene Tage entfallen. „Nächste Woche“ blättert um sieben Tage weiter, „Ab morgen“ springt zurück.

## Neu in 2.60.0

- **Stundenplan: Gruppenwechsel (`js/timetable.js`, `js/store.js`, `styles.css`):** Jede Stunde im Stundenplan kann unter „Gruppenwechsel …“ bis zu sechs Wechsel haben: „ab Datum → Lerngruppe“. Ab diesem Tag gilt die andere Lerngruppe – in der Leiste „Jetzt“, in Heute (auch der Wochenansicht), beim Planen und Verknüpfen von Stunden. Gedacht für rotierende Gruppen (Projekt Technik, Sport mit Schwimmen). `lessonsOn()` setzt `gid` je Tag über `gidOn(r, date)`. Neuer Datenstand 35 (`timetable.rows[].rot`).

## Neu in 2.59.2

- **Heute:** bei jeder geplanten Stunde der Knopf „Unterlagen in Google Drive“ (Ordner öffnen bzw. suchen).

## Neu in 2.59.1

- **Heute:** zeigt jetzt alle Tage der Woche (vergangene blass), oben „Nächste Woche“ und zurück.
- **Fernbedienung:** unten wieder Stunden · Bildschirm · Mehr, Zurück/Weiter darüber.
- **Sport:** neue Sport-Stunden haben eine Phase „Teams“. Im „Ablauf“ stehen die Teams als Liste zum Vorlesen (wer fehlt, steht nicht dabei).

## Neu in 2.59.0

- **9er-Skalen im Check-in:** eigene Kategorie mit eigenen Bildern (z. B. „Welches Schaf bist du heute?“). Bilder fügst du in den Einstellungen des Check-ins hinzu („9er-Skalen mit eigenen Bildern“), mit Frage und Stufen (1–9 oder 1–5). Sie bleiben privat und verschlüsselt in deinem Konto. Am Objekt gibt es dann den Knopf „9er-Skala“; steht „9er“ in einer Check-in-Phase, zieht sie eine 9er-Skala.

## Neu in 2.58.1

- Ablauf passt in jede Fensterbreite. Sport-Folien ohne Bilder aus der Technik-Vorlage.

## Neu in 2.58.0

- **Sport-Stunden als Ablauf:** neue Phase „Spiel / Station (Hallenplan)“. Die Folie zeigt den Hallenplan groß, daneben Ablauf und Regeln in Stichpunkten (ohne eigene Stichpunkte die Regeln des Hallenplans) und unten die Variation. Timer wie überall oben rechts.
- **Aus Hallenplänen …** im Stunden-Editor übernimmt alle Hallenpläne einer Stunde (Sammlung nach Stunden) in der Reihenfolge ihrer Phase, oder einen einzelnen Plan.
- **Neue Sport-Stunde:** Begrüßung, Aufwärmen, Hauptteil, Abschlussspiel, Abschluss. Der Abschluss beginnt außerhalb von Technik mit „Blitzlicht“ statt der Arbeitsübersicht.
- **Ablauf:** Knopf bei jeder Stunde (Heute und Liste) zeigt alle Folien untereinander mit Uhrzeit, z. B. auf dem Handy in der Halle. Der Bildschirm ändert sich dabei nicht.

## Neu in 2.57.5

- **Sitzordnung im Raum:** Das Objekt „Lerngruppe“ (Phase „Gruppen einteilen“) zeigt jetzt auch den festen Sitzplan im Raumplan mit den Gruppentischen (Ansicht „Sitzplan“). Platz antippen = fehlt heute. Namen im dunklen Design gut lesbar.
- **Timer überall an derselben Stelle:** oben rechts, etwas flacher. Darunter Dienste, Zufallszahl oder Ruhezeichen.
- **Arbeitsphase:** Material und Hilfe passen immer ganz auf die Folie, die Materialkarten werden bei Bedarf kleiner.
- **Zwischenstopp:** Ruhezeichen-Knopf direkt auf der Folie, Bild „Halbkreis“.
- **Werkstück heute:** Bild auch im Vollbild ganz sichtbar, Arbeitsfolge besser lesbar. Neue Zeichnungen: Tischbohrmaschine, Daumen, Finger.
- **Check-in für große Gruppen:** mit Bild (Daumen bzw. Finger).
- **Abschluss:** Bilder passen ganz in die Kästchen.
- **Projekt Technik:** Stunden ohne Lerngruppe im Stundenplan lassen sich planen. Für Projekt Technik standardmäßig Ankommen, Check-in, Projektarbeit mit Timer, Aufräumen.
- **Handy:** Kopf von „Heute“ nicht mehr nach rechts verschoben.

## Neu in 2.57.4

- **Fernbedienung aufs Wichtigste reduziert:** oben Phase („3/20 · danach: …“) und Vorschau, darunter der Timer (Zeit antippen = Start/Pause, −1 und +1 Minute); Zurück und Weiter stehen fest unten und bleiben immer an derselben Stelle. „Handy als Mikrofon“ erscheint nur, wenn am Beamer ein Objekt mit Mikrofon offen ist (Lautstärke-Ampel, Ruhe-Welt, Arbeitsform) – es blendet nichts Neues mehr ein. Ohne Stunde: die Stunden von heute zum Starten.

## Neu in 2.57.3

- **Check-in für große Gruppen:** neuer Bereich „Große Gruppe“ (Daumen hoch/runter, 1–5 Finger, Entweder – oder) – alle antworten gleichzeitig ohne Worte. Steht in einer Check-in-Phase „Daumen“ oder „Finger“, zieht „Zufall“ nur noch aus diesem Bereich.
- **Vortrag mit Zufallszahl:** Im Feld „Zufallszahl“ einer Vortragsphase z. B. „1–12“ eintragen – rechts unter dem Timer erscheint „Wer ist dran?“ mit „Zahl ziehen“ ohne Wiederholung.
- Neue Zeichnung „Roboter“ (z. B. für das Mensch-Roboter-Spiel als Puffer).

## Neu in 2.57.2

- **Dienste ohne Scrollen:** In „Aufräumen + Dienste“ ist der Timer flacher, die Dienste-Karte höher. Je Dienst steht der Name klein darüber, die Kinder nebeneinander; die Schrift passt sich an, sodass alle Namen ohne Scrollen zu sehen sind.
- **Abschluss in Technik:** nach dem Kartenquiz nur noch eine Karte „In die Arbeitsübersicht eintragen“ (tischweise, nur Geprüftes) mit eigener Zeichnung des Aushangs – ohne zusätzliche Reflexionsfrage.
- **Fernbedienung im Vollbild:** ohne Kopfzeile, Leiste und Fußzeile (Android: echtes Vollbild beim ersten Tippen); Zurück und Weiter als große Flächen unten im Daumenbereich, größere Timer-Knöpfe.

## Neu in 2.57.1

- **Abschluss je Fach:** In Technik zuerst die Arbeitsübersicht, in anderen Fächern (z. B. Informatik) zuerst die eigenen Fragen der Stunde.

## Neu in 2.57.0

- **Handy als Fernbedienung:** Auf dem Handy zeigt der Bildschirm jetzt einen Presenter: große Tasten „Zurück“ und „Weiter“, Vorschau der aktuellen und der nächsten Phase, Timer mit Start/Pause, +1 Min. und Zurücksetzen, alle Phasen zum Springen und „Handy als Mikrofon“ (blendet am Beamer bei Bedarf eine Lautstärke-Ampel ein). Ohne laufende Stunde stehen die Stunden von heute zum Starten da. „Objekte zeigen“ wechselt zum gewohnten Raster, „Fernbedienung“ wieder zurück.
- **Stunden und Heute zusammen:** Eine Seite „Stunden“ mit den Reitern Heute · Woche · Liste. Startseite bleibt Heute; die Zahl der noch nicht geplanten Stunden steht am Reiter Woche. Stunden ohne Platz im Stundenplan erscheinen unter „Außerdem heute“.
- **Leiste:** nur noch Stunden, Bildschirm und Mehr; Lerngruppen liegen unter „Mehr“.
- **Abschluss:** Standard ist jetzt „Was hast du heute geschafft? · In die Arbeitsübersicht eintragen“, eigene Fragen und die übrigen Formen folgen per Pfeil oder Zufall. Jedes Bild passt zu seiner Frage (auch bei eigenen Fragen nach Stichwörtern). Neue Stunden haben vor dem Abschluss ein Kartenquiz.

## Neu in 2.56.0

- **Folien hell und dunkel** (Lehrkraft 10.12.2026): Das Folien-Design gibt es einmal für den hellen und einmal für den dunklen Modus. Alle Farben kommen aus Variablen (`--sl-bg`, `--sl-card`, `--sl-soft`, `--sl-ink`, `--sl-ink2`, `--sl-mute`, `--sl-line`, `--sl-tint`, `--sl-famtx`, `--sl-help`) – Check-in, Hilfe, Dienste und Timer sind in beiden Modi gut lesbar. Im Dunkeln liegen Bilder und Zeichnungen auf einer hellen Karte.
- **Timer aufgeräumt:** nur Bild und Zeit, deutlich größer. Klick auf Ei, Kreis oder Bild = Start/Pause, Klick auf die Zeit = Zeit ändern, Zurücksetzen oben neben dem Zahnrad. Ton ist immer an und lässt sich in den Einstellungen abschalten. Ohne Album-Zeile und ohne „läuft“.
- **Stiller Impuls beginnt leer:** erst nichts, dann Klick für Klick jedes Bild (z. B. Heft, dann Blatt), zuletzt die Frage.
- **Abschluss wie der Check-in:** „Zufall“ wechselt zu einer anderen Abschlussform (Blitzlicht, Daumen-Check, Problem des Tages, Ziel erreicht?, Fachbegriff reihum, Stolz und Plan, Tipp für andere), der Pfeil geht zurück; „Fragen der Stunde“ ist die eigene Form.
- **Dienste** brechen lange Namen um statt sie abzuschneiden.

## Neu in 2.55.1

- **Jede Phase mit Timer über den ganzen Bildschirm** (Lehrkraft 10.12.2026: „allgemein sollte das immer so sein“): auch Pause und Check-in; der Timer liegt klein oben rechts darüber, die Folie lässt dort Platz.

## Neu in 2.55.0

- **Rückmeldung Layout 10.12.2026:** Auf jeder Folie beginnen die Punkte an derselben Stelle (Ankommen, Heute im Angebot, Stichpunkte, Schritte, Fragen; Variablen `--sl-top`, `--sl-row`). Das Farbband ist überall gleich hoch (`--sl-band`), auch beim Check-in.
- **Arbeitsfolge und Aufräumen füllen den ganzen Bildschirm:** Die Karte geht über die ganze Bühne; der Ei-Timer liegt klein oben rechts darüber (Material darunter), beim Aufräumen Timer und Dienste als Karten rechts. Dienste größer und fett.
- **Stichpunkte:** Hinweis im Editor schon ab 5 Wörtern; Stichpunkte ohne Schlusspunkt; Vorlagen weiter gekürzt.
- **Passende Bilder statt Glühbirne:** Ohne eigenes Bild sucht die Folie ein Bild nach Stichwörtern (Laubsäge, Feile, Box, Ordner, Aufräumen, Besuch, Vorführtisch, Frage …).
- **Stiller Impuls** Stück für Stück jetzt auch bei „Impuls / Erklärung“ mit Bildern (Häkchen im Editor).

## Neu in 2.54.0

- **Ein Folien-Design für die ganze Stunde** (Lehrkraft 10.12.2026: „Folien perfekt zueinander passen“): Alle Folien, Auftragskarten, Aufräumen, Check-in, Dienste und Timer einer Stunde haben dieselbe Schrift, dieselben Größen (Haupttext 36 px, Nebentext 28 px, Hinweis 24 px), dasselbe Farbband oben und dieselben runden Nummern in der Farbe der Folienart (Info blau, Allgemein grün, Auftrag terrakotta). Auch „Heute im Angebot“ und nummerierte Fragen nutzen jetzt die Nummernkreise.
- **Auftragskarte wie eine Folie:** Die Schritte stehen so groß wie auf den Folien (bei viel Text etwas kleiner, nie unter 20 px); Material als kleine, feste Kacheln.
- **Schriftgröße der Folien je Stunde** (Stunde bearbeiten: klein · normal · groß) – skaliert das ganze Design gleichmäßig.
- **Anpassen:** Alle Größen und Farben stehen als Variablen an einer Stelle in `styles.css` (Abschnitt „2.54.0: ein Folien-Design“: `--sl-title`, `--sl-l`, `--sl-m`, `--sl-s`, `--sl-xs`, `--sl-no`, `--sl-gap`, `--sl-pad`, `--sl-r`, `--sl-k`).

## Neu in 2.53.1

- **Ankommen** neu (Lehrkraft 10.12.2026): 1. Nur mit Lehrkraft eintreten · 2. Leise eintreten · 3. Mäppchen mitnehmen · 4. Alle Stühle runter – „Vor der Tür warten“ entfällt (Baustein und Musterfolien).

## Neu in 2.53.0

Rückmeldung zum Unterrichtsbesuch vom 10.12.2026:

- **Pfeiltasten auch ohne Vollbild:** ← → blättern durch die Phasen einer Stunde auch in der normalen Ansicht, selbst wenn ein Objekt gewählt ist (verschieben mit Alt + Pfeil, Größe mit Umschalt + Pfeil).
- **Heute im Angebot entschlackt:** wie die POTM-Folie eine Spalte, nummeriert, höchstens fünf kurze Zeilen, nur die Stunde, in der die Folie steht (die Pause trennt die Stunden einer Doppelstunde), rechts Stichwort und Uhrzeit. Kurze Zwischenschritte gehen in der Zeile davor auf, nach dem Aufräumen wird zusammengefasst („Aufräumen, Quiz, Abschluss“).
- **Stiller Impuls Stück für Stück:** Bildphase mit „Stück für Stück einblenden“ – Bilder als Ebenen, jeder Klick blendet das nächste ein, danach die offene Frage.
- **Pause als Folie** mit Bild und „Weiter um … Uhr“ statt „1 Pause“.
- **Aufräumen:** keine Dienstnamen auf der Karte, wenn rechts die Einteilung steht.
- **Bilder:** Check-in-Bild größer, Bilder bei Ankommen/Vor der praktischen Arbeit nicht mehr abgeschnitten, unbekannte Vorlagenbilder fallen weg (im Editor „fehlt“), PNG bleiben beim Import transparent.
- **Stichpunkte:** Bausteine und alle Musterfolien gekürzt, Texte auf Folien als Stichpunkte mit Punkt; der Editor meldet Zeilen mit mehr als sechs Wörtern. Neue Musterfolien: Stiller Impuls, Heute kommt Besuch, Video mit Pausen, Ab an den Vorführtisch, Zwischenstopp.
## Neu in 2.52.2

- **Link in der Phase:** Jede Folien-Phase kann einen Link haben (z. B. ein Video in Google Drive). Auf der Folie erscheint unten rechts „▶ Video öffnen“ bzw. „Öffnen“; der Link öffnet sich in einem neuen Tab, das Video selbst wird nicht in die App geladen. Im Import: `"url": "https://…"`.

## Neu in 2.52.1

- **Heute:** „Stunde starten“ geht bei jeder geplanten Stunde – auch wenn sie schon vorbei ist oder später kommt; vergangene Stunden sind nur noch im Text blasser, die Knöpfe bleiben voll sichtbar.
- **Heute:** Die Uhrzeit links zeigt den Beginn der geplanten Stunde (z. B. 7:50), nicht mehr den Beginn aus dem Stundenplan.

## Neu in 2.52.0

- **Jeopardy auf dem Bildschirm:** Neues Objekt „Jeopardy“ (unter „Klasse“, neben Quiz).
  - Ohne Spiel: Spielbrett wählen, die Teams der Lerngruppe sehen, „Spiel starten“. Namen antippen = fehlt heute, die Teams passen sich an.
  - Im Spiel: Brett, Frage mit Bild, Richtig, Falsch, Klauen und „Antwort zeigen“ wie im Bereich Jeopardy, darunter die Teams mit Punkten.
  - Am Ende eine Siegerehrung im Objekt; das Ergebnis steht wie gewohnt unter „Ergebnisse“.
- **Jeopardy in der Stunde:** Eine Quiz-Phase mit einem Spielbrett springt nicht mehr in den Bereich Jeopardy. Sie zeigt das Jeopardy-Objekt über die ganze Bühne und startet das Spiel mit den Teams der Lerngruppe der Stunde (läuft es schon, geht es weiter). Die Phase nennt die Fragenzahl.
- **Lerngruppe auf dem Bildschirm:** Neues Objekt „Lerngruppe“ (unter „Klasse“).
  - Umschalter **Tische** (Gruppentische) und **Teams** – beides ist dieselbe Einteilung wie im Bereich Gruppen; Jeopardy übernimmt diese Teams.
  - Anzahl 2 bis 8 und „Mischen“.
  - Namen antippen = fehlt heute; unten stehen die Fehlenden, antippen holt sie zurück.
- **Neue Phase „Gruppen einteilen“** (`gruppen`, Ansicht `"view": "tische"` oder `"teams"`), z. B. vor Jeopardy oder einer Gruppenarbeit. Sie zeigt das Objekt Lerngruppe mit der Lerngruppe der Stunde.
- Datenstand 32: Ältere Fassungen speichern nichts mehr ins Konto – auf allen Geräten „Neue Version – jetzt laden“ tippen.

## Neu in 2.51.1

- **Heute:** „Stunde starten“ gibt es jetzt auch bei geplanten Stunden des nächsten Schultags (vorher nur heute).
- **Neue Bilder der Vorlage** (`potm:`): `agenda_vortrag`, `agenda_fragen`, `checkin_pizza`, `fragen_erfinden`, `duebel_offen_verdeckt`, `scratch_fehlerdetektiv`, `windeisen`, `bug_feilen_zeichnung` – für die Stunden bis 14.01.2027.

## Neu in 2.51.0

- **Quiz in Abschnitten:**
  - Jede Frage kann einen Abschnitt der Stunde haben (1 bis 9) – im Fenster der Frage oder per Import (`part`).
  - In einer Stunde startet die Quiz-Phase mit „Abschnitt 1“ nur dessen Fragen. Danach pausiert das Quiz mit einem Zwischenstopp: Ergebnis der Klasse, ohne Namen.
  - Die Phase mit „Abschnitt 2“ setzt dasselbe Quiz fort. Die Punkte laufen weiter, die Platzierung kommt erst nach dem letzten Abschnitt.
  - Im Bereich Quiz gibt es dafür die Auswahl „Abschnitt“ neben „Quiz starten“, im Direktlink `&abschnitt=2`.
  - Die Fragenzahl steht in der Stunde je Abschnitt dabei.
- **Platzierung im Quiz-Objekt:** Endet das Quiz auf dem Bildschirm (auch in einer Stunde), zeigt das Objekt die besten drei Plätze.
- **Differenzierung je Fragensatz:** Ein Fragensatz kann eine eigene Einstellung haben (Bearbeiten → „Differenzierung dieses Fragensatzes“, im Import `diff`). Sie gilt bei jedem Start, auch aus einer Stunde.
- **G- und M-Einteilung vorschlagen:** Bei „Klasse & Karten“ schlägt die App vor, welche Tiere G bearbeiten: unter 50 % richtig in den letzten fünf Quiz (Grenze wählbar). Du bestätigst.
- **Wiederholung zusammenstellen:** Fragen aus allen Fragensätzen der Klasse, wahlweise nach Thema. Schwierige oder lange nicht gefragte kommen zuerst, am Ende von leicht nach schwer. Das Ergebnis ist ein neuer Fragensatz.
- **Antworten mischen:** neue Reihenfolge bei jedem Start (nicht bei Richtig/Falsch und Antworten wie „A und B“).
- Datenstand 31: Ältere Fassungen speichern nichts mehr ins Konto – auf allen Geräten „Neue Version – jetzt laden“ tippen.

## Neu in 2.50.0

- **Nur mit Konto:** Beim Start erscheint die Anmeldung, bis ein Konto angemeldet ist. Ein angemeldetes Gerät startet auch offline.
- **Dienste:** Es gibt jetzt vier Dienste: Saugdienst, Werkzeugdienst, Maschinendienst und Lagerraumdienst. Neu ist die feste Einteilung je Lerngruppe, z. B. „Saugdienst: Filip, Tom“. Fehlende Kinder sind durchgestrichen. Ältere Fassungen können nicht mehr speichern (Datenstand 30).
- **Check-in:**
  - Jeder Check-in hat ein Bild. Wo es keine Zeichnung gibt, steht ein großes Symbol.
  - Am Zahnrad wählst du nach Kategorie oder per Zufall.
  - In Stunden zeigt die Phase das Check-in-Objekt mit „Zufall“.
- **Bilder auf jeder Folie:**
  - Ankommen zeigt Tür und Hand.
  - Vor der praktischen Arbeit zeigt Mäppchen, Ordner und Box.
  - Der Abschluss zeigt den Halbkreis vor der Leinwand und Sprechblasen. Er ist größer und dunkler gesetzt und hat eine Antwortform.
- **Werkstück heute** sieht aus wie eine Seite im Hilfeheft:
  - Links das Bild des Werkstücks aus dem Hilfeheft (Katamaran, Spardose, Flaschenöffner, Namensschild, Padel-Schläger).
  - Rechts „Heute“ mit dem Schritt, die Hinweise als Karten und „Achtung“ in Rot.
  - Unten die Arbeitsfolge als Leiste.
- **Heute im Angebot** zeigt nur das Wesentliche: Einstieg, Wiederholung, Arbeitsphase, Aufräumen, Abschluss.
- **Kartenquiz bleibt auf dem Bildschirm:**
  - Das Quiz-Objekt sieht aus wie die große Quiz-Ansicht, ohne Fragenliste und Lösungen.
  - Eine Quiz-Phase startet den Fragensatz darin, ohne Bereichswechsel und ohne Vollbild.
  - Pfeiltasten blättern durch die Fragen, Enter oder L löst auf.
- **Eigene Bereiche unter „Mehr“:** Delay-Cam und Ruhe-Welt. Beide gibt es weiterhin auch als Objekt.
- **Folien herunterladen:** Neben jeder Stunde und im Editor kannst du die Folien als PDF (über den Druckdialog) oder als JPG-Bilder speichern.
- **Unterlagen:** Neben jeder Stunde öffnet ein Ordner-Knopf die Unterlagen. Mit gespeichertem Link öffnet er den Ordner direkt, sonst sucht er in Google Drive nach dem Ordner mit dem Datum.

## Neu in 2.49.1

- **Mehr Stunden:** bis zu 2000 gespeicherte Stunden statt 300; wird es mehr, bleiben die neuesten (vorher fielen die neuesten weg).

## Neu in 2.49.0

- **Bilder der PowerPoint-Vorlage:** Die Musterfolien bringen die Bilder der POTM mit (Tür und Hand beim Ankommen, Mäppchen/Ordner/Box, Werkzeuge, Katamaran, Laubsäge …). Sie liegen als feste Dateien in der App (`img/potm/`, in Phasen als `potm:name`) – nicht auf dem Gerät und nicht im Konto, offline mit der App da.
- **Alle Check-ins der POTM** als Musterfolien mit Bild: Smileys, Akku-Gesichter, Gesichter, Monster, Tiere, Wetter, Akku, Lampe, Ballon, Rakete, Segelboot, Eis, Entweder – oder (A/B mit zwei Bildkarten) und Superkraft.
- **Heute im Angebot** als Folie mit Symbolen, Uhrzeit und Minuten je Phase; **Kartenquiz** mit der Antwortkarte; **Impuls / Erklärung** als Folie (mit bis zu zwei Bildern).
- **Kein Ablauf mehr daneben** bei Arbeitsphase und Aufräumen – der Timer steht allein rechts; beim **Aufräumen** steht darunter, wer gerade Dienst hat (Dienste der Lerngruppe).

## Neu in 2.48.0

- **Leiste:** Heute, Bildschirm, Lerngruppen und Mehr. Stunden liegen unter „Mehr“ (und sind über „Heute“ erreichbar).
- **Quiz als Objekt im Bildschirm:** Fragensatz wählen, starten, Zurück / Auflösen / Weiter / Beenden – ohne den Bereich zu wechseln. Die Antworten kommen wie gewohnt vom Handy („Karten scannen“); die Schrift wächst mit der Größe des Objekts, in der großen Ansicht füllt es den Bildschirm. Auch im Schnellstart auf „Heute“.

## Neu in 2.47.1

- **Quiz mit der Tastatur:** → / Bild ab / Leertaste nächste Frage (im Startbildschirm „Los geht’s“), ← / Bild auf vorige Frage, Enter oder L Lösung zeigen.
- **Quiz ruhig:** In der großen Ansicht ist die Fragekarte immer gleich groß und reicht bis zur Tierleiste; die Vergrößerung springt zwischen den Fragen nicht mehr.
- **Folien füllen den Bildschirm:** Eine Folie wird auf jede Bildschirmgröße vergrößert – Schrift, Bilder und Abstände wachsen mit; passt der Inhalt nicht, wird kleiner gesetzt.
- **Echter Vollbildmodus:** „Stunde starten“ und ein Quiz aus der Stunde schalten den ganzen Bildschirm um, nicht nur das Browserfenster.

## Neu in 2.47.0

- **Folien-Vorschau:** Im Editor einer Stunde steht neben jeder Phase eine kleine Live-Vorschau der Folie – sie ändert sich beim Tippen mit. Antippen zeigt die Phase. Unter „Aus Vorlage …“ hat jede Musterfolie eine Miniatur.

## Neu in 2.46.2

- **Kein automatisches Weiterblättern mehr:** Eine Stunde geht nur per Klick, Taste oder Leiste weiter. „Stunde starten“ beginnt mit der ersten Phase; läuft die Stunde schon, geht es dort weiter.
- **Timer richten sich nach der Uhr:** Während der Stunde endet der Timer einer Phase zur geplanten Endzeit – früher weitergeklickt heißt mehr Zeit, später weniger. Ist die Zeit der Phase schon um, läuft er mit der geplanten Länge.
- **Leiste der Stunde rechts unten** (auch im Quiz), damit Texte unten in der Mitte frei bleiben.

## Neu in 2.46.1

- **Quiz in der Stunde:** Unten links steht auch im Quiz (und Jeopardy) die Leiste der Stunde – über sie geht es zur vorigen, nächsten oder einer beliebigen Phase, in der großen Ansicht bleibt es groß. Die Tastatur steuert weiter das Quiz.

## Neu in 2.46.0

- **Aufgeräumt:** Unten bzw. oben nur noch **Heute, Bildschirm, Stunden und Mehr**. Lerngruppen, Quiz, Jeopardy, Stundenplan und Einstellungen liegen unter „Mehr“; Turniere und Hallenpläne erscheinen dort nur, wenn eine Lerngruppe das Fach Sport hat (oder per „Jetzt einblenden“).
- **Heute ist die Startseite:** oben groß die laufende oder nächste Stunde mit „Stunde starten“, darunter **Schnellstart** (Ei-Timer, Kreis-Timer, Zufallsname, Gruppen bilden, Quiz, Check-in, Delay-Cam), dann die übrigen Stunden.
- **Bildschirm:** In der Leiste stehen vorn die acht meistgenutzten Objekte (auf diesem Gerät gezählt), alle anderen unter „Weitere“. Neuer Direktlink `#/bildschirm?neu=egg` legt ein Objekt dazu.

## Neu in 2.45.0

- **Phasen-Vorlagen wie Musterfolien:** Im Ablauf einer Stunde „Aus Vorlage …“ – über 50 Muster aus der PowerPoint-Vorlage (Ankommen, Check-in, Wiederholung, Werkstück heute, Bildfolge, Aufräumen, Abschluss …), mit Suche. Einfügen, Text und Bilder anpassen, fertig. Jede Phase lässt sich mit dem Stern als eigene Vorlage speichern und so wieder einbauen.
- **Neue Folien:** „Frage mit Lösung“ (Lösung kommt beim Klick), Check-in mit eigener Frage und Bild, Ankommen und Vor der praktischen Arbeit mit Bildern neben den Schritten, Werkstück mit Maßen unter dem Bild, Bildfolge mit 2–4 nummerierten Bildern.

## Neu in 2.44.3

- **Quiz in der großen Ansicht:** Die Tiere stehen als schmale Leiste fest am unteren Rand (ohne Namen) – sichtbar, wer schon geantwortet hat; die Fragekarte passt sich darüber ein.

## Neu in 2.44.2

- **Quiz startet direkt:** Ein Quiz-Link (aus einer Stunde, der Leiste oder einer Folie, `#/quiz?satz=…`) startet das Quiz gleich in der großen Ansicht; läuft derselbe Fragensatz schon, geht es dort weiter (`&start=0` wählt nur aus).
- **Startbildschirm des Quiz:** Tier antippen = das Kind fehlt heute (fliegt raus); der Kreis mit „+“ nimmt fehlende Kinder wieder dazu oder ein neues Kind mit der nächsten freien Karte auf (nur für dieses Quiz).

## Neu in 2.44.1

- **Bildschirm-Vorlagen einer Stunde durchblättern wie in PowerPoint:** Vorlagen mit Datum und Nummer im Namen („7ab Technik 10.12. 1 Ablauf“, „… 2 Arbeitsphase“) bilden eine Folge. Klick auf die Bühne, Leertaste, → bzw. Rechtsklick, ← blättern; Timer laufen beim Weiterblättern gleich los. Leiste unten mit „1/3“ zum Springen. Kein neuer Datenstand.

## Neu in 2.44.0

- **Startseite Heute** (mit Stundenplan): die Stunden des Tages mit „Stunde starten“ bzw. „Stunde planen“, Sport mit „Gruppen öffnen“, darunter der nächste Schultag und wie viele Stunden der Woche noch offen sind.
- **Wochenplan** im Bereich Stunden (Woche/Liste): Mo–Fr nach dem Stundenplan, je Stunde die geplante Stunde oder „+ planen“ (Datum, Lerngruppe und Beginn schon eingetragen). Im Editor „Wie letzte Stunde“: übernimmt Thema und Phasen der letzten Stunde dieser Lerngruppe, „Werkstück heute“ rückt einen Schritt weiter.
- **Import-Link und Import aus Datei** für fertige Stundenplanungen (`tools/stunden-link.py`, siehe docs/IMPORT.md). Kein neuer Datenstand.

## Neu in 2.43.0

- **Stunde wie in PowerPoint:** „Stunde starten“ (Bereich Stunden und Leiste „Jetzt“) öffnet die große Ansicht. Weiter mit Klick auf die Bühne, Leertaste, Eingabe, →, ↓, Bild ab oder N; zurück mit ←, ↑, Bild auf, Rücktaste, P oder Rechtsklick; Pos1/Ende springen zur ersten bzw. letzten Phase. Ein Klick auf „3/9“ in der Leiste zeigt alle Phasen zum Springen.
- **Bildfolien der Vorlagen als Phasen:** Wiederholung A–D (Bildkarten mit Buchstaben, Lösung per Klick), Werkstück heute (Arbeitsfolge als Fortschrittslinie), Erklärbild / Tafelbild (Bild und Text, auf Wunsch kariert), Abschluss als zwei Karten mit Bild. Bilder im Editor aus Datei oder per Import (data:-URL). Datenstand 25.

## Neu in 2.42.1

- **Stundenplan:** Vorlagen ohne Klasse im Namen (z. B. „Projekt 6 12.01. 2 Arbeitsphase“) werden über das erste Wort des Fachs gefunden; die Leiste nennt das Fach nicht doppelt („7ab · Technik“). Kein neuer Datenstand.

## Neu in 2.42.0

**Neuer Datenstand 24:** Ältere Fassungen würden die Stunden beim Speichern löschen; sie speichern deshalb nichts mehr, bis sie aktualisiert sind.

- **Neuer Bereich Stunden (`js/lessons.js`, neu):** Statt je Stunde und Phase eine Bildschirm-Vorlage anzulegen, ist eine Stunde ein Eintrag mit Datum, Lerngruppe, Thema, Beginn und **Phasen wie in den KWS-Präsentationsvorlagen**: Ankommen, Heute im Angebot, Check-in, Impuls/Erklärung, Vor der praktischen Arbeit, Arbeitsphase (Pflicht, Zusatz, Material, Hilfe), Kurztest, Vortrag, Aufräumen + Dienste, Kartenquiz/Jeopardy, Abschluss, Pause – jeweils mit Minuten und Timer (Ei-Timer bei der Arbeitsphase, sonst Kreis-Timer; änderbar). Farbstreifen nach Folienart wie in der POTM (Info blau, allgemein grün, Arbeitsauftrag terrakotta). Neue Stunden beginnen mit dem üblichen Ablauf; Phasen ändern, verschieben, löschen, ergänzen. Die Summe der Minuten wird mit der Zeit laut Stundenplan verglichen, „aus Stundenplan“ setzt den Beginn.
- **Bausteine:** Ankommen, Vor der praktischen Arbeit, Aufräumen und Dienste einmal pflegen (Vorgabe aus den KWS-Vorlagen); Phasen ohne eigenen Text nehmen den Baustein.
- **Zeigen:** baut den Bildschirm der Phase in der Großen Ansicht – Hauptkarte links (Auftragskarte, Check-in, Schritte, Fragen), rechts Timer und Stundenablauf mit fester Anfangszeit (laufende Phase hervorgehoben); „Heute im Angebot“ zeigt den Ablauf groß. Am Tag der Stunde beginnt „Zeigen“ bei der Phase nach der Uhr, der Timer endet mit der Phase, und mit „Der Uhr folgen“ blättert die Stunde zur Anfangszeit jeder Phase weiter. Weiter/Zurück über die Leiste unten, **Bild ab/Bild auf (Presenter)** oder → ← (wenn kein Objekt gewählt ist). Quiz-Phasen öffnen den Fragensatz bzw. das Jeopardy-Spielbrett.
- **Stundenplan:** Gibt es für heute eine Stunde der Lerngruppe, zeigt die Leiste „Jetzt“ sie an und „Stunde zeigen“ (bzw. der automatische Wechsel) öffnet sie – vor den Bildschirm-Vorlagen. Neuer Bereich im Stundenplan wählbar: „Stunden“.
- **Import:** Stunden → Importieren nimmt JSON mit `lessons` (Format in `docs/IMPORT.md`); gleiche Lerngruppe und gleiches Datum ersetzen die vorhandene Stunde. So lässt sich eine Stunde direkt aus der Stundenplanung erzeugen.
- Gespeichert in `lessons` (`list`, `blocks`) und `screen.lesson` (gezeigte Stunde und Phase).

## Neu in 2.41.0

**Neuer Datenstand 23:** Ältere Fassungen würden Stundenplan und Delay-Cam-Objekt beim Speichern löschen; sie speichern deshalb nichts mehr, bis sie aktualisiert sind.

- **Stundenplan (`js/timetable.js`, neu; Datenmenü → Stundenplan):** Stundenzeiten („1. 7:45-8:35“) und Unterricht je Tag („Mo 1-3 Technik (8b), 4 Informatik (8b)“) als Text eintragen; die Vorschau ordnet jede Stunde einer Lerngruppe zu (nach der Klasse in Klammern, änderbar) und wählt den Bereich (automatisch: Sport → Teams, sonst Bildschirm; oder fest Stunden, Gruppen, Hallenpläne, Quiz). Dazu unterrichtsfreie Tage („22.12.2026, 23.12.2026–06.01.2027“). Gespeichert in `timetable` (`times`, `rows`, `free`, `mode`), mit Konto auf allen Geräten gleich.
- **Leiste „Jetzt“ unter der Kopfzeile:** laufende Stunde (ab 5 Minuten vor Beginn) bzw. die nächste in den kommenden 90 Minuten, mit den Bildschirm-Vorlagen des Tages als Knöpfe (Name enthält Datum und Klasse, z. B. „7ab Technik 10.12. 1 Ablauf“, sortiert nach der Nummer) und „Stunde öffnen“ (Lerngruppe wählen, Bereich öffnen, Vorlage 1 laden). **Automatisch wechseln** (Einstellung im Stundenplan): beim Öffnen der App und zu Beginn jeder Stunde – nicht, wenn die App über einen Direktlink geöffnet wurde, ein Fenster offen ist, Quiz, Jeopardy oder Delay-Cam laufen oder in den letzten 90 s jemand getippt hat. In der Großen Ansicht ist die Leiste ausgeblendet.
- **Offline bereit (`js/offline.js`, neu; `js/cloudimages.js`, `js/images.js`):** Mit Konto werden jetzt alle verwendeten Bilder (Quiz, Hallenpläne) vorab aufs Gerät geholt, nicht erst beim ersten Zeigen – fällt das Internet aus, läuft der Unterricht weiter (App-Dateien speichert ohnehin der Service Worker, die Daten liegen auf dem Gerät). Die Leiste zeigt „offline bereit“ bzw. was fehlt; Details im Datenmenü unter „Offline bereit?“.
- **Delay-Cam als Bildschirm-Objekt (`js/delaycam.js`, `js/screen.js`):** unter *Anzeige* in der Leiste; Verzögerung, Rück-/Frontkamera und „Kamera starten“ im Objekt, das laufende Bild mit allen Knöpfen (Pause, Zeitlupe, Einzelbilder, Spiegeln, Live-Bild, Kamerawechsel) im Objekt, „Vollbild“ macht es bildschirmfüllend. Qualität, Bilder/s, Spiegeln am Zahnrad (je Gerät). Höchstens eine Kamera gleichzeitig; das Bild bleibt auf dem Gerät (andere Geräte sehen nur das Objekt). Der Bereich Delay-Cam entfällt; die alte Adresse `#/delaycam` setzt das Objekt auf den Bildschirm. Neuer Objekttyp `dcam`.
- **Ei-Timer bei Arbeitsaufträgen:** Auftragslinks (`#/bildschirm?a=…`) setzen den Ei-Timer statt des Kreis-Timers; der Stundenablauf („Timer stellen“) nimmt jetzt auch einen Ei-Timer. Beim Umstieg auf Datenstand 23 bekommen gespeicherte Anordnungen und Vorlagen mit Auftragskarte (ohne eigene Überschriften wie „Aufräumen“/„Dienste“) einmalig den Ei-Timer; Aufräumen + Dienste und alle anderen behalten den Kreis-Timer.
- **Kreis-Timer neu gestaltet:** weißer Rand mit 12 Punkten, getönte Spur, ablaufender Sektor in der Farbe der Restzeit, innen eine weiße Scheibe mit großer Restzeit und „von 10:00“, ein Knopf an der Sektorkante. Die Restzeit verdeckt den Sektor nicht mehr.

## Neu in 2.40.0

**Neuer Datenstand 22:** Ältere Fassungen würden das neue Objekt beim Speichern löschen; sie speichern deshalb nichts mehr, bis sie aktualisiert sind.

- **Check-in als Bildschirm-Objekt (`js/checkin.js`, neu; `js/widgets.js`):** Erster Schritt, um PowerPoint abzulösen. Alle Check-ins aus den KWS-Präsentationen und -Vorlagen sind eingebaut – 20 Stimmungsbilder mit Skala 1–5 (Smileys, Grimassen, Werkstatt, Monster, Lampe, Ballon, Rakete, Segelboot, Eis, Pflanze, Mochi, Getränk, Urlaub, Dino, Kartoffel, Katze, Kino, Ladebalken, Pizza, Tierbild), 3 mit Material (Tierkarten, Wetter- und Akku-Klammerkarte), 45 Entweder–oder und 35 offene Fragen aus `Check-in_Fragen.md`, jeweils mit Frage, Bild und Ablaufhinweis wie auf der Folie. Die Bilder (eigene Zeichnungen) liegen als WebP in `checkin/` und werden für den Offline-Betrieb gespeichert.
- **Zufall und Typen:** „Zufall“ zieht einen Check-in; ohne Wiederholung, bis alle einer Auswahl dran waren („noch 12 von 45 neu“), Pfeil zurück zum vorigen. Knöpfe oben am Objekt bzw. Einstellungen: *Abwechselnd* (Standard: Stimmungsbild und Frage wechseln sich ab, wie in der Planung vereinbart; Material nur auf Wunsch), *Stimmung*, *Entweder–oder*, *Frage*, *Alle*, dazu in den Einstellungen *Nur mit Material*, *Fragen* und *Nur eigene*. Fachfragen wählbar (Technik, Informatik, beide, keine). Eigene Check-ins: eine Zeile je Check-in, „Frage | A | B“ wird zu Entweder–oder (Idee nach digitaler-stuhlkreis.de). „Bestimmten Check-in zeigen“ wählt gezielt einen aus der Liste.
- **Direktlink:** `#/bildschirm?checkin=wechsel&ansicht=gross` öffnet den Bildschirm mit einem frisch gezogenen Check-in (statt `wechsel` auch `skala`, `material`, `eo`, `frage`, `fragen`, `alle`, `eigen`); „Rückgängig“ holt den bisherigen Bildschirm zurück, schon Gezogenes bleibt gemerkt.

## Neu in 2.39.0

- **Auftragskarte im Stil der Hilfehefte (`js/widgets.js`, `styles.css`):** Schritte als graue Karten mit gelber Nummer und dunkelblauem Text; steht am Zeilenanfang eine Nummer („6. Bug feilen“), wird sie übernommen – so passen die Nummern zum Hilfeheft, und die doppelte Nummer („1. 1. …“) entfällt. Zusatz als grüne, Hilfe als blaue Karte. Der Name des Objekts steht als Überschrift oben (außer beim Standardnamen „Auftragskarte“).
- **Werkzeugbilder (`js/toolart.js`, neu):** Material und Werkzeug erscheinen als Kacheln mit Bild – standardmäßig an, abschaltbar im Zahnrad („Bilder zu Material und Werkzeug zeigen“, Feld `pics: false`). Erkannt werden u. a. Raspel, Feile, Feinsäge, Laubsäge, Laubsägetischchen, Schraubstock, Schraubzwinge, Winkel, Stahlmaßstab, Zollstock, Bleistift, Schablone, Schleifpapier, Tischbohrmaschine, Akkuschrauber, Bohrer, Hammer, Leim, Pinsel/Lack, Schutzbrille, Vorstecher, Rundstab/Dübel, Brett/Holz, Schraubendreher, Zange, Schere, Cutter, Laptop, Tablet, Hilfeheft, Arbeitsblatt, Stift; Unbekanntes bekommt eine Kiste. Eigene Zeichnungen, fachlich geprüft (Feinsäge schneidet auf Stoß, die Zähne der Laubsäge zeigen zum Griff). Mehrere Teile in einer Zeile („Raspel, Feile“) werden getrennt.
- **Ganze Fläche nutzen:** Die Schrift wächst, bis die Karte gefüllt ist (Halbierungssuche 10–72 px, danach jede Spalte bis 1,6-fach für sich); vorher blieb bei kurzen Aufträgen viel Platz leer. Am Handy (Objekte untereinander) bleibt die Schrift fest.
- **Fehler behoben:** Das Bearbeiten-Fenster kürzte Zeilen weiter auf 80 Zeichen, obwohl die Karte seit 2.38.0 160 zeigt.

## Neu in 2.38.0

**Neuer Datenstand 21:** Ältere Fassungen würden überzählige Vorlagen beim Speichern löschen; sie speichern deshalb nichts mehr, bis sie aktualisiert sind.

- **Bis zu 100 Bildschirm-Vorlagen (`js/screen.js`, `js/store.js`):** statt 40 – Stunden werden jetzt je Phase vorbereitet (Ablauf, Arbeitsphase, Aufräumen und Dienste …), die Arbeitsphasen laufen nicht mehr über PowerPoint.
- **Auftragskarte (`js/widgets.js`):** Zeilen bis 160 Zeichen statt 80 – längere Arbeitsschritte wurden bisher ohne Hinweis abgeschnitten. Neu `heads` (`{ must, extra, material, help }`): eigene Überschriften statt „Pflicht / Zusatz / Material / Hilfe“, z. B. „Aufräumen“ und „Dienste“ (über Import oder Vorlage; das Bearbeiten-Fenster lässt sie stehen).

## Neu in 2.37.0

- **Auftrag direkt im Link (`js/links.js`, `js/screen.js`):** `#/bildschirm?a=…&ansicht=gross&start=1` zeigt Auftragskarte (Pflicht, Zusatz, Material, Hilfe) und Kreis-Timer, ohne dass vorher eine Vorlage angelegt sein muss – und ohne Anmeldung. `a` ist ein kleines JSON (`t` Titel, `p` Pflicht, `z` Zusatz, `m` Material, `h` Hilfe – Zeilen mit `\n` –, `s` Sekunden), mit deflate-raw gepackt und base64url-kodiert; so bleibt der Link auch bei langen Aufträgen etwa 500 Zeichen kurz. Lesbar geht es auch: `pflicht=`, `zusatz=`, `material=`, `hilfe=`, `timer=` (Minuten oder mm:ss), `titel=`. Der bisherige Bildschirm lässt sich über „Rückgängig“ zurückholen. In KWS erzeugt `KlassenKompass-Link einbauen.py` diese Links aus der Arbeitsfolie der PowerPoint-Präsentation.
- **Ein Fenster statt vieler Tabs (`manifest.webmanifest`, `js/links.js`):** `launch_handler` mit `focus-existing`. Ist KlassenKompass als App installiert und geöffnet, landen Links (z. B. aus PowerPoint) im offenen App-Fenster statt in einem neuen Tab (Chrome/Edge mit Link-Erfassung für installierte Apps); die App übernimmt den Link über `launchQueue`.

## Neu in 2.36.0

**Neuer Datenstand 20:** Ältere Fassungen würden überzählige Vorlagen beim Speichern löschen; sie speichern deshalb nichts mehr, bis sie aktualisiert sind.

- **Bis zu 40 Bildschirm-Vorlagen (`js/screen.js`, `js/store.js`):** statt 12 – damit jede Stunde eine eigene Vorlage für ihren Direktlink haben kann (z. B. „T7 10.12. Arbeitsphase“). Alte Vorlagen nach der Stunde löschen.

## Neu in 2.35.0

- **Direktlinks (`js/links.js`, neu):** Ein Link öffnet gleich das Richtige – gedacht für PowerPoint-Folien (Text markieren, Strg+K, Link einfügen; in der Bildschirmpräsentation genügt ein Klick).
  - `…/klassenkompass/#/bildschirm?vorlage=Arbeitsphase&ansicht=gross` lädt die Bildschirm-Vorlage (Auftragskarte, Timer, Anordnung …) und zeigt sie in der Großen Ansicht; mit `&start=1` laufen ihre Timer sofort los.
  - `#/quiz?satz=Werkzeugkunde` wählt den Fragensatz samt Quiz-Klasse und verknüpfter Lerngruppe (gestartet wird nicht von selbst, damit Fehlende markiert werden können).
  - `#/jeopardy?brett=Holz` wählt das Spielbrett.
  - Gefunden wird nach Name (Groß-/Kleinschreibung egal) oder Kennung. Auf einem frisch geöffneten Gerät mit Konto wartet die App bis zu 12 s auf den Abgleich; fehlt das Ziel dann noch, erscheint ein Hinweis. Danach verschwindet der Zusatz aus der Adresse, damit Neuladen nichts zurücksetzt. Wird eine Vorlage oder ein Fragensatz umbenannt, passt der alte Link nicht mehr.
- **Link kopieren:** Ketten-Knopf neben jeder Vorlage (Bildschirm → Vorlagen) sowie „Link“ neben dem Fragensatz (Quiz) und dem Spielbrett (Jeopardy). Der kopierte Bildschirm-Link enthält `&ansicht=gross`.
- Hinweis: Der Link öffnet sich im Standardbrowser des Präsentationsrechners – dort muss man mit dem Konto angemeldet sein, sonst fehlen Vorlagen und Fragensätze. Echter Vollbild braucht einen Klick (Browser-Regel); die Große Ansicht füllt das Fenster, F11 macht es ganz groß.

## Neu in 2.34.0

- **Kein Sync-Konflikt mehr bei der Ruhe-Welt (`js/widgets.js`, `js/account.js`):** Das messende Gerät schrieb bei jedem neuen Bewohner (alle paar Sekunden) die Anzahl ins Konto – hatte das andere Gerät gleichzeitig etwas geändert, kam der Konflikt-Dialog. Anzahl und Flucht laufen jetzt über den Funkkanal (alle 5 s und bei jeder Änderung, mit Zeitstempel `cat`; der neueste Stand gilt) und gehen erst mit der nächsten echten Änderung ins Konto. Ohne Funkkanal wie bisher über das Konto.
- **Zusammenführen statt nachfragen (`js/merge.js`, neu):** Weichen zwei Stände ab, führt die App sie anhand des zuletzt gemeinsamen Stands zusammen – je Feld, Listen (Lerngruppen, Pläne, Fragen, Bildschirm-Objekte …) je Eintrag. Der Dialog kommt nur noch, wenn dasselbe Feld auf beiden Geräten unterschiedlich geändert wurde. Die Auswahl je Gerät (aktive Lerngruppe, Hallenplan, Quiz-Klasse) und der Bildschirm lösen keinen Dialog mehr aus; dort gilt die Fassung dieses Geräts.
- **Fehler behoben: Zusammenführen des Bildschirms griff nie (`js/account.js`):** Der Vergleich „alles außer Bildschirm“ setzte dafür einen neuen Standard-Bildschirm mit zufälligen Kennungen ein – die Stände galten deshalb immer als verschieden, und jede Überschneidung endete im Dialog.
- **Gemeinsamer Stand übersteht das Neuladen (`js/account.js`):** Der zuletzt abgeglichene Stand liegt verschlüsselt (Kontoschlüssel) in IndexedDB; vorher nur im Arbeitsspeicher – nach dem Neuladen (z. B. Handy aus dem Ruhezustand) war kein Zusammenführen möglich.
- **Nichts geht beim Senden verloren (`js/account.js`):** Wird während des Speicherns im Konto weiter getippt, bleibt der Stand „geändert“ und geht beim nächsten Abgleich mit.
- **Prüfung `tools/sync-test.mjs`:** zwei nachgestellte Geräte gegen einen nachgebauten Speicher (Ruhe-Welt mit Handy-Mikrofon, Neuladen, verschiedene und gleiche Lerngruppe). Aufruf: `node tools/sync-test.mjs`.

## Neu in 2.33.0

- **Pegel vom Handy über die Sofort-Verbindung (`js/widgets.js`, `js/micsync.js`):** Das Handy schickt jeden Messwert (alle 0,1 s) verschlüsselt über den Funkkanal statt alle 0,3 s über die Tabelle `live_mic`. Der Beamer spielt mit kleinem Puffer (Start 0,25 s, wächst bei Bedarf) ab – etwa 0,2–0,4 s hinter dem Handy statt 1,3–2 s. Die Tabelle bleibt als Rückfall (jede Sekunde). `tools/micsync-test.mjs` prüft beide Wege.
- **Änderungen am Bildschirm sofort mitschicken (`js/account.js`):** Nach jeder Änderung geht der Bildschirm verschlüsselt über den Funkkanal an die anderen Geräte (etwa 0,1 s); gespeichert wird wie bisher im Konto. Weichen zwei Stände nur im Bildschirm ab, werden sie je Objekt zusammengeführt statt nachzufragen.
- **Gemeinsamer Start von Animationen (`js/widgets.js`):** Ziehen, Rollen, Glücksrad und die Flucht in der Ruhe-Welt beginnen mit verbundenem zweitem Gerät kurz in der Zukunft (0,2 bzw. 0,4 s, gemeinsame Uhr) – so laufen sie überall im selben Moment.
- **Handy: „Senden beenden“ (`styles.css`):** kurzer Knopf „Stopp“ mit rotem Aufnahmepunkt statt umbrechendem Text.

## Neu in 2.32.3

- **Handy-Mikrofon: erst umstellen, wenn es läuft (`js/widgets.js`):** Beim Test im eingebauten Browser (dort ist das Mikrofon gesperrt) stellte sich das Objekt schon auf „Handy als Mikrofon“ um, bevor das Mikrofon lief – der Beamer hätte dann vergeblich gewartet. Jetzt wird erst umgestellt, wenn das Handy wirklich misst und sendet. Der Hinweis nennt den Knopf „Hier messen“.

## Neu in 2.32.2

- **Handy-Mikrofon ohne Umstellen (`js/widgets.js`):** Startet man in der Handy-Ansicht (Objekte untereinander) bei Arbeitsform, Lautstärke-Ampel oder Ruhe-Welt das Mikrofon und ist angemeldet, misst das Handy für alle Geräte: Das Objekt stellt sich von selbst auf „Handy als Mikrofon“ um und sendet die Lautstärke; der Bildschirm am Beamer übernimmt sie sofort, ohne Umstellen am Zahnrad. Der Knopf heißt dort „Hier messen“. Am PC startet „Mikrofon starten“ weiter das eigene Mikrofon.

## Neu in 2.32.1

- **Sofort-Abgleich startet zuverlässig (`js/account.js`):** War die Anmeldung beim Öffnen des Bildschirms noch nicht fertig geladen, wurde der Funkkanal nie aufgebaut (es blieb bei der Abfrage alle 2 s). Jetzt holt jede Abfrage den Verbindungsaufbau nach; die erste Abfrage kommt nach 1 s.

## Neu in 2.32.0

- **Sofort-Abgleich zwischen Geräten (`js/account.js`):** Bisher fragte der geöffnete Bildschirm alle 2 s die Versionsnummer im Konto ab – Änderungen vom Handy kamen nach etwa 1–3 s an. Jetzt meldet jedes Gerät nach dem Speichern über den Funkkanal von Supabase (Realtime „Broadcast“ per WebSocket, Kanal `kk-<Kontokennung>`) nur die neue Versionsnummer; die anderen Geräte holen den Stand sofort. Gemessen: Meldung in etwa 20 ms; insgesamt meist unter 1 s (Speichern, Meldung, Laden, Entschlüsseln). Im Kanal stehen keine Inhalte, die Daten laufen weiter verschlüsselt über das Konto. Am Bildschirm wird außerdem nach 80 ms statt 300 ms gespeichert. Rückfall ohne Funkkanal: Abfrage alle 2 s (mit Funkkanal zur Sicherheit alle 15 s); bei Abbruch neuer Verbindungsversuch mit wachsendem Abstand. Kommt während eines Abgleichs eine Meldung oder Änderung, läuft danach gleich noch einer. Keine Änderung an der Datenbank nötig.

## Neu in 2.31.8

**Neuer Datenstand 19:** Ältere Fassungen würden eine Ruhe-Welt beim Speichern löschen; sie speichern deshalb nichts mehr, bis sie aktualisiert sind.

- **Fehler behoben: Ruhe-Welt wurde nicht abgeglichen (`js/store.js`):** Die Objekt-Art `calm` fehlte in der Liste der bekannten Objekte (`WIDGET_TYPES`). Folgen: Beim Senden ergab der Fingerabdruck „keine Änderung“ (die Ruhe-Welt wurde dabei aussortiert), also ging nichts ans Konto; beim Empfangen und Neuladen verschwand sie, und als Favorit ließ sie sich nicht speichern. Geprüft: Alle 23 Objekt-Arten der Leiste überstehen jetzt Laden, Abgleich und Favoriten.

## Neu in 2.31.7

- **„Psst“ natürlicher (`js/sound.js`):** Neu aufgebaut wie ein geflüstertes „Psst“: „P“ als kurzer, weicher Luftstoß, dann ein helles „sss“ aus reinem weißem Rauschen (Hochpass, Betonung um 6,8 kHz, leicht abwärts wandernd, mit unruhigem Atem), eine kurze Pause und ein knackiges „t“. Keine tiefen Rauschanteile mehr (die klangen nach Wind), kaum Hall, Lautstärke so, dass nichts übersteuert.

## Neu in 2.31.6

- **Eigene Leise-Töne (`js/sound.js`, `js/widgets.js`):** Vier neue, klanglich aufwendige Töne für „zu laut“ – anders als Timer-Ende und Ruhezeichen: **Leiser bitte (Kalimba)** (vier Kalimba-Töne abwärts A5–E5–C5–A4, leiser werdend, mit weichem Bass), **Psst** (gehauchtes Rauschen mit wanderndem Klangfilter und leisem „t“), **Sonar mit Echo** (klarer Ping, dumpfer werdende Echos) und **Weltraum-Schimmer** (zwei verstimmte Klänge gleiten abwärts, darüber Glitzer). Mit Obertönen, weichen Hüllkurven und künstlichem Raumhall (Faltung). Standard ist jetzt „Leiser bitte (Kalimba)“ – in der Ruhe-Welt auch für bestehende Objekte, solange dort nicht bewusst ein anderer Ton gewählt wurde (`toneChosen`); bei neuen Lautstärke-Ampeln und Arbeitsformen mit Mikrofon ebenfalls. Die Töne stehen in allen Tonauswahlen zur Verfügung.

## Neu in 2.31.5

- **Ruhe-Welt auf allen Geräten gleich (`js/widgets.js`):** Bisher zählte jedes Gerät die Bewohner selbst. Jetzt zählt das Gerät, dessen eigenes Mikrofon misst (bei „Handy als Mikrofon“ das sendende Handy), und schreibt Anzahl (`cn`) und Zeitpunkt der letzten Flucht (`cfled`) ins Objekt; alle anderen Geräte zeigen diesen Stand über das Konto (etwa 1–3 s später), lassen neue Bewohner hereinschwimmen und spielen die Flucht samt Signalton nach. Das sendende Handy spielt selbst keinen Ton. Gezählt wird nur im Zeittakt, nicht beim Neuzeichnen (sonst ging eine Flucht ohne Ton verloren). Eine andere Welt am Zahnrad beginnt wieder bei 0.
- **Ruhe-Welt auf dem Handy sichtbar:** In der Handy-Ansicht richten sich Objekte nach ihrem Inhalt; die Ruhe-Welt hatte keine eigene Höhe und war nur 2 Pixel hoch – deshalb war auch „Hier messen“ (Handy als Mikrofon) nicht erreichbar. Jetzt hat sie dort eine feste Höhe (bis 380 px, über die ganze Breite).

## Neu in 2.31.4

- **Ruhe-Welt im Dunkelmodus lesbar (`styles.css`):** Die Leiste unten erbte im Dunkelmodus die helle Textfarbe (hell auf hell). Jetzt feste Farben: im Ozean dunkle Schrift auf heller Leiste, im Weltall helle Schrift auf dunkler Leiste – auch Knöpfe, Pegel und Handy-Hinweis. Längere Hinweise dürfen zwei Zeilen lang sein statt abgeschnitten zu werden.

## Neu in 2.31.3

- **Mochi-Timer neu (`js/timerart.js`, `js/screen.js`):** Das Mochi wird jetzt von einer Seite her gegessen (schräg von rechts oben nach links unten), in 12 Bissen mit gezackter Bisskante – es bleibt immer ein zusammenhängendes Stück übrig, nichts schwebt mehr in der Luft. Jeder neue Durchlauf (Start nach dem Zurücksetzen bzw. nach Ablauf, oder „Zurücksetzen“) zeigt eine zufällige Variante: 8 Farben (Sakura, Matcha, Klassisch, Mango, Ube, Schoko, Pfirsich, Himmel), 8 Gesichter (fröhlich, große Augen, müde, staunend, zwinkernd, Katzenmund, lachend, Sternenaugen) und manchmal eine Verzierung (Blatt, Erdbeere, Sesam, Blüte). Pause und Weiterlaufen behalten die Variante (`vseed` am Timer, auf allen Geräten gleich).

## Neu in 2.31.2

- **Ruhe-Welt mit Signalton (`js/widgets.js`):** Verschwinden die Fische bzw. Aliens wegen Lärm, erklingt einmal ein Ton als Zeichen, wieder leiser zu werden (Standard: Klangschale, 80 %). Er wiederholt sich nicht, solange es laut bleibt – erst wieder, wenn neue Bewohner gekommen und erneut verjagt worden sind. Am Zahnrad: Ton an/aus, Klang (mit Probehören) und Lautstärke; er erklingt auf dem Gerät mit dem Bildschirm, wenn „Töne an“ eingeschaltet ist.

## Neu in 2.31.1

**Neuer Datenstand 18** (Favoriten): Ältere Fassungen speichern danach nichts mehr ins Konto, bis sie aktualisiert sind.

- **Objekte ohne Titelzeile (`js/screen.js`, `styles.css`):** Die Kopfzeile mit Titel entfällt; Stern, Zahnrad und Papierkorb schweben klein oben rechts und erscheinen beim Darüberfahren, beim Antippen bzw. wenn das Objekt ausgewählt ist (auf dem Handy immer). Der Inhalt hat dadurch mehr Platz; der Titel bleibt als Name für Vorleseprogramme (`aria-label`).
- **Ein Objekt füllt die Große Ansicht:** Ist in der Großen Ansicht nur ein Objekt auf dem Bildschirm, füllt es ohne Rahmen, Schatten und Ecken das ganze Fenster (`.stage-wrap.solo`, Bühne fest über dem Fenster); Inhalt wächst über die Containergrößen mit.
- **Favoriten (`screen.favs`):** Der Stern an einem Objekt speichert es samt Einstellungen und Größe unter einem Namen (höchstens 24). Favoriten stehen ganz oben in der Leiste („Favoriten“); ein Klick setzt eine frische Kopie auf den Bildschirm (Zeit zurückgesetzt, nichts gezogen), × entfernt den Favoriten nach Rückfrage. Mit Konto auf allen Geräten.
- **Fehler behoben:** Bei Timern mit „Am Ende ziehen“ stand vor dem Ende ein leeres Kästchen.

## Neu in 2.31.0

**Neuer Datenstand 17** (Ordnungsdienste je Lerngruppe): Ältere Fassungen speichern danach nichts mehr ins Konto, bis sie aktualisiert sind.

- **Ordnungsdienste je Lerngruppe mit Wechsel (`js/widgets.js`, `js/store.js`):** Bei einer Lerngruppe gehören die Dienste jetzt zur Lerngruppe (`duties[Kennung]`: Liste, Wechsel, Wochentag, Reihenfolge, Fehlende überspringen) und bleiben erhalten, auch wenn das Objekt gelöscht wird; jedes Dienste-Objekt dieser Lerngruppe zeigt sie. Wechsel: nur mit „Weiter“, jeden Schultag (Mo–Fr), jede Woche oder alle zwei Wochen an einem Wochentag; Reihenfolge reihum oder gemischt (jede Runde neu gemischt, trotzdem jeder einmal). Wer dran ist, wird aus dem Datum berechnet (Wechsel seit `anchor` + Verschiebung `base` durch „Weiter“/„Zurück“) – auf allen Geräten gleich, ohne zu speichern. Fehlende („fehlt heute“) werden übersprungen, die Nächsten springen ein (↺). Unten steht der nächste Wechsel. Bei Tieren und Nummern bleibt alles im Objekt wie bisher. Bestehende Dienste-Objekte übernehmen ihre Liste beim nächsten Speichern am Zahnrad.
- **Neue Timer: Mochi und Maus mit Käse (`js/timerart.js`, `js/screen.js`):** Mochi wird Biss für Biss gegessen (13 Bisse, am Ende „Lecker!“), die Maus knabbert den Käse von rechts nach links und rückt nach; am Ende ist sie satt und schläft. Eigene Zeichnungen, als Darstellung am Zahnrad oder direkt in der Leiste („Mochi-Timer“, „Mäuse-Timer“).
- **Am Ende ziehen (alle Timer):** Am Zahnrad „Am Ende ziehen: ein Kind / eine Gruppe“ aus einer Lerngruppe. Ist die Zeit um, steht das Ergebnis groß im Timer. Gezogen wird mit einem Zufallswert aus Timer und Endzeit – auf allen Geräten dasselbe Ergebnis, ohne zu speichern; Fehlende werden übersprungen.
- **Ruhe-Welt: Ozean und Weltall (`js/calmart.js`, `js/widgets.js`, `styles.css`):** Neues Objekt mit Mikrofon (dieses Gerät oder Handy). Solange es leiser als die Grenze ist, kommt alle paar Sekunden ein Bewohner dazu – im Ozean Fische, Qualle, Krabbe, Schildkröte, Seepferdchen, Kugelfisch, Krake, Seestern, Wal; im Weltall Ufos, Aliens, Raketen, Komet, Astronaut, Satellit, Weltraum-Wesen, Planet. Ist es zu laut, schwimmen bzw. fliegen alle davon (oder die Hälfte). Am Zahnrad: Welt, Mikrofon, Grenze, Takt (4–60 s), Höchstzahl, Verhalten bei Lärm. Der Stand gilt nur für das Gerät mit dem Bildschirm.

## Neu in 2.30.1

- **Timer zeigen auf allen Geräten dieselbe Zeit (`js/clock.js`, `js/screen.js`, `js/widgets.js`, `js/app.js`):** Timer, Stundenablauf, Stationen, Glücksrad und Zufallsauswahl speichern feste Zeitpunkte; jedes Gerät rechnete sie bisher mit seiner eigenen Uhr um. Geht eine Uhr vor (gemessen: ein PC 5,5 s), zeigte das Gerät entsprechend weniger an. Jetzt misst jedes Gerät beim Start die Abweichung seiner Uhr zur Uhr des Webservers (Kopfzeile „Date“ einer Anfrage an die eigene Seite, mehrere Messungen, Genauigkeit etwa eine Anfragedauer) und rechnet ab dann mit der korrigierten Zeit (`clockNow()`); alle 30 Minuten wird nachgemessen, die letzte Messung bleibt bis zu 12 Stunden gespeichert (`klassenkompass.clock`). Der Supabase-Server gibt seine Uhrzeit nicht an den Browser heraus, deshalb die eigene Seite als Zeitquelle.
- **Knopf „Kompakt“ statt „Fernbedienung“ (`js/screen.js`):** Der Abgleich mit dem Beamer läuft immer, solange der Bildschirm offen ist; der Knopf schaltet nur die kompakte Ansicht am Handy. Der alte Name ließ vermuten, er sei für das Steuern nötig.

## Neu in 2.30.0

**Neuer Datenstand 16** (Tier-Sammelalbum): Ältere Fassungen speichern danach nichts mehr ins Konto, bis sie aktualisiert sind.

- **Keine unnötigen Sync-Konflikte mehr (`js/account.js`):** Jeder abgeglichene Stand bekommt einen Fingerabdruck (`meta.base`, aus dem normalisierten Stand). „Geändert“ heißt nur noch: Der jetzige Inhalt weicht davon ab – ein Speichern ohne inhaltliche Änderung zählt nicht. Hat ein anderes Gerät gespeichert und dieses Gerät gilt als geändert, vergleicht die App beide Inhalte; sind sie gleich (z. B. dieselbe Änderung auf beiden Geräten), übernimmt sie still den Stand des Kontos statt den Konflikt-Dialog zu zeigen. Vorher erschien der Dialog z. B. nach dem Neuladen, obwohl beide Stände gleich waren.
- **„Neu laden“ zuverlässig (`js/app.js`, `js/ui.js`):** Der Hinweis auf eine neue Version erscheint auch, wenn sie beim Öffnen schon bereitliegt, bleibt stehen (`toast(…, { sticky: true })`), kommt nach dem Schließen eines Dialogs wieder (ein offener Dialog sperrt den Rest der Seite – vorher ging der Klick ins Leere) und steht zusätzlich in der Fußzeile („Neue Version – jetzt laden“). Greift die neue Version nicht binnen 4 s, lädt die Seite trotzdem neu. Lange offene Seiten (Beamer) sehen stündlich nach einer neuen Version.
- **Bildschirm zeichnet schonend neu (`js/screen.js`):** Ändert sich ein Objekt, wird nur dieses ersetzt (`patchStage`, Vergleich je Objekt); Kopf und Leiste werden getrennt verglichen. Laufende Animationen anderer Objekte (Mischen, Konfetti, Schlüpfen, Glücksrad) springen nicht mehr neu an, Eingaben bleiben erhalten.
- **Zufallsauswahl: Rollen (`js/widgets.js`, `styles.css`):** vierte Art „Rollen“: Jede Gruppe der Einteilung bekommt per Los ihre Rollen (Standard Zeitwächter, Schreiber, Sprecher, Materialchef; am Zahnrad 2–8 eigene Rollen, `roleList`). Niemand bekommt dieselbe Rolle wie beim letzten Mal, wenn es sich vermeiden lässt (`lastRole`); Kinder ohne Rolle stehen klein darunter. Karten in Gruppenfarbe, Schrift passt sich an, damit alle Karten sichtbar sind.
- **Zufallsauswahl: faire Auswahl über mehrere Stunden (`fair`, Standard an):** Das Objekt zählt je Liste, wie oft wer gezogen wurde (`hist`); Seltenere haben eine deutlich höhere Chance (Gewicht 1 : 4 : 9 : 16). Unter „Zuletzt“ (`recent`) stehen die letzten Ziehungen; × legt jemanden zurück (Topf und Zählung). Am Zahnrad: „Zählung und ‚Zuletzt‘ zurücksetzen“.
- **Stundenablauf steuert den Bildschirm:** Phasen werden jetzt in Zeilen bearbeitet (Minuten, Name, Arbeitsform, „Timer“). Beginnt eine Phase mit Arbeitsform, stellt sich die Arbeitsform auf dem Bildschirm um; mit „Timer“ läuft der erste Timer (Digital oder Kreis, sonst das Ei) bis zum Ende der Phase. Nur beim Wechsel, nicht beim Öffnen mitten in einer Phase. In der Liste zeigen ein farbiges Symbol und eine Uhr, was die Phase einstellt.
- **Handy als Fernbedienung (`js/account.js`, `js/screen.js`, `js/widgets.js`):** Solange der Bildschirm offen ist, sendet das Gerät Änderungen nach 0,3 s und fragt alle 2 s nur die Versionsnummer im Konto ab (`watchRemote`); Änderungen vom Handy erscheinen so nach etwa 1–3 s am Beamer. Auf dem Handy zeigt „Fernbedienung“ jedes Objekt kompakt mit seinen Knöpfen (große Bilder ausgeblendet, Glücksrad mit Knopf „Drehen“). Ziehen und Drehen, die von einem anderen Gerät kommen, laufen am Beamer ab dem Eintreffen mit Animation. Ohne Konto weist die Ansicht auf die Anmeldung hin.
- **Tier-Sammelalbum (`js/screen.js`, `js/hatch.js`, `js/store.js`):** Schlüpft beim Ei-Timer ein Tier, kommt es ins Album der gewählten Lerngruppe (`screen.album`); unter dem Ei steht „Album n/30“. Das Album zeigt gefundene Tiere mit Namen und die übrigen als Schatten, umschaltbar je Lerngruppe, mit „Album dieser Lerngruppe leeren“.

## Neu in 2.29.1

- **Ei-Timer ohne Punkt in der Mitte (`js/screen.js`, `styles.css`):** Delle, angehobene Schalenstücke und das dunkle Loch an der Pickstelle entfallen; dort bleibt nur ein feiner, lockerer Stern aus fünf Haarrissen, und der Ring beginnt dünner. Die Splitter am Ring sind helle Schalenstückchen mit feiner Kontur statt dunkler Punkte.

## Neu in 2.29.0

- **Realistischere Risse im Ei-Timer (`js/screen.js`, `styles.css`):** Statt acht gleichmäßiger Zickzacklinien entstehen feine, unregelmäßige Risse, die zur Spitze hin dünner werden und Stück für Stück weiterlaufen. Ablauf über die Laufzeit: Zuerst springt eine Pickstelle sternförmig (mit leichter Delle), dann läuft von ihr ein Riss als Ring um das Ei nach links und rechts – leicht nach unten gewölbt, wie um ein rundes Ei herum –, und von ihm zweigen Haarrisse nach oben und unten ab, manche mit Seitenast. Zum Schluss heben sich kleine Schalenstücke an der Pickstelle, sie bricht zu einem Loch auf, und am Ring platzen Splitter ab. Jeder Riss hat darunter eine helle Bruchkante. In den letzten 3 Sekunden glühen die Risse wie bisher. Die Risse werden einmal mit festem Startwert erzeugt (`EGG`), sehen also auf allen Geräten gleich aus. Beim Schlüpfen bricht die Schale genau entlang des Rings: Unterschale und Deckel haben denselben unregelmäßigen Rand. `setCracks` blendet jedes Rissstück in seinem Zeitabschnitt ein (`data-fade`) und schreibt nur bei Änderungen. Kein neuer Datenstand.

## Neu in 2.28.0

- **Zufallsauswahl: Person, Gruppe oder Zahl (`js/widgets.js`, `styles.css`, `js/screen.js`):** Oben im Objekt steht ein Umschalter „Person | Gruppe | Zahl“ (`what`). *Person* zieht wie bisher ein Kind der Lerngruppe (ohne „fehlt heute“) oder ein Tier des Kartenquiz. *Gruppe* lost unter den Gruppen bzw. Teams der Einteilung aus dem Bereich Gruppen (Gruppe 1 = Team 1; bei Sport heißen sie Teams); die Karte trägt die Gruppenfarbe, darunter stehen die anwesenden Kinder. Beim Losen legt die App die Einteilung an bzw. gleicht sie an die Anwesenheit an (`groups.ensureTeams`), wie beim Öffnen von Gruppen. *Zahl* zieht aus einem Bereich von … bis (`lo`, `hi`, höchstens 1000 Zahlen, Standard 1–30) und zeigt die Zahl als Kugel. Vor dem Ergebnis wird etwa 2 s gemischt – die Felder wechseln erst schnell, dann langsamer, mit Klicken –, dann springt das Ergebnis mit Konfetti und Ton auf. Das Mischen (`roll`: Start, Dauer, Zufallswert) läuft auf allen Geräten gleich. Am Zahnrad: was gezogen wird, Liste bzw. Lerngruppe bzw. Zahlenbereich, wie viele auf einmal (1–6), „Ohne Wiederholung“ (`noRepeat`, Standard an), „Vor dem Ergebnis kurz mischen“ (`anim`) und „Klicken und Ton“ (`sound`). Ältere Objekte mit „Nummern“ werden als Zahl 1 bis Anzahl gelesen. Bei „Bewegung reduzieren“ entfällt das Mischen. Kein neuer Datenstand.
- **Ei-Timer schlüpft schöner (`js/screen.js`, `styles.css`):** In den letzten 10 Sekunden wackelt das Ei, in den letzten 3 Sekunden zittert es, die Risse glühen und ein warmer Schein liegt hinter dem Ei; ein Bodenschatten wackelt mit. Beim Aufbrechen: das Ei zittert noch einmal, ein Lichtblitz, Schalensplitter fliegen weg, der Deckel fliegt in hohem Bogen und landet umgedreht neben dem Ei, das Tier hüpft mit Schwung heraus, danach drehen sich sanfte Lichtstrahlen hinter ihm, Sterne funkeln und „… ist geschlüpft!“ springt auf. Das Aufbrechen läuft nur einmal direkt nach dem Ende (`.fresh`, etwa 2,5 s; wird die Seite währenddessen neu gezeichnet, läuft es an der richtigen Stelle weiter); danach und nach dem Neuladen steht das fertige Bild. Bei „Bewegung reduzieren“ ohne Bewegung. Kein neuer Datenstand.

## Neu in 2.27.0

- **Handy als Mikrofon genau wie am Handy (`js/micsync.js` neu, `js/widgets.js`):** Bisher schickte das Handy alle 0,7 s nur einen Wert, der PC fragte ebenso selten ab – kurze laute Stellen fehlten, die Kurve am PC war eine Treppe. Jetzt misst das Handy alle 100 ms und schickt alle 0,3 s die letzten 3 s mit laufender Nummer. Der PC fügt sie lückenlos zusammen (auch wenn Abfragen ausfallen) und spielt sie im selben Takt ab. Die Wiedergabe richtet sich nach den schnellsten Paketen (Uhrabgleich ohne Springen) und hält einen Puffer, der sich dem WLAN anpasst; Anpassungen laufen gleitend. Unter der Ampel steht, wie viel später der PC anzeigt. `node tools/micsync-test.mjs` prüft das mit simuliertem Netz (ruhig, normal, wackelig, abweichende Uhr): 99,4–100 % der Werte wie am Handy, keine Sprünge, Verzögerung bei normalem WLAN etwa 2 s.
- **Eingang wählbar (`js/widgets.js`):** In den Einstellungen von Arbeitsform und Lautstärke-Ampel lässt sich das Mikrofon dieses Geräts wählen, z. B. ein Funkmikrofon am PC (`klassenkompass.micDevice`, gilt nur auf diesem Gerät). Fehlt es, nimmt die App den Standard.

## Neu in 2.26.0

- **Arbeitsform neu gestaltet (`js/modeart.js` neu, `js/widgets.js`, `styles.css`):** Statt Symbolen zeigt das Objekt kleine Szenen im Bilderbuch-Stil – Kinder mit verschiedenen Haut- und Haarfarben am Tisch: Stille (ein Kind schreibt ins Heft, „Pst“), Flüstern (ein Kind flüstert dem Nachbarn ins Ohr), Partnerarbeit (zwei Kinder mit gemeinsamem Blatt, Sprechblase und Glühbirne), Gruppenarbeit (vier Kinder am runden Tisch) und „Alle hören zu“ (Lehrkraft an der Tafel, Kinder von hinten). Eigene Zeichnungen, keine bekannten Figuren. Das ganze Objekt trägt die Farbe der Arbeitsform (heller Verlauf), der Name steht groß darunter, die Auswahl ist eine Leiste mit schlichten Symbolen (`glyph`), die auch klein lesbar sind. Breite Objekte zeigen die Szene links und Name, Anzeige und Auswahl rechts; im dunklen Design sind Namen und Symbole aufgehellt. Ist es zu laut, färbt sich das Objekt rötlich. Kein neuer Datenstand.

## Neu in 2.25.0

- **Arbeitsform schöner und genauer einstellbar (`js/widgets.js`, `styles.css`):** Neue, flächige Bilder mit Gesichtern für Stille („Pst!“), Flüstern, Partnerarbeit, Gruppenarbeit und „Alle hören zu“ auf einem hellen Kreis in der Farbe der Arbeitsform (auch in den Auswahlknöpfen). Die Lautstärke-Anzeige darunter hat eine kleine Ampel mit drei Lampen. Am Zahnrad: eigene Grenze je Arbeitsform als Regler (`limits`, ersetzt den alten Verschiebe-Regler `adj`; „Vorgaben wiederherstellen“) mit laufender Anzeige „Jetzt gemessen“ zum Einstellen, Wartezeit bis „zu laut“ (1–15 s, `delay`), rotes Aufleuchten mit großem „Zu laut!“ (`flash`), Ton nach Wahl mit Probehören und Lautstärke (`tone`, `volume`) und Mindestabstand zwischen zwei Tönen (`pause`).
- **Neues Objekt Lautstärke-Ampel (`noise`, unter *Ablauf*):** Große Ampel mit Rot, Gelb und Grün, darunter „Gut so!“, „Etwas leiser“ oder „Zu laut!“ und ein Pegelbalken mit Gelb- und Rotmarke. Einstellbar: Grenze, wie weit vorher Gelb leuchtet, Wartezeit, Aufleuchten, Ton, Lautstärke, Abstand. Breite Objekte zeigen die Ampel links und den Text rechts. Ist es zu laut, blinkt Rot, das Objekt pulsiert rot.
- **Handy als Mikrofon (`js/widgets.js`, `js/account.js`, `supabase/setup.sql`):** Bei beiden Objekten wählbar (Mikrofon: „Handy als Mikrofon“). Auf dem Handy (gleiches Konto) beim Objekt „Dieses Gerät als Mikrofon“ tippen: Es misst und schickt etwa alle 0,7 s nur den Pegel (Zahl 0–100) verschlüsselt in die neue Tabelle `live_mic`; der PC holt ihn ab, zeigt die Ampel und spielt den Ton (das Handy selbst bleibt stumm). **Einmalig `supabase/setup.sql` im Supabase SQL Editor ausführen** (neuer Abschnitt „Handy als Mikrofon“); ohne die Tabelle zeigt die App einen Hinweis.
- **Anzeigetafel am Handy (`styles.css`):** Im Querformat stehen die Objekte in Spalten; die Anzeigetafel war dort nur gut 240 px breit, Teamnamen und „+“ wurden abgeschnitten. Sie (wie Tafel, Auftragskarte und Stationen) nimmt jetzt die ganze Breite. Wird sie schmaler als 340 px, steht die Uhr über den beiden Teams.
- **Jeopardy-Ergebnisse (`js/jeopardy.js`, `js/store.js`):** Mit der Siegerehrung wird das Spiel unter „Ergebnisse“ gespeichert (Datum, Spielbrett, Lerngruppe, gespielte Felder, je Team Name, Zahl der Kinder, Punkte und Platz – keine Namen von Kindern). Die Liste zeigt die letzten fünf der gewählten Lerngruppe, „Alle … Ergebnisse“ alle; ein Klick öffnet die Platzierung mit CSV und Löschen. Wird ein Spiel wieder geöffnet und erneut beendet, ersetzt das neue Ergebnis das alte. Höchstens 200 Ergebnisse.
- **Datenstand 15 (`js/store.js`):** `quiz.jresults` und der Objekttyp `noise`. Ältere Fassungen speichern danach nichts mehr – alle Geräte einmal öffnen und „Neue Version“ übernehmen.

## Neu in 2.24.0

- **Kompass besser lesbar und größer (`icons/`, `js/ui.js`, `js/widgets.js`):** Ring dicker (Strich 5 statt 3,5) und größer (Radius 23 statt 20), Nadel breiter (17 statt 11 Einheiten), Mittelpunkt weiß; in den App-Symbolen dazu ein leichter Schatten, damit sich der weiße Kompass auch unten im Gelb abhebt. Der Kompass füllt die Kachel jetzt zu etwa 80 % statt 62 %; Farben und Verlauf bleiben. Neu erzeugt: `favicon.svg` und die PNG-Symbole – mit neuem Namen (`*-v2.png`), damit installierte Apps das neue Symbol sicher übernehmen. Kopfzeile, App-Sperre, Einführung und Glücksrad zeigen dieselbe Form.

## Neu in 2.23.0

- **Größeres Logo (`styles.css`, `js/app.js`):** Die Logo-Kachel in der Kopfzeile ist 48 px statt 38 px groß (große Bildschirme 58 px, Handy quer 40 px), der Kompass wächst mit (79 % der Kachel). Farben und Verlauf bleiben.
- **Gruppen im Orange des Logos (`styles.css`, `js/app.js`, `index.html`):** Der Bereich Gruppen (`body.t-technik`) hat statt Lila ein eigenes Orange – hell `#c4501e`, dunkel `#e0622a` –, röter als das Braunorange von Quiz. Die Browserleiste (`theme-color`) folgt.
- **Weniger Text in der Sitzordnung (`js/gruppen.js`):** Die Erklärsätze zu Tischen und Plätzen im Raum entfallen (Raumplaner weiter über den Stift neben „Raum“). Fester Sitzplan: Die Karte „Tische“ erscheint nur noch, wenn es Tische einzustellen gibt (Organisationsform mit Tischen, Raum ohne fest angeordnete Plätze); die Überzeile nennt nur noch den Raum. Gemischte Gruppen: Die Karte heißt „Gruppen“ und zeigt Tisch-Regler nur, wenn es welche gibt.

## Neu in 2.22.0

- **Lösungsblatt für Jeopardy (`js/jeopardy.js`, `styles.css`):** Neben „Bearbeiten“ steht der Knopf „Lösungsblatt“. Er öffnet den Druckdialog mit einem A4-Blatt für die Lehrkraft: Titel, je Kategorie eine Tabelle mit Kästchen zum Abhaken, Punkten, Frage (mit Bild, falls vorhanden) und richtiger Antwort, darunter Felder für den Punktestand der vier Teams. Im Druckdialog „Als PDF speichern“ wählen, um es herunterzuladen. Kategorien werden nicht über Seiten getrennt. Gleicher Weg wie das Zuordnungsblatt im Kartenquiz (`#print-cards`, `body.printing-cards`); Bilder werden vor dem Drucken geladen. Kein neuer Datenstand.

## Neu in 2.21.0

- **Bilder bei Jeopardy-Fragen (`js/jeopardy.js`, `styles.css`):** Im Fenster „Spielbrett bearbeiten“ hat jedes Feld unter der Antwort den Knopf „Bild“ (Datei wählen oder fotografieren; Strg+V fügt ein Bild in das Feld mit dem Cursor ein; × entfernt es). Am Beamer steht das Bild groß unter der Frage, die große Ansicht passt sich nach dem Laden der Bilder neu an. Die Vorschau des Spielbretts zeigt ein kleines Bild. Ein Bild ohne Frage wird abgelehnt. Gespeichert wird wie im Kartenquiz nur die Bildkennung (`q.img`, Bild in IndexedDB); `store.normBoards` kannte das Feld schon, deshalb kein neuer Datenstand.
- **Konto und Sicherung kennen die Jeopardy-Bilder (`js/images.js`):** `idsIn` zählt die Bilder der Spielbretter mit – sie werden ins Konto geladen, auf anderen Geräten geholt, in die Sicherung gepackt und beim automatischen Aufräumen nicht gelöscht.
- **Bilder in Import-Dateien (`js/importformat.js`, `js/importer.js`, `js/quiz.js`, `docs/IMPORT.md`):** Fragen in `sets` und `boards` dürfen ein Bild als data:-URL in `img` tragen (PNG, JPEG, WebP, GIF, höchstens etwa 6 MB). Beim Import wird es wie ein hochgeladenes Bild verkleinert und gespeichert; die Vorschau nennt, wie viele Fragen ein Bild haben. Der Export eines Spielbretts gibt die Bilder als data:-URL mit, sodass ein Brett samt Bildern auf ein anderes Gerät passt. `tools/import-check.mjs` prüft das Feld mit.
- **Hinweis zur Reihenfolge:** Editor, Format-Hilfe und `docs/IMPORT.md` sagen jetzt, dass die Fragen je Kategorie von leicht (20) nach schwer (100) geordnet werden.

## Neu in 2.20.0

- **Jeopardy unter Quiz (`js/jeopardy.js`, Adresse `#/jeopardy`):** Neben dem Kartenquiz gibt es oben auf der Quiz-Seite den Umschalter „Kartenquiz | Jeopardy“. Ein Spielbrett hat 2–6 Kategorien (Standard 4) mit je bis zu 5 Fragen und der richtigen Antwort; die Punkte ergeben sich aus der Zeile (20, 40, 60, 80, 100). Die Teams kommen aus Gruppen → Teams der gewählten Lerngruppe (Hinweis und Knopf „Auf 4 Teams stellen“, „Teams neu mischen“; Abwesende fehlen wie überall). Am Beamer: Brett mit Kategorien und Punktfeldern, darunter die Teams mit Punktestand und Namen (ausblendbar); das Team am Zug ist gold umrandet. Feld antippen → Frage groß, das Team antwortet mündlich, die Lehrkraft tippt „Richtig“ (Punkte, Antwort erscheint) oder „Falsch“ – dann dürfen die anderen Teams klauen (keine Minuspunkte), „Niemand“ zeigt die Antwort ohne Punkte. „Antwort zeigen“ geht jederzeit. Danach ist reihum das nächste Team dran. Gespielte Felder tragen die Farbe des Teams, das gepunktet hat. Punkte lassen sich per Klick auf den Punktestand korrigieren. Sind alle Felder gespielt (oder über „Beenden“), zeigt die Siegerehrung das Podium (Gleichstand teilt sich einen Platz, weitere Teams darunter) mit Konfetti und Fanfare; „Zurück zum Spiel“ öffnet das Brett wieder. Töne wie im Kartenquiz (gleiche Einstellung). Das laufende Spiel bleibt nach dem Neuladen erhalten; Bildschirm bleibt an, App-Sperre wartet.
- **Spielbretter bearbeiten:** Neu, Bearbeiten (alle Felder in einem Fenster), Kopie, Export als JSON und Löschen; Felder mit nur Frage oder nur Antwort werden abgelehnt, leere Felder erscheinen im Spiel nicht. Import über den gemeinsamen Import-Dialog (`boards`, siehe `docs/IMPORT.md`); `tools/import-check.mjs` prüft sie mit.
- **Datenstand 14 (`js/store.js`):** `quiz.boards` (Spielbretter) und `quiz.jgame` (laufendes Spiel). Das Spiel speichert keine Namen: Teams bestehen aus Kennungen der Kinder einer Lerngruppe (`groupId`), die Namen liest die Ansicht. Ältere Fassungen erkennen den neueren Datenstand und speichern nichts – nach dem Update alle Geräte einmal öffnen und „Neue Version“ übernehmen.

## Neu in 2.19.2

- **Neues Logo im Sonnenaufgang (`js/ui.js`, `styles.css`, `icons/`, `manifest.webmanifest`):** Der Logo-Hintergrund ist nicht mehr lila, sondern ein Verlauf wie ein Sonnenaufgang – oben Orange-Rot, unten Goldgelb mit hellem Schein am Horizont. Die Kompassnadel ist weiß mit dunkelroter Nordspitze (#8e1a1a) und dunkelrotem Mittelpunkt, damit sie sich vom Orange abhebt. Das Logo sieht in allen Bereichen und in beiden Designs gleich aus (neue Variable `--sun`; Kopfzeile, App-Sperre, Einführung und Mitte des Glücksrads). Neu erzeugt: `favicon.svg`, `icon-192.png`, `icon-512.png`, `maskable-512.png`, `apple-touch-icon.png`; `theme_color` im Manifest ist jetzt #f68a34. Die Bereichsfarben (Gruppen weiter lila) bleiben unverändert.
- **Ei-Tiere schöner gezeichnet (`js/hatch.js`):** Alle 30 Tiere haben weiche Konturen in einer dunkleren Stufe ihrer Farbe, eine sanfte Schattierung mit Licht von links oben, Glanzpunkte in den Augen und einen Schatten dort, wo sie in der Schale sitzen; Wolkenfell mit gemeinsamer Außenkontur, geschlossene Augen mit Wimpern. Weiter eigene Zeichnungen, keine bekannten Figuren. Die Verläufe bekommen je Zeichnung eine eigene Nummer, damit mehrere Eier auf dem Bildschirm sich nicht stören. Animation und Auswahl des Tiers (`petIndex`) sind unverändert.
- **Eierschale (`js/screen.js`):** Schale mit sanftem Verlauf, der gezackte Schalenrand der unteren Hälfte hat eine helle Kante. Kein neuer Datenstand.

## Neu in 2.19.1

- **Dunkles Design (`styles.css`):** Die neuen Timer und das Glücksrad sind im dunklen Design gut lesbar – helle Ziffern beim digitalen Timer, dunkles Zifferblatt mit hellen Strichen und dunklem Zeitschild beim Kreis-Timer, Farbschein nach Restzeit auch im Dunkeln. Die Warnfarben bei wenig Zeit und abgelaufener Zeit bleiben in beiden Designs erhalten.
- **Delay-Cam in Bernstein statt Rosa (`styles.css`, `js/app.js`):** Neue Bereichsfarbe (hell #94650f, dunkel #c58b25), passend zu den goldenen Bedienelementen der laufenden Kamera; der Aufnahmepunkt ist jetzt rot statt rosa.

## Neu in 2.19.0

- **Neues Objekt Glücksrad (`js/widgets.js`, `styles.css`):** Unter *Klasse* im Bildschirm. Gedreht wird mit einem Klick bzw. Tippen aufs Rad (5–6 Sekunden, sanft auslaufend, Klicken des Zeigers bei jedem Feld und Ton am Ende; abschaltbar). Das gezogene Feld leuchtet auf und steht groß darunter, die anderen treten zurück. Im Zahnrad: „Wofür ist das Rad?“ mit den Vorlagen Bewegung, Retrospektive, Meckerrunde, Honigdusche und Zahlen 1–8 (Texte nach rad.internetquatsch.de), Lerngruppe (ohne „fehlt heute“) und Eigene Felder; die Felder lassen sich ändern oder einfügen (eine Zeile je Feld, 2–40). Auf Wunsch werden gezogene Felder herausgenommen, bis alle dran waren („alle zurück“ setzt zurück). Gestaltung: kräftige Farben, Lichterkranz (blinkt beim Drehen), goldener Rand, roter Zeiger, in der Mitte das KlassenKompass-Logo. Neuer Objekttyp `wheel` in `store.js`.
- **Timer schöner (`js/screen.js`, `styles.css`):** Die Farbe folgt der Restzeit – Grün, dann Gelb, zuletzt Orange-Rot – bei Fortschrittsbalken, Kreis, Start-Knopf und einem zarten Farbschein im Objekt. Der Kreis-Timer hat ein Zifferblatt mit 60 Strichen (jeder fünfte länger), einen Mittelpunkt und die Zeit auf einem hellen Schild darunter. Während der Timer läuft, pulsiert ein Punkt vor „läuft“; ist die Zeit um, pulsiert ein roter Rahmen um das Objekt.

## Neu in 2.18.0

- **Große Ansicht passt sich jedem Bildschirm an (`js/ui.js`):** Neue Hilfen `onViewportChange` (beobachtet Fenstergröße, Drehen des Geräts, ein- und ausfahrende Browserleiste und Vollbild; weil Handys die neue Größe nach dem Drehen oft verspätet melden, wird sofort, im nächsten Bild und nach 200 und 600 ms neu eingepasst) und `fitZoom` (größter Zoom, bei dem der Inhalt ohne Scrollen passt – vergrößert also auch, wenn Platz frei ist; vorher wurde nur verkleinert).
- **Gruppen (`js/gruppen.js`):** Sitzplan und Teams füllen in der großen Ansicht den Bildschirm. Bei den Teams wird die Spaltenzahl gewählt, bei der die Namen am größten werden, ohne dass ein Name abgeschnitten oder ein Teamname umbrochen wird (Handy hochkant meist 2, Beamer 4). Maßstäbliche Räume dürfen am großen Bildschirm breiter als 1500 px werden. „Turnier mit diesen Teams“ ist in der großen Ansicht ausgeblendet; bei wenig Höhe (z. B. Handy quer) ist der Kopf schlanker.
- **Bildschirm (`js/screen.js`):** In der großen Ansicht füllt der Bereich mit den Objekten den Bildschirm statt der ganzen 16:9-Bühne – keine breiten leeren Ränder mehr am 4:3-Beamer, am Tablet oder bei Objekten, die nur einen Teil der Bühne belegen (höchstens vierfach vergrößert).
- **Quiz (`js/quiz.js`):** Fragekarte, Start und Podium werden in der großen Ansicht so groß wie möglich und passen ganz auf den Bildschirm – auch nach dem Drehen und nachdem Bilder geladen sind. Die Kinderliste darunter lässt sich weiter scrollen.
- Kein neuer Datenstand.

## Neu in 2.17.0

- **Handy: Bereichsleiste unten (`js/app.js`, `styles.css`):** Bis 700 px Breite stehen die sechs Bereiche als feste Leiste am unteren Rand (Symbol über kurzem Wort, im Daumenbereich, mit Abstand zum Home-Balken); oben bleiben nur Logo, Installieren und Zahnrad. Die Leiste ist ein eigenes Element (`.nav-bottom`), weil fest positionierte Elemente in der Kopfzeile wegen des Weichzeichners nicht am Bildschirmrand haften. Hinweise und Menüs „⋯“ erscheinen darüber; in der großen Ansicht, beim Scannen und in der Delay-Cam ist sie verdeckt bzw. ausgeblendet.
- **Turniere ohne Turnier (`js/turniere.js`):** Statt „Mische unter Gruppen → Teams …“ zeigt die leere Seite den nächsten sinnvollen Schritt: Sind passende Teams da, „Turnier mit diesen n Teams anlegen“ (darunter „Teams vorher neu mischen“); sonst einen Hinweis, warum (zu wenige Teams oder Teams passen nicht zur Anwesenheit), und „Zu den Teams“. „Drucken / PDF“ und „Ansicht vergrößern“ erscheinen erst, wenn es ein Turnier gibt.
- **Gruppen: Standardraum als Häkchen (`js/gruppen.js`):** Unter der Raumauswahl steht „Standardraum für <Lerngruppe>“ statt des Stern-Knopfs (wie bei den Hallen seit 2.15.0); „Kein Raum (Standard)“ heißt jetzt „Ohne Raum (allgemeiner Plan)“, damit es nicht mit dem Standardraum verwechselt wird. Der Stern in der Auswahlliste markiert weiter den Standardraum.
- **Quiz: beschriftete Knöpfe (`js/quiz.js`):** Neben dem Fragensatz stehen „Bearbeiten“, „Neu“ und „Importieren“ mit Text statt drei Symbolen; am Handy steht die Auswahl darüber in voller Breite. „Schnellstart“ heißt jetzt „Ohne Fragen starten“ (die Ergebnisse heißen weiter „Schnellstart“).
- **Gruppen: „Fester Sitzplan | Gemischte Gruppen“** statt „Standardsitzplan | Gemischt“ (auch in Knöpfen, Rückfragen, Druck und Hilfe), damit der feste Sitzplan nicht mit dem Standardraum verwechselt wird. Gespeichert wird wie bisher (`standard`).
- **Gruppen: Seitenkarten zum Zuklappen:** „Gruppen und Tische“, „Tische“ und „Organisationsform“ lassen sich zuklappen und zeigen dann ihren Wert in der Kopfzeile (z. B. „4 Gruppen · 8 Tische“, „Omnibus“). Am Handy sind sie zu Beginn zu – die Seite wird deutlich kürzer –, am PC offen; der Zustand gilt bis zum Neuladen. Die Kinderliste bleibt immer offen.
- **Erklärkarten zuklappbar (`helpCard` in `js/ui.js`):** „So geht’s“ im Quiz und in der Delay-Cam sowie „Turnierformen“ bei Turnieren sind offen, bis man sie einmal zuklappt; das gilt je Gerät (`klassenkompass.helpClosed`). Der Datenschutzhinweis der Delay-Cam steht außerhalb und bleibt immer sichtbar.
- **Quiz: „Quiz-Klasse“** statt „Deine Klasse“ über der Auswahl – die Quiz-Klassen sind bewusst von den Lerngruppen getrennt (keine Namen).
- **Bildschirm: Objekte nach Art geordnet (`js/screen.js`):** Die Leiste unten hat vier beschriftete Reihen – *Zeit* (Timer, Stoppuhren, Intervalltimer), *Ablauf* (Stundenablauf, Arbeitsform, Auftragskarte, Ruhezeichen, Stationen), *Klasse* (Zufallsauswahl, Dienste, Hilfe-Warteliste, Anzeigetafel) und *Anzeige* (Tafel, QR-Code, Hallenplan). Neue Objektarten ohne Zuordnung erscheinen unter „Weitere“.

## Neu in 2.16.0

- **Spielregeln unter der Halle zeigen (`js/hall.js`, `styles.css`):** Neuer Schalter „Regeln unter der Halle zeigen“ in den Einstellungen (Abschnitt *Plan*, unter „Spielregeln“) und im Dialog „Spielregeln“. Ist er an, stehen Überschrift und nummerierte Regeln direkt unter der Zeichnung – im Editor und in „Ansicht vergrößern“ (dort groß für den Beamer; die Halle wird so weit verkleinert, dass Plan und Regeln zusammen auf den Bildschirm passen). Ab fünf Regeln zweispaltig. Der Schalter gilt auf diesem Gerät für alle Pläne mit Regeln (`klassenkompass.hallRulesShow`, Standard aus); ohne Regeln ist er gesperrt. Der Druck bleibt unverändert (Regeln auf Seite 2). Kein neuer Datenstand.

## Neu in 2.15.0

- **Hallenpläne übersichtlicher (`js/hall.js`, `js/hallen.js`, `styles.css`):** Über der Halle steht nur noch eine schlanke Kopfzeile: Titel (antippen = Einstellungen mit Fokus auf dem Namen), Thema, Phasen mit „+“ für eine neue Phase, Rückgängig/Wiederholen mit eigenen Symbolen (nicht mehr mit den Phasenpfeilen zu verwechseln), die Knöpfe **Elemente** und **Einstellungen** und ein Menü **„⋯“** mit Nächste Phase, Kopie, Spielregeln, Exportieren und – abgesetzt, rot – Löschen. Die frühere zweite Leiste mit den Linien-Schaltern und der Knopf „Eigenschaften“ entfallen.
- **Seitenleiste mit zwei Ansichten:** „Elemente“ zeigt wie bisher Planungssymbole und Geräte, „Einstellungen“ bündelt alles, was den Plan beschreibt, in Abschnitten: *Plan* (Name, Thema mit „+ Neues Thema …“, Stunde, Phase, Spielregeln), *Halle* (Halle des Plans – vorher oben im Seitenkopf –, „Halle bearbeiten“ bzw. „Als eigene Halle anlegen“, Häkchen „Standardhalle für <Lerngruppe>“ statt Stern, Boden), *Spielfeldlinien* und *Geräte einblenden* als Häkchenliste mit Farbstrich (fest eingebaute Geräte gesperrt) und *Bearbeiten* (Raster). Änderungen gelten sofort und lassen sich rückgängig machen. Derselbe Knopf noch einmal oder das × blendet die Leiste aus; Ansicht und Zustand gelten je Gerät (`klassenkompass.hallSide`).
- **Auswahlleiste ruhiger:** Eigenschaften links, Drehen, Größe und Entfernen rechts, Kopie / Nach vorn / Nach hinten im Menü „⋯“ (Strg+D bleibt).
- **Neuer Hallenplan mit Vorschau:** Die Voreinstellungen erscheinen als Kacheln mit kleiner Zeichnung in der gewählten Halle (mit deren Einrichtung); der Name wird vorgeschlagen (z. B. „Basketball“), solange er nicht geändert wurde. Die Halle ist vorausgewählt (Standardhalle der Lerngruppe).
- **Halle-Dialog in Abschnitten:** Vorlage, Name und Maße, Standardhalle für, Einrichtung (Knopf „Einrichtung bearbeiten“) und Weitere Aktionen (Kopieren, Löschen). Beim Bearbeiten der Einrichtung kennzeichnet ein farbiges Band den Modus („Du bearbeitest die Halle, nicht den Plan“), und die Leiste zeigt oben die Gruppe „Für die Einrichtung“ (Türen, Tore, Körbe, Sprossenwände, Seilanlage, stehende Matten, Tafel, Lautsprecher) statt eines Hinweistextes.
- **Sammlung:** beschrifteter Knopf „Neuer Hallenplan“; Importieren und Themen verwalten unter „⋯“. Auf dem Handy öffnen sich die Menüs als Leiste am unteren Rand.
- Kein neuer Datenstand; Pläne, Hallen und das Austauschformat bleiben unverändert.

## Neu in 2.14.1

- **Bereiche besser sichtbar (`js/hallplan.js`):** Bereiche sind kräftiger gefüllt (helle Farben stärker) und haben einen Rand in einer dunkleren Stufe ihrer Farbe. Sie liegen jetzt immer unter allen anderen Elementen und unter den Geräten der Halle, damit sie keine Bänke, Hütchen, Körbe oder Figuren verdecken.
- **Körbe an der Wand:** In Hallen bis 29 m Länge hängen die eingeblendeten Körbe direkt an der Stirnwand; in größeren Hallen bleiben sie über den Grundlinien des mittigen Feldes. Kein neuer Datenstand.

## Neu in 2.14.0

- **Körbe, Tore und Netz einblenden (`js/hallfloor.js`, `js/hallplan.js`, `js/hall.js`):** Unter „Spielfeldlinien“ gibt es die neue Gruppe „Geräte“ mit den Schaltern Körbe, Tore und Netz. Sie setzen die Geräte an die üblichen Stellen (Körbe über den Grundlinien, Tore auf den Handball-Torlinien, Volleyballnetz in der Mitte bzw. Badmintonnetze, wenn nur Badmintonlinien an sind) – nicht verschiebbar, wie die festen Geräte der Halle; zum Verschieben das Gerät aus der Leiste setzen. Die Schalter gehen auch ohne Linien. Hat die Halle das Gerät fest eingebaut (z. B. Basketballkörbe an der Wand), ist der Schalter an und gesperrt („Fest in der Halle eingebaut“), damit nichts doppelt erscheint. Gespeichert in `lines` (`koerbe`, `tore`, `netz`). Die Vorlagen Basketball, Handball, Hallenfußball, Volleyball und Badminton nutzen diese Schalter statt einzelner Geräte.
- **Türen und Tore zurückhaltender, Körbe deutlicher (`js/hallgear.js`):** Tür, Doppeltür und Geräteraumtor sind heller und haben eine dünne graue Kontur, damit Geräte und Körbe davor gut zu sehen sind. Der Basketballkorb hat einen kräftigen orangefarbenen Rand (auch von hinten sichtbar), dickeren Ring und dunkleres Netz und wird neu gesetzt etwas größer als maßstäblich (×1,45). Vorhandene Körbe behalten ihre Größe. Kein neuer Datenstand.

## Neu in 2.13.1

- **Anzeigetafel schöner (`js/widgets.js`, `styles.css`):** Jedes Team hat ein eigenes Feld in seiner Farbe (Blau links, Rot rechts) mit Farbleiste oben und dem Namen als Plakette; Plus-Knopf in der Teamfarbe. Wer führt, wird mit farbigem Rahmen und Leuchten hervorgehoben. Die Spielzeit steht in einer dunklen Anzeige wie auf einer echten Tafel (rot, wenn sie abgelaufen ist). Neue Punkte springen kurz auf, abgezogene sinken kurz ab (aus bei „Bewegung reduzieren“). Dreistellige Punktzahlen werden kleiner gesetzt und passen ins Feld; in schmalen Tafeln (Handy) werden die Knöpfe kleiner, damit nichts abgeschnitten wird. Dunkles Design mit eigenen, helleren Teamfarben. Kein neuer Datenstand.

## Neu in 2.13.0

- **Delay-Cam (`js/delaycam.js`, neuer Bereich `#/delaycam`):** zeigt das Kamerabild mit einstellbarer Verzögerung (1–60 s, Schnellwahl 2–30 s) – z. B. im Sport: Übung turnen, umdrehen und sich selbst sehen. Bis die Verzögerung erreicht ist, zeigt ein Countdown das Live-Bild zum Ausrichten; danach läuft das verzögerte Bild durchgehend. Verzögerung im Betrieb mit − / + ändern.
- **Pause und Wiederholung:** „Pause“ hält an; Regler über die letzten Sekunden (Verzögerung plus 10 s), Einzelbilder vor und zurück, Abspielen in 0,25×, 0,5× und 1×. „Weiter mit Verzögerung“ baut die Verzögerung neu auf.
- **Weitere Bedienung:** Spiegeln, Kamera wechseln (bei mehreren Kameras), Live-Bild klein in der Ecke, Vollbild; ohne Bedienung blenden sich die Knöpfe nach 4 s aus. Tasten: Leertaste, ← →, + −, F, Esc. Bildschirm bleibt an (Wake Lock), die App-Sperre wartet, solange die Delay-Cam läuft.
- **Technik und Datenschutz:** Die Bilder werden als JPEG (720p oder 480p, 30 oder 15 Bilder/s) nur im Arbeitsspeicher gepuffert (höchstens etwa 220 MB) und beim Beenden verworfen – keine Aufnahme, keine Speicherung, keine Übertragung. Die Einstellungen liegen nur auf dem Gerät (`localStorage` `klassenkompass.delaycam`). Kein neuer Datenstand.
- **Kopfzeile mit sechs Bereichen:** Der Speicherhinweis oben verschwindet schon unter 1400 px Breite; auf dem Handy stehen die Bereiche ohne Symbole (bei sehr schmalen Geräten seitlich wischbar).

## Neu in 2.12.0

- **Eine Einteilung für Gruppen und Teams (`js/groups.js`, `js/gruppen.js`):** Sitzordnung „Gemischt“ und Teams zeigen dieselbe Einteilung – Gruppe 1 = Team 1. „Anzahl Gruppen“ und „Anzahl Teams“ sind dieselbe Einstellung (2–20), „Neu mischen“ und Tauschen per Ziehen wirken in beiden Ansichten, „Einteilung anpassen“ ist eine gemeinsame Liste. Die Einteilung liegt im Sportteil (`sport.groups[].teams`, `teamCount`, `rules`); `seatView()` leitet `plan`, `settings.groups` und `rules` daraus ab. Raum, Organisationsform, Tische und Standardsitzplan bleiben im Sitzordnungsteil.
- **Gruppenliste entfällt:** Der Umschalter Sitzplan/Gruppenliste in „Gemischt“ ist weg; die Liste zeigt „Teams“.
- **Teams:** „Anzahl Teams“ steht neben „Neu mischen“ (seit 2.11.2).
- **Datenstand 13:** Beim Laden übernimmt die App je Lerngruppe eine Einteilung – bei Sport die Teams, sonst die gemischten Gruppen der Sitzordnung – und führt die Regeln beider Teile zusammen (`shareDivision` in `js/store.js`). Bestehende Turniere behalten ihre Teams. Geräte mit älterer Fassung speichern nichts mehr, bis sie die neue Version geladen haben – nach dem Update alle Geräte einmal öffnen und „Neue Version“ übernehmen.

## Neu in 2.11.0

- **Vorgefertigte Hallen (`js/hall.js`, `js/hallplan.js`):** „+ Neue Halle …“ beginnt mit einer **Vorlage** – Leere Halle, Einfeldhalle (27 × 15 m), Zweifeldhalle (45 × 22 m) oder Dreifeldhalle (45 × 27 m). Mit „Einrichtung übernehmen“ steht die Halle gleich fertig eingerichtet da: je Hallenteil an der hinteren Wand Geräteraumtor, stehender Weichboden, Doppeltür, Basketballkorb, Sprossenwände, Seilanlage und stehende Matte (was nicht passt, wird kürzer oder entfällt), Tore an beiden Stirnseiten, Türen vorn an den Stirnseiten und bei Zwei- und Dreifeldhallen Trennvorhänge. Name (Vorschlag: Name der Vorlage, bei Gleichnamigen mit Nummer) und Maße sind frei; die Einrichtung wird danach wie jedes feste Gerät verschoben, gedreht, verlängert, gelöscht oder ergänzt. `gymTemplateRaw()` beschreibt die Einrichtung in Metern und passt sie an die gewählten Maße an.
- **Standardhalle bearbeiten:** Der Stift neben „Halle“ steht jetzt auch bei der Standardhalle und legt sie als eigene, benennbare Halle an (die Standardhalle selbst bleibt als Schema erhalten; der geöffnete Plan wird auf Wunsch gleich hineingelegt).
- **Halle kopieren:** „Halle bearbeiten“ → „Kopieren“ legt eine Halle mit gleichen Maßen und gleicher Einrichtung unter neuem Namen an, z. B. für eine ähnliche Halle. „Feste Geräte einzeichnen“ heißt jetzt „Einrichtung bearbeiten“.
- **Neue Wandgeräte (`js/hallgear.js`):** Weichboden stehend (hochkant an der Wand, dehnbar), Sprossenwände (Reihe, dehnbar, Felder zu je etwa 0,95 m), Seilanlage (Laufschiene mit Kletterseilen etwa alle 0,5 m, dehnbar), Doppeltür.
- **Austauschformat:** `"gym": { "template": "dreifeld" }` bringt die Einrichtung der Vorlage mit (Name und Maße der Vorlage, falls nicht angegeben; weitere `items` kommen dazu), auch in `tools/hallplan.mjs`. Kein neuer Datenstand.

## Neu in 2.10.0

- **Eigene Hallen wie die Räume in Gruppen (`js/hallen.js`, `js/hall.js`, `js/hallfloor.js`, `js/hallplan.js`):** In den Hallenplänen stehen oben **Halle** („Standardhalle (27 × 15 m)“, alle eigenen Hallen, „+ Neue Halle …“) und **Lerngruppe**. Die Auswahl „Halle“ legt den geöffneten Plan in diese Halle; Bereiche und Elemente behalten ihren Platz im Verhältnis zur Fläche, Geräte bleiben maßstäblich, Kinder, Hütchen und Kleingeräte behalten ihre Größe (rückgängig machbar). Der **Stern** merkt die Halle als Standardhalle der gewählten Lerngruppe – neue Pläne entstehen dann dort (der Dialog „Neuer Hallenplan“ hat dafür auch eine Auswahl „Halle“). Der **Stift** öffnet „Halle bearbeiten“: Name, Länge und Breite (übliche Maße: Einfeld-, Zweifeld-, Dreifeldhalle), Häkchen „Standardhalle für“ je Lerngruppe, „Feste Geräte einzeichnen“ und „Halle löschen“.
- **Feste Geräte je Halle:** Tore, Körbe, Sprossenwand, Türen, Geräteraumtor usw. werden einmal für die Halle eingezeichnet (derselbe Editor, Leiste oben „Halle … · Fertig“) und liegen in jedem Plan dieser Halle unter den Elementen, dort nicht verschiebbar. Voreinstellungen stellen Tore oder Körbe nicht doppelt hinein, wenn die Halle sie schon fest hat.
- **Maße je Halle (6–60 m × 5–40 m):** `geo()` in `js/hallfloor.js` legt die Fläche maßstäblich und größtmöglich in dieselbe Zeichenfläche (gleiche Schräge und Verkürzung); die Standardhalle bleibt Punkt für Punkt wie bisher. Spielfeldlinien passen sich an (höchstens echte Maße, sonst mit Rand verkleinert; Badminton: so viele Felder, wie quer hineinpassen), ebenso Raster, Voreinstellungen und Gerätegröße. Neue Maße einer Halle passen ihre festen Geräte und alle Pläne darin an. Eine gelöschte Halle gibt ihre Pläne an die Standardhalle zurück; die festen Geräte werden dabei in die Pläne übernommen.
- **Austauschformat:** Ein Plan kann seine Halle mitbringen (`"gym": { "name", "len", "dep", "items" }`, siehe `docs/IMPORT.md`); „Exportieren“ schreibt sie mit, der Import nimmt eine gleichnamige Halle mit gleichen Maßen oder legt sie an. `tools/hallplan.mjs` zeichnet Pläne in ihrer Halle.
- **Datenstand 12** (`sport.gyms`, `sport.halls[].gym`, `sport.groups[].gym`): Geräte mit älterer Fassung speichern nichts mehr, bis sie die neue Version geladen haben – nach dem Update alle Geräte einmal öffnen und „Neue Version“ übernehmen.

## Neu in 2.9.6

- **Gruppenlegende unter dem Plan (`js/gruppen.js`):** Bei „Gemischt“ steht die Legende („Gruppe 1 · 5“ …) nicht mehr über, sondern unter dem Sitzplan – im Raum unter dem Grundriss, bei Omnibus und U-Form unter „Hinten“ (bei „Blick von der Tafel“ unter der Tafel).
- **Gruppenfarben kräftiger (`styles.css`):** Plätze (`.seat.in-g`), Tischplatten und Tischinseln sind deutlich in der Farbe ihrer Gruppe getönt und kräftig umrandet, auch im maßstäblichen Raum und im Druck. Der Standardsitzplan bleibt ohne Gruppenfarben. Kein neuer Datenstand.

## Neu in 2.9.5

- **Ganzer Raum ohne Scrollen (`js/gruppen.js`, `js/room.js`, `styles.css`):** Die Sitzordnung – mit und ohne Raum, in allen Organisationsformen, im Standardsitzplan und bei „Gemischt“ – passt auf Handy, Tablet und PC immer ganz ins Fenster, weder seitlich noch nach unten muss gescrollt werden. `fitRoom()` misst die freie Fensterhöhe (ohne feste Kopfleiste und Rahmen) und begrenzt den maßstäblichen Raum entsprechend in der Breite; die übrigen Darstellungen werden über `zoom` in Breite und Höhe eingepasst. Die Mindestgröße mit seitlichem Wischen aus 2.9.4 entfällt; damit Namen auf kleinen Plätzen trotzdem ganz zu sehen sind, setzt `fitSeats()` sie notfalls bis 5 px klein. Dreht man das Handy oder ändert die Fenstergröße, wird neu eingepasst. Kein neuer Datenstand.

## Neu in 2.9.4

- **Namen im Raum vollständig lesbar, auch auf dem Handy (`js/room.js`, `js/gruppen.js`, `styles.css`):** Statt „…“ passt `fitSeats()` jeden Namen in seinen Platz ein – zuerst etwas kleiner (bis 7,5 px), sonst auf zwei Zeilen umgebrochen (bis 6,5 px). Auf schmalen Bildschirmen (bis 900 px) behält der maßstäbliche Raum eine Mindestgröße von etwa 66 px je Meter und lässt sich seitlich wischen, statt so klein zu werden, dass Namen nicht mehr passen; Vollbild („Ansicht vergrößern“) und Druck sind davon ausgenommen. Ziehen zum Tauschen geht per Finger weiter mit kurzem Halten. Kein neuer Datenstand.

## Neu in 2.9.3

- **Tische um 180° drehen (`js/room.js`, `js/store.js`):** Tische und Werkbänke merken sich, an welcher Seite die Stühle bzw. Hocker stehen (`side`: `s`, `n`, `e`, `w` in Raumkoordinaten, Tafel oben). **Drehen** dreht um 90° im Uhrzeigersinn und durchläuft so vier Stellungen; der neue Knopf **180°** stellt Stühle und Schraubstock auf die andere Seite, ohne den Tisch zu verschieben – wichtig für Gruppentische. Ohne gewählte Seite gilt wie bisher die Automatik (`sideOf`).
- **Datenstand 11** (`side`): Geräte mit älterer Fassung speichern nichts mehr, bis sie die neue Version geladen haben.

## Neu in 2.9.2

- **Tischart je Raum (`js/room.js`, `js/store.js`):** Im Raumplaner steht unter „Raum“ die Auswahl **Tische in diesem Raum: Schülertische / Werkbänke**. Bei „Werkbänke“ (`room.tables = 'bench'`) stellt die automatische Anordnung in allen Organisationsformen Werkbänke (1,50 m × 0,70 m, zwei Hocker) statt Schülertischen; zwischen Werkbänken bleibt an der Stirnseite Platz für den Schraubstock. Beim Umstellen werden die Tische bereits angepasster Anordnungen ersetzt – gleiche Stelle, gleiche Platznummern, die Sitzpläne bleiben. Ein neuer Raum mit Werkbank-Reihen bekommt die Einstellung von selbst.
- **Schraubstock aus Holz** statt grau (`js/roomart.js`).
- **Datenstand 10** (`room.tables`): Geräte mit älterer Fassung speichern nichts mehr, bis sie die neue Version geladen haben.

## Neu in 2.9.1

- **Werkbank wie im Technikraum (`js/roomart.js`, `js/room.js`):** Die Werkbank ist ein Zweiertisch aus Holz (1,50 m × 0,70 m, Maße angenommen) mit zwei Hockern an einer Längsseite und dem Schraubstock an der Stirnseite links vom Sitzenden. Hocker stehen wie die Stühle an der freien Längsseite; „Drehen“ stellt die Bank hochkant. Bereits gespeicherte Werkbänke behalten Größe und Plätze, bekommen aber die neue Zeichnung.

## Neu in 2.9.0

- **Raum realistischer (`js/roomart.js`, `js/room.js`, `styles.css`):** Die Teile des Raums sind als Draufsicht gezeichnet statt als beschriftete Flächen – **Schreibtisch** (bisher „Pult“) mit Bildschirm, Tastatur, Maus, Heft, Stift, Stiftebecher und Stuhl, **Schrank** mit Türen und Griffen, **Tafel** als grüne Kreidetafel mit Ablage, **Tür** mit Zarge, offenem Türblatt und Öffnungsbogen, **Fenster** mit Rahmen und Scheiben. Die Vorderseite zeigt von der nächsten Wand weg in den Raum (`facing`), auch bei „Blick von der Tafel“. Eine eigene Beschriftung (z. B. am Schrank) steht weiter auf dem Teil.
- **Neue Teile im Grundriss:** **Bildschirm**, **Tafel mit Beamer** (weiße Tafel, Arm, Beamer, Lichtkegel), **Glastür** und **Tisch ohne Plätze** (z. B. Werkzeugtisch; Größe und Beschriftung frei). An einem Tisch ohne Plätze sitzt niemand; er gilt wie Schrank und Tafel für alle Organisationsformen.
- **Schülertische einheitlich:** Es gibt nur noch den Zweiertisch (1,30 m × 0,65 m, `TABLE_W`/`TABLE_H`) mit Holzplatte und zwei Stühlen. Gruppentische entstehen in der automatischen Anordnung aus zusammengeschobenen Zweiertischen (zwei Reihen gegenüber, ein übriger Tisch quer an der Stirnseite – wie in der Sitzordnung ohne Raum) statt aus einer großen Platte. Einzel- und Gruppentisch stehen nicht mehr in der Auswahl; in gespeicherten Räumen bleiben sie erhalten. Stühle stehen an der freien Längsseite (von der Tafel weg bzw. außen; steht dort ein anderer Tisch, an der anderen Seite). Werkbänke haben Hocker und einen Schraubstock, einzelne Stühle eine Lehne (im Kreis nach außen).
- **Sitzordnung ohne Raum:** Tafel und Schreibtisch sind dieselben Zeichnungen, die Tische haben Holzplatte und Stühle; die Gruppenfarbe bleibt als Rand und Tönung.
- **Datenstand 9:** neue Teile `screen`, `beamboard`, `glassdoor`, `worktable`. Räume aus 2.8 werden unverändert übernommen. Ältere App-Fassungen speichern nichts mehr, bis sie die neue Version geladen haben – nach dem Update alle Geräte einmal öffnen und „Neue Version“ übernehmen.

## Neu in 2.8.2

- **Technik-Gruppen öffnen sicher mit „Sitzordnung“:** 2.8.1 hatte auch das Fach des Sportteils geprüft; Technik-Gruppen mit älterem Sportteil öffneten dadurch mit „Teams“. Jetzt zählt nur das Fach der Lerngruppe.

## Neu in 2.8.1

- **Sport-Lerngruppen öffnen mit „Teams“ (`js/groups.js`, `js/gruppen.js`):** Wird eine Lerngruppe ausgewählt (in Gruppen oder Turnieren), zeigt Gruppen wieder ihre Standardansicht – bei Sport „Teams“, sonst „Sitzordnung“. Bisher blieb eine einmal gewählte Ansicht bis zum Neuladen gemerkt. Alle anderen Fächer (z. B. Technik) öffnen beim Auswählen mit „Sitzordnung“. Maßgeblich ist das Fach, unter dem die Lerngruppe in der Auswahl steht (Groß-/Kleinschreibung egal).

## Neu in 2.8.0

- **Räume oben wählen (`js/gruppen.js`, `js/room.js`):** Neben „Deine Lerngruppe“ steht die Auswahl **Raum** („Kein Raum (Standard)“, alle Räume, „+ Neuer Raum …“). „Eigener Raum“ ist keine Organisationsform mehr: Jede Organisationsform (Omnibus, Gruppentische, Sitzkreis, Stehkreis, U-Form, Arena) wird im gewählten Raum gezeigt – maßstäblich mit Tafel, Pult, Tür, Fenstern und Schränken. Ohne Raum gelten die Organisationsformen wie bisher.
- **Organisationsformen je Raum:** Ein Raum hat einen **Grundriss** (`items`: Tafel, Pult, Tür, Fenster, Schrank) und je Organisationsform eine Anordnung der Plätze (`layouts[Form]`: Tische, Werkbänke, Stühle, Stehplätze). Fehlt sie, stellt `rooms.arrange()` die Form passend zur Lerngruppe selbst in die freie Fläche hinter Tafel und Pult („automatisch“: Tischzahl, Tische nebeneinander, Tischgruppen, Zahl der Kinder). Im Raumplaner (Stift neben der Raumauswahl) gibt es oben die Teile „Grundriss“ und die Organisationsformen; wird an einer automatischen Anordnung etwas verschoben, wird sie fest übernommen („angepasst“, gilt dann für alle Lerngruppen in diesem Raum; „Zurück auf automatisch“ verwirft sie). Neu: Teil „Stehplatz“.
- **Standardraum je Lerngruppe:** Der Stern neben der Raumauswahl merkt den gewählten Raum als Standardraum (`technik.classes[].room`). Eine andere Auswahl oben gilt nur, bis die Lerngruppe gewechselt wird; dann ist wieder ihr Standardraum gewählt. Ein neuer Raum wird Standardraum, wenn die Lerngruppe noch keinen hat.
- **Standardsitzplan in Räumen:** weiterhin einer je Lerngruppe als flache Liste (`standard.seats`). In jedem Raum und jeder Organisationsform werden die Plätze in derselben Reihenfolge besetzt (automatisch: Reihenfolge der Organisationsform, angepasst: von vorn links nach hinten rechts). Kinder, für die ein angepasster Raum zu wenige Plätze hat, stehen in der Leiste „ohne festen Platz“.
- **Vollbild („Ansicht vergrößern“) repariert:** Bei Gruppentischen waren die Tischinseln leer (die Regel zum Ausblenden der Seitenleiste traf auch die Tischseiten), und die Knöpfe oben lagen übereinander. Jetzt steht die Leiste oben rechts für sich, Hinweise sind ausgeblendet, und Sitzplan bzw. Teams werden so verkleinert, dass sie ohne Scrollen auf einen Bildschirm passen (`fitPresent`). Teams füllen im Vollbild die Breite mit großer Schrift.
- **Hütchen schöner:** Das Planungssymbol „Hütchen“ im Hallenplan ist ein Markierungshütchen von schräg oben (Fuß, Licht und Schatten, weißer Streifen mit der Nummer, Schatten); es steht auch bei gedrehten Elementen aufrecht. Das Gerät „Hütchen“ hat Fußplatte, Licht und Schatten, Streifen und Öffnung an der Spitze.
- **Datenstand 8:** Räume aus 2.7.0 werden übernommen – ihre Tische, Werkbänke und Stühle werden die Anordnung für Omnibus; Lerngruppen mit „Eigener Raum“ bekommen diesen Raum als Standardraum und Omnibus, ihr Standardsitzplan wird in Lesereihenfolge übernommen. Ältere App-Fassungen speichern nichts mehr, bis sie die neue Version geladen haben.

## Neu in 2.7.0

- **Raumplaner (`js/room.js`):** neue Organisationsform „Eigener Raum“ in der Sitzordnung. Ein Raum hat Breite (Tafelwand) und Tiefe in Metern und besteht aus Teilen: Zweier-, Einzel- und Gruppentisch, Werkbank, Stuhl, Tafel, Pult, Tür, Fenster und Schrank. „Neuer Raum“ legt einen Raum mit Tafel, Pult, Tür, Fenstern und Tischreihen an (Reihen, Tische je Reihe, Tischart, Lage der Tür); danach im Editor ziehen (5-cm-Raster), an der Ecke die Größe ändern, drehen, kopieren, löschen, Plätze je Tisch (1–12) und Beschriftung einstellen; Pfeiltasten verschieben um 10 cm (Alt: 1 cm), Entf löscht. „Tische in Reihen neu anordnen“ ersetzt nur die Tische.
- **Sitzen im Raum:** Im Standardsitzplan sind die Plätze über `"<Tisch-Kennung>:<Nummer>"` zugeordnet (`standard.room`, `standard.slots`); Verschieben eines Tisches nimmt seine Kinder mit. Beim Wechsel zwischen „Eigener Raum“ und anderen Organisationsformen bleibt die Reihenfolge der Plätze (Lesereihenfolge: Reihen von vorn nach hinten, darin von links). Bei „Gemischt“ (`settings.room`) bekommt jede Gruppe eigene Tische in Lesereihenfolge; reicht das nicht, werden die Plätze ohne Tischgrenzen gefüllt, fehlende Plätze nennt ein Hinweis. „Blick von der Tafel“ dreht auch den eigenen Raum.
- **Räume** liegen in `technik.rooms` (höchstens 30 Räume, je 300 Teile) und gehören keiner Lerngruppe. Wird ein Raum gelöscht, wechseln Lerngruppen, die ihn nutzen, zu Omnibus; die Reihenfolge der Plätze bleibt.
- **Tischgruppen nebeneinander:** bei Gruppentischen 1 bis 6 Tischinseln je Reihe (`settings.icols` bzw. `standard.icols`; ohne Angabe 2, ab fünf Inseln 3).
- **Datenstand 7.**

## Neu in 2.6.0

- **Standardsitzplan (`js/gruppen.js`):** Die Sitzordnung hat zwei Fassungen – „Standardsitzplan“ (wer normalerweise wo sitzt) und „Gemischt“ (Gruppen nach Anwesenheit, wie bisher). Gibt es einen Standardsitzplan, öffnet die Sitzordnung damit. Anlegen: „Jetzige Verteilung übernehmen“ oder „Alphabetisch füllen“. Ordnen durch Ziehen: auf ein Kind = tauschen, auf einen freien Platz = umziehen, auf die Leiste „ohne Platz“ = Platz freigeben. Der Standardsitzplan wird nie von selbst gemischt; wer heute fehlt, erscheint grau („fehlt“), der Platz bleibt. Neue Kinder der Lerngruppe stehen in der Leiste „ohne Platz“ („Auf freie Plätze setzen“). Organisationsform, Tischzahl, Tische nebeneinander und Tischgruppen sind für den Standardsitzplan eigens gespeichert.
- **Daten:** `technik.classes[].standard = { layout, tables, groups, cols, seats, savedAt }`; `seats` ist eine flache Liste (Kennung oder `null`), Tisch *t* sind die Plätze 2*t* und 2*t* + 1. `settings.cols` (2–5, ohne Angabe automatisch: 2 bis 6 Tische, 3 bis 15, sonst 4) legt bei Omnibus die Tische nebeneinander fest.
- **Darstellung der Sitzordnung neu:** Der Raum nutzt die ganze Breite (Größen über Container-Abfragen statt fester Pixel), Namen stehen groß und dunkel, lange Namen werden kleiner statt abgeschnitten, die Tischnummer sitzt klein in der Ecke, Omnibus hat zwei bis fünf Tische nebeneinander. Gilt für alle Organisationsformen, auch im Druck und in der großen Ansicht.
- **Blick von der Tafel:** Knopf im Sitzplan dreht den Raum um 180° (Tafel unten) – so, wie die Lehrkraft ihn von vorn sieht. Gilt je Gerät (`localStorage` `klassenkompass.seatFlip`).
- **Datenstand 6:** ältere App-Fassungen speichern nichts mehr, bis sie die neue Version geladen haben.

## Neu in 2.5.0 (Stand 2.5.1)

2.5.1 bringt nur aktualisierte Texte: Hilfe, Einführung und Datenschutzhinweise der App nennen die neuen Objekte, die Lautstärke-Ampel (Mikrofon) und die Differenzierung im Quiz.

- **Endtöne der Timer zur Auswahl (`js/sound.js`):** Klangschale (neuer Standard: laut, aber ruhig, langer Ausklang), Glockenspiel, Windspiel, Gong, Wecker (der bisherige Ton) und Pfiff für die Halle. Am Zahnrad des Timers: Probehören, Lautstärke, Wiederholungen (1 bis 3 Mal) und ein leiser Vorwarnton (30 s bis 5 min vorher). Jeder Timer merkt sich seinen Ton; Timer ohne Angabe bekommen die Klangschale. Alle Töne entstehen im Browser und werden wie bisher im Voraus eingeplant. Die Grundtöne liegen bei etwa 250 bis 900 Hz, weil Beamer- und Laptoplautsprecher tiefe Töne kaum wiedergeben. Klangschale, Glockenspiel und Pfiff stehen auch im Intervalltimer zur Wahl.
- **Neue Objekte für den Bildschirm (`js/widgets.js`, zweite Reihe unter „Hinzufügen“):**
  - *Glücksrad* – drehen per Klick; Vorlagen Bewegung, Retrospektive, Meckerrunde, Honigdusche, Zahlen 1–8, Lerngruppe oder eigene Felder (eine Zeile je Feld); gezogene Felder auf Wunsch herausnehmen.
  - *Zufallsauswahl* – zieht ein Kind oder mehrere aus einer Lerngruppe, aus den Tieren des Kartenquiz oder aus Nummern; ohne Wiederholung, bis alle dran waren; „fehlt heute“ aus dem Bereich Gruppen wird übersprungen.
  - *Arbeitsform* – Stille, Flüstern, Partnerarbeit, Gruppenarbeit, „Alle hören zu“ als großes Symbol. Auf Wunsch mit Lautstärke-Ampel über das Mikrofon (je Arbeitsform eine eigene Grenze, Regler für die Empfindlichkeit, optional Klangschale bei anhaltendem Lärm). Das Mikrofon wird nur ausgewertet; nichts wird aufgenommen, gespeichert oder gesendet.
  - *Auftragskarte* – Pflicht, Zusatz, Material und Hilfe, dauerhaft sichtbar (wie die Auftragsfolie).
  - *Stundenablauf* – Phasen mit Minuten und Uhrzeiten; die laufende Phase ist hervorgehoben („noch 12 min · dann: Aufräumen“), optional mit Ton beim Wechsel.
  - *Ruhezeichen* – ein Knopf, der sofort einen Ton spielt (Standard: Klangschale).
  - *Dienste* – verteilt Dienste (z. B. „Kehren 2“) reihum; „Weiter“ gibt sie an die nächsten Kinder.
  - *Hilfe-Warteliste* – die Lehrkraft trägt ein, wer Hilfe braucht; der Haken entfernt das Kind.
  - *Anzeigetafel* – Spielstand für zwei Teams, auf Wunsch mit Spielzeit und Schlusspfiff.
  - *Tafel* – Schreiben und Malen mit Stift, Finger oder Maus: fünf Farben, drei Strichstärken, Radierer (entfernt ganze Striche), „zurück“ und „wischen“; Hintergrund Weiß, Tafelgrün, liniert oder kariert. Das Tafelbild wird als Strichliste im Objekt gespeichert (höchstens 500 Striche; die ältesten weichen).
  - *Stationen* – Zeit je Station und Wechselzeit; die Tabelle zeigt, welche Gruppe wo ist und wohin sie wechselt, auf Wunsch mit Hallenplan daneben. Töne wie beim Intervalltimer.
- **Vorlagen für den Bildschirm:** „Vorlagen“ in der unteren Leiste speichert die jetzige Anordnung unter einem Namen (bis zu 40, seit 2.36.0; z. B. Ankommen, Arbeitsphase, Aufräumen) und lädt sie wieder; Timer beginnen dabei von vorn.
- **Mehrpersonen-Stoppuhr:** Zeiten als Tabelle (CSV).
- **Kartenquiz – Differenzierung (alles freiwillig, Standard: aus; Quiz → „Differenzierung“):**
  - *Zweite Chance* – nach dem ersten Scannen zeigt „Zweite Chance“ nur die Verteilung ohne Lösung; die Kinder beraten sich und zeigen ihre Karten noch einmal. Gewertet wird die zweite Antwort; wer beim zweiten Scannen fehlt, behält die erste. Beim Auflösen steht dabei, wie viele in der ersten Runde richtig lagen. Solange die zweite Chance möglich ist, wird nicht automatisch aufgelöst.
  - *G- und M-Fassung* – eine Frage kann eine zweite, leichtere Fassung haben (eigene Antworten, eigene richtige Antwort, optional eigener Text). Beide stehen nebeneinander am Beamer. Bei „Klasse & Karten“ wird je Tier G oder M gewählt; gewertet wird gegen die eigene Fassung. Die G-Fassung hat höchstens so viele Antworten wie die Frage.
  - *Sternchenfrage* – zählt nur, wenn sie richtig beantwortet wird (Rangliste, Ergebnis, Anteil richtig).
  - *Thema* je Frage – die Ergebnisansicht zeigt je Thema den Anteil richtiger Antworten und die Tiere, die dort höchstens die Hälfte richtig hatten.
  - *Tipp* je Frage – im Quiz einblendbar. *Vorlesen* – liest Frage und Antworten mit der Stimme des Geräts vor.
  - *Klassenziel* und *Abschluss ohne Podium* – am Ende steht das gemeinsame Ergebnis der Klasse (mit „Ziel erreicht“), ohne Tiernamen; der Zwischenstand entfällt dann.
  - *Rangliste:* neue Spalte „Zuletzt“ – das letzte Quiz jedes Tiers im Vergleich zu den Quiz davor (▲, ▼, =).
  - Welches Tier die G-Fassung bearbeitet, steht in der App (und im Abgleich mit Konto); wer das Tier ist, weiterhin nur auf dem Zuordnungsblatt. Bei sehr wenigen G-Kindern lässt die Verteilung der G-Fassung am Beamer Rückschlüsse auf einzelne Antworten zu.
- **Import:** Fragen kennen zusätzlich `bonus`, `tag`, `hint` und `g` (siehe `docs/IMPORT.md`). Ältere Dateien bleiben gültig.
- **Datenstand 5:** Geräte mit einer älteren App-Fassung speichern nichts mehr, bis sie die neue Version geladen haben („Neue Version“) – so gehen die neuen Objekte und Felder nicht verloren.

## Neu in 2.4.0

- **Ein Import für alles (`js/importer.js`, `js/importformat.js`):** Zahnrad → „Importieren“ sowie die Pfeil-Knöpfe im Quiz und in den Hallenplänen öffnen denselben Dialog. Er liest Fragensätze, Hallenpläne und Lerngruppen – einzeln oder gemeinsam in einer Datei (`"kind": "bundle"`) –, eine einfache Namensliste und die Sicherung der ganzen App. Eingabe: Datei(en) wählen, in den Dialog oder ins Fenster ziehen, Text einfügen, „Aus Zwischenablage“ oder am PC einfach Strg+V in der App. Die Vorschau zeigt vor dem Übernehmen, was erkannt wurde, oder die genaue Fehlerstelle (Satz/Frage, Plan/Element). Nachsichtig beim Lesen: Markdown-Codeblock, Text um das JSON herum und überzählige Kommas stören nicht. Das vollständige Format mit Beispielen steht in [`docs/IMPORT.md`](docs/IMPORT.md) und im Dialog unter „Format und Beispiel“ (kopierbar, z. B. als Auftrag an eine KI). `node tools/import-check.mjs datei.json` prüft eine Datei mit denselben Regeln wie die App.
- **Lerngruppen importieren:** `{ "name", "subject", "students": ["Anna", "Ben, 7b"], "quiz": true }`. Gibt es die Lerngruppe (gleicher Name) schon, kommen nur fehlende Kinder dazu; `quiz` legt eine Quiz-Klasse mit gleicher Kennung und Kinderzahl an.
- **Fragensätze:** zusätzlich `"class"` (Name der Quiz-Klasse) bzw. `"allClasses": true` je Satz; `correct` darf auch der Antworttext oder `true`/`false` sein (ohne `options` entsteht Richtig/Falsch).
- **Ei-Timer (`js/hatch.js`):** Am Ende schlüpft jedes Mal ein anderes Tier – 30 eigene Zeichnungen, echte (Küken, Eule, Pinguin, Schnabeltier …) und erfundene (Drache, Einhorn, Phönix, Flammenfuchs, Wolkenschaf …). Welches Tier schlüpft, ergibt sich fest aus Timer und Startzeit: auf allen Geräten gleich, bei jedem Start neu, nie zweimal dasselbe hintereinander. Unter dem Ei steht z. B. „Ein Drache ist geschlüpft!“.
- **Ansichten:** Die Kopfzeile überlappt nicht mehr zwischen 761 und 1280 px Breite (Tablett hoch und quer): erst entfällt der Untertitel, dann der Name, bis 900 px stehen die Bereiche in einer zweiten Zeile. Handy quer (Höhe bis 520 px): eine schmale Kopfzeile, die mitscrollt, kleine Überschrift, Bildschirm-Objekte nebeneinander und an die Höhe angepasst – auch in der großen Ansicht. Die Leiste „Hinzufügen“ im Bildschirm bricht am Tablett um, statt seitlich abgeschnitten zu sein.
