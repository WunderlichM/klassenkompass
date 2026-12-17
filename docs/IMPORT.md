# Import-Format (seit 2.4.0, Fragenfelder zur Differenzierung seit 2.5.0)

Eine JSON-Datei (oder eingefügter Text) kann **Lerngruppen**, **Fragensätze** und **Hallenpläne** enthalten – einzeln oder gemeinsam. Alles wird in der App über **Zahnrad → Importieren** eingelesen (auch: Pfeil im Quiz / in den Hallenplänen, Datei ins Fenster ziehen, Strg+V). Vor dem Übernehmen zeigt die Vorschau, was erkannt wurde.

Prüfen ohne App: `node tools/import-check.mjs datei.json` (gleiche Regeln wie die App, Node ab 18).

## Gemeinsame Datei

```json
{
  "app": "KlassenKompass", "kind": "bundle", "v": 1,
  "groups": [ … ],
  "sets":   [ … ],
  "plans":  [ … ]
}
```

Alle drei Listen sind optional. Ebenfalls erlaubt: nur `{ "sets": [ … ] }`, nur `{ "plans": [ … ] }`, nur `{ "groups": [ … ] }`, eine nackte Liste oder ein einzelnes Objekt (erkannt an `questions`, `items` bzw. `students`). `app`, `kind` und `v` dürfen fehlen. Ein Markdown-Codeblock um das JSON, Text davor oder danach und überzählige Kommas vor `}` oder `]` stören nicht.

Reihenfolge beim Import: erst Lerngruppen, dann Fragensätze, dann Hallenpläne – ein Fragensatz kann sich deshalb auf die Quiz-Klasse einer Lerngruppe aus derselben Datei beziehen.

## Lerngruppen (`groups`)

```json
{ "name": "7ab Technik", "subject": "Technik", "quiz": true,
  "students": ["Anna", "Ben, 7b", { "name": "Cem", "class": "7a" }] }
```

| Feld | Bedeutung |
|---|---|
| `name` | Name der Lerngruppe (bis 60 Zeichen). Fehlt er, fragt der Dialog danach. |
| `subject` | Fach, z. B. `Technik`, `Sport`, `Informatik` (Standard: Technik). `Sport` öffnet mit Teams, alles andere mit der Sitzordnung. |
| `students` | Liste, höchstens 80. Je Kind ein Text (`"Anna"`, `"Ben, 7b"`, `"Ben (7b)"`) oder `{ "name", "class" }`. **Nur Vornamen.** |
| `quiz` | `true`: Quiz-Klasse mit gleicher Kennung und Kinderzahl (höchstens 40 Karten) anlegen. |

- Gibt es eine Lerngruppe mit gleichem Namen (Groß-/Kleinschreibung egal), kommen nur **fehlende Kinder** dazu. Nichts wird gelöscht oder umbenannt.
- Reiner Text ohne JSON mit mindestens zwei Zeilen gilt als Namensliste für eine Lerngruppe (eine Person je Zeile).
- Dateien mit Namen nicht in Cloud-Ordnern ablegen (siehe Datenschutz in der README).

## Fragensätze (`sets`)

```json
{ "title": "Werkzeugkunde", "class": "7ab Technik",
  "questions": [
    { "text": "Womit sägt man Holz quer zur Faser?", "options": ["Feinsäge", "Feile", "Raspel", "Zange"], "correct": "A" },
    { "text": "Beim Bohren trägt man eine Schutzbrille.", "correct": true },
    { "text": "Was hat dir heute geholfen?", "options": ["Video", "Hilfeheft", "Partner"], "correct": null }
  ] }
```

