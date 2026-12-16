# Phasenarten der Stunden

Erzeugt mit `node tools/docs-gen.mjs` aus `js/lessonformat.js` – nicht von Hand ändern. Format der Datei: [IMPORT.md](IMPORT.md), Abschnitt „Stunden“.

| `kind` | Name | Felder (was die App dort zeigt) | Bilder | Minuten | Timer |
|---|---|---|---|---|---|
| `ankommen` | Ankommen | `must`: Schritte | 2 | 3 | none |
| `angebot` | Heute im Angebot | – | 0 | 2 | none |
| `checkin` | Check-in | `must`: Frage (leer = Check-in zufällig; Entweder – oder: Zeilen „A …“ und „B …“)<br>`extra`: Hinweis, z. B. „Reihum ein Satz“ | 2 | 3 | none |
| `text` | Impuls / Erklärung | `must`: Text (eine Zeile je Punkt) | 2 | 5 | none |
| `vorarbeit` | Vor der praktischen Arbeit | `must`: Schritte | 3 | 3 | none |
| `arbeit` | Arbeitsphase | `must`: Pflicht<br>`extra`: Zusatz<br>`material`: Material und Werkzeug<br>`help`: Hilfe | 0 | 30 | egg |
| `kurztest` | Kurztest | `must`: Auftrag | 0 | 15 | circle |
| `vortrag` | Vortrag | `must`: Auftrag<br>`extra`: Zufallszahl für die Reihenfolge, z. B. „1–12“ (optional) | 0 | 5 | circle |
| `aufraeumen` | Aufräumen + Dienste | `must`: Aufräumen<br>`extra`: Dienste | 0 | 15 | circle |
| `gruppen` | Gruppen einteilen | – | 0 | 3 | none |
| `quiz` | Kartenquiz / Jeopardy | – | 0 | 8 | none |
| `abschluss` | Abschluss | `must`: Eigene Reflexionsfragen, optional (eine Zeile je Karte) – am Beamer zuerst immer „Arbeitsübersicht eintragen“, die Fragen mit dem Pfeil<br>`extra`: Antwortform, z. B. „Erst still denken – dann Finger zeigen.“ | 2 | 5 | none |
| `pause` | Pause | `must`: Hinweis (optional, kurz) | 1 | 15 | circle |
| `wiederholung` | Wiederholung A–D | `must`: Frage<br>`extra`: Antworten A–D (eine Zeile je Karte) | 4 | 5 | none |
| `werkstueck` | Werkstück heute | `must`: Arbeitsfolge (eine Zeile je Schritt)<br>`extra`: Maße und Hinweise (unter dem Bild) | 1 | 3 | none |
| `heft` | Hilfeheft-Seite | `must`: Schritte aus dem Hilfeheft, z. B. „3“, „3–5“ oder „0“ für die Titelseite (leer = alle Schritte) | 0 | 3 | none |
| `bild` | Erklärbild / Tafelbild / Bildfolge | `must`: Text (optional; je Bild eine Zeile = Bildfolge) | 4 | 5 | none |
| `spiel` | Spiel / Station (Hallenplan) | `must`: Ablauf und Regeln in Stichpunkten (leer = Regeln des Hallenplans)<br>`extra`: Variation oder Hinweis (optional) | 0 | 10 | circle |
| `frage` | Frage mit Lösung | `must`: Fragen (Lösung in eigener Zeile mit → davor)<br>`extra`: Antwortform, z. B. „Erst still denken – dann Finger zeigen.“ | 4 | 5 | none |

Zusätzlich je Phase: `title` (bis 60 Zeichen), `min`, `timer` (`egg`, `circle`, `none`), `url` (https-Link), `note` (Notiz für die Lehrkraft), `imgs` (data:-URL oder `potm:name`).
Nur bei einzelnen Arten: `set` und `part` (quiz), `cur` (werkstueck: Schritt ab 1), `build: true` (bild, text: Stück für Stück), `sol` (wiederholung: A–D), `grid` (bild), `view` (gruppen: tische, teams, plan), `hall` (spiel).
