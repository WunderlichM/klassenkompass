// Datenhaltung: alles bleibt im Browser dieses Geräts (localStorage) – mit App-Sperre nur verschlüsselt.
import { uid } from './engine.js';
import { GEAR, gearSize, scaleOf } from './hallgear.js';
import { MARKS, fromOldFloor, geo } from './hallfloor.js';
import { animalName } from './animals.js';
import { FORM_IDS, bandOf, normRules } from './hallplan.js';
import { PROBE } from './probe.js';
import { normStoff } from './stoffformat.js';
import { normWork } from './workformat.js';
import { normHefte } from './heftformat.js';

// Probelauf (seit 2.61.0, js/probe.js): eigener Speicher nur für diesen Tab, die echten Daten bleiben unberührt
const KEY = PROBE ? 'klassenkompass.probe' : 'klassenkompass.v1', ENC_KEY = 'klassenkompass.v1.enc';
const box = () => (PROBE ? sessionStorage : localStorage);
export const SCHEMA = 41;   // 41 = Klasse, Werkstoff und Art der Hilfehefte (hefte.list[].kl, stoff, art, 2.81.0) – ältere Fassungen würden sie beim Speichern verwerfen; 40 = Hilfehefte (hefte, 2.80.0) – ältere Fassungen würden sie beim Speichern verwerfen; 39 = Arbeitsstand je Lerngruppe und Werkstück (work, 2.77.0) – ältere Fassungen würden ihn beim Speichern verwerfen; 38 = Stoffverteilungspläne (stoff, 2.69.0) – ältere Fassungen würden sie beim Speichern verwerfen; 37 = Schlüssel des Eingangs (inboxKey, 2.63.0) – ältere Fassungen würden ihn beim Speichern verwerfen; 36 = „Heute nicht da“ im Stand (absent, 2.61.0) – gilt damit auf allen Geräten; 35 = Gruppenwechsel im Stundenplan (timetable.rows[].rot, 2.60.0) – ältere Fassungen würden ihn beim Speichern verwerfen; 34 = eigene Bilder-Skalen für den Check-in (ci9, 2.59.0) – ältere Fassungen würden sie beim Speichern verwerfen; // 34 = eigene Bilder-Skalen für den Check-in (ci9, 2.59.0) – ältere Fassungen würden sie beim Speichern verwerfen; 33 = Phase „Spiel / Station“ mit Hallenplan in den Stunden (spiel, hall) für Sport (2.58.0) – ältere Fassungen würden sie beim Speichern verwerfen; 32 = Objekte Jeopardy und Lerngruppe im Bildschirm (jeow, lgw) und Phase „Gruppen einteilen“ (gruppen, view) (2.52.0) – ältere Fassungen würden es beim Speichern verwerfen; 31 = Quiz in Abschnitten (part, pausierte Durchgänge), Differenzierung je Fragensatz, Antworten mischen (2.51.0) – ältere Fassungen würden das beim Speichern verwerfen; 30 = feste Einteilung der Dienste (who, 2.50.0) – ältere Fassungen würden sie beim Speichern verwerfen; 29 29 = bis zu 2000 Stunden statt 300 (2.49.1) – ältere Fassungen würden überzählige beim Speichern löschen; 28 = Bilder der PowerPoint-Vorlage in Phasen (potm:…, 2.49.0) – ältere Fassungen würden sie beim Speichern löschen; 27 = Objekt Quiz im Bildschirm (quizw, 2.48.0); 26 = Phasen-Vorlagen der Stunden (lessons.patterns) und Phase „Frage mit Lösung“ (2.45.0); 25 = Bildphasen der Stunden (Wiederholung A–D, Werkstück heute, Erklär-/Tafelbild, Bilder im Abschluss) und Objekt Folie (slide) (2.43.0); 24 = Bereich Stunden (lessons) und Phase auf dem Bildschirm (screen.lesson) (2.42.0); 23 = Stundenplan (timetable), Objekt Delay-Cam, Ei-Timer bei Arbeitsaufträgen (2.41.0) – ältere Fassungen würden beides beim Speichern löschen; 22 = Objekt Check-in (2.40.0) – ältere Fassungen würden es beim Speichern löschen; 21 = bis zu 100 Bildschirm-Vorlagen (2.38.0); 20 = bis zu 40 Bildschirm-Vorlagen statt 12 (2.36.0) – ältere Fassungen würden überzählige beim Speichern löschen; 19 = Ruhe-Welt wird beim Abgleich nicht mehr aussortiert (2.31.8) – ältere Fassungen würden sie beim Speichern löschen; 18 = Favoriten des Bildschirms (screen.favs, 2.31.1); 17 = Ordnungsdienste je Lerngruppe mit Wechsel (duties, 2.31.0); 16 = Tier-Sammelalbum des Ei-Timers je Lerngruppe (screen.album, 2.30.0); 2 = Lerngruppen, Fach, Themen und Phasen der Hallenpläne (2.0.0); 3 = eigene Themenliste der Hallenpläne (2.1.0); 4 = Spielregeln je Hallenplan (2.2.0); 5 = weitere Bildschirm-Objekte, Vorlagen und Quiz-Differenzierung (2.5.0); 6 = Standardsitzplan (2.6.0); 7 = Raumplaner (2.7.0); 8 = Räume oben wählbar, Organisationsformen je Raum, Standardraum je Klasse (2.8.0); 9 = weitere Raumteile: Bildschirm, Tafel mit Beamer, Glastür, Tisch ohne Plätze (2.9.0); 10 = Tischart je Raum (room.tables, 2.9.2); 11 = Seite der Stühle je Tisch (side, 2.9.3); 12 = eigene Sporthallen (sport.gyms), Halle je Hallenplan und Standardhalle je Lerngruppe (2.10.0); 13 = gemeinsame Einteilung für Sitzordnung „Gemischt“ und Teams im Sportteil (2.12.0); 14 = Jeopardy: Spielbretter und laufendes Spiel im Quiz (2.20.0); 15 = Jeopardy-Ergebnisse (quiz.jresults) und Objekt Lautstärke-Ampel (2.25.0)
export const SCREEN_W = 1280, SCREEN_H = 720, SCREEN_W_WIDE = 1680;
// Bühnenbreite je Format: 16:9 (1280 × 720) oder 21:9 für Ultrawide-Bildschirme (1680 × 720)
export const stageW = s => (s?.format === 'wide' ? SCREEN_W_WIDE : SCREEN_W);

const DEMO_NAMES = ['Amelie', 'Ben', 'Clara', 'David', 'Emma', 'Felix', 'Greta', 'Hannah', 'Ida', 'Jonas', 'Lina', 'Luis', 'Mila', 'Noah', 'Paul', 'Sofia'];
const DEMO_SPORT = ['Anton', 'Bela', 'Carla', 'Dana', 'Elias', 'Frida', 'Gabriel', 'Hanna', 'Ilias', 'Jana', 'Kian', 'Lea', 'Mats', 'Nele', 'Oskar', 'Pia', 'Quentin', 'Romy', 'Samu', 'Tilda'];