| Feld | Bedeutung |
|---|---|
| `title` | Titel (bis 80 Zeichen). Gibt es ihn schon, hängt die App „(2)“ an – nichts wird überschrieben. |
| `class` | Name der Quiz-Klasse. Fehlt die Klasse (oder das Feld), gilt die Auswahl im Dialog. |
| `allClasses` | `true`: bewusst für alle Klassen freigeben. |
| `questions` | 1 bis 100 Fragen. |
| `questions[].text` | Fragetext (bis 400 Zeichen). |
| `questions[].options` | 2 bis 4 Antworten (je bis 120 Zeichen). Fehlen sie und ist `correct` `true`/`false`, entsteht Richtig/Falsch. |
| `questions[].correct` | Buchstabe `"A"`–`"D"`, Zahl ab 0, der genaue Antworttext, `true`/`false` oder `null` (Umfrage ohne richtige Antwort). |
| `questions[].bonus` | Optional (seit 2.5.0). `true`: Sternchenfrage – sie zählt nur, wenn sie richtig beantwortet wird. Nur bei Fragen mit richtiger Antwort. |
| `questions[].tag` | Optional (seit 2.5.0). Thema der Frage (bis 40 Zeichen), z. B. `"Messen"`. Die Ergebnisansicht wertet je Thema aus. |
| `questions[].hint` | Optional (seit 2.5.0). Tipp (bis 160 Zeichen), den die Lehrkraft im Quiz einblenden kann. |
| `questions[].g` | Optional (seit 2.5.0). G-Fassung derselben Frage: `{ "text"?, "options", "correct" }`. `options`: 2 bis 4 Antworten, höchstens so viele wie die Frage; `correct` wie oben, aber nicht `null`; `text` nur, wenn die G-Fassung anders formuliert ist. Gezeigt wird sie erst, wenn im Quiz unter „Differenzierung“ die G- und M-Fassung eingeschaltet ist. |

| `questions[].part` | Optional (seit 2.51.0). Abschnitt der Stunde, 1 bis 9 (auch `abschnitt`). Siehe „Abschnitte“ unten. |
| `diff` | Optional (seit 2.51.0), am Fragensatz. Eigene Differenzierung, gilt bei jedem Start dieses Satzes statt der allgemeinen Einstellung: `{ "levels": true, "second": true, "shuffle": true, "podium": true, "goal": 70, "speak": false }`. `shuffle` = Antworten bei jedem Start neu mischen (nicht bei Richtig/Falsch, Ja/Nein und Antworten wie „A und B“). Fehlt ein Schalter, ist er aus (`podium` an). |

Beispiel mit Differenzierung:

```json
{ "text": "Wie lang ist das Werkstück im Bild?", "options": ["12 cm", "120 cm", "1,2 cm", "12 mm"], "correct": "A",
  "tag": "Messen", "hint": "Lies die Einheit am Lineal ab.",
  "g": { "text": "Ist das Werkstück im Bild 12 cm lang?", "options": ["Ja", "Nein"], "correct": "A" } }
```

| `questions[].img` | Optional (seit 2.21.0). Bild zur Frage als data:-URL (`data:image/png;base64,…`, auch JPEG, WebP, GIF; höchstens etwa 6 MB), auch `image`/`bild`. Die App verkleinert es beim Import auf höchstens 1280 px und speichert es wie ein hochgeladenes Bild (mit Konto auch im Konto). Bilder an den Antworten gibt es nur im Editor der App. |

### Abschnitte (seit 2.51.0)

Eine Stunde mit mehreren Quiz-Phasen nutzt **einen** Fragensatz, dessen Fragen mit `part` auf Abschnitte verteilt sind:

```json
{ "title": "Raspel und Feile", "class": "6ab Technik", "diff": { "shuffle": true },
  "questions": [
    { "text": "Welches Werkzeug nimmt mehr Holz ab?", "options": ["Raspel", "Feile", "Schleifpapier"], "correct": "A", "part": 1 },
    { "text": "In welche Richtung arbeitet die Raspel?", "options": ["Beim Vorschieben", "Beim Zurückziehen"], "correct": "A", "part": 1 },
    { "text": "Was kommt nach dem Feilen?", "options": ["Schleifen", "Raspeln", "Sägen"], "correct": "A", "part": 2 } ] }
```

