// Direktlinks (seit 2.35.0): Ein Link, z. B. aus einer PowerPoint-Folie, öffnet gleich das Richtige.
//   #/quiz?satz=Werkzeugkunde                    Kartenquiz mit diesem Fragensatz (und seiner Quiz-Klasse) gewählt
//   #/jeopardy?brett=Holz                        Jeopardy mit diesem Spielbrett gewählt
//   #/bildschirm?vorlage=Arbeitsphase            Bildschirm mit dieser Vorlage (Auftragskarte, Timer …) geladen
//     &ansicht=gross                             … gleich in der Großen Ansicht
//     &start=1                                   … Timer der Vorlage laufen sofort los
//   #/bildschirm?neu=egg                         (seit 2.46.0) ein Objekt dazulegen (Art wie in der Leiste: egg, circle, pick, dcam …)
//   #/bildschirm?a=<Auftrag>&ansicht=gross&start=1   (seit 2.37.0) Auftragskarte und Timer direkt aus dem Link, ohne Vorlage:
//     a = JSON { t: Titel, p: Pflicht, z: Zusatz, m: Material, h: Hilfe (je Zeilen mit \n), s: Sekunden }, mit
//     deflate-raw gepackt und base64url-kodiert (kurz genug für PowerPoint). Lesbar geht auch: pflicht=, zusatz=,
//     material=, hilfe=, timer= (Minuten oder mm:ss), titel=. Erzeugt von „KlassenKompass-Link einbauen.py“ aus der Folie.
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

// Auftrag aus dem Link lesen (seit 2.37.0) – siehe Kopf. Gibt null zurück, wenn der Link keinen Auftrag enthält.
export async function taskFrom(p) {
  let d = null;
  const a = p.get('a');
  if (a) {
    const b64 = a.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((a.length + 3) % 4);
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const text = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    d = JSON.parse(text);
  } else if (p.has('pflicht')) {
    const t = String(p.get('timer') || '').trim(), mm = t.match(/^(\d+)(?::(\d{1,2}))?$/);
    d = { t: p.get('titel') || '', p: p.get('pflicht') || '', z: p.get('zusatz') || '', m: p.get('material') || '', h: p.get('hilfe') || '', s: mm ? Number(mm[1]) * 60 + Number(mm[2] || 0) : 0 };
  }
  if (!d) return null;
  const txt = v => String(v ?? '').slice(0, 2000);
  return { title: txt(d.t).slice(0, 60), must: txt(d.p), extra: txt(d.z), material: txt(d.m), help: txt(d.h), ms: Math.min(180, Math.max(0, Number(d.s) || 0) / 60) * 60000 };
}

// Installierte App (seit 2.37.0): Links landen dank launch_handler „focus-existing“ im offenen Fenster.
const bootHref = location.href;
export function listenLaunches() {
  if (!('launchQueue' in window)) return;
  window.launchQueue.setConsumer(lp => {
    if (!lp?.targetURL || lp.targetURL === bootHref) return;   // Start mit genau diesem Link: schon beim Laden erledigt
    const u = new URL(lp.targetURL);
    if (u.hash && u.hash !== location.hash) location.hash = u.hash;
  });
}