export function demoClass() {
  return { id: uid(), name: 'Demoklasse', subject: 'Technik', demo: true, students: DEMO_NAMES.map(name => ({ id: uid(), name })),
    settings: { layout: 'omnibus', tables: 8, groups: 4 }, rules: [], plan: null };
}
export function demoSportGroup() {
  return { id: uid(), name: 'Demogruppe Sport', subject: 'Sport', demo: true, teamCount: 4, rules: [], teams: [], tournaments: [], series: [],
    students: DEMO_SPORT.map((name, i) => ({ id: uid(), name, className: i % 2 ? '6b' : '6a' })) };
}
// Hallenplan: Beispiel mit drei Bereichen hintereinander (schematisch, ohne Maße)
export function demoHall() {
  const it = (kind, x, y, w, h, extra = {}) => ({ id: uid(), kind, x, y, w, h, rot: 0, ...extra });
  const zones = [['Gruppe 1', '#2e7d4f', 150], ['Gruppe 2', '#d9a521', 560], ['Gruppe 3', '#c94040', 970]];
  const items = [];
  zones.forEach(([t, color, x], i) => {
    items.push(it('zone', x, 150, 420, 600, { color, text: t }));
    items.push(it('cone', x + 230, 300, 70, 70, { color, text: 'H' + (i * 3 + 1) }));
    items.push(it('cone', x - 40, 660, 70, 70, { color, text: 'H' + (i * 3 + 2) }));
    items.push(it('cone', x + 250, 660, 70, 70, { color, text: 'H' + (i * 3 + 3) }));
    items.push(it('arrow', x + 50, 672, 190, 44, { color: '#2f5e8e' }));
  });
  items.push(it('path', 90, 820, 1100, 34, { color: '#b0602a' }));
  items.push(it('tag', 1180, 880, 90, 64, { text: 'S' }));
  items.push(it('tag', 1300, 880, 110, 64, { text: 'LK' }));
  return { id: uid(), title: 'Beispiel: drei Bereiche', topic: 'Beispiele', demo: true, floor: 'halle', v: 3, lines: [], items: items.map(fromOldFloor) };
}
export function defaultScreen() {
  return { background: 'mint', zoom: 'auto', format: 'std', layouts: [], widgets: [
    { id: uid(), type: 'timer', style: 'digital', label: 'Arbeitsphase', x: 52, y: 90, width: 390, height: 230, durationMs: 600000, remainingMs: 600000, endsAt: null, sound: true },
    { id: uid(), type: 'timer', style: 'circle', label: 'Noch Zeit für Fragen', x: 493, y: 56, width: 280, height: 364, durationMs: 300000, remainingMs: 300000, endsAt: null, sound: true },
    { id: uid(), type: 'qr', label: 'Unterrichtsmaterial', x: 834, y: 114, width: 278, height: 354, content: '' },
  ] };
}
// Quiz-Klasse: nur Name und Kinderzahl. Die Kinder sind Karte 1 … n mit festem Tier (Karte 1 = Adler …).
// Vorhandene Kennungen je Karte bleiben erhalten (Antworten früherer Quiz hängen daran).
export function quizStudents(classId, count, old = []) {
  const byCard = new Map(old.map(s => [s.card, s.id]));
  return Array.from({ length: count }, (_, i) => ({ id: byCard.get(i + 1) || `${classId}-${i + 1}`, name: animalName(i + 1), card: i + 1 }));
}
export function demoQuiz() {
  const id = uid();
  const cls = { id, name: 'Demoklasse', demo: true, count: 16, resetAt: 0, students: quizStudents(id, 16) };
  const q = (text, options, correct) => ({ id: uid(), text, options, correct });
  const set = { id: uid(), title: 'Demo: Werkzeugkunde', demo: true, classId: id, questions: [
    q('Mit welchem Werkzeug sägt man Holz quer zur Faser?', ['Feinsäge', 'Feile', 'Raspel', 'Schraubzwinge'], 0),
    q('Wozu dient eine Schraubzwinge?', ['Bohren', 'Werkstück festhalten', 'Messen', 'Schleifen'], 1),
    q('Beim Bohren an der Ständerbohrmaschine trägt man eine Schutzbrille.', ['Richtig', 'Falsch'], 0)] };
  return { classes: [cls], sets: [set], sessions: [], boards: [], activeClassId: cls.id, activeSetId: set.id, autoReveal: true };
}
export function freshState() {
  const c = demoClass(), g = demoSportGroup();
  const h = demoHall();
  return { schema: SCHEMA, active: c.id, technik: { classes: [c], activeId: c.id, rooms: [] }, sport: { groups: [g], activeId: g.id, halls: [h], activeHall: h.id, hallLib: [], hallTopics: normTopics(undefined, [h]), gyms: [] }, quiz: demoQuiz(), screen: defaultScreen(), welcomed: false };
}

let state;
const listeners = new Set();
// Schutz (seit 2.0.0): Stammen die Daten von einer neueren App-Fassung, speichert diese Fassung nichts – sonst gingen
// Felder verloren, die sie nicht kennt. Die App bittet dann, die neue Version zu laden.
let newer = false;
export const outdated = () => newer;
export function checkNewer(raw) { if (Number(raw?.schema) > SCHEMA) { newer = true; lastError = NEWER_MSG; } return newer; }
const NEWER_MSG = 'Diese Daten stammen von einer neueren App-Fassung. Bitte die App neu laden („Neue Version“), damit nichts verloren geht.';
let saveTimer = null, lastError = null;

export function load() {
  try {
    const raw = box().getItem(KEY);
    const data = raw ? JSON.parse(raw) : null; checkNewer(data);
    state = data ? normalize(data) : freshState();
  } catch { state = freshState(); }
  if (PROBE) state.welcomed = true;   // Probelauf: ohne Einführung
  return state;
}
// ---------- Verschlüsselte Ablage (App-Sperre, js/lock.js) ----------
// Ist eine Verschlüsselung gesetzt, liegt der Zustand nur verschlüsselt unter ENC_KEY; der Klartext-Schlüssel KEY wird entfernt.
let cipher = null, saving = Promise.resolve(), pending = false;
export const encrypted = () => !!cipher;
// Nach dem Entsperren: verschlüsselten Stand laden. Ein Klartext-Stand (z. B. von einer älteren App-Fassung geschrieben) hat Vorrang.
export async function loadEncrypted(c) {
  cipher = c;
  const plain = localStorage.getItem(KEY), enc = localStorage.getItem(ENC_KEY);
  try {
    const data = plain ? JSON.parse(plain) : enc ? JSON.parse(await c.decrypt(JSON.parse(enc))) : null;
    checkNewer(data);
    if (data) state = normalize(data);
    else state = freshState();
  } catch (e) { if (e?.decrypt) throw e; state = freshState(); }
  if (plain || !enc) await flush();
  return state;
}
// Verschlüsselung ein- (Objekt mit encrypt/decrypt) oder ausschalten (null); schreibt den Stand sofort im neuen Format
export async function setCipher(c) {
  if (PROBE) return;   // Probelauf: nie in die echte (verschlüsselte) Ablage schreiben
  await saving;
  cipher = c;
  if (c) await flush();
  else { saveNow(); if (!lastError) localStorage.removeItem(ENC_KEY); }
}
export const get = () => state;
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function storageError() { return lastError; }

// Änderung durchführen, speichern und Ansicht benachrichtigen
export function update(mutator, { silent = false } = {}) {
  mutator(state);
  scheduleSave();
  if (!silent) listeners.forEach(fn => fn(state));
}
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 150);
}
export function saveNow() {
  clearTimeout(saveTimer);
  if (follower || !state) return;   // seit 2.61.0: Ein anderer Tab steuert – dieser schreibt nichts (js/tabs.js)
  if (newer) { lastError = NEWER_MSG; return; }
  if (cipher) { flush(); return; }
  try { box().setItem(KEY, JSON.stringify(state)); lastError = null; }
  catch (e) { lastError = 'Speichern nicht möglich (Speicher voll oder privates Fenster). Sichere deine Daten über „Daten exportieren“.'; }
}
// Verschlüsselt speichern; mehrere Aufrufe kurz hintereinander werden zu einem zusammengefasst
export function flush() {
  clearTimeout(saveTimer);
  if (!cipher || newer || follower) { saveNow(); return Promise.resolve(); }
  if (pending) return saving;
  pending = true;
  saving = saving.then(async () => {
    pending = false;
    if (!cipher) return;
    try {
      const box = await cipher.encrypt(JSON.stringify(state));
      localStorage.setItem(ENC_KEY, JSON.stringify(box)); localStorage.removeItem(KEY); lastError = null;
    } catch (e) { lastError = 'Speichern nicht möglich (Speicher voll oder privates Fenster). Sichere deine Daten über „Daten exportieren“.'; }
  });
  return saving;
}
addEventListener('pagehide', saveNow);
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveNow(); });
// Andere geöffnete Tabs desselben Geräts übernehmen Änderungen
// Seit 2.60.2 (Lehrkraft 11.12.2026: „beim Weiterschalten springt es vor und wieder zurück“):
// - Ein Tab, in dem gerade der Bildschirm läuft, behält seinen eigenen Bildschirm. Der Stand aus dem anderen Tab ist
//   oft schon veraltet (verschlüsselt gespeichert = verzögert), sonst springt die Folie auf eine frühere zurück.
// - Was aus einem anderen Tab kommt, gilt dort nicht als eigene Änderung (fromOtherTab, account.js): Der andere Tab
//   schickt den übernommenen Stand also nicht noch einmal ans Konto zurück.
// Seit 2.61.0 steuert ohnehin nur ein Tab (js/tabs.js): Die anderen zeigen „In einem anderen Tab aktiv“, schreiben
// nichts und übernehmen hier nur den Stand des steuernden Tabs (auch dessen Bildschirm).
let external = false, screenHere = 0, follower = false;
export const fromOtherTab = () => external;
export function screenOpen(on) { screenHere = Math.max(0, screenHere + (on ? 1 : -1)); }
export const isFollower = () => follower;
export function setFollower(on) { follower = !!on; }
addEventListener('storage', async e => {
  if (!e.newValue || PROBE) return;
  try {
    let data;
    if (cipher && e.key === ENC_KEY) data = JSON.parse(await cipher.decrypt(JSON.parse(e.newValue)));
    else if (!cipher && e.key === KEY) data = JSON.parse(e.newValue);
    else return;
    if (checkNewer(data)) return;
    if (screenHere && !follower && state?.screen) data.screen = state.screen;
    state = normalize(data);
    external = true;
    try { listeners.forEach(fn => fn(state)); } finally { external = false; }
  } catch {}
});