- In der Stunde: `{ "kind": "quiz", "set": "Raspel und Feile", "part": 1 }` und später `{ "kind": "quiz", "set": "Raspel und Feile", "part": 2 }` (im Bereich Quiz: Auswahl „Abschnitt“ neben „Quiz starten“, im Direktlink `#/quiz?satz=…&abschnitt=2`).
- Abschnitt 1 zeigt nur seine Fragen. Danach pausiert das Quiz: Zwischenstopp mit dem Ergebnis der Klasse, **ohne Namen**.
- Abschnitt 2 setzt **denselben Durchgang** fort (Anwesenheit bleibt, die Punkte laufen weiter). Erst nach dem letzten Abschnitt kommen Podium bzw. Platzierung und das Ergebnis unter „Ergebnisse“.
- „Jetzt auswerten“ beendet einen pausierten Durchgang vorzeitig. Pausierte Durchgänge vom Vortag werden beim nächsten Öffnen beendet.
- Fragen ohne `part` erscheinen nur, wenn der ganze Fragensatz gestartet wird. Die Fragenzahl steht in der Stunde je Abschnitt dabei („Kartenquiz: Raspel und Feile · Abschnitt 1 · 2 Fragen“).

Ohne `img` sind keine Bilder in der Datei. Für gute Fragen gelten die Quizregeln aus `KWS/AGENTS.md` Abschnitt 10 (wenige Fragen, genau eine eindeutig richtige Antwort).

## Hallenpläne (`plans`)

```json
{ "title": "Völkerball", "topic": "Völkerball", "lesson": "2026.11.18 · Klasse 6 · Werfen", "phase": 1,
  "floor": "halle", "lines": ["volleyball"],
  "items": [
    { "kind": "zone", "m": [1, 13, 1, 14], "color": "#2e7d4f", "text": "Feld A" },
    { "kind": "zone", "m": [13.5, 26.2, 1.5, 13.5], "form": "u-l", "band": [3.6, 1.5] },
    { "kind": "gear", "gear": "bank_lang", "view": "laengs", "at": [13.5, 7.5], "L": 3.4 },
    { "kind": "kid", "at": [5, 6], "color": "#c94040" },
    { "kind": "teacher", "at": [13.5, 1] },
    { "kind": "cone", "at": [3, 3], "text": "1" },
    { "kind": "arrow", "from": [5, 6], "to": [10, 6] }
  ],
  "rules": { "title": "Völkerball", "items": ["Nur unterhalb der Schulter treffen."], "print": true } }
```

- Maße in **Metern** auf dem Hallenboden: x von links 0–27, y von vorn nach hinten 0–15 (Standardhalle).
- `gym` (optional, seit 2.10.0): eigene Halle, z. B. `"gym": { "name": "Dreifeldhalle", "len": 45, "dep": 27, "items": [ { "kind": "gear", "gear": "tor", "view": "gespiegelt", "at": [1, 13.5] } ] }` – `len` = Länge von links nach rechts (6–60 m), `dep` = Breite von vorn nach hinten (5–40 m), `items` = feste Geräte der Halle (Tore, Körbe, Türen …) im selben Format wie die Elemente. Die Meterangaben des Plans gelten dann in dieser Halle (x 0–`len`, y 0–`dep`). Beim Import wird eine Halle mit gleichem Namen und gleichen Maßen wiederverwendet, sonst neu angelegt. Ohne `gym` gilt die Standardhalle 27 m × 15 m. Seit 2.11.0 kann `gym` eine Vorlage nennen: `"gym": { "template": "einfeld" }` (`leer`, `einfeld` 27 × 15 m, `zweifeld` 45 × 22 m, `dreifeld` 45 × 27 m) – dann kommen Name, Maße und Einrichtung der Vorlage mit (Türen, Geräteraumtore, Tore, Basketballkörbe, Sprossenwände, Seilanlage, stehende Weichböden und Matten, Trennvorhänge); `name`, `len`, `dep` dürfen sie überschreiben, `items` ergänzen sie. Neue Geräte für die Einrichtung: `weichboden_stehend`, `sprossenwand_reihe`, `seilanlage` (alle mit `L` dehnbar), `doppeltuer`.
- `kind`: `zone` (Bereich, `m: [x0, x1, y0, y1]`, optional `form` und `band`), `gear` (Gerät aus dem Katalog, optional Länge `L` in m), `cone`, `kid`, `teacher`, `ball`, `cross`, `tag`, `text` (jeweils `at: [x, y]`), `arrow` (Laufweg) und `path` (Weg nach Freigabe) mit `from`/`to`.
- `floor`: `halle`, `linien` oder `leer`. `lines`: `basketball`, `handball`, `volleyball`, `badminton`, `fussball`; seit 2.14.0 außerdem die eingeblendeten Geräte `koerbe` (zwei Körbe über den Grundlinien), `tore` (zwei Handballtore) und `netz` (Volleyballnetz, bei nur `badminton` die Badmintonnetze) – nicht verschiebbar, entfallen, wenn die Halle das Gerät fest hat.
- `lesson` (mit Datum beginnen) und `phase` (1–20) ordnen den Plan in die Stunden-Ansicht ein; `topic` in die Themen.
- Alle Geräte mit ihren Ansichten: `node tools/hallplan.mjs --list`. Vorschau als PDF/PNG: `node tools/hallplan.mjs plan.json --out <Ordner>`.
- „Vorhandene Pläne mit gleichem Namen ersetzen“ im Dialog überschreibt gleichnamige Pläne (Kennung, Thema und Stunde bleiben, wenn die Datei keine nennt).

