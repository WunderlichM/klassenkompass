// Format der Hilfehefte (seit 2.80.0, js/hilfehefte.js): je Werkstück ein Heft wie aus dem früheren Hilfeheft-Baukasten
// (hh_bauen.py): Titelseite, dann je Arbeitsschritt eine Seite „Problem – nächster Schritt“ (A4 quer, druckbar auch als A5).
// Gespeichert in state.hefte = { list: [ { id, title, logo, cover, guide: [3 Sätze], end, at, kl, stoff, art,
//   pages: [ { id, t, k, imgs: [ { src, x, y, w, h } ], hint: [], warn: [], warnAt, cards: [ { h, l: [] } ], table: [[…]], next } ] } ] }.
// Bilder stehen nur als Verweis im Stand: „drive:<Datei-ID>“ (Google Drive, per Link freigegeben; die App lädt sie einmal
// je Gerät und hält sie dort vor) oder „potm:name“ (Bilder der App). Keine Bilddaten im Stand – der Abgleich bleibt klein.
// Ohne Browser nutzbar (Import-Prüfung, tools/import-check.mjs).
import { uid } from './engine.js';

export const CELL_MAX = 80;   // Zeichen je Tabellenzelle (bis 2.80.2: 40 – längere Anforderungen wurden abgeschnitten)
export const HEFT_MAX = 40, PAGE_MAX = 30, IMG_MAX = 6, CARD_MAX = 8, LINE_MAX = 8, ROW_MAX = 14, COL_MAX = 6;
export const GUIDE = ['Schritt suchen: Die Nummer steht oben links.', 'Problem suchen und machen, was dort steht.', 'Nur mit Einweisung und Freigabe arbeiten.'];
export const END = 'Fertig: der Lehrkraft zeigen';
const ISO = /^\d{4}-\d{2}-\d{2}$/;
// Einordnung für die Übersicht (seit 2.81.0, Lehrkraft 17.12.2026: „Hilfeheft-Übersicht übersichtlicher“): Klasse („6“, „7“,
// „6/8“), Werkstoff und Art (Bauanleitung oder Konstruktionsaufgabe ohne Bauplan). Fehlt eine Angabe, gilt die Liste BEKANNT.
export const STOFFE = ['Holz', 'Metall', 'Kunststoff', 'Elektro'];
export const ARTEN = { bau: 'Bauanleitung', konstr: 'Konstruktionsaufgabe' };
const BEKANNT = { katamaran: ['6', 'Holz'], namensschild: ['6/8', 'Holz'], spardose: ['7', 'Holz'], 'padel-schläger': ['6', 'Holz'],
  flaschenöffner: ['8', 'Metall'], fotohalter: ['7', 'Metall'], notizzettelhalter: ['7', 'Metall'], grillspieß: ['7', 'Metall'],
  passbildhalter: ['8', 'Kunststoff'], 'schreibtisch-lieferwagen': ['6', 'Holz', 'konstr'] };
export function metaOf(b) {
  const k = String(b?.title || '').toLowerCase().replace(/\s*\(\d+\)$/, ''), d = BEKANNT[k] || [];
  return { kl: b?.kl || d[0] || '', stoff: b?.stoff || d[1] || '', art: b?.art || d[2] || 'bau' };
}
// Klassen einer Angabe: „6/8“, „6, 8“, „7–8“ → ['6', '8'] bzw. ['7', '8']
export function klassenOf(kl) {
  const out = new Set();
  for (const part of String(kl || '').split(/[\/,;+ ]+|und/).filter(Boolean)) {
    const m = part.match(/^(\d{1,2})\s*[-–]\s*(\d{1,2})$/);
    if (m) for (let k = Number(m[1]); k <= Number(m[2]) && k - Number(m[1]) < 8; k++) out.add(String(k)); else if (/^\d{1,2}$/.test(part)) out.add(part);
  }
  return [...out];
}
const one = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const lines = (v, n = LINE_MAX, len = 160) => (Array.isArray(v) ? v : typeof v === 'string' ? v.split('\n') : []).map(x => one(x, len)).filter(Boolean).slice(0, n);
const num = (v, d) => { const x = Number(v); return Number.isFinite(x) ? Math.max(0, Math.min(1, Math.round(x * 1000) / 1000)) : d; };