// Schlüsselpaar des Eingangs (seit 2.63.0, js/inbox.js): JWK, liegt nur im (verschlüsselten) Stand
function normInboxKey(k) {
  if (!k || typeof k !== 'object' || typeof k.pub !== 'string' || !k.priv || typeof k.priv !== 'object' || k.pub.length > 2000) return {};
  return { inboxKey: { pub: k.pub, priv: k.priv, at: Number(k.at) || 0 } };
}
// ---------- „Heute nicht da“ (seit 2.61.0) ----------
// Vorher nur im Arbeitsspeicher des Geräts (galt also nur auf einem Gerät und bis zum Neuladen). Jetzt im Stand:
// absent[Kennung der Lerngruppe oder Quiz-Klasse] = { d: Datum, ids: [Kennungen der Kinder] }. Mit Konto gilt es damit auf
// allen Geräten (Beamer und Handy). Es gilt nur am Tag, an dem es gesetzt wurde – am nächsten Tag ist es weg.
export function dayISO(now = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
    return ['year', 'month', 'day'].map(t => parts.find(p => p.type === t).value).join('-');
  } catch { return now.toISOString().slice(0, 10); }
}
export function normAbsent(raw, today = dayISO()) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw).slice(0, 300)) {
    if (!k || k.length > 80 || v?.d !== today || !Array.isArray(v.ids)) continue;
    const ids = [...new Set(v.ids.map(x => String(x).slice(0, 80)))].slice(0, 200);
    if (ids.length) out[k] = { d: today, ids };
  }
  return out;
}
// Wie ein Set (has, add, delete, size, Durchlaufen) – aber jede Änderung wird gespeichert und abgeglichen
export function absentSet(id) {
  const cur = () => { const a = state?.absent?.[id]; return a && a.d === dayISO() ? a.ids : []; };
  const write = (sid, on) => {
    sid = String(sid);
    if (cur().includes(sid) === on) return;
    update(s => {
      s.absent ||= {};
      const d = dayISO(), ids = new Set(s.absent[id]?.d === d ? s.absent[id].ids : []);
      on ? ids.add(sid) : ids.delete(sid);
      if (ids.size) s.absent[id] = { d, ids: [...ids] }; else delete s.absent[id];
    });
  };
  return {
    has: x => cur().includes(String(x)),
    add(x) { write(x, true); return this; },
    delete(x) { const had = cur().includes(String(x)); write(x, false); return had; },
    clear() { if (cur().length) update(s => { delete s.absent?.[id]; }); },
    get size() { return cur().length; },
    forEach(fn) { cur().forEach(x => fn(x, x, this)); },
    [Symbol.iterator]() { return cur().slice()[Symbol.iterator](); },
  };
}

export function replaceState(next) { state = normalize(next); saveNow(); listeners.forEach(fn => fn(state)); }

// ---------- Prüfen und Vereinheitlichen ----------
const str = (v, max = 80) => String(v ?? '').trim().slice(0, max);
const int = (v, min, max, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d; };
// Fach einer Lerngruppe (seit 2.0.0); ältere Klassen aus „Technik“ bekommen es aus dem Namen, sonst Technik
export const SUBJECTS = ['Technik', 'Sport', 'Informatik'];
function guessSubject(name, d) { const n = String(name || '').toLocaleLowerCase('de'); return SUBJECTS.find(x => n.includes(x.toLocaleLowerCase('de'))) || d; }
const LAYOUTS = ['omnibus', 'gruppen', 'sitzkreis', 'stehkreis', 'uform', 'arena'];
export const SEAT_LAYOUTS = LAYOUTS;
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

// Räume des Raumplaners (seit 2.7.0, js/room.js): Maße in Metern. Seit 2.8.0 hat ein Raum einen Grundriss (items: Tafel,
// Pult, Tür, Fenster, Schränke) und je Organisationsform eine eigene Anordnung der Plätze (layouts[Form]: Tische,
// Werkbänke, Stühle, Stehplätze). Fehlt eine Anordnung, stellt die App die Organisationsform selbst in den Raum.
export const ROOM_KINDS = ['table', 'bench', 'chair', 'spot', 'board', 'desk', 'door', 'window', 'cabinet', 'screen', 'beamboard', 'glassdoor', 'worktable'];
export const SEAT_KINDS = ['table', 'bench', 'chair', 'spot'];
const num = (v, min, max, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n * 100) / 100)) : d; };
function normItems(list, w, h, seated) {
  const seen = new Set();
  return (Array.isArray(list) ? list : []).filter(i => i && ROOM_KINDS.includes(i.kind) && SEAT_KINDS.includes(i.kind) === seated).slice(0, 300).map(i => {
    const id = ID_RE.test(i.id) && !seen.has(i.id) ? String(i.id) : uid().replace(/[^A-Za-z0-9_-]/g, ''); seen.add(id);
    const iw = num(i.w, 0.1, w, 1), ih = num(i.h, 0.1, h, 0.6);
    return { id, kind: i.kind, x: num(i.x, 0, w - iw, 0), y: num(i.y, 0, h - ih, 0), w: iw, h: ih,
      ...(['table', 'bench'].includes(i.kind) ? { seats: int(i.seats, 1, 12, 2) } : {}), ...(seated && Number.isFinite(Number(i.o)) && i.o !== null && i.o !== '' ? { o: int(i.o, 0, 999, 0) } : {}),
      ...(['table', 'bench'].includes(i.kind) && ['s', 'n', 'e', 'w'].includes(i.side) ? { side: i.side } : {}), ...(str(i.label, 24) ? { label: str(i.label, 24) } : {}) };
  });
}
function normRooms(list) {
  return (Array.isArray(list) ? list : []).filter(r => r && typeof r === 'object').slice(0, 30).map(r => {
    const w = num(r.w, 3, 30, 8), h = num(r.h, 3, 30, 7), layouts = {};
    if (r.layouts && typeof r.layouts === 'object') { for (const L of LAYOUTS) if (Array.isArray(r.layouts[L])) layouts[L] = normItems(r.layouts[L], w, h, true); }
    // Stand 7: Tische und Stühle lagen im Grundriss – sie werden die Anordnung für Omnibus
    else { const old = normItems(r.items, w, h, true); if (old.length) layouts.omnibus = old; }
    return { id: ID_RE.test(r.id) ? String(r.id) : uid(), name: str(r.name, 40) || 'Raum', w, h, items: normItems(r.items, w, h, false), layouts, ...(r.tables === 'bench' ? { tables: 'bench' } : {}) };
  });
}
// Plätze eines Raums (Stand 7) in Lesereihenfolge: Reihen von vorn nach hinten, darin von links (wie js/room.js)
function oldSlotKeys(items) {
  const n = it => (it.kind === 'chair' ? 1 : Number(it.seats) || 0), yc = it => it.y + it.h / 2, rows = [];
  for (const it of items.filter(x => n(x) > 0).sort((a, b) => yc(a) - yc(b))) { const row = rows[rows.length - 1]; if (row && yc(it) - row.y0 < 0.45) row.items.push(it); else rows.push({ y0: yc(it), items: [it] }); }
  return rows.flatMap(r => r.items.sort((a, b) => a.x - b.x)).flatMap(it => Array.from({ length: n(it) }, (_, i) => it.id + ':' + i));
}