## Sicherung der ganzen App

Die verschlüsselte Sicherung („Daten exportieren“) und ältere unverschlüsselte Sicherungen werden im selben Dialog erkannt; danach folgen wie bisher Passwort und die Wahl „hinzufügen“ oder „ersetzen“.


## Jeopardy-Spielbretter (`boards`, seit 2.20.0)

```json
{ "boards": [ { "title": "Klassenarbeit Holz – Klasse 6",
  "categories": [
    { "name": "Werkzeuge", "questions": [
      { "text": "Womit sägst du eine Kurve aus?", "answer": "Mit der Laubsäge" },
      { "text": "…", "answer": "…" } ] } ] } ] }
```

| Feld | Bedeutung |
|---|---|
| `title` | Titel (bis 80 Zeichen). Gibt es ihn schon, hängt die App „(2)“ an – nichts wird überschrieben. |
| `categories` | 2 bis 6 Kategorien (gedacht: 4). |
| `categories[].name` | Name der Kategorie (bis 40 Zeichen, Pflicht). |
| `categories[].questions` | 1 bis 5 Fragen. Die Reihenfolge bestimmt die Punkte: 20, 40, 60, 80, 100. |
| `questions[].text` | Frage (bis 400 Zeichen), auch `q`/`question`. |
| `questions[].answer` | Die richtige Antwort (bis 300 Zeichen), auch `a`/`antwort`. Am Beamer erst nach „Richtig“, „Niemand“ oder „Antwort zeigen“ sichtbar. |
| `questions[].img` | Optional (seit 2.21.0). Bild zur Frage als data:-URL wie bei den Fragensätzen. Es steht am Beamer groß unter der Frage. Das Bild soll die Frage erklären (Zeichnung, Werkzeug, Maße), aber die Antwort nicht verraten. Beim Export eines Spielbretts kommen die Bilder als data:-URL mit. |

- Gespielt wird unter **Quiz → Jeopardy**; die Teams kommen aus Gruppen → Teams.
- Seit 2.52.0 auch auf dem Bildschirm: Objekt „Jeopardy“ (unter „Klasse“). In einer Stunde startet `{ "kind": "quiz", "set": "<Titel des Spielbretts>" }` das Spiel dort mit den Teams der Lerngruppe der Stunde – ohne Wechsel in den Bereich.
- Fragen je Kategorie **von leicht (20) nach schwer (100)** ordnen: oben Wissen aus dem Alltag, dann Fachbegriffe und mehrteilige Antworten, unten Begründen oder Rechnen in mehreren Schritten.
- Jede Frage braucht genau **eine** eindeutige Antwort, die die Lehrkraft mündlich prüfen kann.

## Stoffverteilungspläne (`stoffplan`, seit 2.69.0)

Seit 12.12.2026 ist KlassenKompass führend (Lehrkraft): Bearbeitet wird unter Mehr → Stoffverteilungsplan. Die Excel-Dateien wurden einmal mit `python3 tools/stoffplan.py <Stoffverteilungsplan.xlsx> … > Stoffplan.kk.json` übernommen.

```json
{ "stoffplan": [ { "title": "Technik 6", "subject": "Technik",
    "rows": [ { "d": "2026-12-17", "n": 1, "topic": "Holz: Katamaran", "theme": "Bug fertig formen", "notes": "…", "media": "Raspel, Feile" },
              { "d": "2026-12-24", "n": 1, "off": "Weihnachtsferien" },
              { "w": "Woche 3", "n": 1, "theme": "…" } ],
    "notes": [ { "k": "Grundlage", "t": "Bildungsplan …" } ] } ] }
```

