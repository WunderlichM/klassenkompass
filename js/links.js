// Direktlinks (seit 2.35.0): Ein Link, z. B. aus einer PowerPoint-Folie, öffnet gleich das Richtige.
//   #/quiz?satz=Werkzeugkunde                    Kartenquiz mit diesem Fragensatz (und seiner Quiz-Klasse) gewählt
//   #/jeopardy?brett=Holz                        Jeopardy mit diesem Spielbrett gewählt
//   #/bildschirm?vorlage=Arbeitsphase            Bildschirm mit dieser Vorlage (Auftragskarte, Timer …) geladen
//     &ansicht=gross                             … gleich in der Großen Ansicht
//     &start=1                                   … Timer der Vorlage laufen sofort los
// Gefunden wird nach Name (Groß-/Kleinschreibung und Leerzeichen am Rand egal) oder Kennung. Mit Konto kommen die Daten
// auf einem frisch geöffneten Gerät erst nach dem Abgleich – deshalb wird bis zu 12 s auf passende Daten gewartet.
// Danach verschwindet der Zusatz aus der Adresse, damit Neuladen die Vorlage nicht noch einmal lädt.
import * as store from './store.js';
import { toast } from './ui.js';

const WAIT_MS = 12000;
const norm = v => String(v ?? '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('de');

export function params() {
  const q = location.hash.split('?')[1];
  return q ? new URLSearchParams(q) : null;
}

// Zusatz aus der Adresse entfernen (ohne neuen Verlaufseintrag und ohne hashchange)
export function clear() {
  const route = location.hash.replace(/^#\/?/, '').split('?')[0];
  history.replaceState(null, '', location.pathname + location.search + '#/' + route);
}

export const byName = (list, value, key) => list.find(x => x.id === value) || list.find(x => norm(x[key]) === norm(value)) || null;

// Link zu einem Bereich mit Zusatz, z. B. linkFor('bildschirm', { vorlage: 'Arbeitsphase' })
export function linkFor(route, query) {
  const q = new URLSearchParams(Object.entries(query).filter(([, v]) => v !== '' && v != null)).toString().replace(/\+/g, '%20');
  return `${location.origin}${location.pathname}#/${route}${q ? '?' + q : ''}`;
}

export async function copyLink(route, query) {
  const url = linkFor(route, query);
  try { await navigator.clipboard.writeText(url); toast('Link kopiert – z. B. in PowerPoint mit Strg+K einfügen.'); }
  catch { window.prompt('Link kopieren (Strg+C):', url); }
  return url;
}

// find() sucht das Ziel in den aktuellen Daten; apply(ziel) setzt es um. Fehlt es, wird auf den Abgleich gewartet.
export function resolve(find, apply, missing) {
  clear();
  const hit = find();
  if (hit) { apply(hit); return; }
  let done = false;
  const off = store.subscribe(() => { if (done) return; const h = find(); if (h) { done = true; off(); clearTimeout(t); apply(h); } });
  const t = setTimeout(() => { if (done) return; done = true; off(); toast(missing, { kind: 'warn', action: 'OK', onAction: () => {} }); }, WAIT_MS);
}