function normClass(c, rooms = []) {
  const students = (Array.isArray(c?.students) ? c.students : []).filter(s => s && s.id && str(s.name)).slice(0, 80).map(s => ({ id: String(s.id), name: str(s.name, 40) }));
  const ids = new Set(students.map(s => s.id)), roomIds = new Set(rooms.map(r => r.id));
  const st = c?.settings || {};
  const plan = c?.plan && Array.isArray(c.plan.groups) ? { groups: c.plan.groups.map(g => (g || []).filter(id => ids.has(id))), createdAt: c.plan.createdAt || '' } : null;
  // Standardraum (seit 2.8.0); Stand 7: der Raum der Organisationsform „Eigener Raum“
  let room = ID_RE.test(c?.room) && roomIds.has(c.room) ? String(c.room) : null;
  if (!room && st.layout === 'raum' && roomIds.has(st.room)) room = st.room;
  if (!room && c?.standard?.layout === 'raum' && roomIds.has(c.standard.room)) room = c.standard.room;
  // Standardsitzplan (seit 2.6.0, optional): wer normalerweise wo sitzt – Plätze als flache Liste, Tisch t = Plätze 2t und 2t + 1
  let sd = c?.standard;
  if (sd && sd.layout === 'raum') {
    // Stand 7: Plätze „Tisch:Nummer“ im eigenen Raum → flache Liste in Lesereihenfolge
    const r = rooms.find(x => x.id === sd.room), keys = r ? oldSlotKeys(r.layouts.omnibus || []) : [], slots = sd.slots && typeof sd.slots === 'object' ? sd.slots : {};
    const seats = keys.map(k => slots[k] ?? null); while (seats.length && !seats[seats.length - 1]) seats.pop(); if (seats.length % 2) seats.push(null);
    sd = { ...sd, layout: 'omnibus', seats: seats.length ? seats : (Array.isArray(sd.seats) ? sd.seats : []), tables: Math.max(1, Math.ceil(seats.length / 2), Number(sd.tables) || 1) };
  }
  const seen = new Set();
  const standard = sd && Array.isArray(sd.seats) ? { layout: LAYOUTS.includes(sd.layout) ? sd.layout : 'omnibus', tables: int(sd.tables, 1, 40, 8), groups: int(sd.groups, 1, 20, 4), cols: int(sd.cols, 0, 5, 0),
    ...(int(sd.icols, 0, 6, 0) ? { icols: int(sd.icols, 1, 6, 2) } : {}),
    seats: sd.seats.slice(0, 80).map(id => (ids.has(id) && !seen.has(id) && seen.add(id) ? String(id) : null)), savedAt: str(sd.savedAt, 30) } : null;
  return { id: String(c?.id || uid()), name: str(c?.name, 60) || 'Klasse', subject: str(c?.subject, 30) || guessSubject(c?.name, 'Technik'), demo: !!c?.demo, students, ...(standard ? { standard } : {}), ...(room ? { room } : {}),
    settings: { layout: LAYOUTS.includes(st.layout) ? st.layout : 'omnibus', tables: int(st.tables, 1, 40, 8), groups: int(st.groups, 1, 20, 4), ...(int(st.cols, 0, 5, 0) ? { cols: int(st.cols, 2, 5, 3) } : {}),
      ...(int(st.icols, 0, 6, 0) ? { icols: int(st.icols, 1, 6, 2) } : {}) },
    rules: (Array.isArray(c?.rules) ? c.rules : []).filter(r => Array.isArray(r) && ids.has(r[0]) && ids.has(r[1]) && r[0] !== r[1]).map(r => [r[0], r[1]]), plan };
}
function normSport(g, gymIds = new Set()) {
  const students = (Array.isArray(g?.students) ? g.students : []).filter(s => s && s.id && str(s.name)).slice(0, 120).map(s => ({ id: String(s.id), name: str(s.name, 40), className: str(s.className, 20) }));
  const ids = new Set(students.map(s => s.id));
  const num = v => (v === null || v === '' || v === undefined || !Number.isFinite(Number(v)) ? null : Number(v));
  const tournaments = (Array.isArray(g?.tournaments) ? g.tournaments : []).map(t => ({
    id: String(t.id || uid()), title: str(t.title, 80) || 'Turnier', sport: str(t.sport, 40) || 'Sport', date: str(t.date, 10),
    participants: (t.participants || []).map(p => ({ id: String(p.id), name: str(p.name, 40), className: str(p.className, 20) })),
    teams: (t.teams || []).map(x => ({ id: String(x.id), name: str(x.name, 40), members: (x.members || []).map(String) })),
    matches: (t.matches || []).map(m => ({ id: String(m.id || uid()), round: int(m.round, 1, 99, 1), a: String(m.a), b: String(m.b), scoreA: num(m.scoreA), scoreB: num(m.scoreB),
      winner: m.winner === 'A' || m.winner === 'B' ? m.winner : null, court: int(m.court, 1, 999, 1), pos: int(m.pos, 0, 999, 0) })),
    win: Number(t.win ?? 3), draw: Number(t.draw ?? 1), loss: Number(t.loss ?? 0),
    format: ['ko', 'kotc'].includes(t.format) ? t.format : 'rr', order: (Array.isArray(t.order) ? t.order : []).map(String),
    placement: t.placement === 'top' ? 'top' : 'all', rounds: int(t.rounds, 1, 30, 6),
    courtPoints: (Array.isArray(t.courtPoints) ? t.courtPoints : []).slice(0, 20).map(v => (Number.isFinite(Number(v)) ? Number(v) : 0)) }));
  const series = (Array.isArray(g?.series) ? g.series : []).map(s => ({
    id: String(s.id || uid()), title: str(s.title, 80) || 'Rangliste', sport: str(s.sport, 40) || 'Sport',
    participants: (s.participants || []).map(p => ({ id: String(p.id), name: str(p.name, 40), className: str(p.className, 20) })),
    sessions: (s.sessions || []).map(x => ({ id: String(x.id || uid()), date: str(x.date, 10), title: str(x.title, 80), tournamentId: x.tournamentId || null,
      points: Object.fromEntries(Object.entries(x.points || {}).filter(([, v]) => Number.isFinite(Number(v))).map(([k, v]) => [k, Number(v)])) })) }));
  return { id: String(g?.id || uid()), name: str(g?.name, 60) || 'Sportgruppe', subject: str(g?.subject, 30) || 'Sport', demo: !!g?.demo, students, teamCount: int(g?.teamCount, 2, 20, 4),
    // Standardhalle der Lerngruppe (seit 2.10.0): neue Hallenpläne entstehen in dieser Halle
    ...(gymIds.has(g?.gym) ? { gym: String(g.gym) } : {}),
    rules: (Array.isArray(g?.rules) ? g.rules : []).filter(r => Array.isArray(r) && ids.has(r[0]) && ids.has(r[1])).map(r => [r[0], r[1]]),
    teams: (Array.isArray(g?.teams) ? g.teams : []).map(t => ({ id: String(t.id || uid()), name: str(t.name, 40), members: (t.members || []).filter(id => ids.has(id)) })),
    tournaments, series };
}
// Objekte des Bildschirms: Zeit (bis 2.4.0) und – seit 2.5.0 – Zufallsauswahl, Arbeitsform, Auftragskarte, Stundenablauf,
// Ruhezeichen, Dienste, Hilfe-Warteliste, Anzeigetafel, Stationen und Tafel, seit 2.19.0 Glücksrad (js/widgets.js)
// Alle Objekt-Arten des Bildschirms – unbekannte werden beim Laden und Abgleichen aussortiert (2.31.8: 'calm' fehlte hier)
const WIDGET_TYPES = ['timer', 'qr', 'stopwatch', 'interval', 'hall', 'pick', 'mode', 'task', 'agenda', 'signal', 'duty', 'queue', 'score', 'stations', 'board', 'wheel', 'noise', 'calm', 'checkin', 'dcam', 'slide', 'quizw', 'jeow', 'lgw'];   // 'checkin' seit 2.40.0, 'dcam' (Delay-Cam) seit 2.41.0, 'slide' (Folie einer Stunde) seit 2.43.0, 'jeow' (Jeopardy) und 'lgw' (Lerngruppe) seit 2.52.0
const normWidgets = list => (Array.isArray(list) ? list : []).filter(w => w && WIDGET_TYPES.includes(w.type)).slice(0, 30).map(w => ({ ...w, id: String(w.id || uid()),
  x: int(w.x, 0, SCREEN_W_WIDE - 60, 40), y: int(w.y, 0, SCREEN_H - 60, 40), width: int(w.width, 120, SCREEN_W_WIDE, 300), height: int(w.height, 120, SCREEN_H, 260), label: str(w.label, 60) }));
const BACKGROUNDS = ['mint', 'paper', 'night'];
// Tier-Sammelalbum (seit 2.30.0): je Lerngruppe die Nummern der schon geschlüpften Tiere des Ei-Timers (0–29)
const normAlbum = a => Object.fromEntries(Object.entries(a && typeof a === 'object' ? a : {}).slice(0, 80)
  .map(([k, v]) => [str(k, 60), [...new Set((Array.isArray(v) ? v : []).map(Number).filter(n => Number.isInteger(n) && n >= 0 && n < 60))]]).filter(([k, v]) => k && v.length));