- Zeile: `d` Datum (JJJJ-MM-TT, leer = Datum offen) oder `w` Projektwoche, `n` Stunde (1–12), `topic` Überthema, `theme` Thema, `notes` Hinweise, `media` Medien und Werkzeuge, `off` Entfallgrund (gesetzt = entfällt), `grp` Gruppierung (Sport), `st: "ok"` = gehalten (nur nach Rückmeldung).
- Gleicher Titel und gleiches Fach ersetzt den ganzen Plan (Zeilen und Notizen); die zugeordnete Lerngruppe bleibt.
- **Änderung statt Ersetzen:** `"update": true` ändert nur die genannten Zeilen (gleiches `d` bzw. `w` und gleiches `n`) und nur die genannten Felder (ein leerer Wert löscht das Feld); unbekannte Zeilen kommen dazu. So lassen sich Änderungen über den Eingang schicken, ohne Bearbeitungen in der App zu überschreiben:
  `{ "stoffplan": [ { "title": "Technik 6", "update": true, "rows": [ { "d": "2027-01-14", "n": 1, "theme": "Schaufelrad mit Schlitzen", "notes": "…" } ] } ] }`
- Lesen von außen: `#/stoffplan?plan=Technik%206&alles=1` zeigt den Plan mit allen Hinweisen aufgeklappt (z. B. im eingebauten Browser als Text lesen).

## Arbeitsstand (`arbeitsstand`, seit 2.77.0)

Je Lerngruppe und Werkstück die Arbeitsschritte wie auf der Arbeitsübersicht bzw. im Hilfeheft. Die Haken setzt die Lehrkraft in der App (Mehr → Arbeitsstand); der Import legt nur die Schritte an.

```json
{ "arbeitsstand": [ { "title": "Katamaran", "group": "6ab · Technik",
  "steps": ["Bug anzeichnen", "Bug aussägen", "Aussparung sägen", "Bug raspeln und feilen", "Löcher bohren", "Rundstäbe ablängen", "Schaufelrad", "Schleifen", "Montage"] } ] }
```

- Ein Schritt ist ein Text oder (seit 2.77.1) `{ "nr": "3", "t": "Bug anzeichnen" }` mit der Nummer aus Hilfeheft bzw. Arbeitsübersicht (höchstens 6 Zeichen); die Tabelle zeigt dann diese Nummer statt 1, 2, 3 …
- Import-Link: `python3 tools/stunden-link.py datei.json` erzeugt `#/arbeitsstand?import=…` (Vorschau, übernommen erst mit „Importieren“).
- `title` (Pflicht, höchstens 60 Zeichen), `steps` (Pflicht, 1–30 Schritte, je höchstens 80 Zeichen), `group` = Name der Lerngruppe (ohne Angabe die gewählte).
- Gleiches Werkstück (Titel) in derselben Lerngruppe: nur die Schritte werden ersetzt. Schritte mit gleichem Text behalten ihre Haken, entfallene Schritte verlieren sie.
- Geht über Importieren, Import-Link und Eingang.

## Hilfehefte (`hilfehefte`, seit 2.80.0)

Je Werkstück ein Hilfeheft wie aus dem früheren Hilfeheft-Baukasten: Titelseite mit Inhalt, dann je Arbeitsschritt eine Seite A4 quer (links Bilder, rechts Achtung, Problemkarten „Problem – nächster Schritt“ und „Weiter“). In der App unter Mehr → Hilfehefte änderbar, als Vorlage kopierbar und druckbar (A4 quer oder A5, zwei Seiten auf A4 hochkant).