// Bildverweis: „drive:ID“, „potm:name“ oder ein Drive-Link (Freigabe-Link, open?id=…, lh3-Link) → „drive:ID“; sonst ''
export const DRIVE_RE = /^drive:[A-Za-z0-9_-]{10,100}$/;
export function imgRef(v) {
  const s = String(v ?? '').trim();
  if (DRIVE_RE.test(s) || /^potm:[a-z0-9_]{1,40}$/.test(s)) return s;
  const m = s.match(/(?:drive|docs)\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#]*&)?id=)([A-Za-z0-9_-]{10,100})/) || s.match(/googleusercontent\.com\/d\/([A-Za-z0-9_-]{10,100})/);
  return m ? 'drive:' + m[1] : /^[A-Za-z0-9_-]{25,100}$/.test(s) ? 'drive:' + s : '';
}

function normImgs(v) {
  return (Array.isArray(v) ? v : []).map(b => {
    const src = imgRef(typeof b === 'string' ? b : b?.src); if (!src) return null;
    const x = num(b?.x, 0), y = num(b?.y, 0);
    return { src, x, y, w: Math.max(0.05, Math.min(1 - x, num(b?.w, 1))), h: Math.max(0.05, Math.min(1 - y, num(b?.h, 1))) };
  }).filter(Boolean).slice(0, IMG_MAX);
}
function normPage(p) {
  const cards = (Array.isArray(p?.cards) ? p.cards : []).map(c => ({ h: one(c?.h, 80), l: lines(c?.l) })).filter(c => c.h || c.l.length).slice(0, CARD_MAX);
  const table = (Array.isArray(p?.table) ? p.table : []).filter(Array.isArray).map(r => r.slice(0, COL_MAX).map(c => one(c, CELL_MAX))).filter(r => r.some(Boolean)).slice(0, ROW_MAX);
  const warn = lines(p?.warn), hint = lines(p?.hint, 4, 200);
  const wa = Math.round(Number(p?.warnAt));
  const out = { id: one(p?.id, 40) || uid(), t: one(p?.t ?? p?.title, 60) || 'Schritt', imgs: normImgs(p?.imgs), cards };
  const k = one(p?.k ?? p?.kurz, 30); if (k && k !== out.t) out.k = k;
  if (hint.length) out.hint = hint;
  if (warn.length) { out.warn = warn; out.warnAt = Number.isFinite(wa) ? Math.max(0, Math.min(cards.length, wa)) : 0; }
  if (table.length > 1) out.table = table;
  const next = one(p?.next ?? p?.weiter, 80); if (next) out.next = next;
  return out;
}
function normMeta(b) {
  const kl = one(b?.kl ?? b?.klasse, 10), st = String(b?.stoff ?? b?.werkstoff ?? '').trim().toLowerCase(), stoff = STOFFE.find(x => x.toLowerCase() === st) || '';
  const art = /^konstr/i.test(String(b?.art ?? '')) ? 'konstr' : /^bau/i.test(String(b?.art ?? '')) ? 'bau' : '';
  return { ...(kl ? { kl } : {}), ...(stoff ? { stoff } : {}), ...(art ? { art } : {}) };
}
function normHeft(b) {
  const guide = lines(b?.guide, 3, 90);
  return { id: one(b?.id, 40) || uid(), title: one(b?.title, 40) || 'Werkstück', logo: imgRef(b?.logo), cover: imgRef(b?.cover),
    guide: guide.length ? guide : [...GUIDE], end: one(b?.end, 80) || END, at: ISO.test(b?.at) ? b.at : '', ...normMeta(b),
    pages: (Array.isArray(b?.pages) ? b.pages : []).filter(p => p && typeof p === 'object').slice(0, PAGE_MAX).map(normPage) };
}
export function normHefte(x) {
  return { list: (Array.isArray(x?.list) ? x.list : []).filter(b => b && typeof b === 'object').slice(0, HEFT_MAX).map(normHeft) };
}

// Import „hilfehefte“: [ { "title": "Katamaran", "cover": "drive:…", "logo": "drive:…", "end": "Fertig: …",
//   "pages": [ { "t": "Bug anzeichnen", "k": "Bug", "imgs": [ { "src": "drive:…", "x": 0, "y": 0, "w": 1, "h": 1 } ],
//     "warn": ["…"], "warnAt": 0, "cards": [ { "h": "1  Messen", "l": ["…"] } ], "hint": ["…"], "table": [["Nr.", "Teil"], ["1", "Rumpf"]] } ] } ]
// Liefert geprüfte Hefte ohne id; Fehler nennen Heft und Seite.
export function readHefte(list) {
  if (!Array.isArray(list) || !list.length) throw new Error('Es wurde kein Hilfeheft gefunden.');
  if (list.length > HEFT_MAX) throw new Error(`Höchstens ${HEFT_MAX} Hilfehefte auf einmal.`);
  return list.map((b, k) => {
    const where = `Hilfeheft ${k + 1}${b?.title ? ` („${one(b.title, 40)}“)` : ''}`;
    if (!one(b?.title, 40)) throw new Error(`${where}: Es fehlt das Werkstück („title“), z. B. „Katamaran“.`);
    if (!Array.isArray(b?.pages) || !b.pages.length) throw new Error(`${where}: Es fehlen die Seiten („pages“).`);
    if (b.pages.length > PAGE_MAX) throw new Error(`${where}: Höchstens ${PAGE_MAX} Seiten.`);
    for (const [key, v] of [['cover', b.cover], ['logo', b.logo]]) if (v && !imgRef(v)) throw new Error(`${where}: „${key}“ ist kein Bild („drive:<ID>“, Drive-Link oder „potm:name“).`);
    b.pages.forEach((p, i) => {
      const at = `${where}, Schritt ${i + 1}${p?.t ? ` („${one(p.t, 60)}“)` : ''}`;
      if (!p || typeof p !== 'object') throw new Error(`${at}: Die Seite muss ein Objekt sein.`);
      if (!one(p.t ?? p.title, 60)) throw new Error(`${at}: Es fehlt der Titel („t“).`);
      (Array.isArray(p.imgs) ? p.imgs : []).forEach((x, j) => { if (!imgRef(typeof x === 'string' ? x : x?.src)) throw new Error(`${at}, Bild ${j + 1}: „src“ ist kein Bild („drive:<ID>“, Drive-Link oder „potm:name“).`); });
      if ((p.imgs || []).length > IMG_MAX) throw new Error(`${at}: Höchstens ${IMG_MAX} Bilder je Seite.`);
      if ((p.cards || []).length > CARD_MAX) throw new Error(`${at}: Höchstens ${CARD_MAX} Problemkarten je Seite.`);
    });
    const { id, ...h } = normHeft(b);
    return h;
  });
}
export const hefteSummary = list => `${list.length} Hilfeheft${list.length === 1 ? '' : 'e'}: ` + list.map(b => `${b.title} (${b.pages.length} Schritte, ${imgsOf(b).length} Bilder)`).join('; ');

// Alle Bildverweise eines Hefts (Titelbild, Logo, Seiten) ohne Doppelte
export const imgsOf = b => [...new Set([b.logo, b.cover, ...b.pages.flatMap(p => p.imgs.map(x => x.src))].filter(Boolean))];
// Kurzname einer Seite (Inhalt, „Weiter“), Seitennummer im Druck: Titelseite = 1, Schritt n = Seite n + 1
export const shortOf = p => p.k || p.t;
export const pageNo = i => i + 2;
export const nextText = (b, i) => b.pages[i].next || (i + 1 < b.pages.length ? `${i + 2} ${shortOf(b.pages[i + 1])} · S. ${pageNo(i + 1)}` : b.end);

// Textform der Problemkarten zum Bearbeiten: Überschrift in der ersten Zeile, darunter die Zeilen, leere Zeile = neue Karte
export const cardsToText = cards => cards.map(c => [c.h, ...c.l.map(l => '- ' + l)].join('\n')).join('\n\n');
export function cardsFromText(text) {
  return String(text || '').replace(/\r/g, '').split(/\n\s*\n/).map(block => {
    const ls = block.split('\n').map(l => l.trim()).filter(Boolean); if (!ls.length) return null;
    const isLine = l => /^[-–•*]\s*/.test(l);
    const h = isLine(ls[0]) ? '' : ls.shift();
    return { h: one(h, 80), l: ls.map(l => one(l.replace(/^[-–•*]\s*/, ''), 160)).filter(Boolean).slice(0, LINE_MAX) };
  }).filter(c => c && (c.h || c.l.length)).slice(0, CARD_MAX);
}
// Teiletabelle als Text: eine Zeile je Tabellenzeile, Spalten mit „|“ getrennt, erste Zeile = Kopf
export const tableToText = t => (t || []).map(r => r.join(' | ')).join('\n');
export const tableFromText = text => String(text || '').split('\n').map(l => l.split('|').map(c => one(c, CELL_MAX)).slice(0, COL_MAX)).filter(r => r.some(Boolean)).slice(0, ROW_MAX);
// Bilder automatisch anordnen (1 groß, 2 untereinander, 3–4 im Raster …), Werte als Anteil der linken Fläche
export function autoLayout(n) {
  if (n <= 1) return [{ x: 0, y: 0, w: 1, h: 1 }];
  if (n === 2) return [{ x: 0, y: 0, w: 1, h: 0.49 }, { x: 0, y: 0.51, w: 1, h: 0.49 }];
  const cols = 2, rows = Math.ceil(n / cols), out = [];
  for (let i = 0; i < n; i++) out.push({ x: (i % cols) * 0.51, y: Math.round(Math.floor(i / cols) / rows * 1000) / 1000, w: 0.49, h: Math.round((1 / rows - 0.02) * 1000) / 1000 });
  return out;
}
// Export eines Hefts im Importformat (ohne Kennungen)
export const heftExport = b => ({ title: b.title, ...normMeta(b), ...(b.logo ? { logo: b.logo } : {}), ...(b.cover ? { cover: b.cover } : {}), guide: b.guide, end: b.end,
  pages: b.pages.map(({ id, ...p }) => p) });