// Ordnungsdienste je Lerngruppe (seit 2.31.0): Liste der Dienste und wie sie wechseln. Gehört zur Lerngruppe, nicht zu
// einem Objekt auf dem Bildschirm – bleibt also erhalten und gilt in jedem Dienste-Objekt dieser Lerngruppe.
// rot: manual (nur „Weiter“) | daily (jeden Schultag Mo–Fr) | weekly | biweekly; day: Wochentag des Wechsels (1 = Mo … 5 = Fr);
// order: list (reihum nach der Liste) | mixed (jede Runde neu gemischt, trotzdem jeder einmal); base: Verschiebung durch „Weiter“;
// anchor: Datum, ab dem gezählt wird; skip: Fehlende überspringen, die Nächsten springen ein;
// split (seit 2.76.0): all (alle Kinder gleichmäßig, Gruppen wechseln den Dienst) | count (feste Anzahl je Dienst)
const ROTS = ['manual', 'daily', 'weekly', 'biweekly'];
function normDuties(d, ids) {
  const out = {};
  for (const [gid, v] of Object.entries(d && typeof d === 'object' ? d : {})) {
    if (!ids.has(gid) || !v || typeof v !== 'object') continue;
    const list = (Array.isArray(v.list) ? v.list : []).slice(0, 12).map(x => { const who = (Array.isArray(x?.who) ? x.who : []).map(n => str(n, 40)).filter(Boolean).slice(0, 8); return { name: str(x?.name, 50), n: Math.min(8, Math.max(1, Math.round(Number(x?.n)) || 1)), ...(who.length ? { who } : {}) }; }).filter(x => x.name);
    out[gid] = { list, rot: ROTS.includes(v.rot) ? v.rot : 'weekly', day: Math.min(5, Math.max(1, Math.round(Number(v.day)) || 1)), order: v.order === 'mixed' ? 'mixed' : 'list',
      split: v.split === 'count' ? 'count' : 'all', base: Math.round(Number(v.base)) || 0, anchor: /^\d{4}-\d{2}-\d{2}$/.test(v.anchor) ? v.anchor : '2026-01-05', skip: v.skip !== false };
  }
  return out;
}
// Favoriten (seit 2.31.1): gespeicherte Objekte samt Einstellungen, die oben in der Leiste stehen
const normFavs = f => (Array.isArray(f) ? f : []).slice(0, 24).map(x => ({ id: String(x?.id || uid()), name: str(x?.name, 40), w: x?.w && typeof x.w === 'object' ? normWidgets([x.w])[0] : null })).filter(x => x.name && x.w);
// Seit 2.41.0 ist bei Arbeitsaufträgen der Ei-Timer Standard: Beim ersten Laden mit Datenstand < 23 bekommen Anordnungen
// mit einer Auftragskarte (ohne eigene Überschriften wie „Aufräumen“/„Dienste“) statt des Kreis-Timers den Ei-Timer.
function eggForTasks(list) {
  if (!Array.isArray(list) || !list.some(w => w?.type === 'task' && !(w.heads && Object.values(w.heads).some(Boolean)))) return list;
  return list.map(w => (w?.type === 'timer' && w.style === 'circle' ? { ...w, style: 'egg', label: w.label === 'Kreis' ? 'Ei' : w.label } : w));
}
function normScreen(s, schema = SCHEMA) {
  if (!s || !Array.isArray(s.widgets)) return defaultScreen();
  if (schema < 23) s = { ...s, widgets: eggForTasks(s.widgets), layouts: Array.isArray(s.layouts) ? s.layouts.map(l => (l && typeof l === 'object' ? { ...l, widgets: eggForTasks(l.widgets) } : l)) : s.layouts };
  // Vorlagen (seit 2.5.0): gespeicherte Anordnungen, z. B. Ankommen, Arbeitsphase, Aufräumen
  const layouts = (Array.isArray(s.layouts) ? s.layouts : []).filter(l => l && str(l.name, 40)).slice(0, 100).map(l => ({ id: String(l.id || uid()), name: str(l.name, 40), background: BACKGROUNDS.includes(l.background) ? l.background : 'mint', widgets: normWidgets(l.widgets) }));
  return { background: BACKGROUNDS.includes(s.background) ? s.background : 'mint', zoom: s.zoom || 'auto', format: s.format === 'wide' ? 'wide' : 'std', widgets: normWidgets(s.widgets), layouts, favs: normFavs(s.favs), album: normAlbum(s.album), ...(s.lesson && typeof s.lesson === 'object' && s.lesson.id ? { lesson: { id: String(s.lesson.id), idx: int(s.lesson.idx, 0, 19, 0) } } : {}) };
}
// Stundenplan (seit 2.41.0, js/timetable.js)
const HM_RE = /^\d{2}:\d{2}$/, ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
export function normTimetable(t) {
  if (!t || typeof t !== 'object') return { times: [], rows: [], free: '', mode: 'hint' };
  const times = (Array.isArray(t.times) ? t.times : []).filter(x => x && HM_RE.test(x.from) && HM_RE.test(x.to)).slice(0, 16).map(x => ({ n: int(x.n, 1, 16, 1), from: x.from, to: x.to }));
  const AREAS = ['', 'bildschirm', 'stunden', 'gruppen', 'hallenplaene', 'quiz'];
  const rows = (Array.isArray(t.rows) ? t.rows : []).filter(r => r && typeof r === 'object').slice(0, 80).map(r => {
    const a = int(r.a, 1, 16, 1);
    // Gruppenwechsel (seit 2.60.0): ab Datum gilt eine andere Lerngruppe für diese Stunde (z. B. rotierende Gruppen)
    const rot = (Array.isArray(r.rot) ? r.rot : []).filter(x => x && ISO_RE.test(x.from)).slice(0, 6).map(x => ({ from: x.from, gid: str(x.gid, 40) })).sort((x, y) => x.from.localeCompare(y.from));
    return { id: String(r.id || uid()), day: int(r.day, 1, 5, 1), a, b: int(r.b, a, 16, a), subject: str(r.subject, 30), cls: str(r.cls, 20), gid: str(r.gid, 40), area: AREAS.includes(r.area) ? r.area : '', ...(rot.length ? { rot } : {}) };
  });
  return { times, rows, free: str(t.free, 600), mode: t.mode === 'auto' ? 'auto' : 'hint' };
}
// Stunden (seit 2.42.0, js/lessons.js): Unterrichtsstunden mit Phasen wie in den PowerPoint-Vorlagen und Bausteine
export const LESSON_KINDS = ['ankommen', 'angebot', 'checkin', 'text', 'vorarbeit', 'arbeit', 'kurztest', 'vortrag', 'aufraeumen', 'quiz', 'abschluss', 'pause', 'wiederholung', 'werkstueck', 'bild', 'frage', 'gruppen', 'spiel', 'heft'];   // heft seit 2.80.0;   // spiel seit 2.58.0; wiederholung, werkstueck, bild seit 2.43.0, frage seit 2.45.0
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export function normLessons(l) {
  const o = l && typeof l === 'object' ? l : {}, b = o.blocks && typeof o.blocks === 'object' ? o.blocks : {};
  const ml = (v, n = 1600) => String(v ?? '').replace(/\r/g, '').slice(0, n);
  const normPhase = p => ({
      id: String(p.id || uid()), kind: p.kind, title: str(p.title, 60), min: int(p.min, 0, 240, 0), must: ml(p.must), extra: ml(p.extra), material: ml(p.material, 800), help: ml(p.help, 800),
      timer: ['egg', 'circle', 'none'].includes(p.timer) ? p.timer : '', set: str(p.set, 80), part: int(p.part, 0, 9, 0), note: ml(p.note, 800), url: /^https:\/\/\S+$/.test(String(p.url || '').trim()) ? String(p.url).trim().slice(0, 500) : '',   // seit 2.52.1: Link (z. B. Video in Google Drive)
      imgs: (Array.isArray(p.imgs) ? p.imgs : []).slice(0, 4).map(v => (IMG_RE.test(v) || POTM_IMG_RE.test(v) ? v : '')), cur: int(p.cur, -1, 19, -1), sol: int(p.sol, -1, 3, -1), grid: !!p.grid, ...(p.kind === 'gruppen' ? { view: ['teams', 'plan'].includes(p.view) ? p.view : 'tische' } : {}), ...(p.kind === 'spiel' ? { hall: str(p.hall, 60) } : {}) });
  const okPhase = p => p && LESSON_KINDS.includes(p.kind);
  // seit 2.49.1 bis zu 2000 Stunden (vorher 300); wird es mehr, bleiben die neuesten, die ältesten fallen weg
  const all = (Array.isArray(o.list) ? o.list : []).filter(x => x && typeof x === 'object');
  const keep = all.length > LESSONS_MAX ? new Set([...all].sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))).slice(0, LESSONS_MAX)) : null;
  const list = (keep ? all.filter(x => keep.has(x)) : all).map(x => ({
    id: String(x.id || uid()), date: DATE_RE.test(x.date) ? x.date : '', gid: str(x.gid, 40), title: str(x.title, 80), start: HM_RE.test(x.start) ? x.start : '', follow: x.follow !== false, size: ['s', 'l'].includes(x.size) ? x.size : '',   // Schriftgröße der Folien (seit 2.54.0)
    folder: /^https:\/\/[^\s]{4,400}$/.test(String(x.folder || '').trim()) ? String(x.folder).trim() : '',   // Ordner mit den Unterlagen (seit 2.50.0)
    phases: (Array.isArray(x.phases) ? x.phases : []).filter(okPhase).slice(0, 20).map(normPhase) }));
  // Phasen-Vorlagen (seit 2.45.0): eigene „Musterfolien“ – eine Phase mit Namen und Gruppe
  const patterns = (Array.isArray(o.patterns) ? o.patterns : []).filter(x => x && okPhase(x.phase)).slice(0, 120).map(x => ({ id: String(x.id || uid()), name: str(x.name, 60) || 'Vorlage', group: str(x.group, 40), phase: normPhase(x.phase) }));
  return { list, patterns, blocks: { ankommen: ml(b.ankommen), vorarbeit: ml(b.vorarbeit), aufraeumen: ml(b.aufraeumen), dienste: ml(b.dienste) }, set: !!o.set };
}
// ---------- Hallenpläne ----------
export const HALL_MAX = 120;
export const HALL_KINDS = ['zone', 'cone', 'kid', 'teacher', 'ball', 'arrow', 'path', 'cross', 'tag', 'text', 'gear', 'img'];
// Einfache Geräte bis 1.12 → Geräte aus dem Katalog (Kennung, Ansicht, damalige Standardbreite)
const OLD_GEAR = { bench: ['bank_lang', 'quer', 340], mat: ['turnmatte', 'quer', 230], softmat: ['weichboden', 'quer', 290], box: ['kasten4', 'quer', 120], goal: ['tor', 'frontal', 200] };
const COLOR_RE = /^#[0-9a-f]{6}$/i, GEAR_RE = /^[a-z0-9_]{1,30}$/, VIEW_RE = /^[a-z]{1,20}$/;
function oldGear(i) {
  const o = OLD_GEAR[i?.kind]; if (!o) return i;
  // gleiche Breite wie bisher, Höhe aus dem neuen Gerät
  const [gear, view, w0] = o, s = gearSize(gear, view), f = Math.max(0.1, (Number(i.w) || w0) / s.w), w = Math.round(s.w * f), h = Math.round(s.h * f);
  const cx = (Number(i.x) || 0) + (Number(i.w) || w0) / 2, cy = (Number(i.y) || 0) + (Number(i.h) || 0) / 2;
  return { id: i.id, kind: 'gear', gear, view, x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w, h, rot: i.rot };
}
// Geräte in Standardgröße (bis 1.15 etwa doppelt so groß wie maßstäblich) auf den Maßstab der Halle verkleinern; bereits verkleinerte bleiben
function toScale(i) {
  if (i.kind !== 'gear' || !GEAR[i.gear]) return i;
  const d = gearSize(i.gear, GEAR[i.gear].views.includes(i.view) ? i.view : GEAR[i.gear].views[0]), w = Number(i.w) || d.w, h = Number(i.h) || d.h;
  if (h / d.h < 0.85) return i;
  const f = scaleOf(i.gear), nw = Math.round(w * f), nh = Math.round(h * f);
  return { ...i, x: Math.round((Number(i.x) || 0) + (w - nw) / 2), y: Math.round((Number(i.y) || 0) + (h - nh) * 0.8), w: nw, h: nh };
}
// Elemente eines Hallenplans bzw. die festen Geräte einer Halle (Einheiten der Zeichenfläche)
const normHallItems = (list, max = 400) => (Array.isArray(list) ? list : []).filter(i => i && HALL_KINDS.includes(i.kind) && (i.kind !== 'img' || IMG_RE.test(i.img)) && (i.kind !== 'gear' || GEAR_RE.test(i.gear))).slice(0, max).map(i => ({
      id: String(i.id || uid()), kind: i.kind, x: int(i.x, -400, 2000, 100), y: int(i.y, -400, 1400, 100), w: int(i.w, 8, 2000, 80), h: int(i.h, 8, 1400, 80),
      rot: int(i.rot, -360, 360, 0), ...(COLOR_RE.test(i.color) ? { color: i.color } : {}),
      ...(i.kind === 'zone' && FORM_IDS.includes(i.form) && i.form !== 'rect' ? { form: i.form, tx: bandOf(Number(i.tx)), ty: bandOf(Number(i.ty)) } : {}), ...(i.text ? { text: str(i.text, 60) } : {}), ...(i.kind === 'img' ? { img: i.img } : {}),
      ...(i.kind === 'gear' ? { gear: i.gear, view: VIEW_RE.test(i.view) && (!GEAR[i.gear] || GEAR[i.gear].views.includes(i.view)) ? i.view : (GEAR[i.gear]?.views[0] || 'quer') } : {}) }));