```json
{ "hilfehefte": [ { "title": "Katamaran", "kl": "6", "stoff": "Holz", "art": "bau", "cover": "drive:1AbC…", "logo": "drive:1XyZ…", "end": "Fertig: der Lehrkraft zeigen",
  "guide": ["Schritt suchen: Die Nummer steht oben links.", "Problem suchen und machen, was dort steht.", "Nur mit Einweisung und Freigabe arbeiten."],
  "pages": [ { "t": "Bug anzeichnen", "k": "Bug",
               "imgs": [ { "src": "drive:1Def…", "x": 0, "y": 0, "w": 1, "h": 0.56 }, { "src": "drive:1Ghi…", "x": 0.2, "y": 0.6, "w": 0.6, "h": 0.4 } ],
               "warn": ["Erst nach Freigabe sägen."], "warnAt": 0,
               "cards": [ { "h": "1  Messen", "l": ["Vom Nullstrich aus."] }, { "h": "2  Anzeichnen", "l": ["Anschlagwinkel fest an die Kante."] } ],
               "hint": ["Restholz mit einem Kreuz markieren."],
               "table": [["Nr.", "Teil", "Maße in mm"], ["1", "Rumpf", "300 × 60 × 20"]] } ] } ] }
```

- `title` (Pflicht, Werkstück, höchstens 40 Zeichen), `pages` (Pflicht, 1–30 Schritte). Schritt n steht auf Seite n + 1 (Titelseite = Seite 1); „Weiter“ nennt automatisch den nächsten Schritt mit Kurzname (`k`) und Seite, auf der letzten Seite `end`. Eigener Text: `"next"`.
- Bilder: `"drive:<Datei-ID>"` oder ein Drive-Link (Freigabe-Link, wird umgewandelt) bzw. `"potm:name"` (Bilder der App). Der Drive-Ordner muss „Jeder, der über den Link verfügt“ (Betrachter) freigegeben sein. Die App lädt jedes Bild einmal je Gerät und hält es dort vor; Bilddaten liegen nie im Stand oder im Konto.
- `imgs`: höchstens 6 je Seite; `x`, `y`, `w`, `h` = Lage in der linken Bildfläche als Anteil 0–1 (ohne Angabe: ganze Fläche). `warn` = Zeilen der Achtung-Karte, `warnAt` = Lage (0 = ganz oben, n = nach Karte n). `cards` = Problemkarten (Überschrift `h`, Zeilen `l`, höchstens 8). `hint` = fetter Hinweis unter den Bildern. `table` = Tabelle (erste Zeile = Kopf; steht im Kopf „Teil“, bekommt Nr. 1–5 in der ersten Spalte die Teilefarbe – seit 2.81.0 nur dann, z. B. nicht bei Anforderungslisten).
- Einordnung in der Übersicht (seit 2.81.0, alles freiwillig): `kl` = Klasse („6“, „7“, „6/8“), `stoff` = `Holz`, `Metall`, `Kunststoff` oder `Elektro`, `art` = `bau` (Bauanleitung, Standard) oder `konstr` (Konstruktionsaufgabe ohne Bauplan). Fehlt eine Angabe, nimmt die App sie für die bekannten Werkstücke selbst (z. B. Katamaran → Holz, Klasse 6); sonst steht das Heft unter „Weitere“. Tabellenzellen: höchstens 80 Zeichen (bis 2.80.2: 40).
- Gibt es ein Heft mit gleichem Werkstück schon, kommt das neue als „Titel (2)“ dazu; im Import-Dialog kann man stattdessen ersetzen.
- Geht über Importieren und Eingang. Ein Heft in der App sichert „Mehr → Als Datei sichern“ in diesem Format.

## Stunden (`lessons`, seit 2.42.0)

**Vorab prüfen (seit 2.61.0):** `node tools/import-check.mjs Stunde.kk.json [Fragensätze.json]` – nennt Fehler und Hinweise (Tippfehler in Feldern, unbekannte Bilder, fehlender Fragensatz, „Stück für Stück“). Folien ansehen ohne echte Daten: `node tools/probe-run.mjs Stunde.kk.json [Fragensätze.json] --aus Ordner` (Probelauf mit Bildschirmfotos) oder im Browser `…/klassenkompass/?probe=1`.

Import im Bereich **Stunden → Importieren** (JSON einfügen oder seit 2.44.0 **Datei wählen**, z. B. `Stunde.kk.json` aus dem Stundenordner). Gleiche Lerngruppe und gleiches Datum ersetzen die vorhandene Stunde.

**Import-Link (seit 2.44.0):** `#/stunden?import=<JSON, deflate-raw gepackt, base64url>` öffnet den Import mit Vorschau; übernommen wird erst mit „Importieren“. Erzeugen mit `python3 tools/stunden-link.py stunde.json` (gibt den fertigen Link aus). Bilder passen nicht in einen Link – das Skript entfernt sie; Stunden mit Bildern als Datei importieren.

```json
{ "lessons": [ {
  "date": "2026-12-17", "group": "6ab", "title": "Bug fertig formen und Rundstäbe", "start": "07:45", "follow": true,
  "phases": [
    { "kind": "ankommen", "min": 3 },
    { "kind": "angebot", "min": 2 },
    { "kind": "checkin", "min": 3 },
    { "kind": "vorarbeit", "min": 3 },
    { "kind": "arbeit", "title": "Arbeitsphase", "min": 45, "must": ["Bug raspeln", "Bug feilen"], "extra": "Kanten brechen", "material": "Raspel, Feile\nSchraubstock", "help": "Hilfeheft Katamaran S. 6" },
    { "kind": "aufraeumen", "min": 15 },
    { "kind": "quiz", "min": 8, "set": "Raspel und Feile" },
    { "kind": "abschluss", "min": 5, "must": "Woran erkennst du eine Raspel?\nWarum feilt man nach dem Raspeln?" }
  ] } ] }
```

- `group`: Name der Lerngruppe (genau oder als Teil des Namens); ohne Treffer bleibt die Stunde ohne Lerngruppe.
- `folder` (seit 2.50.0): Link zum Stundenordner in Google Drive (`https://drive.google.com/drive/folders/<ID>`). Der Ordnerknopf öffnet dann genau diesen Ordner; ohne `folder` sucht er in Drive nach dem Datum. **Immer mitgeben** – die ID ist die des Stundenordners `JJJJ.MM.TT - Thema` (nicht des Unterordners `Arbeitsdateien`).
- **Nur den Ordnerlink nachtragen (seit 2.68.0):** Ein Eintrag ohne `phases`, nur mit `date`, `group` und `folder` (z. B. `{ "date": "2026-12-17", "group": "6ab", "folder": "https://drive.google.com/drive/folders/…" }`), ändert an der vorhandenen Stunde mit gleicher Lerngruppe und gleichem Datum nur den Ordnerlink. Mehrere solche Einträge dürfen in einer Datei stehen, auch gemischt mit ganzen Stunden. Beim Ersetzen einer ganzen Stunde ohne `folder` bleibt der bisherige Link erhalten.
- `start` (HH:MM): Anfangszeit; der Stundenablauf rechnet damit die Uhrzeiten der Phasen, `follow` blättert zur Anfangszeit jeder Phase weiter (nur am Tag der Stunde).
- `kind`: `ankommen`, `angebot` (Heute im Angebot), `checkin`, `text` (Impuls/Erklärung), `vorarbeit` (Vor der praktischen Arbeit), `arbeit` (Arbeitsphase: `must` Pflicht, `extra` Zusatz, `material`, `help`), `kurztest`, `vortrag`, `aufraeumen` (`must` Aufräumen, `extra` Dienste), `quiz` (`set`: Titel des Fragensatzes oder Jeopardy-Spielbretts; seit 2.51.0 `part`: Abschnitt 1–9, siehe „Abschnitte“), `abschluss`, `pause`, seit 2.52.0 `gruppen` (Gruppen einteilen: `"view": "tische"` Gruppentische oder `"teams"` Teams, z. B. vor Jeopardy; Namen antippen = fehlt heute), seit 2.43.0 `wiederholung`, `werkstueck`, `bild`, seit 2.45.0 `frage` (siehe unten).
- Texte als String mit Zeilenumbrüchen oder als Liste; eine Zeile je Punkt. Ohne `must` nehmen Ankommen, Vor der praktischen Arbeit und Aufräumen + Dienste die **Bausteine**.
- **Bildfolien (seit 2.43.0)** – über die ganze Bühne wie die Folie der POTM, ohne Timer:
  - `wiederholung` (Wiederholung A–D): `must` Frage, `extra` Antworten A–D (eine Zeile je Karte), `imgs` bis zu vier Bilder (A–D), `sol` richtige Antwort als Buchstabe (`"B"`) – der erste Klick deckt sie auf.
  - `heft` (Hilfeheft-Seite, seit 2.80.0): `set` Werkstück des Hilfehefts (leer = das Heft, dessen Werkstück im Titel der Stunde steht), `must` Schritte wie „3“, „6-7“ oder „0“ für die Titelseite (leer = alle). „Weiter“ blättert Seite für Seite.
  - `werkstueck` (Werkstück heute): `must` Arbeitsfolge (eine Zeile je Schritt), `imgs` ein Bild des Werkstücks, `cur` heutiger Schritt ab 1 (davor erledigt, danach offen).
  - `bild` (Erklärbild / Tafelbild): `title`, `must` Text (optional), `imgs` ein oder zwei Bilder, `grid: true` = kariert wie ein Tafelbild.
    Seit 2.51.0 **stiller Impuls Stück für Stück**: `"build": true` (seit 2.61.0; gleichwertig `cur: 1` – `cur` zählt im Import ab 1, **`cur: 0` schaltet es aus**; bis 2.60 stand hier fälschlich `cur: 0`) – die Bilder liegen als Ebenen gleicher Größe übereinander (transparente PNG), jeder Klick legt das nächste darüber, danach erscheint `must` (z. B. „Was ist das?\nWas weißt du darüber?“). PNG und WebP bleiben beim Import transparent.
  - `pause` (seit 2.51.0 als Folie): großes Bild, „Weiter um … Uhr“ aus Beginn und Minuten; `must` optional ein kurzer Hinweis, `imgs` ein eigenes Bild.
  - `abschluss`: `must` zwei Fragen (je Karte eine Zeile), `imgs` optional ein Bild je Karte.
  - Seit 2.52.2 darf jede Folien-Phase `url` haben (nur `https://…`, z. B. ein Video in Google Drive): Auf der Folie erscheint ein Knopf „▶ Video öffnen“ bzw. „Öffnen“, der den Link in einem neuen Tab öffnet. Seit 2.72.0 läuft ein Video in Google Drive (`https://drive.google.com/file/d/<ID>/view`) oder auf YouTube bei `text` und `bild` (ohne `cur`) direkt als Player auf der Folie; `must` steht als eine Zeile darunter, der Knopf bleibt als Ersatz. Drive-Videos dafür auf „Jeder, der über den Link verfügt“ freigeben.
  - Seit 2.49.0 dürfen in `imgs` auch Bilder der PowerPoint-Vorlage stehen: `"potm:name"` (Dateien in `img/potm/`, z. B. `potm:tuer`, `potm:checkin_rakete`, `potm:quizkarte`). `checkin` und `text` nehmen bis zu zwei Bilder; `checkin` mit Zeilen „A …“ und „B …“ und zwei Bildern = Entweder – oder.
  - `imgs`: Liste aus data:-URLs (`data:image/png;base64,…`, transparente PNG bevorzugt) – leere Plätze als `""`. Die Bilder werden beim Import aufs Gerät übernommen und mit Konto auf alle Geräte gebracht.
  - Seit 2.45.0: `frage` (Frage mit Lösung): `title`, `must` Fragen/Aussagen (eine Zeile je Punkt; Zeilen mit `→` am Anfang sind die Lösung und erscheinen erst beim ersten Klick), `extra` Antwortform als Hinweisband unten (z. B. „Daumen hoch oder runter“), `imgs` bis zu vier Bilder.
  - Seit 2.45.0: `checkin` mit `must` (eigene Frage, sonst zufälliger Check-in), `extra` Hinweis und `imgs` ein Bild; `ankommen` mit `imgs` bis zu zwei, `vorarbeit` bis zu drei Bildern rechts neben den nummerierten Schritten; `werkstueck` mit `extra` Maße und Hinweise unter dem Bild; `bild` mit zwei bis vier Bildern und gleich vielen Zeilen in `must` = Bildfolge.
  - Folien ohne Bild-, Ordner- oder Klassenarbeitshinweis (z. B. „Das gehört in deinen Ordner“, „Heute kommt Besuch“) als `text` mit eigenem `title`.
- `min`: Minuten der Phase (ohne Angabe die Vorgabe der Art); `timer`: `egg`, `circle` oder `none` (Vorgabe: Ei-Timer bei Arbeitsphase, Kreis-Timer bei Kurztest, Vortrag, Aufräumen + Dienste und Pause).