// Eigene Sporthallen (seit 2.10.0): Name, Länge (links–rechts) und Breite (vorn–hinten) in m, feste Geräte (Tore, Körbe,
// Türen, Geräteraum …) in Einheiten der Zeichenfläche dieser Halle. Pläne ohne Halle zeigen die Standardhalle 27 m × 15 m.
export const GYM_MAX = 20;
function normGyms(list) {
  const seen = new Set();
  return (Array.isArray(list) ? list : []).filter(g => g && typeof g === 'object').slice(0, GYM_MAX).map(g => {
    const d = geo(g), id = ID_RE.test(g.id) && !seen.has(g.id) ? String(g.id) : uid(); seen.add(id);
    return { id, name: str(g.name, 40) || 'Halle', len: d.len, dep: d.dep, items: normHallItems(g.items, 200) };
  });
}
function normHalls(list, gymIds = new Set()) {
  return (Array.isArray(list) ? list : []).slice(0, HALL_MAX).map(p => ({ id: String(p?.id || uid()), title: str(p?.title, 80) || 'Hallenplan', demo: !!p?.demo,
    // Halle (seit 2.10.0): Kennung einer eigenen Halle; ohne Angabe die Standardhalle
    ...(gymIds.has(p?.gym) ? { gym: String(p.gym) } : {}),
    // Thema, Stunde und Phase (seit 2.0.0): ordnen die Sammlung; Phase 0 = keine Phase
    topic: str(p?.topic, 60), lesson: str(p?.lesson, 80), phase: p?.lesson ? int(p?.phase, 1, 20, 1) : 0,
    // Spielregeln (seit 2.2.0): optional, Seite 2 der Schüleransicht
    ...(normRules(p?.rules) ? { rules: normRules(p.rules) } : {}),
    floor: ['halle', 'linien', 'leer'].includes(p?.floor) ? p.floor : 'halle',
    // v 2 = Halle 27 m × 15 m (seit 1.15), v 3 = Geräte maßstäblich (seit 1.16); ältere Pläne werden einmal umgerechnet
    v: 3, lines: MARKS.map(m => m.id).filter(m => Array.isArray(p?.lines) && p.lines.includes(m)),
    items: normHallItems((Array.isArray(p?.items) ? p.items : []).map(oldGear).map(i => (i && !(p.v >= 2) ? fromOldFloor(i) : i)).map(i => (i && !(p.v >= 3) ? toScale(i) : i))) }));
}
function normHallLib(list) {
  const seen = new Set();
  return (Array.isArray(list) ? list : []).filter(e => e && IMG_RE.test(e.id) && !seen.has(e.id) && seen.add(e.id)).slice(0, 600).map(e => ({
    id: e.id, name: str(e.name, 80) || 'Bild', view: str(e.view, 40), key: str(e.key, 120) || e.id, cat: str(e.cat, 60) || 'Eigene Bilder', code: str(e.code, 20), w: int(e.w, 1, 5000, 200), h: int(e.h, 1, 5000, 200) }));
}
const CARD_MAX = 40;
const IMG_RE = /^img_[0-9a-f]{20}$/;
const LESSONS_MAX = 2000;
const POTM_IMG_RE = /^potm:[a-z0-9_]{1,40}$/;   // Bilder der PowerPoint-Vorlage, feste Dateien der App (seit 2.49.0)
export const BOARD_MAX = 60, CAT_MAX = 6, ROW_MAX = 5;   // Jeopardy (seit 2.20.0)
function normQuiz(q) {
  if (!q || typeof q !== 'object') return demoQuiz();
  // Seit 1.17.0 nur noch Tiernamen: Klassen bestehen aus Name und Kinderzahl. Ältere Klassen mit Vornamen werden
  // umgestellt – jedes Kind behält seine Kartennummer und heißt nun wie das Tier dieser Karte.
  const classes = (Array.isArray(q.classes) ? q.classes : []).map(c => {
    const id = String(c?.id || uid());
    const old = (Array.isArray(c?.students) ? c.students : []).filter(s => s && s.id).map(s => ({ id: String(s.id), card: int(s.card, 1, CARD_MAX, 0) })).filter(s => s.card);
    const count = int(c?.count, 1, CARD_MAX, 0) || Math.max(0, ...old.map(s => s.card)) || 16;
    const resetAt = Number.isFinite(Number(c?.resetAt)) && Number(c.resetAt) > 0 ? Number(c.resetAt) : 0;
    // G-Niveau (seit 2.5.0, optional): Kartennummern der Kinder, die die G-Fassung bearbeiten
    const g = [...new Set((Array.isArray(c?.g) ? c.g : []).map(v => int(v, 1, CARD_MAX, 0)).filter(v => v && v <= count))];
    return { id, name: str(c?.name, 60) || 'Klasse', demo: !!c?.demo, count, resetAt, students: quizStudents(id, count, old), ...(g.length ? { g } : {}) };
  });
  // Frühere „Decknamen“-Ansicht (1.14–1.16): ihre Ergebnisse bekommen eine eigene Klasse „Lerngruppe“
  if (Array.isArray(q.sessions) && q.sessions.some(x => x?.classId === 'alias') && !classes.some(c => c.id === 'alias')) {
    const count = int(q.alias?.count, 1, CARD_MAX, 16);
    classes.push({ id: 'alias', name: 'Lerngruppe', demo: false, count, resetAt: 0, students: quizStudents('alias', count) });
  }
  const normQ = x => {
    const options = (Array.isArray(x?.options) ? x.options : []).map(o => str(o, 120)).slice(0, 4);
    while (options.length < 2) options.push('');
    const correct = Number.isInteger(x?.correct) && x.correct >= 0 && x.correct < options.length ? x.correct : null;
    // Bilder: nur Kennungen (die Bilder selbst liegen in IndexedDB, siehe images.js)
    const imgId = v => (typeof v === 'string' && IMG_RE.test(v) ? v : '');
    const img = imgId(x?.img), optImgs = options.map((_, i) => imgId(x?.optImgs?.[i]));
    // Differenzierung (seit 2.5.0, alles optional): Sternchenfrage, Thema, Tipp und G-Fassung
    const go = correct !== null && Array.isArray(x?.g?.options) ? x.g.options.map(o => str(o, 120)).filter(Boolean).slice(0, options.length) : [];
    const g = go.length >= 2 && Number.isInteger(x.g.correct) && x.g.correct >= 0 && x.g.correct < go.length ? { text: str(x.g.text, 400), options: go, correct: x.g.correct } : null;
    return { id: String(x?.id || uid()), text: str(x?.text, 400), options, correct, ...(img ? { img } : {}), ...(optImgs.some(Boolean) ? { optImgs } : {}),
      ...(x?.bonus === true && correct !== null ? { bonus: true } : {}), ...(str(x?.tag, 40) ? { tag: str(x.tag, 40) } : {}), ...(str(x?.hint, 160) ? { hint: str(x.hint, 160) } : {}), ...(g ? { g } : {}),
      ...(int(x?.part, 0, 9, 0) ? { part: int(x.part, 0, 9, 0) } : {}) };   // Abschnitt der Stunde (seit 2.51.0, 0 = ohne)
  };
  const ansMap = v => Object.fromEntries(Object.entries(v || {}).filter(([, a]) => Number.isInteger(a) && a >= 0 && a < 4));
  const normDiff = v => ({ second: !!v?.second, levels: !!v?.levels, goal: int(v?.goal, 0, 100, 0), podium: v?.podium !== false, speak: !!v?.speak, shuffle: !!v?.shuffle });
  // Seit 1.20.0 gehört jeder Fragensatz zu einer Klasse (classId), bewusst zu allen ('*') oder – ältere Sätze und Sätze
  // gelöschter Klassen – noch zu keiner (''). Sätze ohne Klasse lassen sich erst nach dem Zuordnen starten.
  const setClass = v => (v === '*' ? '*' : classes.some(c => c.id === v) ? String(v) : '');
  const sets = (Array.isArray(q.sets) ? q.sets : []).map(t => ({ id: String(t?.id || uid()), title: str(t?.title, 80) || 'Fragensatz', demo: !!t?.demo, classId: setClass(t?.classId),
    ...(t?.diff ? { diff: normDiff(t.diff) } : {}),   // eigene Differenzierung des Fragensatzes (seit 2.51.0)
    questions: (Array.isArray(t?.questions) ? t.questions : []).slice(0, 100).map(normQ) }));
  const sessions = (Array.isArray(q.sessions) ? q.sessions : []).slice(-200).map(x => ({ id: String(x?.id || uid()), device: str(x?.device, 40), classId: String(x?.classId || ''), className: str(x?.className, 60),
    setId: String(x?.setId || ''), title: str(x?.title, 80), date: str(x?.date, 10), index: int(x?.index, 0, 199, 0), reveal: !!x?.reveal, done: !!x?.done,
    at: Number.isFinite(Number(x?.at)) && Number(x.at) > 0 ? Number(x.at) : 0,
    students: (Array.isArray(x?.students) ? x.students : []).map(s => { const card = int(s?.card, 1, CARD_MAX, 0); return { id: String(s?.id), name: card ? animalName(card) : str(s?.name, 40), card }; }),
    absent: (Array.isArray(x?.absent) ? x.absent : []).map(String),
    // Differenzierung dieses Quiz: Einstellungen beim Start, Kinder mit G-Fassung, erste Runde vor einer zweiten Chance
    ...(x?.diff ? { diff: normDiff(x.diff) } : {}), ...(Array.isArray(x?.g) && x.g.length ? { g: x.g.map(String) } : {}),
    // Abschnitte (seit 2.51.0): part = laufender Abschnitt, from = erste Frage dieses Abschnitts, last = letzter Abschnitt des Satzes,
    // paused = zwischen zwei Abschnitten angehalten (zählt weder als laufend noch als beendet)
    ...(int(x?.part, 0, 9, 0) ? { part: int(x.part, 0, 9, 0), from: int(x?.from, 0, 199, 0), last: int(x?.last, 1, 9, 1) } : {}), ...(x?.paused && !x?.done ? { paused: true } : {}),
    questions: (Array.isArray(x?.questions) ? x.questions : []).map(y => ({ ...normQ(y), answers: ansMap(y?.answers),
      ...(y?.first && typeof y.first === 'object' ? { first: ansMap(y.first), round: 2 } : {}) })) }));
  const boards = normBoards(q.boards), jgame = normJGame(q.jgame, boards), jresults = normJResults(q.jresults);
  return { classes, sets, sessions, boards, jresults, ...(jgame ? { jgame } : {}), autoReveal: q.autoReveal !== false, diff: normDiff(q.diff),
    activeClassId: classes.some(c => c.id === q.activeClassId) ? q.activeClassId : classes[0]?.id ?? null,
    activeSetId: sets.some(t => t.id === q.activeSetId) ? q.activeSetId : sets[0]?.id ?? null };
}
// Jeopardy (seit 2.20.0): Spielbretter mit Kategorien (je bis 5 Fragen, Punkte 20–100 nach Zeile) und das laufende Spiel.
// Das Spiel speichert keine Namen: Teams bestehen aus Kennungen der Kinder einer Lerngruppe (groupId); die Namen liest die
// Ansicht aus der Lerngruppe. So bleibt das Quiz ohne Namen im Speicher.
export function normBoards(list) {
  const seen = new Set();
  return (Array.isArray(list) ? list : []).filter(b => b && typeof b === 'object').slice(0, BOARD_MAX).map(b => {
    const id = ID_RE.test(b.id) && !seen.has(b.id) ? String(b.id) : uid(); seen.add(id);
    const imgId = v => (typeof v === 'string' && IMG_RE.test(v) ? v : '');
    const categories = (Array.isArray(b.categories) ? b.categories : []).slice(0, CAT_MAX).map(c => ({ name: str(c?.name, 40),
      questions: Array.from({ length: ROW_MAX }, (_, r) => { const x = Array.isArray(c?.questions) ? c.questions[r] : null; const img = imgId(x?.img);
        return { text: str(x?.text, 400), answer: str(x?.answer, 300), ...(img ? { img } : {}) }; }) }));
    while (categories.length < 2) categories.push({ name: '', questions: Array.from({ length: ROW_MAX }, () => ({ text: '', answer: '' })) });
    return { id, title: str(b.title, 80) || 'Spielbrett', classId: str(b.classId, 60), categories };
  });
}
// Jeopardy-Ergebnisse (seit 2.25.0): je beendetem Spiel Datum, Brett, Lerngruppe und Teams mit Punkten und Platz.
// Gespeichert werden Teamnamen und die Zahl der Kinder je Team – keine Namen von Kindern.
export const JRESULT_MAX = 200;
export function normJResults(list) {
  const seen = new Set();
  return (Array.isArray(list) ? list : []).filter(r => r && typeof r === 'object').slice(-JRESULT_MAX).map(r => {
    const id = String(r.id || uid()); if (seen.has(id)) return null; seen.add(id);
    const teams = (Array.isArray(r.teams) ? r.teams : []).slice(0, 8).map((t, i) => ({ name: str(t?.name, 40) || 'Team ' + (i + 1), pts: int(t?.pts, -9999, 9999, 0), place: int(t?.place, 1, 8, 1), n: int(t?.n, 0, 80, 0) }));
    if (teams.length < 2) return null;
    return { id, gameId: str(r.gameId, 60), at: Number(r.at) > 0 ? Number(r.at) : Date.now(), date: str(r.date, 10), title: str(r.title, 80) || 'Jeopardy', boardId: str(r.boardId, 60),
      groupId: str(r.groupId, 60), groupName: str(r.groupName, 60), played: int(r.played, 0, 30, 0), total: int(r.total, 0, 30, 0), teams };
  }).filter(Boolean);
}
function normJGame(g, boards) {
  if (!g || typeof g !== 'object') return null;
  const b = boards.find(x => x.id === g.boardId); if (!b) return null;
  const teams = (Array.isArray(g.teams) ? g.teams : []).slice(0, 8).map((t, i) => ({ id: String(t?.id || uid()), name: str(t?.name, 40) || 'Team ' + (i + 1),
    members: (Array.isArray(t?.members) ? t.members : []).map(String).slice(0, 80) }));
  if (teams.length < 2) return null;
  const ids = new Set(teams.map(t => t.id)), key = /^\d-\d$/;
  const scores = Object.fromEntries(teams.map(t => [t.id, Math.max(-9999, Math.min(9999, Math.round(Number(g.scores?.[t.id]) || 0)))]));
  const used = Object.fromEntries(Object.entries(g.used || {}).filter(([k, v]) => key.test(k) && (v === '' || ids.has(v))));
  const c = g.cur && typeof g.cur === 'object' ? g.cur : null;
  const cur = c && Number.isInteger(c.c) && Number.isInteger(c.r) && c.c < b.categories.length && c.r < ROW_MAX && ids.has(c.team)
    ? { c: c.c, r: c.r, team: c.team, tried: (Array.isArray(c.tried) ? c.tried : []).filter(x => ids.has(x)), step: ['q', 'steal', 'a'].includes(c.step) ? c.step : 'q',
        show: !!c.show, ...(ids.has(c.won) ? { won: c.won } : {}) } : null;
  return { id: String(g.id || uid()), boardId: b.id, groupId: str(g.groupId, 60), title: str(g.title, 80) || b.title, teams, scores, used,
    turn: int(g.turn, 0, teams.length - 1, 0), cur, done: !!g.done, at: Number(g.at) > 0 ? Number(g.at) : Date.now(), showNames: g.showNames !== false };
}
// Themen der Hallenpläne (seit 2.1.0): eigene, geordnete Liste – auch Themen ohne Plan bleiben stehen. Themen, die in
// Plänen vorkommen, aber (noch) fehlen, werden hinten ergänzt. Ohne gespeicherte Liste gibt es Vorschläge.
export const TOPIC_DEFAULTS = ['Aufwärmen', 'Fußball', 'Volleyball', 'Völkerball', 'Basketball', 'Handball', 'Turnen'];
export const TOPIC_MAX = 80;
export function normTopics(list, halls = []) {
  const out = [], seen = new Set();
  const add = t => { const v = str(t, 60); const k = v.toLocaleLowerCase('de'); if (v && !seen.has(k) && out.length < TOPIC_MAX) { seen.add(k); out.push(v); } };
  (Array.isArray(list) ? list : TOPIC_DEFAULTS).forEach(add);
  halls.forEach(h => add(h.topic));
  return out;
}
function hallPart(sp, gyms) {
  // Ältere Stände ohne Hallenpläne bekommen das Beispiel
  const halls = Array.isArray(sp?.halls) ? normHalls(sp.halls, new Set(gyms.map(g => g.id))) : [demoHall()];
  return { halls, activeHall: halls.some(h => h.id === sp?.activeHall) ? sp.activeHall : halls[0]?.id ?? null, hallLib: normHallLib(sp?.hallLib), hallTopics: normTopics(sp?.hallTopics, halls), gyms };
}
// Datenstand 13 (2.12.0): Sitzordnung „Gemischt“ und Teams bekommen eine gemeinsame Einteilung im Sportteil.
// Gibt es beide, bleiben bei Sport die Teams, sonst die gemischten Gruppen der Sitzordnung. Die Regeln
// („nicht zusammen“) beider Teile werden zusammengeführt. Fehlt der Sportteil, entsteht er mit denselben Kindern.
function shareDivision(classes, groups, gymIds) {
  for (const c of classes) {
    let k = groups.find(x => x.id === c.id);
    const plan = c.plan?.groups?.length ? c.plan.groups : null;
    if (!k && !plan && !c.rules.length && c.settings.groups === 4) continue;
    if (!k) { k = normSport({ id: c.id, name: c.name, subject: c.subject, demo: c.demo, students: c.students, teamCount: 4 }, gymIds); groups.push(k); }
    const sport = String(k.subject || c.subject || '').trim().toLocaleLowerCase('de') === 'sport';
    const fromSeat = plan && !(sport && k.teams.length);
    if (fromSeat || !k.teams.length) {
      k.teamCount = Math.min(20, Math.max(2, c.settings.groups || 4));
      if (plan) k.teams = plan.filter(gr => gr.length).length >= 2 ? plan.map((members, i) => ({ id: uid(), name: 'Team ' + (i + 1), members: members.filter(id => k.students.some(p => p.id === id)) })) : [];
    }
    const has = (a, b) => k.rules.some(r => (r[0] === a && r[1] === b) || (r[0] === b && r[1] === a));
    for (const [a, b] of c.rules) if (!has(a, b) && k.students.some(p => p.id === a) && k.students.some(p => p.id === b)) k.rules.push([a, b]);
    c.plan = null; c.rules = [];
  }
}
export function normalize(raw) {
  const fresh = freshState();
  if (!raw || typeof raw !== 'object') return fresh;
  const rooms = normRooms(raw.technik?.rooms);
  const classes = (raw.technik?.classes || []).map(c => normClass(c, rooms));
  const gyms = normGyms(raw.sport?.gyms), gymIds = new Set(gyms.map(g => g.id));
  const groups = (raw.sport?.groups || []).map(g => normSport(g, gymIds));
  if (!(Number(raw.schema) >= 13)) shareDivision(classes, groups, gymIds);
  const known = id => classes.some(c => c.id === id) || groups.some(g => g.id === id);
  const active = known(raw.active) ? raw.active : known(raw.technik?.activeId) ? raw.technik.activeId : classes[0]?.id ?? groups[0]?.id ?? null;
  return { schema: SCHEMA, active,
    technik: { classes, activeId: classes.some(c => c.id === raw.technik?.activeId) ? raw.technik.activeId : classes[0]?.id ?? null, rooms },
    sport: { groups, activeId: groups.some(g => g.id === raw.sport?.activeId) ? raw.sport.activeId : groups[0]?.id ?? null, ...hallPart(raw.sport, gyms) },
    quiz: normQuiz(raw.quiz), screen: normScreen(raw.screen, Number(raw.schema) || 0), duties: normDuties(raw.duties, new Set([...classes, ...groups].map(x => x.id))), timetable: normTimetable(raw.timetable), lessons: normLessons(raw.lessons), ci9: normCi9(raw.ci9), absent: normAbsent(raw.absent), stoff: normStoff(raw.stoff), work: normWork(raw.work), hefte: normHefte(raw.hefte), ...normInboxKey(raw.inboxKey), welcomed: !!raw.welcomed };
}

// Eigene Bilder-Skalen für den Check-in (seit 2.59.0): Bild im Konto (verschlüsselt), Frage, Stufen (5 oder 9)
function normCi9(list) {
  const seen = new Set();
  return (Array.isArray(list) ? list : []).filter(x => x && IMG_RE.test(x.img) && !seen.has(String(x.id)) && seen.add(String(x.id))).slice(0, 60)
    .map(x => ({ id: str(x.id, 40) || uid(), img: x.img, q: str(x.q, 120), n: [3, 4, 5, 6, 9, 10].includes(Number(x.n)) ? Number(x.n) : 9 }));
}

// ---------- Export / Import ----------
export function exportJson() {
  return JSON.stringify({ app: 'KlassenKompass', schema: SCHEMA, exportedAt: new Date().toISOString(), data: state }, null, 1);
}

// Liest eigene Sicherungen und das Format der früheren ChatGPT-App
export function parseImport(text) {
  const raw = JSON.parse(text);
  if (raw?.app === 'KlassenKompass' && Number(raw.data?.schema ?? raw.schema) > SCHEMA) throw new Error('Diese Sicherung stammt von einer neueren App-Fassung. Bitte zuerst die App neu laden („Neue Version“).');
  if (raw?.app === 'KlassenKompass' && raw.data) return normalize({ quiz: { classes: [], sets: [] }, ...raw.data });
  const legacyClasses = raw?.classes ?? raw?.technik;
  const legacyGroups = raw?.groups ?? raw?.sport;
  if (Array.isArray(legacyClasses) || Array.isArray(legacyGroups) || raw?.screen) {
    const classes = (Array.isArray(legacyClasses) ? legacyClasses : []).map(r => r?.data ?? r);
    const groups = (Array.isArray(legacyGroups) ? legacyGroups : []).map(r => r?.data ?? r);
    const screen = raw?.screen?.data ?? raw?.screen;
    const result = normalize({ technik: { classes }, sport: { groups }, quiz: { classes: [], sets: [] }, screen, welcomed: true });
    if (!screen) result.screen.widgets = [];
    return result;
  }
  throw new Error('Diese Datei enthält keine KlassenKompass-Daten.');
}

// Zusammenführen: gleiche IDs werden ersetzt, neue ergänzt
export function mergeInto(current, incoming, { replaceScreen }) {
  const merge = (a, b) => { const map = new Map(a.map(x => [x.id, x])); b.forEach(x => map.set(x.id, x)); return [...map.values()]; };
  const next = structuredClone(current);
  next.technik.classes = merge(next.technik.classes, incoming.technik.classes);
  next.technik.rooms = merge(next.technik.rooms || [], incoming.technik.rooms || []);
  next.sport.groups = merge(next.sport.groups, incoming.sport.groups);
  if (incoming.technik.classes.length) next.technik.activeId = incoming.technik.classes[0].id;
  if (incoming.sport.groups.length) next.sport.activeId = incoming.sport.groups[0].id;
  next.active = incoming.technik.classes[0]?.id ?? incoming.sport.groups[0]?.id ?? next.active;
  next.sport.halls = merge(next.sport.halls, incoming.sport.halls.filter(h => !h.demo));
  next.sport.hallLib = merge(next.sport.hallLib, incoming.sport.hallLib);
  next.sport.gyms = merge(next.sport.gyms || [], incoming.sport.gyms || []);
  next.sport.hallTopics = normTopics([...(next.sport.hallTopics || []), ...(incoming.sport.hallTopics || [])], next.sport.halls);
  const iq = incoming.quiz, nq = next.quiz;
  nq.classes = merge(nq.classes, iq.classes); nq.sets = merge(nq.sets, iq.sets); nq.sessions = merge(nq.sessions, iq.sessions); nq.boards = merge(nq.boards || [], iq.boards || []); nq.jresults = merge(nq.jresults || [], iq.jresults || []);
  if (!nq.classes.some(c => c.id === nq.activeClassId)) nq.activeClassId = nq.classes[0]?.id ?? null;
  if (!nq.sets.some(t => t.id === nq.activeSetId)) nq.activeSetId = nq.sets[0]?.id ?? null;
  if (replaceScreen) next.screen = incoming.screen;
  next.welcomed = true;
  return next;
}
