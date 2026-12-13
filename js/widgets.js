// Weitere Objekte für den Unterrichtsbildschirm (seit 2.5.0): Zufallsauswahl (seit 2.28.0 Person, Gruppe oder Zahl), Arbeitsform mit Lautstärke-Ampel (seit 2.25.0
// auch als eigenes Objekt „Lautstärke-Ampel“, Mikrofon wahlweise auf dem Handy),
// Check-in (seit 2.40.0), Auftragskarte, Stundenablauf, Ruhezeichen, Dienste, Hilfe-Warteliste, Anzeigetafel, Stationen und Tafel.
// js/screen.js bindet sie ein: Rahmen, Ziehen, Größe und Speichern liegen dort, Inhalt und Bedienung hier.
import { clockNow } from './clock.js';
import * as store from './store.js';
import { uid, shuffle } from './engine.js';
import { esc, icon, dialog, toast, palStyle } from './ui.js';
import * as groups from './groups.js';
import * as hall from './hall.js';
import { ANIMALS, animalSvg } from './animals.js';
import { play, TONES, DEFAULT_INTERVAL_TONES } from './sound.js';
import * as account from './account.js';
import { scene as modeScene, glyph as modeGlyph } from './modeart.js';
import * as micsync from './micsync.js';
import * as calmart from './calmart.js';
import * as toolart from './toolart.js';
import * as checkin from './checkin.js';
import * as images from './images.js';

export const ADD = [
  { kind: 'pick', label: 'Zufallsauswahl', ic: 'dice' },
  { kind: 'wheel', label: 'Glücksrad', ic: 'wheel' },
  { kind: 'mode', label: 'Arbeitsform', ic: 'mic' },
  { kind: 'noise', label: 'Lautstärke-Ampel', ic: 'light' },
  { kind: 'calm', label: 'Ruhe-Welt', ic: 'fish' },
  { kind: 'checkin', label: 'Check-in', ic: 'chat' },
  { kind: 'task', label: 'Auftragskarte', ic: 'clipboard' },
  { kind: 'agenda', label: 'Stundenablauf', ic: 'list' },
  { kind: 'signal', label: 'Ruhezeichen', ic: 'bell' },
  { kind: 'duty', label: 'Dienste', ic: 'broom' },
  { kind: 'queue', label: 'Hilfe-Warteliste', ic: 'hand' },
  { kind: 'score', label: 'Anzeigetafel', ic: 'score' },
  { kind: 'stations', label: 'Stationen', ic: 'route' },
  { kind: 'board', label: 'Tafel', ic: 'edit' },
];
export const TYPES = ADD.map(a => a.kind);
export const CHECKIN_MODES = checkin.MODES;
export const checkinNext = w => { const r = checkin.next(w); if (r.reset) w.used = []; return r.pick; };
export const MIN = { checkin: [320, 300], calm: [260, 200], pick: [260, 260], wheel: [240, 280], mode: [240, 240], noise: [200, 240], task: [300, 220], agenda: [280, 240], signal: [180, 180], duty: [260, 220], queue: [240, 260], score: [380, 240], stations: [320, 330], board: [300, 240] };

const arr = v => (Array.isArray(v) ? v : []);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// Eigene Bereiche (seit 2.50.0, screen.js mountArea): Objekt außerhalb des Bildschirm-Stands
let areaPatch = null;
export const setAreaPatch = fn => { areaPatch = fn; };
const patch = (id, fn, opts) => { if (areaPatch?.(id, fn)) return; store.update(s => { const w = s.screen.widgets.find(x => x.id === id); if (w) fn(w); }, opts); };
const lastPts = new Map();
const wheelTick = new Map();   // zuletzt unter dem Zeiger stehendes Feld je Glücksrad (für das Klicken)   // zuletzt gezeigter Punktestand je Anzeigetafel und Seite (für die kurze Animation)
const lines = (v, max = 12, len = 80) => String(v ?? '').split(/\n/).map(l => l.trim().slice(0, len)).filter(Boolean).slice(0, max);
// Material der Auftragskarte: eine Kachel je Zeile; Aufzählungen in einer Zeile („Raspel, Feile; Winkel“) werden
// an Komma, Semikolon und „·“ geteilt – außer innerhalb von Klammern
const matItems = v => lines(v, 12, 160).flatMap(l => l.split(/[,;·](?![^(]*\))/).map(x => x.trim()).filter(Boolean)).slice(0, 12);
// Auftragskarte füllen (seit 2.39.0): größte Schrift, bei der alles hineinpasst (Halbierungssuche, 10–72 px)
// Dienste im Folien-Design (seit 2.57.2, Lehrkraft 11.12.2026: „nicht scrollbar, so sehen es nicht alle“):
// Schrift so groß wie möglich, aber alle Dienste und Namen ohne Scrollen sichtbar
function fitDuty(el) {
  const body = el.querySelector('.w-body'), t = body?.querySelector('.dt'); if (!t || !body.clientHeight) return;
  const key = body.clientWidth + 'x' + body.clientHeight + ':' + t.textContent.length;
  if (t.dataset.fit === key) return;
  const k = parseFloat(getComputedStyle(el).getPropertyValue('--sl-k')) || 1, over = () => body.scrollHeight > body.clientHeight + 1 || t.scrollWidth > t.clientWidth + 1;
  let lo = 12, hi = 30 * k;
  t.style.fontSize = hi + 'px';
  if (over()) { while (hi - lo > 0.5) { const mid = (lo + hi) / 2; t.style.fontSize = mid + 'px'; if (over()) hi = mid; else lo = mid; } t.style.fontSize = lo + 'px'; }
  t.dataset.fit = key;
}
function fitTask(box) {
  const key = box.clientWidth + 'x' + box.clientHeight + ':' + box.textContent.length + ':' + box.childElementCount;
  if (box.closest('.stack') && !document.body.classList.contains('presenting')) { box.style.fontSize = ''; box.dataset.fit = ''; return; }   // Handy: Höhe richtet sich nach dem Inhalt
  if (!box.clientHeight || box.dataset.fit === key) return;
  box.querySelectorAll(':scope > .tk-main, :scope > .tk-side').forEach(c => { c.style.fontSize = ''; });
  const sl = !!box.closest('.sl-look');   // seit 2.54.0 im Folien-Design: Schrift zwischen 20 und 36 px wie auf den Folien; Material hat eine feste Größe
  const cols = sl ? [...box.querySelectorAll(':scope > .tk-main')] : [...box.children];
  const over = () => (!sl && (box.scrollHeight > box.clientHeight + 1 || box.scrollWidth > box.clientWidth + 1)) || cols.some(c => c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1);
  const L = sl ? 36 * (parseFloat(getComputedStyle(box).getPropertyValue('--sl-k')) || 1) : 72;
  let lo = sl ? L * .56 : 10, hi = L;
  while (hi - lo > 0.5) { const mid = (lo + hi) / 2; box.style.fontSize = mid + 'px'; if (over()) hi = mid; else lo = mid; }
  box.style.fontSize = lo + 'px';
  // seit 2.57.5: Passt die Materialspalte nicht (Material, Hilfe), werden die Materialkarten kleiner, notfalls auch die Hilfe
  if (sl) {
    const side = box.querySelector(':scope > .tk-side'), mat = side?.querySelector('.tk-mat');
    if (side) {
      const parts = [mat, ...side.querySelectorAll('.tk-help, .tk-side h4')].filter(Boolean);
      parts.forEach(e => { e.style.zoom = ''; });
      const o = () => side.scrollHeight > side.clientHeight + 1;
      for (let z = 0.95; o() && z >= 0.55; z -= 0.05) (z > 0.75 && mat ? [mat] : parts).forEach(e => { e.style.zoom = z.toFixed(2); });
    }
    return;
  }
  // Danach darf jede Spalte für sich noch wachsen (bis 1,6-fach), damit die kürzere Spalte nicht halb leer bleibt
  for (const col of box.querySelectorAll(':scope > .tk-main, :scope > .tk-side')) {
    const o = () => col.scrollHeight > col.clientHeight + 1 || col.scrollWidth > col.clientWidth + 1 || box.scrollHeight > box.clientHeight + 1;
    let a = 1, b = 1.6; col.style.fontSize = '';
    while (b - a > 0.02) { const m = (a + b) / 2; col.style.fontSize = m + 'em'; if (o()) b = m; else a = m; }
    col.style.fontSize = a + 'em';
  }
  box.dataset.fit = key;
}

export function create(kind) {
  const g = groups.active();
  const src = g ? { src: g.id, count: 16 } : { src: 'animals', count: 16 };
  switch (kind) {
    case 'pick': return { type: 'pick', what: 'person', ...src, lo: 1, hi: 30, n: 1, noRepeat: true, anim: true, sound: true, drawn: [], current: [], roll: null, width: 360, height: 340 };
    case 'wheel': return { type: 'wheel', preset: 'bewegung', items: WHEEL_PRESETS.bewegung.items.join('\n'), remove: false, sound: true, used: [], spin: null, rot: 0, label: 'Glücksrad – ' + WHEEL_PRESETS.bewegung.name, width: 440, height: 520 };
    case 'mode': return { type: 'mode', mode: 'stille', mic: false, adj: 0, alarm: false, src: 'here', ...ALARM_DEFAULTS, width: 320, height: 330 };
    case 'noise': return { type: 'noise', limit: 60, warn: 10, alarm: true, src: 'here', ...ALARM_DEFAULTS, width: 300, height: 470 };
    case 'calm': return { type: 'calm', scene: 'ocean', src: 'here', limit: 55, every: 8, max: 14, flee: 'all', delay: 1, alarm: true, tone: 'quiet', volume: 80, width: 560, height: 340 };
    case 'checkin': { const w = { type: 'checkin', mode: 'wechsel', fach: 'alle', own: '', noRepeat: true, cur: '', prev: '', used: [], width: 820, height: 520 }; const n = checkin.next(w).pick; if (n) { w.cur = n.id; w.used = [n.id]; } return w; }
    case 'task': return { type: 'task', must: '', extra: '', material: '', help: '', width: 620, height: 380 };
    case 'agenda': return { type: 'agenda', start: '', items: [{ min: 10, text: 'Einstieg' }, { min: 25, text: 'Arbeitsphase' }, { min: 10, text: 'Aufräumen und Abschluss' }], tone: 'none', width: 380, height: 330 };
    case 'signal': return { type: 'signal', tone: 'bowl', volume: 90, width: 240, height: 250 };
    case 'duty': return { type: 'duty', ...src, duties: [{ name: 'Saugdienst', n: 3 }, { name: 'Werkzeugdienst', n: 3 }, { name: 'Maschinendienst', n: 2 }, { name: 'Lagerraumdienst', n: 3 }], offset: 0, width: 400, height: 300 };   // die vier Dienste im Technikraum (seit 2.50.0)
    case 'queue': return { type: 'queue', ...src, items: [], width: 300, height: 360 };
    case 'score': return { type: 'score', a: { name: 'Team A', pts: 0 }, b: { name: 'Team B', pts: 0 }, timed: true, durationMs: 600000, remainingMs: 600000, endsAt: null, sound: true, tone: 'whistle', volume: 90, repeats: 2, warn: 0, width: 560, height: 320 };
    case 'board': return { type: 'board', bg: 'white', color: '#25272e', size: 4, tool: 'pen', strokes: [], width: 700, height: 440 };
    case 'stations': return { type: 'stations', trainMs: 180000, pauseMs: 30000, sets: 4, rounds: 1, roundPauseMs: 0, groupsN: 4, names: '', planId: null, volume: 70, tones: { ...DEFAULT_INTERVAL_TONES }, elapsedMs: 0, startedAt: null, width: 420, height: 440 };
  }
  return null;
}

// ---------- Glücksrad (seit 2.19.0) ----------
// Vorlagen nach rad.internetquatsch.de („Glücksräder ohne Schnickschnack“); die Texte lassen sich frei ändern.
export const WHEEL_PRESETS = {
  bewegung: { name: 'Bewegung', items: ['Kniebeugen', 'Hampelmann', 'Hand zu Fuß', 'Strecken', 'Hüpfen', 'Rennen', 'Klatschen', 'Liegestützen'] },
  retro: { name: 'Retrospektive', items: ['Wichtigstes Learning', 'Offene Frage', 'Guter Vorsatz', 'Idee zum besser Machen', 'Was ich sonst noch sagen will', 'Am meisten … hat mich erstaunt', 'Danke an …', 'Das war toll'] },
  mecker: { name: 'Meckerrunde', items: ['Das fehlt …', 'Das stört …', 'Das ist ein falscher Ansatz …', 'Das ist dumm …', 'Das geht zu schnell …', 'Das ist … ungerecht', 'Das geht zu langsam …', 'Das ist zu schwierig …'] },
  honig: { name: 'Honigdusche', items: ['Ich mochte … weil …', 'Ich habe mich über … gefreut', 'Danke an … weil …', 'Über … konnte ich lachen', '… hat mir geholfen', 'Am schönsten fand ich …', 'Überrascht hat mich … weil …', 'Beeindruckt hat mich …'] },
  zahlen: { name: 'Zahlen 1–8', items: ['1', '2', '3', '4', '5', '6', '7', '8'] },
  gruppe: { name: 'Lerngruppe', items: [] },
  eigene: { name: 'Eigene Felder', items: ['Feld 1', 'Feld 2', 'Feld 3', 'Feld 4'] },
};
const WHEEL_COLORS = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#38d9a9', '#4dabf7', '#748ffc', '#da77f2', '#f783ac', '#a9e34b'];
const SPIN_MS = 5200;
// Gemeinsamer Start (seit 2.33.0): Ist ein anderes Gerät verbunden, beginnt eine Animation 0,2 s in der Zukunft
// (nach der gemeinsamen Uhr). Die Nachricht ist bis dahin überall angekommen – alle Geräte laufen im selben Moment los.
const LEAD = 200, CALM_LEAD = 400;
const startAt = now => now + (account.rtReady() ? LEAD : 0);
// Felder des Rads: Lerngruppe (ohne „fehlt heute“) oder die eingetragenen Zeilen
function wheelAll(w) {
  if (w.preset === 'gruppe') { const g = groups.byId(w.src) || groups.active(); if (!g) return []; const off = groups.absent(g.id); return g.students.filter(p => !off.has(p.id)).map(p => p.name).slice(0, 40); }
  return lines(w.items, 40, 60);
}
const wheelPool = w => { const all = wheelAll(w), used = new Set(arr(w.used)); const rest = w.remove ? all.filter(t => !used.has(t)) : all; return rest.length ? rest : all; };
// gezeigte Felder: während und nach einer Drehung die Felder dieser Drehung (das gezogene bleibt bis zur nächsten stehen)
// Ziehen bzw. Drehen von einem anderen Gerät (seit 2.30.0, Handy als Fernbedienung): Kommt es hier erst ein paar Sekunden
// später an, läuft die Animation ab jetzt – statt dass sofort das Ergebnis dasteht. Gilt nur für dieses Gerät.
const seenStart = new Map();
function eff(id, r) {
  if (!r || !Number.isFinite(Number(r.start))) return r;
  const k = id + ':' + r.start;
  if (!seenStart.has(k)) { const age = clockNow() - r.start; seenStart.set(k, age > 700 && age < 12000 ? clockNow() : r.start); if (seenStart.size > 200) seenStart.delete(seenStart.keys().next().value); }
  const st = seenStart.get(k); return st === r.start ? r : { ...r, start: st };
}
const spinOf = w => eff(w.id + 's', w.spin), rollOf = w => eff(w.id + 'r', w.roll);
const wheelShown = w => (w.spin && arr(w.spin.items).length ? w.spin.items : wheelPool(w));
const easeOut = t => 1 - Math.pow(1 - t, 4);
function wheelAngle(w, now) {
  const sp = spinOf(w); if (!sp) return Number(w.rot) || 0;
  const t = clamp((now - sp.start) / sp.dur, 0, 1);
  return sp.from + (sp.to - sp.from) * easeOut(t);
}
const wheelDone = (w, now) => { const sp = spinOf(w); return !sp || now >= sp.start + sp.dur; };
// Text in einem Feld: bei langen Texten zwei Zeilen; Schriftgröße nach Länge und Feldbreite
function segText(t, n) {
  const words = t.split(' ');
  let rows = [t];
  if (t.length > 13 && words.length > 1) {
    let best = null;
    for (let i = 1; i < words.length; i++) { const a = words.slice(0, i).join(' '), b = words.slice(i).join(' '), m = Math.max(a.length, b.length); if (!best || m < best[0]) best = [m, a, b]; }
    rows = [best[1], best[2]];
  }
  const longest = Math.max(...rows.map(r => r.length));
  const arc = (2 * Math.PI * 58) / n;           // Feldbreite in der Mitte des Textes
  const fs = Math.max(4.2, Math.min(13, 62 / Math.max(3, longest) * 1.75, arc / (rows.length * 1.25)));
  return { rows, fs };
}
function wheelSvg(w, items, won) {
  const n = items.length, R = 92, step = 360 / n;
  const pt = (a, r) => { const rad = (a - 90) * Math.PI / 180; return [(r * Math.cos(rad)).toFixed(2), (r * Math.sin(rad)).toFixed(2)]; };
  const color = i => WHEEL_COLORS[(n % WHEEL_COLORS.length === 1 && i === n - 1) ? 1 : i % WHEEL_COLORS.length];
  const segs = items.map((t, i) => {
    const a0 = i * step, a1 = (i + 1) * step, [x0, y0] = pt(a0, R), [x1, y1] = pt(a1, R), mid = a0 + step / 2;
    const path = n === 1 ? `<circle r="${R}" fill="${color(0)}"/>` : `<path d="M0 0L${x0} ${y0}A${R} ${R} 0 ${step > 180 ? 1 : 0} 1 ${x1} ${y1}Z" fill="${color(i)}"/>`;
    const { rows, fs } = segText(t, n), lh = fs * 1.12, y = -((rows.length - 1) * lh) / 2;
    // Text liegt entlang des Radius, von innen nach außen lesbar
    const txt = `<text transform="rotate(${(mid - 90).toFixed(2)}) translate(57 0)" font-size="${fs.toFixed(2)}" text-anchor="middle" dominant-baseline="central">${rows.map((r, k) => `<tspan x="0" y="${(y + k * lh).toFixed(2)}">${esc(r)}</tspan>`).join('')}</text>`;
    return `<g class="wh-seg ${won === i ? 'won' : ''}" data-i="${i}">${path}${txt}</g>`;
  }).join('');
  const bulbs = Array.from({ length: 24 }, (_, i) => { const [x, y] = pt(i * 15, 97.2); return `<circle class="wh-bulb ${i % 2 ? 'b' : 'a'}" cx="${x}" cy="${y}" r="1.9"/>`; }).join('');
  return `<svg class="wh-svg" viewBox="-104 -112 208 216" role="img" aria-label="Glücksrad – zum Drehen anklicken" data-act="x-wheel-spin">
    <defs><radialGradient id="wh-shade"><stop offset="0.55" stop-color="#fff" stop-opacity="0.18"/><stop offset="0.8" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.2"/></radialGradient><linearGradient id="wh-sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ea5a2c"/><stop offset=".5" stop-color="#f68a34"/><stop offset="1" stop-color="#fcc048"/></linearGradient></defs>
    <circle r="102" class="wh-rim"/>${bulbs}
    <g class="wh-rot" data-live="wheel" transform="rotate(${wheelAngle(w, clockNow()).toFixed(2)})"><circle r="${R}" fill="#fff"/>${segs}
      ${n > 1 ? items.map((_, i) => { const [x, y] = pt(i * step, R); return `<line x1="0" y1="0" x2="${x}" y2="${y}" class="wh-sep"/>`; }).join('') : ''}
      <circle r="${R}" class="wh-shine"/></g>
    <circle r="92.5" class="wh-edge"/>
    <g class="wh-hub"><circle r="20" class="wh-hub-ring"/><circle r="17.2" class="wh-hub-face"/>
      <g transform="scale(.62) translate(-32 -32)"><circle cx="32" cy="32" r="23" fill="none" stroke="#fff" stroke-width="5"/><path d="M32 13 40.5 32 32 51 23.5 32z" fill="#fff"/><path d="M32 13 40.5 32h-17z" fill="#8e1a1a"/><circle cx="32" cy="32" r="3.2" fill="#fff"/></g></g>
    <path class="wh-pointer" d="M0 -84 L-9.5 -107 Q0 -113 9.5 -107 Z"/><circle class="wh-pin" cx="0" cy="-104" r="3"/>
  </svg>`;
}

// ---------- Wer macht mit? Lerngruppe (ohne „fehlt heute“), Tiere des Kartenquiz oder Nummern ----------
function people(w) {
  const n = clamp(Math.round(Number(w.count)) || 16, 1, 40);
  if (w.src === 'animals') return Array.from({ length: n }, (_, i) => ({ id: 'a' + (i + 1), name: ANIMALS[i], card: i + 1 }));
  if (w.src === 'numbers') return Array.from({ length: n }, (_, i) => ({ id: 'n' + (i + 1), name: String(i + 1) }));
  const g = groups.byId(w.src); if (!g) return [];
  const off = groups.absent(g.id);
  return g.students.filter(p => !off.has(p.id)).map(p => ({ id: p.id, name: p.name }));
}
const srcMissing = w => !['animals', 'numbers'].includes(w.src) && !groups.byId(w.src);
const personHtml = p => `${p.card ? animalSvg(p.card, { size: '1em', title: false }) + ' ' : ''}${esc(p.name)}`;
// ---------- Zufallsauswahl (seit 2.28.0): Person, Gruppe oder Zahl ----------
// Person: Kind einer Lerngruppe (ohne „fehlt heute“) oder Tier des Kartenquiz. Gruppe: Gruppen bzw. Teams der Einteilung
// im Bereich Gruppen (Gruppe 1 = Team 1); gibt es noch keine Einteilung, nur die Nummern. Zahl: von … bis (höchstens 1000 Zahlen).
// Beim Ziehen wird kurz gemischt (roll: Start, Dauer, Zufallswert – auf allen Geräten gleich), dann erscheint das Ergebnis.
const PICK_WHAT = { person: ['Person', 'user'], group: ['Gruppe', 'users'], roles: ['Rollen', 'star'], number: ['Zahl', 'dice'] };
// Rollen (seit 2.30.0): jede Gruppe bekommt per Los ihre Rollen; die Liste ist frei einstellbar (2–8 Rollen)
export const ROLES_DEFAULT = ['Zeitwächter', 'Schreiber', 'Sprecher', 'Materialchef'];
const roleList = w => { const l = lines(Array.isArray(w.roleList) ? w.roleList.join('\n') : w.roleList, 8, 24); return l.length >= 2 ? l : ROLES_DEFAULT; };
const pickWhat = w => (PICK_WHAT[w.what] ? w.what : w.src === 'numbers' ? 'number' : 'person');
const pickGroup = w => groups.byId(w.src) || groups.active();
function numRange(w) {
  const def = w.src === 'numbers' && w.what === undefined ? clamp(Math.round(Number(w.count)) || 16, 1, 40) : 30;
  let lo = w.lo === undefined || w.lo === null || w.lo === '' ? NaN : Math.round(Number(w.lo)), hi = w.hi === undefined || w.hi === null || w.hi === '' ? NaN : Math.round(Number(w.hi));
  if (!Number.isFinite(lo)) lo = 1; if (!Number.isFinite(hi)) hi = def;
  lo = clamp(lo, -99999, 99999); hi = clamp(hi, -99999, 99999); if (hi < lo) [lo, hi] = [hi, lo];
  return [lo, Math.min(hi, lo + 999)];
}
const teamWord = g => (groups.isSport(g) ? 'Team' : 'Gruppe');
function pickItems(w) {
  const what = pickWhat(w);
  if (what === 'number') { const [lo, hi] = numRange(w); return Array.from({ length: hi - lo + 1 }, (_, i) => ({ id: 'n' + (lo + i), name: String(lo + i) })); }
  if (what === 'group' || what === 'roles') {
    const g = pickGroup(w); if (!g) return [];
    const k = groups.sportView(g), off = groups.absent(g.id), names = new Map(g.students.map(p => [p.id, p.name])), word = teamWord(g);
    if (k.teams.length >= 2) return k.teams.map((t, i) => ({ id: 'g' + t.id, color: i, name: (word === 'Gruppe' ? String(t.name || '').replace(/^Team (\d+)$/, 'Gruppe $1') : t.name) || `${word} ${i + 1}`,
      memberIds: t.members.filter(id => !off.has(id) && names.has(id)),
      members: t.members.filter(id => !off.has(id)).map(id => names.get(id)).filter(Boolean) })).filter(t => t.members.length);
    return Array.from({ length: clamp(Number(k.teamCount) || 4, 2, 20) }, (_, i) => ({ id: 'g' + (i + 1), color: i, name: `${word} ${i + 1}`, members: [], memberIds: [] }));
  }
  return w.src === 'numbers' ? people({ ...w, src: 'animals' }) : people(w);
}
const pickMissing = w => { const what = pickWhat(w); return what === 'group' || what === 'roles' ? !pickGroup(w) : what === 'person' && w.src !== 'numbers' && srcMissing(w); };
const pickRolling = (w, now) => { const r = rollOf(w); return !!(r && now < r.start + r.dur); };
// Faire Auswahl über mehrere Stunden (seit 2.30.0, `fair`, Standard an): Das Objekt zählt je Liste, wie oft wer gezogen
// wurde (`hist`). Wer seltener dran war, hat eine deutlich höhere Chance (Gewicht 1 : 4 : 9 … je Ziehung weniger) – Zufall
// bleibt es trotzdem. „Zuletzt gezogen“ (`recent`) zeigt die letzten Ziehungen; × legt jemanden zurück (Zählung und Topf).
const histKey = w => pickWhat(w) + ':' + (pickWhat(w) === 'number' ? numRange(w).join('-') : w.src);
const histOf = w => (w.hist && typeof w.hist === 'object' && w.hist[histKey(w)]) || {};
function fairPick(w, pool, n) {
  if (w.fair === false) return shuffle(pool).slice(0, n);
  const h = histOf(w), min = Math.min(...pool.map(p => h[p.id] || 0)), got = [], rest = [...pool];
  while (got.length < n && rest.length) {
    const wts = rest.map(p => { const d = 3 - Math.min(3, (h[p.id] || 0) - min); return (d + 1) * (d + 1); });
    let r = Math.random() * wts.reduce((a, b) => a + b, 0), i = 0;
    while (r >= wts[i] && i < wts.length - 1) r -= wts[i++];
    got.push(rest.splice(i, 1)[0]);
  }
  return got;
}
function remember(x, ids) {
  const key = histKey(x); x.hist = x.hist && typeof x.hist === 'object' ? x.hist : {};
  const h = { ...(x.hist[key] || {}) }; ids.forEach(id => { h[id] = (h[id] || 0) + 1; });
  x.hist[key] = h; const keys = Object.keys(x.hist); if (keys.length > 6) delete x.hist[keys[0]];
  x.recent = [...ids.map(id => ({ id, k: key })), ...arr(x.recent)].slice(0, 12);
}
// Rollen verteilen: in jeder Gruppe reihum mischen; niemand bekommt dieselbe Rolle wie beim letzten Mal, wenn es anders geht
function dealRoles(w, groupsList) {
  const roles = roleList(w), last = w.lastRole && typeof w.lastRole === 'object' ? w.lastRole : {};
  return groupsList.map(t => {
    const kids = t.memberIds || [];
    let best = null;
    for (let tries = 0; tries < 30; tries++) {
      const order = shuffle(kids), clash = roles.reduce((n, r, i) => n + (order[i] && last[order[i]] === r ? 1 : 0), 0);
      if (!best || clash < best[0]) best = [clash, order]; if (!clash) break;
    }
    const order = best ? best[1] : [];
    return { g: t.id, a: roles.map((_, i) => order[i] || null), rest: order.slice(roles.length) };
  });
}
function rolesOut(w, items, assign, rolling = false, k = 0) {
  const roles = roleList(w), byG = new Map(arr(assign).map(a => [a.g, a])), names = new Map(), g = pickGroup(w);
  if (g) g.students.forEach(p => names.set(p.id, p.name));
  if (!assign && !rolling) return '<span class="pk-wait">?</span>';
  return `<div class="pk-rolegrid" style="--n:${items.length}">${items.map((t, gi) => {
    const a = byG.get(t.id), kids = t.memberIds || [];
    const who = i => rolling ? (kids.length ? names.get(kids[((Number(w.roll?.seed) || 0) + k * 31 + i * 7 + gi * 3) % kids.length]) : '') : names.get(a?.a?.[i]);
    return `<div class="pk-rg ${rolling ? 'roll' : ''}" style="${palStyle(t.color)}"><b><span class="gdot"></span>${esc(t.name)}</b><ul>${roles.map((r, i) => `<li><span>${esc(r)}</span><em>${esc(who(i) || '–')}</em></li>`).join('')}</ul>${!rolling && a?.rest?.length ? `<small>${a.rest.map(id => esc(names.get(id) || '')).filter(Boolean).join(' · ')}</small>` : ''}</div>`;
  }).join('')}</div>`;
}
// Rollenkarten so groß wie möglich, aber alle sichtbar (Schrift schrittweise kleiner, bis nichts mehr übersteht)
function fitRoles(o) {
  const g = o.querySelector('.pk-rolegrid'); if (!g) return;
  const key = o.clientWidth + 'x' + o.clientHeight + ':' + g.childElementCount + ':' + g.textContent.length;
  if (g.dataset.fit === key) return;
  let fs = 28; g.style.fontSize = fs + 'px';
  while (fs > 9 && (g.scrollHeight > o.clientHeight + 1 || g.scrollWidth > o.clientWidth + 1)) { fs -= 1; g.style.fontSize = fs + 'px'; }
  g.dataset.fit = key;
}
function recentHtml(w, items) {
  if (pickWhat(w) === 'roles') return '';
  const key = histKey(w), by = new Map(items.map(p => [p.id, p])), list = arr(w.recent).filter(r => r.k === key && by.has(r.id)).slice(0, 8);
  if (!list.length) return '';
  return `<div class="pk-recent no-present"><span>Zuletzt:</span>${list.map((r, i) => `<button class="pk-chip" data-act="x-pick-back" data-i="${arr(w.recent).indexOf(r)}" title="${esc(by.get(r.id).name)} zurücklegen (wieder in den Topf)">${esc(by.get(r.id).name)}<i aria-hidden="true">×</i></button>`).join('')}</div>`;
}
// Ergebnis: Namen groß, Gruppe als farbige Karte mit den Kindern darunter, Zahl als Kugel
function pickOut(w, cur) {
  if (!cur.length) return '<span class="pk-wait">?</span>';
  const what = pickWhat(w);
  if (what === 'group') return cur.map(t => `<div class="pk-grp" style="${palStyle(t.color)}"><b><span class="gdot"></span>${esc(t.name)}</b>${t.members.length ? `<small>${t.members.map(esc).join(' · ')}</small>` : ''}</div>`).join('');
  if (what === 'number') return cur.map(t => `<span class="pk-ball ${t.name.length > 3 ? 'long' : ''}">${esc(t.name)}</span>`).join('');
  return cur.map(p => `<span class="pk-person">${personHtml(p)}</span>`).join('');
}
// Mischen: anfangs schnell, dann immer langsamer (etwa 26 Wechsel); jeder Schritt zeigt ein anderes Feld
const ROLL_STEPS = 26;
const rollStep = (w, now) => Math.min(ROLL_STEPS, Math.floor(ROLL_STEPS * (1 - Math.pow(1 - clamp((now - rollOf(w).start) / rollOf(w).dur, 0, 1), 2.4))));
function pickRollHtml(w, items, k) {
  if (!items.length) return '';
  let i = ((Number(w.roll?.seed) || 0) + k * 7919) % items.length;
  if (items.length > 1 && k > 0 && ((Number(w.roll?.seed) || 0) + (k - 1) * 7919) % items.length === i) i = (i + 1) % items.length;
  const t = items[i], what = pickWhat(w);
  if (what === 'roles') return rolesOut(w, items, null, true, k);
  if (what === 'group') return `<div class="pk-grp roll" style="${palStyle(t.color)}"><b><span class="gdot"></span>${esc(t.name)}</b></div>`;
  if (what === 'number') return `<span class="pk-ball roll ${t.name.length > 3 ? 'long' : ''}">${esc(t.name)}</span>`;
  return `<span class="pk-person roll">${personHtml(t)}</span>`;
}
function pickBurst(box) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cols = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#da77f2', '#f783ac'];
  const b = document.createElement('div'); b.className = 'pk-burst'; b.setAttribute('aria-hidden', 'true');
  b.innerHTML = Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2 + Math.random() * 0.3, d = 70 + Math.random() * 70;
    return `<i style="--dx:${(Math.cos(a) * d).toFixed(0)}px;--dy:${(Math.sin(a) * d * 0.8 - 20).toFixed(0)}px;--r:${Math.round(Math.random() * 540 - 270)}deg;background:${cols[i % cols.length]};${i % 3 ? '' : 'border-radius:50%;'}"></i>`; }).join('');
  box.appendChild(b); setTimeout(() => b.remove(), 1400);
}
function srcField(w) {
  const list = groups.list();
  return `<div class="two"><label class="field">Wer macht mit?<select name="src" class="select">${list.map(g => `<option value="${esc(g.id)}" ${w.src === g.id ? 'selected' : ''}>${esc(g.name)} (${g.students.length})</option>`).join('')}
    <option value="animals" ${w.src === 'animals' ? 'selected' : ''}>Tiere des Kartenquiz</option><option value="numbers" ${w.src === 'numbers' ? 'selected' : ''}>Nummern</option></select></label>
    <label class="field">Anzahl <small class="muted">(nur Tiere/Nummern)</small><input class="input" type="number" name="count" min="1" max="40" value="${clamp(Number(w.count) || 16, 1, 40)}"></label></div>
    <p class="muted small-text">Bei einer Lerngruppe zählen nur Kinder, die im Bereich Gruppen nicht als „fehlt heute“ markiert sind. Mit Tieren oder Nummern steht kein Name am Beamer.</p>`;
}
function readSrc(fd, x) {
  const src = String(fd.get('src') || 'animals');
  if (src !== x.src) { x.drawn = []; x.current = []; x.offset = 0; }
  x.src = src; x.count = clamp(Math.round(Number(fd.get('count'))) || 16, 1, 40);
}

// ---------- Arbeitsform ----------
// Bilder der Arbeitsformen: Szenen und Symbole in js/modeart.js (seit 2.26.0)
const MODES = {
  stille: { name: 'Stille', sub: 'Ich arbeite allein und leise.', limit: 38, color: '#3d6c8a' },
  fluestern: { name: 'Flüstern', sub: 'Nur mein Nachbar hört mich.', limit: 50, color: '#4e713a' },
  partner: { name: 'Partnerarbeit', sub: 'Wir arbeiten zu zweit.', limit: 60, color: '#b8862b' },
  gruppe: { name: 'Gruppenarbeit', sub: 'Wir arbeiten im Team.', limit: 68, color: '#b25125' },
  plenum: { name: 'Alle hören zu', sub: 'Eine Person spricht, alle schauen nach vorn.', limit: 55, color: '#6a4c9c' },
};
const modeOf = w => (MODES[w.mode] ? w.mode : 'stille');
const CI_CHIPS = [['wechsel', 'Abwechselnd'], ['gross', 'Große Gruppe'], ['skala', 'Stimmung'], ['eo', 'Entweder–oder'], ['frage', 'Frage'], ['alle', 'Alle']];
// Grenze je Arbeitsform: seit 2.25.0 frei einstellbar (w.limits); ältere Objekte verschieben die Vorgabe mit w.adj
const limitFor = (w, k) => clamp(Number(w.limits?.[k]) || MODES[k].limit + (Number(w.adj) || 0), 10, 95);
const limitOf = w => (w.type === 'noise' ? clamp(Number(w.limit) || 60, 10, 95) : limitFor(w, modeOf(w)));
const warnOf = w => clamp(Number(w.warn) || 10, 3, 30);

// Mikrofon der Lautstärke-Ampel: läuft nur in diesem Tab, es wird nichts aufgenommen oder gesendet
const mic = { state: 'off', level: 0, stream: null, ctx: null, analyser: null, buf: null, readAt: 0 };
async function micStart() {
  if (mic.state === 'on' || mic.state === 'starting') return;
  if (!navigator.mediaDevices?.getUserMedia) { mic.state = 'error'; return toast('Dieser Browser gibt das Mikrofon nicht frei.', { kind: 'warn' }); }
  mic.state = 'starting';
  try {
    const dev = micDevice(), audio = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
    try { mic.stream = await navigator.mediaDevices.getUserMedia({ audio: dev ? { ...audio, deviceId: { exact: dev } } : audio }); }
    catch (e) { if (!dev || e?.name !== 'OverconstrainedError') throw e; mic.stream = await navigator.mediaDevices.getUserMedia({ audio }); }   // gewähltes Mikrofon fehlt – Standard nehmen
    const C = window.AudioContext || window.webkitAudioContext; mic.ctx = new C();
    mic.analyser = mic.ctx.createAnalyser(); mic.analyser.fftSize = 1024; mic.buf = new Float32Array(mic.analyser.fftSize);
    mic.ctx.createMediaStreamSource(mic.stream).connect(mic.analyser);
    mic.state = 'on'; mic.level = 0;
  } catch (e) { mic.state = 'error'; toast('Das Mikrofon wurde nicht freigegeben.', { kind: 'warn' }); }
}
// Gewählter Eingang (seit 2.27.0), z. B. ein Funkmikrofon: gilt nur auf diesem Gerät, wird nicht abgeglichen
const MIC_DEV_KEY = 'klassenkompass.micDevice';
const micDevice = () => { try { return localStorage.getItem(MIC_DEV_KEY) || ''; } catch { return ''; } };
async function micDeviceOptions(sel) {
  let list = [];
  try { list = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput' && d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications'); } catch { /* egal */ }
  const cur = micDevice();
  sel.innerHTML = `<option value="">Standard des Geräts</option>${list.map((d, i) => `<option value="${esc(d.deviceId)}" ${d.deviceId === cur ? 'selected' : ''}>${esc(d.label || 'Mikrofon ' + (i + 1))}</option>`).join('')}`;
  if (cur && !list.some(d => d.deviceId === cur)) sel.insertAdjacentHTML('beforeend', '<option value="' + esc(cur) + '" selected>Gewähltes Mikrofon (gerade nicht angeschlossen)</option>');
  return list.some(d => !d.label);
}
export function micStop() {
  sendStop();
  mic.stream?.getTracks().forEach(t => t.stop()); mic.ctx?.close().catch(() => {});
  mic.stream = mic.ctx = mic.analyser = null; mic.state = 'off'; mic.level = 0;
}
// Pegel 0–100 (grob: −60 dB … 0 dB), geglättet; höchstens einmal je Bild gemessen, auch wenn mehrere Objekte lesen
function micRead() {
  if (mic.state !== 'on') return 0;
  const t = performance.now(); if (t - mic.readAt < 12) return mic.level; mic.readAt = t;
  mic.analyser.getFloatTimeDomainData(mic.buf);
  let sum = 0; for (const v of mic.buf) sum += v * v;
  const db = 20 * Math.log10(Math.sqrt(sum / mic.buf.length) || 1e-6), lv = clamp((db + 60) / 60 * 100, 0, 100);
  mic.level += (lv - mic.level) * (lv > mic.level ? 0.35 : 0.06);
  return mic.level;
}

// ---------- Handy als Mikrofon (seit 2.25.0) ----------
// Ein Gerät (meist das Handy) misst und schickt nur den Pegel – verschlüsselt über das Konto (Tabelle live_mic) –
// etwa jede 0,7 Sekunden. Die Geräte, die die Ampel zeigen (z. B. der PC am Beamer), holen ihn ab und spielen den Ton.
// Wer sendet, gilt nur für diesen Tab und wird nicht gespeichert.
const remote = { sending: false, sampleT: 0, sendT: 0, sendBusy: false, sendErr: '', pk: null, poll: 0, pollBusy: false, want: 0, pl: null, err: '' };
const SETUP_MSG = 'Die Datenbank kennt die Übertragung vom Handy noch nicht – supabase/setup.sql einmal ausführen.';
const remoteErr = e => (e?.status === 404 || e?.code === 'PGRST202' || e?.code === 'PGRST205' || e?.code === '42P01' ? SETUP_MSG : 'Keine Verbindung zum Konto.');
// Seit 2.27.0: Das Handy misst alle 100 ms und schickt alle 0,3 s die letzten 3 s mit laufender Nummer (js/micsync.js).
// Der PC setzt die Kurve lückenlos zusammen und spielt sie im selben Takt ab – Werte wie am Handy, nur verzögert.
async function sendStart() {
  if (!account.loggedIn()) return toast('Melde dich auf beiden Geräten mit demselben Konto an (Zahnrad → Konto).', { kind: 'warn' });
  await micStart(); if (mic.state !== 'on') return;
  remote.sending = true; remote.sendErr = ''; remote.pk = micsync.packer();
  clearInterval(remote.sampleT); clearInterval(remote.sendT);
  remote.sampleT = setInterval(() => { micRead(); remote.pk.push(mic.level); }, micsync.STEP);
  // Seit 2.33.0: über den Funkkanal nach jedem Messwert (alle 0,1 s, etwa 0,1 s unterwegs); die Tabelle im Konto
  // nur noch jede Sekunde als Rückfall – ohne Funkkanal wie bisher alle 0,3 s
  let n = 0;
  remote.sendT = setInterval(async () => {
    if (!remote.pk?.seq) return;
    const fast = account.rtReady(); n++;
    if (fast) account.rtSend('m', remote.pk.packet()).catch(() => {});
    if (remote.sendBusy || (fast ? n % 10 : n % 3)) return; remote.sendBusy = true;
    try { await account.micPut(remote.pk.packet()); remote.sendErr = ''; }
    catch (e) { remote.sendErr = fast ? '' : remoteErr(e); }
    finally { remote.sendBusy = false; }
  }, micsync.STEP);
}
// Handy als Fernbedienung (seit 2.57.0): Mikrofon des Handys für die Objekte am Beamer
export const phoneMic = { on: () => remote.sending, start: () => sendStart(), stop: () => micStop() };
export const isMicWidget = w => w.type === 'noise' || w.type === 'calm' || (w.type === 'mode' && !!w.mic);
function sendStop() { clearInterval(remote.sampleT); clearInterval(remote.sendT); remote.sending = false; remote.sendErr = ''; remote.pk = null; }
// Empfang: läuft nur, solange ein Objekt mit „Handy als Mikrofon“ zu sehen ist
function wantRemote(now) {
  remote.want = now;
  remote.pl ||= micsync.player({ delay: micsync.FAST_DELAY, reserve: micsync.FAST_RESERVE });
  // Pakete über den Funkkanal (seit 2.33.0): kommen sofort an, die Abfrage der Tabelle ruht dann
  remote.offRt ||= account.rtOn('m', d => { if (clockNow() - remote.want > 3000) return; remote.rtAt = performance.now(); remote.pl.add(d, performance.now()); });
  if (remote.poll) return;
  remote.poll = setInterval(async () => {
    if (clockNow() - remote.want > 3000) { clearInterval(remote.poll); remote.poll = 0; return; }
    if (performance.now() - (remote.rtAt || -1e9) < 1500) return;
    if (remote.pollBusy || !account.loggedIn() || document.visibilityState !== 'visible') return;
    remote.pollBusy = true;
    try { const d = await account.micGet(); if (d) remote.pl.add(d, performance.now()); remote.err = ''; }
    catch (e) { remote.err = remoteErr(e); }
    finally { remote.pollBusy = false; }
  }, micsync.POLL_MS);
}
const remoteLevel = () => remote.pl?.level(performance.now()) ?? null;
const remoteFresh = () => !!remote.pl?.connected(performance.now());
const usesPhone = w => w.src === 'phone';
// Handy-Ansicht (Objekte untereinander) – dort ist dieses Gerät in der Regel das Mikrofon für den Bildschirm am Beamer
const onPhoneView = () => !!document.querySelector('#stage-wrap.stack');
// Aktueller Pegel für ein Objekt; null = (noch) kein Wert
function levelOf(w, now) {
  if (usesPhone(w) && !remote.sending) { wantRemote(now); return remoteLevel(); }
  return mic.state === 'on' ? micRead() : null;
}
function remoteText() {
  if (!account.loggedIn()) return 'Auf PC und Handy mit demselben Konto anmelden.';
  if (remote.err) return remote.err;
  return remoteFresh() ? `Handy ist verbunden · Anzeige ${(remote.pl.lag / 1000).toFixed(1).replace('.', ',')} s später als am Handy.` : 'Wartet auf das Handy … Dort dieses Objekt öffnen und „Hier messen“ bzw. „Dieses Gerät als Mikrofon“ tippen.';
}

function micCtrl(w, small) {
  if (usesPhone(w)) return remote.sending
    ? (small ? `<button class="btn ghost sm send-off" data-act="x-send-off" title="Dieses Gerät sendet die Lautstärke – tippen zum Beenden" aria-label="Senden beenden"><span class="rec-dot" aria-hidden="true"></span>Stopp</button>`
      : `<button class="btn ghost sm send-off" data-act="x-send-off" title="Dieses Gerät sendet die Lautstärke"><span class="rec-dot" aria-hidden="true"></span>Senden beenden</button>`)
    : `<button class="btn ghost sm" data-act="x-send" title="Dieses Gerät misst und schickt die Lautstärke an die anderen Geräte">${icon('mic', 14)} ${small ? 'Hier messen' : 'Dieses Gerät als Mikrofon'}</button>`;
  return mic.state === 'on'
    ? (small ? `<button class="icon-btn xs" data-act="x-mic-off" title="Mikrofon aus" aria-label="Mikrofon aus">${icon('x', 13)}</button>` : `<button class="btn ghost sm" data-act="x-mic-off">${icon('x', 14)} Mikrofon aus</button>`)
    : `<button class="btn ${small ? 'ghost' : 'primary'} sm" data-act="x-mic" ${onPhoneView() && account.loggedIn() ? 'title="Dieses Handy misst – der Bildschirm am Beamer übernimmt die Lautstärke"' : ''}>${icon('mic', 14)} ${onPhoneView() && account.loggedIn() ? 'Hier messen' : small ? 'Start' : 'Mikrofon starten'}</button>`;
}

// ---------- Ruhe-Welt (seit 2.31.0): Ozean oder Weltall, das sich bei Ruhe nach und nach füllt ----------
// Ist es leiser als die Grenze, kommt alle `every` Sekunden ein neuer Bewohner (bis `max`). Ist es länger als `delay`
// Sekunden zu laut, schwimmen bzw. fliegen alle davon (`flee: 'all'`) oder die Hälfte (`'some'`). Alle Geräte desselben
// Kontos zeigen denselben Stand (cn, cfled, Zeitstempel cat); das Mikrofon kann auch das Handy sein.
const calmLimit = w => clamp(Number(w.limit) || 55, 10, 95);
// Leise-Ton: bisher stand hier von selbst die Klangschale – die gilt nur noch, wenn sie am Zahnrad bewusst gewählt wurde
const calmTone = w => (w.toneChosen && TONES[w.tone] ? w.tone : w.tone && w.tone !== 'bowl' && TONES[w.tone] ? w.tone : 'quiet');
const calmState = new Map();
const rnd01 = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
function calmCreature(w, i, arrive) {
  const sc = w.scene === 'space' ? 'space' : 'ocean', list = calmart.KINDS[sc], [kind, move, size] = list[i % list.length];
  const dir = rnd01(i, 1) < 0.5 ? 'l' : 'r', y = move === 'bottom' ? 78 + rnd01(i, 2) * 6 : 10 + rnd01(i, 2) * 58, dur = (move === 'swim' ? 14 : move === 'float' ? 26 : 30) * (0.75 + rnd01(i, 3) * 0.6) * (kind === 'whale' ? 1.6 : 1);
  const d = document.createElement('div');
  d.className = `cw-c m-${move} k-${kind} d-${dir}${arrive ? ' arrive' : ''}`;
  d.style.cssText = `--y:${y.toFixed(1)}%;--x:${(4 + rnd01(i, 6) * 66).toFixed(1)}%;--s:${size};--dur:${dur.toFixed(1)}s;--off:${(-rnd01(i, 4) * dur).toFixed(1)}s;--bob:${(2 + rnd01(i, 5) * 2).toFixed(1)}s`;
  d.innerHTML = `<div class="cw-in">${calmart.art(sc, kind, i)}</div>`;
  return d;
}
// Zählerstand eines anderen Geräts (Funkkanal): übernehmen, wenn er neuer ist – nur auf diesem Gerät, ohne Abgleich
account.rtOn('calm', d => {
  const w = d?.id && store.get().screen.widgets.find(x => x.id === d.id && x.type === 'calm');
  if (!w || (Number(d.cat) || 0) <= (Number(w.cat) || 0)) return;
  account.quiet(s => { const x = s.screen.widgets.find(y => y.id === d.id); if (x) { x.cn = clamp(Number(d.cn) || 0, 0, 20); x.cfled = Number(d.cfled) || 0; x.cat = Number(d.cat); } });
});
function calmTick(w, el, q, now, { withSound = false, muted = false } = {}) {
  const life = q('life'); if (!life) return;
  const st = calmState.get(w.id) || { n: Number(w.cn) || 0, seq: 0, last: now, loudSince: 0, fled: 0, seenFled: w.cfled || 0, scene: w.scene }; calmState.set(w.id, st);
  if (st.scene !== w.scene) { st.n = 0; st.seq = 0; st.scene = w.scene; life.innerHTML = ''; }
  // Aufruf beim Neuzeichnen (nicht im Zeittakt): nur die Figuren aufbauen, nichts zählen – sonst ginge eine Flucht ohne Ton verloren
  if (!withSound) { const alive = life.querySelectorAll('.cw-c:not(.flee)').length, n = clamp(Number(w.cn) || 0, 0, 20); for (let i = alive; i < n; i++) life.appendChild(calmCreature(w, i, false)); life.dataset.ready = '1'; return; }
  const lv = levelOf(w, now), lim = calmLimit(w), every = clamp(Number(w.every) || 8, 3, 120) * 1000, max = clamp(Number(w.max) || 14, 3, 20);
  // Gemeinsamer Stand (seit 2.31.5): Das Gerät, dessen eigenes Mikrofon misst (bei „Handy als Mikrofon“ das sendende
  // Handy), zählt und schreibt Anzahl (`cn`) und Zeitpunkt der letzten Flucht (`cfled`) ins Objekt; alle anderen Geräte
  // zeigen diesen Stand (über das Konto, meist unter 1 s später) und spielen die Flucht samt Ton nach.
  const writer = mic.state === 'on' && (!usesPhone(w) || remote.sending);
  if (writer) {
    // Zählen (nur das messende Gerät). Eine Flucht gilt ab `cfled` – seit 2.33.0 kurz in der Zukunft, damit sie auf allen
    // Geräten (auch hier) im selben Moment läuft; die Pegelanzeige am Beamer liegt ohnehin etwa so weit zurück.
    let fled = 0;
    if (lv === null) st.last = now;
    else if (lv >= lim) {
      st.loudSince ||= now; st.last = now;
      if (st.n > 0 && now - st.loudSince >= clamp(Number(w.delay) || 1, 0.5, 10) * 1000) { fled = w.flee === 'some' ? Math.ceil(st.n / 2) : st.n; st.n -= fled; st.loudSince = now; }
    } else { st.loudSince = 0; if (st.n < max && now - st.last >= every) { st.n++; st.last = now; } }
    // Seit 2.34.0 läuft der Zählerstand über den Funkkanal und nicht mehr alle paar Sekunden ins Konto – das löste die
    // Sync-Konflikte aus. Ins Konto kommt er nur noch mit der nächsten echten Änderung; ohne Funkkanal wie bisher.
    const fast = account.rtReady();
    if (st.n !== (Number(w.cn) || 0) || fled) {
      const n = st.n, f = fled ? now + (fast ? CALM_LEAD : 0) : null, upd = x => { x.cn = n; if (f) x.cfled = f; x.cat = now; };
      if (fast) account.quiet(s => { const x = s.screen.widgets.find(y => y.id === w.id); if (x) upd(x); }); else patch(w.id, upd);
      w = store.get().screen.widgets.find(x => x.id === w.id) || w; st.sentAt = 0;
    }
    // Stand senden: bei jeder Änderung und alle 5 s (für Geräte, die gerade erst dazukommen)
    if (fast && now - (st.sentAt || 0) >= 5000) { st.sentAt = now; account.rtSend('calm', { id: w.id, cn: Number(w.cn) || 0, cfled: Number(w.cfled) || 0, cat: Number(w.cat) || now }).catch(() => {}); }
  } else st.n = clamp(Number(w.cn) || 0, 0, 20);
  // Anzeige – für alle Geräte gleich nach dem gemeinsamen Stand (cn, cfled)
  const target = clamp(Number(w.cn) || 0, 0, 20), pend = Number(w.cfled) || 0;
  const alive = [...life.querySelectorAll('.cw-c:not(.flee)')];
  let fledNow = 0;
  if (pend && pend !== st.seenFled && now >= pend) { st.seenFled = pend; if (now - pend < 10000 && alive.length > target) { fledNow = alive.length - target; st.fled = now; } }
  const waiting = pend > now && pend !== st.seenFled;   // Flucht steht kurz bevor: bis dahin niemanden entfernen
  // Signalton (seit 2.31.2): einmal, wenn die Bewohner wegen Lärm verschwinden – nicht auf dem Handy, das nur misst
  if (fledNow && withSound && !muted && w.alarm !== false && !remote.sending) play(calmTone(w), clamp(Number(w.volume ?? 80), 0, 100) / 100);
  // Figuren an den Stand anpassen: neue kommen herein, beim Lärm fliehen sie
  if (fledNow) alive.slice(-fledNow).forEach(c => { c.classList.add('flee'); setTimeout(() => c.remove(), 1100); });
  else if (waiting) {}
  else if (alive.length < target) for (let i = alive.length; i < target; i++) life.appendChild(calmCreature(w, i, life.dataset.ready === '1'));
  else if (alive.length > target) alive.slice(target).forEach(c => c.remove());
  st.n = writer ? st.n : target;
  life.dataset.ready = '1';
  const bar = q('level'); if (bar) bar.style.width = (lv ?? 0).toFixed(0) + '%';
  const m = q('cwmeter'); if (m) m.dataset.zone = lv === null ? 'off' : lv >= lim ? 'red' : lv >= lim - 10 ? 'yellow' : 'green';
  const who = w.scene === 'space' ? 'Besucher' : 'Meeresbewohner';
  const shown = !writer && lv === null && (Number(w.cn) > 0 || now - (Number(w.cfled) || 0) < 10000);   // ein anderes Gerät misst
  const msg = lv === null && !shown ? (usesPhone(w) && !remote.sending ? 'Wartet auf das Handy-Mikrofon …' : 'Mikrofon starten – dann geht es los.')
    : now - st.fled < 2500 ? (w.scene === 'space' ? 'Zu laut – alle sind davongeflogen!' : 'Zu laut – alle sind weggeschwommen!')
    : lv !== null && lv >= lim ? 'Psst … zu laut!' : st.n >= max ? (w.scene === 'space' ? 'Alle sind gelandet – so ruhig!' : 'Alle sind da – so ruhig!')
    : st.n ? `${st.n} ${who} · leise bleiben, dann kommen mehr` : (w.scene === 'space' ? 'Leise sein – dann kommen Besucher aus dem All' : 'Leise sein – dann kommen die Fische');
  const me = q('cwmsg'); if (me && me.textContent !== msg) me.textContent = msg;
  el.classList.toggle('too-loud', (lv !== null && lv >= lim) || now - st.fled < 1500);
  const rt = q('remote');
  if (rt) { const t = remote.sending ? (remote.sendErr || 'Dieses Gerät misst und sendet die Lautstärke. Bildschirm anlassen.') : remoteText(); if (rt.textContent !== t) rt.textContent = t; }
}

// ---------- Zu laut: Ton und rotes Aufleuchten (Arbeitsform und Lautstärke-Ampel) ----------
const loud = new Map();   // je Objekt: seit wann zu laut, letzter Ton, Alarm sichtbar
const ALARM_DEFAULTS = { delay: 3, pause: 20, tone: 'quiet', volume: 90, flash: true };   // seit 2.31.6: eigener Leise-Ton statt Klangschale (neue Objekte)
const opt = (w, k) => w[k] ?? ALARM_DEFAULTS[k];
function noiseTick(w, el, lv, now, { withSound, muted }) {
  const st = loud.get(w.id) || { since: 0, quiet: 0, last: 0, on: false }; loud.set(w.id, st);
  const lim = limitOf(w);
  if (lv === null) { st.since = 0; st.on = false; }
  else if (lv >= lim) {
    st.quiet = 0; st.since ||= now;
    if (now - st.since >= opt(w, 'delay') * 1000) {
      st.on = true;
      if (w.alarm && withSound && !muted && !(usesPhone(w) && remote.sending) && now - st.last >= opt(w, 'pause') * 1000) { st.last = now; play(TONES[w.tone] ? w.tone : opt(w, 'tone'), opt(w, 'volume') / 100); }
    }
  } else {
    st.since = 0;
    if (st.on && lv < lim - 3) { st.quiet ||= now; if (now - st.quiet > 1200) { st.on = false; st.quiet = 0; } }
  }
  const zone = lv === null ? 'off' : lv >= lim ? 'red' : lv >= lim - warnOf(w) ? 'yellow' : 'green';
  el.classList.toggle('too-loud', st.on && opt(w, 'flash') !== false);
  return zone;
}

// ---------- Stundenablauf ----------
const hhmm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
function agendaState(w, now) {
  const items = arr(w.items).filter(i => i && Number(i.min) > 0), m = /^(\d{1,2}):(\d{2})$/.exec(w.start || '');
  if (!m || !items.length) return { items, rows: [], idx: -1, state: 'idle' };
  const d = new Date(now); d.setHours(Number(m[1]), Number(m[2]), 0, 0);
  let t = d.getTime(); const rows = items.map(i => { const r = { from: t, to: t + i.min * 60000, text: i.text, min: i.min }; t = r.to; return r; });
  const idx = rows.findIndex(r => now >= r.from && now < r.to);
  return { items, rows, idx, state: idx >= 0 ? 'run' : now < rows[0].from ? 'before' : 'after' };
}
const agendaText = items => arr(items).map(i => `${i.min} ${i.text}`).join('\n');
function agendaParse(text) {
  return lines(text, 14, 70).map(l => { const m = /^(\d{1,3})\s*(?:min\.?|Minuten|')?\s*[:·–-]?\s*(.*)$/i.exec(l); return m && Number(m[1]) > 0 ? { min: clamp(Number(m[1]), 1, 300), text: m[2].trim() || 'Phase' } : null; }).filter(Boolean);
}

// ---------- Dienste ----------
// seit 2.50.0 auch feste Einteilung: „Saugdienst: Filip, Tom, Milan“ – diese Kinder haben den Dienst immer
const dutyText = d => arr(d).map(x => (arr(x.who).length ? `${x.name}: ${x.who.join(', ')}` : `${x.name}${x.n > 1 ? ' ' + x.n : ''}`)).join('\n');
const dutyParse = text => lines(text, 12, 300).map(l => {
  const f = /^([^:]{1,50}):\s*(.+)$/.exec(l);
  if (f) { const who = f[2].split(/[,;]/).map(x => x.trim().slice(0, 40)).filter(Boolean).slice(0, 8); return { name: f[1].trim(), n: Math.max(1, who.length), who }; }
  const m = /^(.*?)\s+(\d)$/.exec(l); return m ? { name: m[1].trim().slice(0, 50), n: clamp(Number(m[2]), 1, 6) } : { name: l.slice(0, 50), n: 1 }; }).filter(d => d.name);
// Name aus der festen Einteilung → Kind der Lerngruppe (ganzer Name, sonst Vorname)
const norm = t => String(t).toLocaleLowerCase('de').trim();
const findKid = (all, name) => all.find(p => norm(p.name) === norm(name)) || all.find(p => norm(p.name).split(/\s+/)[0] === norm(name).split(/\s+/)[0]) || null;
// Ordnungsdienste (seit 2.31.0): Bei einer Lerngruppe gehören die Dienste zur Lerngruppe (store.duties[Kennung]) und
// wechseln auf Wunsch von selbst – täglich, wöchentlich oder alle zwei Wochen an einem Wochentag. Wer an der Reihe ist,
// wird aus dem Datum berechnet (Anzahl Wechsel seit `anchor` + Verschiebung `base` durch „Weiter“/„Zurück“), also auf
// allen Geräten gleich und ohne zu speichern. Fehlende („fehlt heute“) werden übersprungen, die Nächsten springen ein.
// „Gemischt“: jede Runde (alle einmal dran) wird neu gemischt. Bei Tieren und Nummern bleibt alles im Objekt (wie bisher).
export const DUTY_ROT = { manual: 'nur mit „Weiter“', daily: 'jeden Schultag (Mo–Fr)', weekly: 'jede Woche', biweekly: 'alle zwei Wochen' };
const WDAYS = ['', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag'];
const dayStart = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d; };
const isoDay = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function dutyCfg(w) {
  const g = groups.byId(w.src);
  if (g) { const c = store.get().duties?.[g.id]; if (c) return { ...c, gid: g.id, own: false }; }
  return { list: arr(w.duties), rot: 'manual', day: 1, order: 'list', split: w.split === 'count' ? 'count' : 'all', base: Number(w.offset) || 0, anchor: '2026-01-05', skip: false, gid: g?.id || null, own: true };
}
// Anzahl der Wechsel zwischen anchor und heute
function dutyPeriods(c, now) {
  if (c.rot === 'manual') return 0;
  const a = dayStart(new Date(c.anchor + 'T00:00:00')), t = dayStart(now);
  if (c.rot === 'daily') { let n = 0; const step = t >= a ? 1 : -1; for (let d = new Date(a); step > 0 ? d < t : d > t; d.setDate(d.getDate() + step)) { const wd = d.getDay(); if (wd >= 1 && wd <= 5) n += step; } return n; }
  const wk = d => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() - c.day + 7) % 7)); return x; };   // letzter Wechseltag
  const weeks = Math.round((wk(t) - wk(a)) / (7 * 864e5));
  return c.rot === 'biweekly' ? Math.floor(weeks / 2) : weeks;
}
function dutyNext(c, now) {
  if (c.rot === 'manual') return null;
  const d = dayStart(now);
  for (let i = 1; i <= 21; i++) { d.setDate(d.getDate() + 1); if (dutyPeriods(c, d) !== dutyPeriods(c, now)) return d; }
  return null;
}
function dutyPlan(w, now = clockNow()) {
  const c = dutyCfg(w), g = groups.byId(w.src), duties = arr(c.list);
  const every = g ? g.students.map(p => ({ id: p.id, name: p.name })) : people(w), off = g && c.skip ? groups.absent(g.id) : new Set();
  // feste Einteilung (seit 2.50.0): diese Kinder stehen immer dort und fallen aus dem Wechsel der übrigen Dienste heraus
  const fixedIds = new Set();
  const fixed = new Map(duties.filter(d => arr(d.who).length).map(d => [d, d.who.map(n => { const p = findKid(every, n); if (p) fixedIds.add(p.id); return p ? { ...p, abs: off.has(p.id) } : { id: '', name: n }; })]));
  const all = every.filter(p => !fixedIds.has(p.id));
  const slots = duties.filter(d => !fixed.has(d)).reduce((a, d) => a + d.n, 0), total = all.length, step = Math.max(1, Math.min(slots, total));
  const pos = (Number(c.base) || 0) * step + dutyPeriods(c, now) * step;
  const order = i => { if (c.order !== 'mixed') return all[((i % total) + total) % total];
    const round = Math.floor(i / total), r = (() => { let h = 0; const sd = (c.gid || '') + ':' + round; for (let k = 0; k < sd.length; k++) h = Math.imul(h ^ sd.charCodeAt(k), 16777619) >>> 0; return () => { h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return h / 4294967296; }; })();
    const p = all.map((x, k) => [r(), k]).sort((a, b) => a[0] - b[0]).map(x => all[x[1]]); return p[((i % total) + total) % total]; };
  // seit 2.76.0 Standard „alle Kinder“ (Lehrkraft 13.12.2026: „bei Dienste sollen immer alle Kinder verteilt sein, am besten
  // gleich viele überall; mit Weiter wechseln die Gruppen zur nächsten Station“): die Anwesenden werden in so viele Gruppen
  // geteilt, wie es (nicht feste) Dienste gibt – Größen unterscheiden sich höchstens um 1 –, jeder Wechsel schiebt jede
  // Gruppe einen Dienst weiter. „count“ ist die frühere Einteilung mit fester Anzahl je Dienst.
  if (c.split !== 'count') {
    const free = duties.filter(d => !fixed.has(d)), D = free.length, shift = (Number(c.base) || 0) + dutyPeriods(c, now);
    const list = c.order === 'mixed' ? (() => { const r = []; for (let i = 0; i < total; i++) r.push(order(i)); return r; })() : all;
    const here = list.filter(p => !off.has(p.id)), P = here.length, chunks = [];
    for (let j = 0, at = 0; j < D; j++) { const len = Math.floor(P / D) + (j < P % D ? 1 : 0); chunks.push(here.slice(at, at + len)); at += len; }
    let fi = 0;
    const rows = duties.map(d => { if (fixed.has(d)) return { name: d.name, who: fixed.get(d), fixed: true }; const i = fi++; return { name: d.name, who: D ? chunks[(((i - shift) % D) + D) % D] : [] }; });
    return { rows, slots: total, total, cfg: c, next: fixed.size === duties.length ? null : dutyNext(c, now), fixedAll: fixed.size === duties.length };
  }
  let k = pos, used = 0;
  const rows = duties.map(d => { if (fixed.has(d)) return { name: d.name, who: fixed.get(d), fixed: true }; const who = []; for (let i = 0; i < d.n && used < total; i++) { let guard = 0, p = order(k++); while (off.has(p.id) && guard++ < total) { p = { ...order(k++), sub: true }; } if (!off.has(p.id)) { who.push(p); used++; } } return { name: d.name, who }; });
  return { rows, slots, total, cfg: c, next: fixed.size === duties.length ? null : dutyNext(c, now), fixedAll: fixed.size === duties.length };
}

// ---------- Stationen ----------
const stationNames = w => { const l = lines(w.names, 12, 40), n = clamp(Number(w.sets) || 1, 1, 12); return Array.from({ length: n }, (_, i) => l[i] || `Station ${i + 1}`); };

// ---------- Tafel: Schreiben und Malen mit Stift, Finger oder Maus ----------
// Striche liegen als Punktlisten im Objekt (in Pixeln der Zeichenfläche): { c: Farbe, w: Breite, p: [x, y, x, y, …] }.
const BOARD_BG = { white: 'Weiß', green: 'Tafelgrün', lines: 'Liniert', grid: 'Kariert' };
const BOARD_COLORS = ['#25272e', '#2f6fd0', '#d0453a', '#3f9a5c', '#e3a312'];
const BOARD_SIZES = [[2.5, 'fein'], [4, 'mittel'], [9, 'dick']];
const MAX_STROKES = 500, MAX_POINTS = 60000;
const inkOf = (w, c) => (w.bg === 'green' && c === BOARD_COLORS[0] ? '#f4f1e6' : c);   // auf Tafelgrün schreibt „Schwarz“ als Kreide
function strokePath(p) {
  if (p.length < 4) return `M${p[0]} ${p[1]}h.01`;
  // weiche Linie: Punkte als Stützpunkte, Kurven durch die Mitten
  let d = `M${p[0]} ${p[1]}`;
  for (let i = 2; i < p.length - 2; i += 2) d += `Q${p[i]} ${p[i + 1]} ${(p[i] + p[i + 2]) / 2} ${(p[i + 1] + p[i + 3]) / 2}`;
  return d + `L${p[p.length - 2]} ${p[p.length - 1]}`;
}
const strokeSvg = (w, s, i) => `<path data-s="${i}" d="${strokePath(arr(s.p))}" stroke="${esc(inkOf(w, s.c))}" stroke-width="${Number(s.w) || 4}"/>`;
let pen = null;   // laufender Strich: { id, pts, path } bzw. Radierer: { id, erase: true }
const boardPos = (svg, e) => { const r = svg.getBoundingClientRect(); return [Math.round((e.clientX - r.left) * (svg.clientWidth / r.width) * 10) / 10, Math.round((e.clientY - r.top) * (svg.clientHeight / r.height) * 10) / 10]; };
const boardSvgOf = id => document.querySelector(`[data-wid="${CSS.escape(id)}"] .bd-svg`);
function eraseAt(id, x, y) {
  const w = store.get().screen.widgets.find(v => v.id === id); if (!w) return;
  const hit = arr(w.strokes).findIndex(s => { const p = arr(s.p), r = 10 + (Number(s.w) || 4) / 2; for (let i = 0; i < p.length; i += 2) if (Math.abs(p[i] - x) < r && Math.abs(p[i + 1] - y) < r) return true; return false; });
  if (hit >= 0) patch(id, v => { v.strokes = arr(v.strokes).filter((_, i) => i !== hit); });
}
document.addEventListener('pointerdown', e => {
  const svg = e.target.closest?.('.bd-svg'); if (!svg || e.button > 0) return;
  const id = svg.closest('[data-wid]')?.dataset.wid, w = store.get().screen.widgets.find(v => v.id === id); if (!w) return;
  e.preventDefault();
  const [x, y] = boardPos(svg, e);
  if (w.tool === 'eraser') { pen = { id, erase: true }; eraseAt(id, x, y); return; }
  pen = { id, pts: [x, y], c: BOARD_COLORS.includes(w.color) ? w.color : BOARD_COLORS[0], w: Number(w.size) || 4, path: null };
});
document.addEventListener('pointermove', e => {
  if (!pen) return;
  const svg = boardSvgOf(pen.id); if (!svg) return;
  const evs = e.getCoalescedEvents?.() || [e];
  for (const ev of evs.length ? evs : [e]) {
    const [x, y] = boardPos(svg, ev);
    if (pen.erase) { eraseAt(pen.id, x, y); continue; }
    const n = pen.pts.length; if (Math.hypot(x - pen.pts[n - 2], y - pen.pts[n - 1]) < 1.5) continue;
    pen.pts.push(x, y);
  }
  if (pen.erase) return;
  // Wurde inzwischen neu gezeichnet (z. B. weil ein Timer ablief), hängt der Strich an der neuen Fläche weiter
  if (!pen.path?.isConnected) { pen.path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); const w = store.get().screen.widgets.find(v => v.id === pen.id); pen.path.setAttribute('stroke', inkOf(w || {}, pen.c)); pen.path.setAttribute('stroke-width', pen.w); svg.querySelector('.bd-ink').append(pen.path); }
  pen.path.setAttribute('d', strokePath(pen.pts));
});
function penUp() {
  const p = pen; pen = null; if (!p || p.erase) return;
  patch(p.id, w => {
    const list = arr(w.strokes); list.push({ c: p.c, w: p.w, p: p.pts.slice(0, 4000) });
    // Grenzen: die ältesten Striche weichen, wenn die Tafel sehr voll wird
    while (list.length > MAX_STROKES || list.reduce((a, s) => a + arr(s.p).length, 0) > MAX_POINTS) list.shift();
    w.strokes = list;
  });
}
document.addEventListener('pointerup', penUp);
document.addEventListener('pointercancel', penUp);

// ======================================================================
// Darstellung (Rückgabe: Inhalt und CSS-Klassen für den Rahmen aus screen.js)
// ======================================================================
const emptyBtn = (text, label) => `<div class="hall-pick"><p class="muted small-text">${text}</p><button class="btn primary sm" data-act="settings">${icon('gear', 15)} ${label}</button></div>`;
export function html(w, { ctrl }) {
  switch (w.type) {
    case 'wheel': {
      const items = wheelShown(w), now = clockNow();
      if (!items.length) return [emptyBtn(w.preset === 'gruppe' ? 'In dieser Lerngruppe ist heute niemand da.' : 'Trage die Felder des Glücksrads ein – eine Zeile je Feld.', 'Felder eintragen'), 'wheel'];
      const done = wheelDone(w, now), won = w.spin && done ? w.spin.idx : -1;
      const left = w.remove ? wheelPool(w).length : 0;
      return [`<div class="wh-box">${wheelSvg(w, items, won)}</div>
        <button class="btn primary sm wh-spinbtn" data-act="x-wheel-spin">${icon('wheel', 15)} Drehen</button>
        <p class="wh-result ${won >= 0 ? 'show' : ''}" data-live="whres" aria-live="polite">${won >= 0 ? esc(items[won]) : w.spin ? '…' : '<span class="wh-hint">Zum Drehen aufs Rad tippen</span>'}</p>
        ${w.remove && arr(w.used).length ? `<p class="w-state no-present">${left === wheelAll(w).length ? 'Alle waren dran – es geht von vorn los.' : `noch ${left} von ${wheelAll(w).length} Feldern`} · <button class="link" data-act="x-wheel-reset">alle zurück</button></p>` : ''}`, `wheel ${w.spin && !done ? 'spinning' : ''} ${won >= 0 ? 'won' : ''}`];
    }
    case 'pick': {
      const what = pickWhat(w), now = clockNow(), rolling = pickRolling(w, now);
      const tabs = `<div class="pk-modes" role="group" aria-label="Was wird gezogen?">${Object.entries(PICK_WHAT).map(([k, [l, ic]]) => `<button class="${k === what ? 'on' : ''}" data-act="x-pick-what" data-what="${k}" aria-pressed="${k === what}">${icon(ic, 15)}<span>${l}</span></button>`).join('')}</div>`;
      if (pickMissing(w)) return [tabs + emptyBtn('Diese Lerngruppe gibt es nicht mehr.', 'Auswahl ändern'), 'pick'];
      const items = pickItems(w), by = new Map(items.map(p => [p.id, p])), cur = arr(w.current).map(id => by.get(id)).filter(Boolean);
      const left = items.filter(p => !arr(w.drawn).includes(p.id)).length, norep = w.noRepeat !== false;
      const [lo, hi] = numRange(w), g = what === 'group' || what === 'roles' ? pickGroup(w) : null;
      const pool = what === 'number' ? `Zahlen ${lo} bis ${hi}` : what === 'group' ? `${items.length} ${teamWord(g) === 'Team' ? 'Teams' : 'Gruppen'}` : `${items.length} im Topf`;
      const state = what === 'roles' ? (items.length ? `${items.length} ${teamWord(g) === 'Team' ? 'Teams' : 'Gruppen'} · ${roleList(w).join(', ')}` : 'Heute ist niemand da.') : !items.length ? (what === 'group' ? 'Heute ist niemand da.' : 'Niemand zum Ziehen da') : norep ? `${what === 'person' ? '' : pool + ' · '}noch ${left} von ${items.length} im Topf` : pool;
      const btn = what === 'roles' ? 'Rollen verteilen' : what === 'group' ? (g && teamWord(g) === 'Team' ? 'Team losen' : 'Gruppe losen') : what === 'number' ? 'Zahl ziehen' : 'Ziehen';
      const outHtml = what === 'roles' ? (rolling ? rolesOut(w, items, null, true, rollStep(w, now)) : rolesOut(w, items, w.assign)) : rolling ? pickRollHtml(w, items, rollStep(w, now)) : pickOut(w, cur);
      return [`${tabs}<div class="pk-out pk-${what} ${cur.length > 1 ? 'many' : ''} ${rolling ? 'rolling' : ''}" data-live="pkout" aria-live="polite">${outHtml}</div>
        <div class="w-ctrl"><button class="btn primary pk-go" data-act="x-draw" ${rolling ? 'disabled' : ''}>${icon('dice', 17)} ${btn}</button><button class="round-btn" data-act="x-pick-reset" aria-label="Neu beginnen" title="Neu beginnen: alle sind wieder im Topf">${icon('reset', 18)}</button></div>
        <p class="w-state">${state}</p>${recentHtml(w, items)}`, `pick pick-${what} ${rolling ? 'rolling' : ''}`];
    }
    case 'mode': {
      const id = modeOf(w), m = MODES[id];
      return [`<div class="md" style="--md:${m.color}">
        <div class="md-sym">${modeScene(id)}<span class="loud-badge" aria-hidden="true">Zu laut!</span></div>
        <div class="md-text"><p class="md-name">${m.name}</p><p class="md-sub">${m.sub}</p>
        ${w.mic ? `<div class="md-meter" data-live="meter" data-zone="off"><span class="md-lamps"><i class="r"></i><i class="y"></i><i class="g"></i></span><span class="md-bar"><i data-live="level"></i><b style="left:${limitOf(w)}%"></b></span>${micCtrl(w, true)}</div>${usesPhone(w) ? '<p class="w-state no-present md-remote" data-live="remote"></p>' : ''}` : ''}</div>
        <div class="md-pick no-present" role="group" aria-label="Arbeitsform wählen">${Object.keys(MODES).map(k => `<button class="md-btn ${k === id ? 'on' : ''}" data-act="x-mode" data-mode="${k}" style="--md:${MODES[k].color}" title="${MODES[k].name}" aria-label="${MODES[k].name}" aria-pressed="${k === id}">${modeGlyph(k)}</button>`).join('')}</div>
      </div>`, 'mode'];
    }
    case 'noise': {
      const lim = limitOf(w), wb = warnOf(w);
      return [`<div class="na">
        <div class="na-light" data-live="light" data-zone="off" aria-hidden="true"><span class="na-visor"></span><i class="na-lamp r"></i><i class="na-lamp y"></i><i class="na-lamp g"></i></div>
        <div class="na-info"><p class="na-msg" data-live="msg" aria-live="polite"></p>
          <div class="na-bar" data-live="meter" data-zone="off"><i data-live="level"></i><b class="na-y" style="left:${lim - wb}%"></b><b style="left:${lim}%"></b></div>
          <div class="w-ctrl no-present">${micCtrl(w, false)}</div>${usesPhone(w) ? '<p class="w-state no-present" data-live="remote"></p>' : ''}</div></div>`, 'noise'];
    }
    case 'calm': {
      const sc = w.scene === 'space' ? 'space' : 'ocean';
      return [`<div class="cw cw-${sc}" data-live="cw">${calmart.sceneSvg(sc)}<div class="cw-life" data-live="life" aria-hidden="true"></div>
        <div class="cw-hud"><p class="cw-msg" data-live="cwmsg" aria-live="polite"></p><span class="cw-meter" data-live="cwmeter"><i data-live="level"></i><b style="left:${calmLimit(w)}%"></b></span>
          <span class="w-ctrl no-present">${micCtrl(w, true)}</span></div>${usesPhone(w) ? '<p class="w-state no-present cw-remote" data-live="remote"></p>' : ''}</div>`, `calm calm-${sc}`];
    }
    case 'checkin': {
      const c = checkin.byId(w, w.cur), m = checkin.MODES[w.mode] ? w.mode : 'wechsel', st = checkin.left(w);
      const chips = `<div class="pk-modes ci-modes no-present" role="group" aria-label="Welche Check-ins?">${(checkin.neunList().length ? [...CI_CHIPS.slice(0, 3), ['neun', '9er-Skala'], ...CI_CHIPS.slice(3)] : CI_CHIPS).map(([k, l]) => `<button class="${k === m ? 'on' : ''}" data-act="x-ci-mode" data-mode="${k}" aria-pressed="${k === m}" title="${esc(checkin.MODES[k])}"><span>${l}</span></button>`).join('')}</div>`;
      const img = (n, cls = 'ci-img', emo = '') => n ? (checkin.isOwnImg(n) ? images.imgTag(n, cls) : `<img class="${cls}" src="${checkin.imgUrl(n)}" alt="" draggable="false">`) : emo ? `<span class="${cls} ci-emo" aria-hidden="true">${emo}</span>` : '';
      let card;
      // Check-in aus einer Stunde bzw. Musterfolie (seit 2.50.0): Frage, Bilder der Vorlage und Hinweis, bis „Zufall“ wechselt
      const fx = !c && w.fixed && typeof w.fixed === 'object' ? w.fixed : null;
      if (fx) {
        const rows = arr(fx.rows).filter(Boolean), pics = arr(fx.imgs).filter(Boolean), ab = pics.length === 2 && rows.length >= 3 && /^A\b/.test(rows[1]) && /^B\b/.test(rows[2]);
        const pic = id => `<span class="ci-fpic">${images.imgTag(id, 'ci-img')}</span>`;
        card = `<div class="ci ci-fixed ${ab ? 'ci-is-eo' : ''} ${pics.length ? 'has-img' : 'no-img'}"><p class="ci-q">${esc(rows[0] || 'Check-in')}</p>${ab
          ? `<div class="ci-eo with-img">${[1, 2].map(k => `<div class="ci-opt">${pic(pics[k - 1])}<span class="ci-l">${'AB'[k - 1]}</span><b>${esc(rows[k].replace(/^[AB]\b\s*/, ''))}</b></div>`).join('<span class="ci-or">oder</span>')}</div>${rows.slice(3).map(r => `<p class="ci-how">${esc(r)}</p>`).join('')}`
          : `${rows.slice(1).map(r => `<p class="ci-how">${esc(r)}</p>`).join('')}${pics.length ? `<div class="ci-fpics n${pics.length}">${pics.map(pic).join('')}</div>` : ''}`}${fx.hint ? `<p class="ci-how"><b>${esc(fx.hint)}</b></p>` : ''}</div>`;
      } else if (!c) card = `<div class="ci-empty"><p class="muted">${st.total ? 'Tippe auf „Zufall“ für einen Check-in.' : 'Für diese Auswahl gibt es keine Check-ins – Einstellungen ändern.'}</p></div>`;
      else {
        const eo = c.kind === 'eo' || c.eo, two = eo && (c.imgA || c.imgB);
        const emo2 = eo && !two && (c.emoA || c.emoB);
        const vis = eo ? `${c.img ? img(c.img) : ''}<div class="ci-eo ${two || emo2 ? 'with-img' : ''}"><div class="ci-opt">${img(c.imgA, 'ci-oimg', c.emoA)}<span class="ci-l">A</span><b>${esc(c.a)}</b></div><span class="ci-or">oder</span><div class="ci-opt">${img(c.imgB, 'ci-oimg', c.emoB)}<span class="ci-l">B</span><b>${esc(c.b)}</b></div></div>` : img(c.img, 'ci-img', c.emo);
        card = `<div class="ci ci-kind-${c.kind} ${eo ? 'ci-is-eo' : ''} ${(eo ? two || c.img || emo2 : c.img || c.emo) ? 'has-img' : 'no-img'}"><p class="ci-tag">${esc(checkin.KINDS[c.kind]?.short || '')}${c.fach ? ` · ${c.fach === 'technik' ? 'Technik' : 'Informatik'}` : ''}${c.mat ? ` · <span title="${esc(c.mat)}">Material bereitlegen</span>` : ''}</p>
          <p class="ci-q">${esc(c.q)}</p>${vis}<p class="ci-how"><b>${esc(c.how)}</b> ${esc(c.note)}</p></div>`;
      }
      return [`${chips}${card}<div class="w-ctrl ci-ctrl"><button class="round-btn no-present" data-act="x-ci-back" aria-label="Vorheriger Check-in" title="Vorheriger Check-in" ${w.prev || (w.cur && w.fixed) ? '' : 'disabled'}>${icon('back', 18)}</button><button class="btn primary ci-go" data-act="x-ci-next">${icon('dice', 17)} Zufall</button></div>
        <p class="w-state no-present">${esc(checkin.MODES[m])}${w.noRepeat !== false && st.total ? ` · noch ${st.left} von ${st.total} neu` : ''}</p>`, `checkin ${c ? 'ci-k-' + c.kind : ''}`];
    }
    case 'task': {
      // seit 2.38.0: Zeilen bis 160 Zeichen und eigene Überschriften (w.heads)
      // seit 2.39.0 im Stil der Hilfehefte: Schritte mit gelber Nummer (eine Nummer am Zeilenanfang wie „6.“ wird
      // übernommen, damit die Nummern zum Hilfeheft passen), Material als Kacheln mit Werkzeugbild (w.pics === false
      // schaltet die Bilder ab), Hilfe als blaue Karte; die Schrift wächst, bis die Karte gefüllt ist (fitTask)
      const must = lines(w.must, 12, 160), extra = lines(w.extra, 12, 160), mat = matItems(w.material), help = lines(w.help, 12, 160);
      const hd = k => esc(String(w.heads?.[k] || '').slice(0, 30) || { must: 'Pflicht', extra: 'Zusatz', material: 'Material', help: 'Hilfe' }[k]);
      if (!must.length && !extra.length && !mat.length && !help.length) return [emptyBtn('Pflicht, Zusatz, Material und Hilfe – dauerhaft sichtbar für die ganze Arbeitsphase.', 'Auftrag eintragen'), 'task'];
      const side = mat.length || help.length, pics = w.pics !== false;
      const title = String(w.label || '').trim(), showTitle = title && !/^auftrag(skarte)?$/i.test(title);
      let n = 0;
      const step = l => { const m = l.match(/^(\d{1,2})[.):]\s*(.+)$/); n = m ? Number(m[1]) : n + 1; return `<li><span class="tk-no">${n}</span><span class="tk-tx">${esc(m ? m[2] : l)}</span></li>`; };
      const tiles = mat.map(t => { const k = pics ? toolart.match(t) : ''; return `<li class="${k ? '' : 'no-pic'}">${k ? toolart.svg(k) : ''}<span>${esc(t)}</span></li>`; }).join('');
      const ovr = Number(w.ovr) > 0 ? Math.min(800, Number(w.ovr)) : 0, ovt = Number(w.ovt) > 0 ? Math.min(600, Number(w.ovt)) : 0;   // Platz für Karten darüber (seit 2.55.0)
      return [`<div class="tk ${side ? 'two-col' : ''} ${pics ? 'pics' : ''} ${ovr ? 'ovr' : ''} ${ovt ? 'ovt' : ''}" ${ovr || ovt ? `style="--tk-ovr:${ovr}px;--tk-ovt:${ovt}px"` : ''} data-live="tk">${showTitle ? `<h3 class="tk-title">${esc(title)}</h3>` : ''}
        <div class="tk-main">${must.length ? `<h4>${hd('must')}</h4><ol class="tk-steps">${must.map(step).join('')}</ol>` : ''}
          ${extra.length ? `<div class="tk-box tk-plus"><h4>${icon('star', 14)} ${hd('extra')}</h4><ul>${extra.map(l => `<li>${esc(l)}</li>`).join('')}</ul></div>` : ''}</div>
        ${side ? `<div class="tk-side">${mat.length ? `<h4>${hd('material')}</h4><ul class="tk-mat">${tiles}</ul>` : ''}
          ${help.length ? `<div class="tk-box tk-help"><h4>${icon('bulb', 14)} ${hd('help')}</h4><ul>${help.map(l => `<li>${esc(l)}</li>`).join('')}</ul></div>` : ''}</div>` : ''}</div>`, 'task'];
    }
    case 'agenda': {
      const st = agendaState(w, clockNow());
      if (!st.items.length) return [emptyBtn('Phasen mit Minuten eintragen, z. B. „10 Einstieg“.', 'Ablauf eintragen'), 'agenda'];
      const rows = st.rows.length ? st.rows : st.items.map(i => ({ text: i.text, min: i.min }));
      // seit 2.30.0: je Phase Arbeitsform (farbiges Symbol) und Timer (Uhr), die beim Wechsel automatisch eingestellt werden
      const tag = it => `${MODES[it?.mode] ? `<span class="ag-mode" style="--md:${MODES[it.mode].color}" title="Arbeitsform: ${MODES[it.mode].name}">${modeGlyph(it.mode)}</span>` : ''}${it?.timer ? `<span class="ag-tm" title="Timer läuft mit">${icon('clock', 13)}</span>` : ''}`;
      return [`<ol class="ag">${rows.map((r, i) => `<li data-i="${i}"><span class="ag-t">${r.from ? hhmm(new Date(r.from)) : ''}</span><span class="ag-x">${esc(r.text)}${tag(st.items[i])}</span><span class="ag-m">${r.min} min</span><i class="ag-bar"></i></li>`).join('')}</ol>
        <p class="ag-foot" data-live="agfoot"></p>${st.rows.length ? '' : `<button class="btn primary sm" data-act="x-agenda-now">${icon('play', 15)} Jetzt beginnen</button>`}`, 'agenda'];
    }
    case 'signal': return [`<button class="sig-btn" data-act="x-signal" aria-label="Ruhezeichen spielen">${icon('bell', 44)}</button><p class="w-state">${esc(TONES[w.tone]?.name || 'Klangschale')}</p>`, 'signal'];
    case 'duty': {
      if (srcMissing(w)) return [emptyBtn('Diese Lerngruppe gibt es nicht mehr.', 'Auswahl ändern'), 'duty'];
      const p = dutyPlan(w), c = p.cfg;
      if (!p.rows.length) return [emptyBtn('Dienste eintragen, z. B. „Kehren 2“ für zwei Kinder.', 'Dienste eintragen'), 'duty'];
      const fmt = d => d.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' });
      const when = p.fixedAll ? 'Feste Einteilung' : c.rot === 'manual' ? 'Wechsel mit „Weiter“' : `${c.rot === 'daily' ? 'Heute' : 'Diese Woche'}${p.next ? ` · nächster Wechsel ${fmt(p.next)}` : ''}`;
      return [`<table class="dt"><tbody>${p.rows.map(r => `<tr><th>${esc(r.name)}</th><td>${r.who.length ? r.who.map(x => `<span class="${x.sub ? 'dt-sub' : ''}${x.abs ? ' dt-abs' : ''}" ${x.sub ? 'title="springt für ein fehlendes Kind ein"' : x.abs ? 'title="fehlt heute"' : ''}>${x.id ? personHtml(x) : esc(x.name)}</span>`).join('') : '<span class="muted">–</span>'}</td></tr>`).join('')}</tbody></table>
        <p class="dt-when">${icon(c.rot === 'manual' ? 'hand' : 'repeat', 13)} ${esc(when)}</p>
        <div class="w-ctrl no-present"><button class="round-btn" data-act="x-duty" data-d="-1" aria-label="Vorherige Einteilung" title="Eine Einteilung zurück">${icon('back', 18)}</button><button class="btn primary" data-act="x-duty" data-d="1" title="Dienste an die Nächsten weitergeben">Weiter ${icon('forward', 16)}</button></div>`, 'duty'];
    }
    case 'queue': {
      const items = arr(w.items);
      return [`<ol class="qu">${items.map((x, i) => `<li class="${i ? '' : 'now'}"><span class="qu-no">${i + 1}</span><span class="qu-name">${esc(x.name)}</span><button class="icon-btn xs" data-act="x-queue-done" data-qid="${esc(x.id)}" title="Erledigt" aria-label="${esc(x.name)} ist fertig">${icon('check', 14)}</button></li>`).join('') || '<li class="qu-empty">Niemand wartet.</li>'}</ol>
        <form class="sw-record no-present" data-wq="${esc(w.id)}"><input class="input sm" name="name" placeholder="Name oder Tischnummer" maxlength="30"><button class="btn primary sm">Anstellen</button>${people(w).length ? `<button type="button" class="icon-btn sm" data-act="x-queue-pick" title="Aus der Liste wählen" aria-label="Aus der Liste wählen">${icon('users', 15)}</button>` : ''}</form>`, 'queue'];
    }
    case 'score': {
      const pa = Number(w.a?.pts) || 0, pb = Number(w.b?.pts) || 0;
      const side = k => {
        const t = w[k] || {}, pts = k === 'a' ? pa : pb, other = k === 'a' ? pb : pa, key = w.id + k;
        const bump = lastPts.has(key) && lastPts.get(key) !== pts ? (pts > lastPts.get(key) ? ' bump' : ' drop') : '';
        lastPts.set(key, pts);
        return `<div class="sc-side sc-${k}${pts > other ? ' lead' : ''}"><p class="sc-name">${esc(t.name || (k === 'a' ? 'Team A' : 'Team B'))}</p>
          <p class="sc-pts${bump}" data-len="${String(pts).length}">${pts}</p>
          <div class="sc-btns no-present"><button class="round-btn" data-act="x-score" data-k="${k}" data-d="-1" aria-label="Punkt abziehen">−</button><button class="round-btn primary" data-act="x-score" data-k="${k}" data-d="1" aria-label="Punkt dazu">+</button></div></div>`;
      };
      return [`<div class="sc${w.timed ? ' timed' : ''}">${side('a')}<div class="sc-mid">${w.timed ? `<div class="sc-clock"><div class="time" data-live="time"></div></div>${ctrl(w, w.endsAt !== null)}<p class="w-state" data-live="state"></p>` : '<span class="sc-vs">:</span>'}</div>${side('b')}</div>`, 'score'];
    }
    case 'board': {
      const er = w.tool === 'eraser', cur = BOARD_COLORS.includes(w.color) ? w.color : BOARD_COLORS[0], size = Number(w.size) || 4, n = arr(w.strokes).length;
      return [`<div class="bd-bar">${BOARD_COLORS.map(c => `<button class="bd-col ${!er && c === cur ? 'on' : ''}" data-act="x-board-color" data-c="${c}" style="--c:${inkOf(w, c)}" aria-label="Farbe wählen"></button>`).join('')}
        <span class="bd-sep"></span>${BOARD_SIZES.map(([v, l]) => `<button class="bd-size ${!er && v === size ? 'on' : ''}" data-act="x-board-size" data-v="${v}" title="Strich ${l}" aria-label="Strich ${l}"><i style="height:${Math.max(2, v)}px"></i></button>`).join('')}
        <span class="bd-sep"></span><button class="bd-tool ${er ? 'on' : ''}" data-act="x-board-eraser" title="Radierer: Striche antippen oder darüberfahren" aria-pressed="${er}">Radierer</button>
        <span class="bd-grow"></span><button class="icon-btn xs" data-act="x-board-undo" title="Letzten Strich zurücknehmen" aria-label="Letzten Strich zurücknehmen" ${n ? '' : 'disabled'}>${icon('reset', 15)}</button><button class="icon-btn xs" data-act="x-board-clear" title="Tafel wischen" aria-label="Tafel wischen" ${n ? '' : 'disabled'}>${icon('trash', 15)}</button></div>
        <svg class="bd-svg bg-${BOARD_BG[w.bg] ? w.bg : 'white'} ${er ? 'erasing' : ''}"><g class="bd-ink">${arr(w.strokes).map((s, i) => strokeSvg(w, s, i)).join('')}</g></svg>`, 'board'];
    }
    case 'stations': {
      const p = w.planId ? hall.planById(w.planId) : null, n = clamp(Number(w.groupsN) || 1, 1, 12);
      return [`<div class="stn ${p ? 'with-plan' : ''}"><div class="stn-main"><p class="phase" data-live="phase"></p><div class="time" data-live="iv"></div><div class="bar"><span data-live="ivbar"></span></div>
        <table class="stn-t"><tbody>${Array.from({ length: n }, (_, i) => `<tr><th>Gruppe ${i + 1}</th><td data-g="${i}"></td></tr>`).join('')}</tbody></table>
        ${ctrl(w, w.startedAt !== null)}<p class="w-state" data-live="ivtotal"></p></div>${p ? `<div class="hall-mini">${hall.boardSvg(p, { crop: true })}</div>` : ''}</div>`, 'stations interval'];
    }
  }
  return ['', ''];
}

// ======================================================================
// Laufende Anzeige (jedes Bild): q(k) sucht data-live="k" im Objekt
// ======================================================================
const lastAgenda = new Map();
// Stundenablauf steuert den Bildschirm (seit 2.30.0): Beginnt eine Phase mit Arbeitsform und/oder „Timer stellen“, wird
// die Arbeitsform auf dem Bildschirm umgestellt und der erste Timer auf die Länge der Phase gesetzt und gestartet (Ende =
// Ende der Phase). Nur beim Wechsel, nicht beim Öffnen mitten in einer Phase – sonst würde eine Änderung von Hand sofort
// wieder überschrieben. Laufen PC und Handy zugleich, setzen beide dieselben Werte (gleicher Stand, kein Konflikt).
const autoAgenda = new Map();
function agendaAuto(w, a) {
  const key = a.state + a.idx, prev = autoAgenda.get(w.id); autoAgenda.set(w.id, key);
  if (prev === undefined || prev === key || a.state !== 'run') return;
  const it = a.items[a.idx], r = a.rows[a.idx]; if (!it || !r) return;
  const mode = MODES[it.mode] ? it.mode : null; if (!mode && !it.timer) return;
  const ws = store.get().screen.widgets, tm = it.timer ? ws.find(x => x.type === 'timer') : null;   // seit 2.41.0 auch der Ei-Timer (Standard bei Arbeitsaufträgen)
  const needMode = mode && ws.some(x => x.type === 'mode' && x.mode !== mode), needTimer = tm && tm.endsAt !== r.to;
  if (!needMode && !needTimer) return;
  store.update(s => s.screen.widgets.forEach(x => {
    if (needMode && x.type === 'mode') x.mode = mode;
    if (needTimer && x.id === tm.id) { x.durationMs = r.to - r.from; x.remainingMs = x.durationMs; x.endsAt = r.to; }
  }));
}
export function live(w, el, q, now, { withSound, muted, st }) {
  if (w.type === 'task') { const b = q('tk'); if (b) fitTask(b); return; }
  if (w.type === 'duty') { if (el.classList.contains('sl-look')) fitDuty(el); return; }
  if (w.type === 'pick') {
    const o = q('pkout'); if (!o) return;
    fitRoles(o);
    if (!w.roll || !o.classList.contains('rolling')) return;
    const snd = withSound && !muted && w.sound !== false;
    if (pickRolling(w, now)) {
      const k = rollStep(w, now); if (o.dataset.k === String(k)) return;
      const first = o.dataset.k === undefined; o.dataset.k = k; o.innerHTML = pickRollHtml(w, pickItems(w), k);
      if (snd && !first) play('tick', 0.3);
      return;
    }
    const items = pickItems(w), by = new Map(items.map(p => [p.id, p])), cur = arr(w.current).map(id => by.get(id)).filter(Boolean);
    o.classList.remove('rolling'); el.classList.remove('rolling'); o.innerHTML = pickWhat(w) === 'roles' ? rolesOut(w, items, w.assign) : pickOut(w, cur);
    o.classList.add('pop'); el.querySelector('.pk-go')?.removeAttribute('disabled');
    if (now - (rollOf(w).start + rollOf(w).dur) < 1500) { pickBurst(o); if (snd) play('success', 0.55); }
    return;
  }
  if (w.type === 'wheel') {
    const g = q('wheel'); if (!g || !w.spin) return;
    const ang = wheelAngle(w, now), done = wheelDone(w, now);
    g.setAttribute('transform', `rotate(${ang.toFixed(2)})`);
    // Klicken des Zeigers bei jedem Feldwechsel; am Ende Fanfare und das gezogene Feld hervorheben
    const n = arr(w.spin.items).length || 1, seg = Math.floor((((-ang % 360) + 360) % 360) / (360 / n));
    const key = spinOf(w).start + ':' + seg, prev = wheelTick.get(w.id);
    if (!done && prev !== undefined && prev !== key && withSound && !muted && w.sound !== false) play('tick', 0.35);
    wheelTick.set(w.id, key);
    if (done && !el.classList.contains('won')) {
      el.classList.remove('spinning'); el.classList.add('won');
      el.querySelector(`.wh-seg[data-i="${w.spin.idx}"]`)?.classList.add('won');
      const r = q('whres'); if (r) { r.textContent = arr(w.spin.items)[w.spin.idx] || ''; r.classList.add('show'); }
      if (withSound && !muted && w.sound !== false && now - (spinOf(w).start + spinOf(w).dur) < 1500) play('success', 0.7);
    }
    return;
  }
  if (w.type === 'calm') { calmTick(w, el, q, now, { withSound, muted }); return; }
  if ((w.type === 'mode' && w.mic) || w.type === 'noise') {
    const lv = levelOf(w, now), zone = noiseTick(w, el, lv, now, { withSound, muted });
    const bar = q('level'); if (bar) bar.style.width = (lv ?? 0).toFixed(0) + '%';
    for (const k of ['meter', 'light']) { const m = q(k); if (m && m.dataset.zone !== zone) m.dataset.zone = zone; }
    const msg = q('msg');
    if (msg) { const t = lv === null ? (usesPhone(w) && !remote.sending ? 'Handy-Mikrofon' : 'Mikrofon aus') : el.classList.contains('too-loud') ? 'Zu laut!' : zone === 'red' ? 'Leiser!' : zone === 'yellow' ? 'Etwas leiser' : 'Gut so!';
      if (msg.textContent !== t) { msg.textContent = t; msg.dataset.zone = zone; } }
    const rt = q('remote');
    if (rt) { const t = remote.sending ? (remote.sendErr || 'Dieses Gerät misst und sendet die Lautstärke. Bildschirm anlassen.') : remoteText(); if (rt.textContent !== t) rt.textContent = t; }
  } else if (w.type === 'agenda') {
    const a = agendaState(w, now), foot = q('agfoot');
    el.querySelectorAll('.ag li').forEach((li, i) => {
      const r = a.rows[i], on = i === a.idx; li.classList.toggle('now', on); li.classList.toggle('past', !!r && now >= r.to);
      const bar = li.querySelector('.ag-bar'); if (bar) bar.style.width = on ? clamp((now - r.from) / (r.to - r.from) * 100, 0, 100) + '%' : '0';
    });
    let t = '';
    if (a.state === 'run') { const r = a.rows[a.idx], left = Math.ceil((r.to - now) / 60000), nx = a.rows[a.idx + 1]; t = `noch ${left} min${nx ? ` · dann: ${nx.text}` : ' · dann ist Schluss'}`; }
    else if (a.state === 'before') t = `beginnt um ${hhmm(new Date(a.rows[0].from))} Uhr`;
    else if (a.state === 'after') t = 'Die Stunde ist vorbei.';
    if (foot && foot.textContent !== t) foot.textContent = t;
    agendaAuto(w, a);
    if (withSound && a.rows.length) { const prev = lastAgenda.get(w.id), key = a.state + a.idx; if (prev !== undefined && prev !== key && a.state !== 'before' && !muted && w.tone && w.tone !== 'none') play(w.tone, 0.8); lastAgenda.set(w.id, key); }
  } else if (w.type === 'stations' && st) {
    const names = stationNames(w), n = names.length, change = st.stage === 'pause', fin = st.stage === 'finished';
    const ph = q('phase'), text = fin ? 'Geschafft!' : change ? 'Wechsel' : `Durchgang ${st.set} von ${n}`; if (ph && ph.textContent !== text) ph.textContent = text;
    el.querySelectorAll('[data-g]').forEach(td => {
      const g = Number(td.dataset.g), at = (g + st.set - 1) % n, t = fin ? '–' : change ? `→ ${names[(at + 1) % n]}` : names[at];
      if (td.textContent !== t) td.textContent = t;
    });
  }
}
export const wantsFrame = w => (w.type === 'pick' && pickRolling(w, clockNow())) || (((w.type === 'mode' && w.mic) || w.type === 'noise' || w.type === 'calm') && (mic.state === 'on' || usesPhone(w))) || (w.type === 'wheel' && !wheelDone(w, clockNow()));

// ======================================================================
// Bedienung
// ======================================================================
document.addEventListener('submit', e => {
  const f = e.target; if (!f.dataset?.wq) return;
  e.preventDefault();
  const name = String(new FormData(f).get('name') || '').trim().slice(0, 30); if (!name) return;
  queueAdd(f.dataset.wq, name);
  requestAnimationFrame(() => document.querySelector(`[data-wq="${CSS.escape(f.dataset.wq)}"] input`)?.focus());
});
function queueAdd(id, name) {
  const w = store.get().screen.widgets.find(x => x.id === id); if (!w) return;
  if (arr(w.items).length >= 30) return toast('Höchstens 30 Einträge in der Warteliste.');
  if (arr(w.items).some(x => x.name === name)) return toast(`${name} steht schon in der Liste.`);
  patch(id, x => { x.items = [...arr(x.items), { id: uid(), name }]; });
}

// Rückgabe true = erledigt (screen.js macht nichts weiter)
export function click(act, w, b) {
  if (!act.startsWith('x-') || !w) return false;
  const id = w.id;
  switch (act) {
    case 'x-draw': {
      const now = clockNow(); if (pickRolling(w, now)) return true;
      const what = pickWhat(w);
      // Gruppe/Rollen: Einteilung wie im Bereich Gruppen anlegen bzw. an die Anwesenheit anpassen, damit die Kinder auf der Karte stehen
      if (what === 'group' || what === 'roles') { const g = pickGroup(w); if (g) groups.ensureTeams(g); }
      const items = pickItems(w); if (!items.length) return toast(what === 'group' || what === 'roles' ? 'Keine Gruppe da.' : 'Niemand zum Ziehen da.'), true;
      const anim = w.anim !== false && !matchMedia('(prefers-reduced-motion: reduce)').matches;
      const roll = anim ? { start: startAt(now), dur: 1700 + Math.round(Math.random() * 500), seed: Math.floor(Math.random() * 1e6) } : null;
      if (what === 'roles') {
        if (!items.some(t => arr(t.memberIds).length)) return toast('In den Gruppen ist noch niemand eingeteilt.'), true;
        const assign = dealRoles(w, items), roles = roleList(w);
        patch(id, x => { x.assign = assign; x.roll = roll; const last = {}; assign.forEach(a => a.a.forEach((pid, i) => { if (pid) last[pid] = roles[i]; })); x.lastRole = last; });
      } else {
        const norep = w.noRepeat !== false;
        let drawn = norep ? arr(w.drawn).filter(d => items.some(p => p.id === d)) : [], pool = items.filter(p => !drawn.includes(p.id));
        if (!pool.length) { drawn = []; pool = items; toast('Alle waren dran – der Topf ist wieder voll.'); }
        const got = fairPick(w, pool, clamp(Number(w.n) || 1, 1, 6)).map(p => p.id);
        patch(id, x => { x.drawn = norep ? [...drawn, ...got] : []; x.current = got; x.roll = roll; remember(x, got); });
      }
      if (!anim && w.sound !== false) play('tick', 0.5);
      return true;
    }
    case 'x-pick-back': {
      const r = arr(w.recent)[Number(b.dataset.i)]; if (!r) return true;
      patch(id, x => {
        x.recent = arr(x.recent).filter((_, i) => i !== Number(b.dataset.i));
        x.drawn = arr(x.drawn).filter(d => d !== r.id);
        if (x.hist?.[r.k]?.[r.id]) { x.hist[r.k] = { ...x.hist[r.k], [r.id]: x.hist[r.k][r.id] - 1 }; }
      });
      toast('Zurückgelegt – wieder im Topf.');
      return true;
    }
    case 'x-pick-reset': patch(id, x => { x.drawn = []; x.current = []; x.roll = null; x.assign = null; }); return true;
    case 'x-pick-what': {
      const what = PICK_WHAT[b.dataset.what] ? b.dataset.what : 'person'; if (what === pickWhat(w) && w.what) return true;
      const [lo, hi] = numRange(w);
      patch(id, x => {
        if (x.src === 'numbers') { x.src = groups.active()?.id || 'animals'; x.lo = lo; x.hi = hi; }
        if ((what === 'group' || what === 'roles') && !groups.byId(x.src)) x.src = groups.active()?.id || x.src;
        x.what = what; x.drawn = []; x.current = []; x.roll = null;
      });
      return true;
    }
    case 'x-wheel-spin': {
      const now = clockNow(); if (!wheelDone(w, now)) return true;           // dreht schon
      const items = wheelPool(w); if (!items.length) return toast('Das Glücksrad hat noch keine Felder.'), true;
      if (w.remove && arr(w.used).length && items.length === wheelAll(w).length && arr(w.used).length >= items.length) toast('Alle waren dran – es geht von vorn los.');
      const idx = Math.floor(Math.random() * items.length), n = items.length, step = 360 / n;
      const from = ((wheelAngle(w, now) % 360) + 360) % 360;
      // Feldmitte unter den Zeiger (oben) bringen, zufällig etwas aus der Mitte, dazu 5–7 volle Umdrehungen
      const inner = (Math.random() - 0.5) * step * 0.7, target = ((360 - (idx * step + step / 2 + inner)) % 360 + 360) % 360;
      const to = from + (5 + Math.floor(Math.random() * 3)) * 360 + ((target - from + 360) % 360);
      const pick = items[idx], all = wheelAll(w);
      patch(id, x => {
        let used = arr(x.used).filter(t => all.includes(t)); if (used.length >= all.length) used = [];
        x.used = x.remove ? [...used, pick] : [];
        x.spin = { items, idx, from, to, start: startAt(now), dur: SPIN_MS + Math.round(Math.random() * 1200) }; x.rot = to % 360;
      });
      return true;
    }
    case 'x-wheel-reset': patch(id, x => { x.used = []; x.spin = null; }); return true;
    case 'x-mode': patch(id, x => { x.mode = b.dataset.mode; }); return true;
    case 'x-mic':
      // Handy (seit 2.32.2): Wer am Handy das Mikrofon startet, misst für alle Geräte – das Objekt stellt sich dabei von
      // selbst auf „Handy als Mikrofon“ um, der Bildschirm am Beamer übernimmt die Lautstärke ohne Umstellen am Zahnrad
      // Umgestellt wird erst, wenn das Mikrofon wirklich läuft (sonst würde der Beamer vergeblich auf das Handy warten)
      if (onPhoneView() && account.loggedIn()) { sendStart().then(() => patch(id, x => { if (remote.sending) x.src = 'phone'; })); return true; }
      micStart().then(() => patch(id, () => {})); return true;
    case 'x-mic-off': micStop(); patch(id, () => {}); return true;
    case 'x-send': sendStart().then(() => patch(id, () => {})); return true;
    case 'x-send-off': micStop(); patch(id, () => {}); return true;
    case 'x-agenda-now': patch(id, x => { x.start = hhmm(new Date(clockNow())); }); return true;
    case 'x-ci-next': {
      const r = checkin.next(w); if (!r.pick) return toast('Für diese Auswahl gibt es keine Check-ins.'), true;
      if (r.reset) toast('Alle Check-ins dieser Auswahl waren dran – es geht von vorn los.');
      patch(id, x => { const keep = r.reset ? [] : arr(x.used).filter(u => u !== r.pick.id); x.prev = x.cur || ''; x.cur = r.pick.id; x.used = [...keep, r.pick.id].slice(-300); });
      return true;
    }
    case 'x-ci-back': if (w.prev || (w.cur && w.fixed)) patch(id, x => { const p = x.prev || ''; x.prev = x.cur; x.cur = p; }); return true;
    case 'x-ci-mode': { const m = checkin.MODES[b.dataset.mode] ? b.dataset.mode : 'wechsel'; if (m !== w.mode) patch(id, x => { x.mode = m; }); return true; }
    case 'x-signal': play(TONES[w.tone] ? w.tone : 'bowl', (w.volume ?? 90) / 100); return true;
    case 'x-duty': {
      const p = dutyPlan(w), d = Number(b.dataset.d) || 1; if (!p.total) return true;
      if (p.cfg.own) patch(id, x => { x.offset = (Number(x.offset) || 0) + d; });
      else store.update(s => { const c = s.duties?.[p.cfg.gid]; if (c) c.base = (Number(c.base) || 0) + d; });
      return true;
    }
    case 'x-queue-done': patch(id, x => { x.items = arr(x.items).filter(i => i.id !== b.dataset.qid); }); return true;
    case 'x-queue-pick': {
      const ps = people(w), has = new Set(arr(w.items).map(i => i.name));
      dialog({ title: 'Wer braucht Hilfe?', submit: null, cancel: 'Fertig', body: `<div class="chip-pick">${ps.map(p => `<button type="button" class="btn ghost sm" data-n="${esc(p.name)}" ${has.has(p.name) ? 'disabled' : ''}>${personHtml(p)}</button>`).join('')}</div>`,
        onOpen: el => el.querySelectorAll('[data-n]').forEach(btn => btn.onclick = () => { queueAdd(id, btn.dataset.n); btn.disabled = true; }) });
      return true;
    }
    case 'x-board-color': patch(id, x => { x.color = b.dataset.c; x.tool = 'pen'; }); return true;
    case 'x-board-size': patch(id, x => { x.size = Number(b.dataset.v); x.tool = 'pen'; }); return true;
    case 'x-board-eraser': patch(id, x => { x.tool = x.tool === 'eraser' ? 'pen' : 'eraser'; }); return true;
    case 'x-board-undo': patch(id, x => { x.strokes = arr(x.strokes).slice(0, -1); }); return true;
    case 'x-board-clear': { const old = arr(w.strokes); patch(id, x => { x.strokes = []; }); toast('Tafel gewischt.', { action: 'Rückgängig', onAction: () => patch(id, x => { x.strokes = old; }) }); return true; }
    case 'x-score': patch(id, x => { const t = x[b.dataset.k] ||= { name: '', pts: 0 }; t.pts = clamp((Number(t.pts) || 0) + Number(b.dataset.d), 0, 999); }); return true;
  }
  return false;
}

// ======================================================================
// Einstellungen: { body, wide?, onOpen?, apply(fd, x) } – Titel, Position und Größe ergänzt screen.js
// ======================================================================
const toneSelect = (name, cur, none = false) => `<span class="tone-row"><select name="${name}" class="select">${none ? `<option value="none" ${cur === 'none' ? 'selected' : ''}>Kein Ton</option>` : ''}${Object.entries(TONES).filter(([k]) => k !== 'none').map(([k, t]) => `<option value="${k}" ${cur === k ? 'selected' : ''}>${t.name}</option>`).join('')}</select><button type="button" class="icon-btn sm" data-tone-test="${name}" aria-label="Probehören" title="Probehören">${icon('play', 14)}</button></span>`;
const bindToneTest = el => el.querySelectorAll('[data-tone-test]').forEach(btn => btn.onclick = () => { const v = el.querySelector(`[name="${btn.dataset.toneTest}"]`).value; if (v !== 'none') play(v, Number(el.querySelector('[name=volume]')?.value ?? 80) / 100); });
const area = (name, label, val, rows = 4, ph = '') => `<label class="field">${label}<textarea name="${name}" class="input" rows="${rows}" placeholder="${esc(ph)}">${esc(val || '')}</textarea></label>`;
const volField = v => `<label class="field">Lautstärke <output>${v} %</output><input type="range" min="0" max="100" step="5" name="volume" value="${v}" oninput="this.previousElementSibling.value=this.value+' %'"></label>`;

// ---------- Einstellungen der Lautstärke (Arbeitsform und Lautstärke-Ampel) ----------
const secOpts = (list, cur) => list.map(v => `<option value="${v}" ${Number(cur) === v ? 'selected' : ''}>${v < 60 ? `${v} Sekunde${v === 1 ? '' : 'n'}` : `${v / 60} Minute${v === 60 ? '' : 'n'}`}</option>`).join('');
const srcSelect = w => `<label class="field">Mikrofon<select name="src" class="select"><option value="here" ${usesPhone(w) ? '' : 'selected'}>Mikrofon dieses Geräts</option><option value="phone" ${usesPhone(w) ? 'selected' : ''}>Handy als Mikrofon (über das Konto)</option></select></label>
  <p class="muted small-text" data-src-hint ${usesPhone(w) ? '' : 'hidden'}>Auf PC und Handy mit demselben Konto anmelden. Auf dem Handy den Bildschirm öffnen und bei diesem Objekt „Dieses Gerät als Mikrofon“ tippen, das Handy offen liegen lassen. Übertragen wird nur die Lautstärke als Zahl – verschlüsselt, etwa jede Sekunde. Ton und Anzeige kommen vom PC.</p>`;
const levelPreview = () => `<label class="field">Eingang auf diesem Gerät<span class="tone-row"><select name="micdev" class="select" data-micdev><option value="">Standard des Geräts</option></select></span><small class="muted" data-micdev-hint hidden>Namen erscheinen, sobald das Mikrofon einmal freigegeben ist („Messen“).</small></label><div class="nz-prev"><span>Jetzt gemessen</span><span class="md-bar"><i data-prev-level></i></span><output data-prev-val>–</output><button type="button" class="btn ghost sm" data-prev-mic>${icon('mic', 14)} Messen</button></div>`;
const limitSlider = (name, label, val, color) => `<label class="field nz-lim" style="--c:${color}"><span>${label} <output>${val}</output></span><input type="range" min="10" max="95" step="1" name="${name}" value="${val}" oninput="this.parentElement.querySelector('output').value=this.value"></label>`;
const alarmFields = w => `<fieldset class="nz-set"><legend>Wenn es zu laut ist</legend>
    <label class="field">Zu laut gilt, wenn es so lange über der Grenze ist<select name="delay" class="select">${secOpts([1, 2, 3, 5, 8, 10, 15], opt(w, 'delay'))}</select></label>
    <label class="check"><input type="checkbox" name="flash" ${opt(w, 'flash') !== false ? 'checked' : ''}> Rot aufleuchten und groß „Zu laut!“ zeigen</label>
    <label class="check"><input type="checkbox" name="alarm" ${w.alarm ? 'checked' : ''}> Ton spielen</label>
    <div class="two"><label class="field">Ton${toneSelect('tone', TONES[w.tone] ? w.tone : opt(w, 'tone'))}</label>${volField(opt(w, 'volume'))}</div>
    <label class="field">Ton höchstens alle<select name="pause" class="select">${secOpts([5, 10, 20, 30, 60, 120], opt(w, 'pause'))}</select></label></fieldset>
  <p class="muted small-text">Das Mikrofon wird nur ausgewertet – nichts wird aufgenommen oder gespeichert. Der Browser fragt beim ersten Start nach der Freigabe.</p>`;
function readAlarm(fd, x) {
  x.src = fd.get('src') === 'phone' ? 'phone' : 'here';
  x.delay = clamp(Number(fd.get('delay')) || 3, 1, 15); x.pause = clamp(Number(fd.get('pause')) || 20, 5, 120);
  x.flash = fd.get('flash') === 'on'; x.alarm = fd.get('alarm') === 'on';
  x.tone = TONES[fd.get('tone')] ? String(fd.get('tone')) : 'quiet'; x.volume = clamp(Number(fd.get('volume')), 0, 100);
}
// Im Fenster: gemessene Lautstärke laufend zeigen, damit sich die Grenze passend einstellen lässt
function noiseDialog(el) {
  bindToneTest(el);
  const src = el.querySelector('[name=src]'), hint = el.querySelector('[data-src-hint]'), micBtn = el.querySelector('[data-prev-mic]');
  const sync = () => { hint.hidden = src.value !== 'phone'; micBtn.style.display = src.value === 'phone' || mic.state === 'on' ? 'none' : ''; };
  src.onchange = sync; sync();
  const devSel = el.querySelector('[data-micdev]'), devHint = el.querySelector('[data-micdev-hint]');
  const fill = () => micDeviceOptions(devSel).then(noNames => { devHint.hidden = !noNames; });
  fill();
  devSel.onchange = async () => {
    try { devSel.value ? localStorage.setItem(MIC_DEV_KEY, devSel.value) : localStorage.removeItem(MIC_DEV_KEY); } catch { /* egal */ }
    if (mic.state === 'on') { const was = remote.sending; micStop(); if (was) await sendStart(); else await micStart(); sync(); }
  };
  micBtn.onclick = () => micStart().then(() => { sync(); fill(); });
  const bar = el.querySelector('[data-prev-level]'), val = el.querySelector('[data-prev-val]');
  const t = setInterval(() => {
    if (!el.isConnected) return clearInterval(t);
    const phone = src.value === 'phone' && !remote.sending;
    if (phone) wantRemote(clockNow());
    const lv = phone ? remoteLevel() : mic.state === 'on' ? micRead() : null;
    bar.style.width = (lv ?? 0).toFixed(0) + '%'; val.value = lv === null ? '–' : Math.round(lv);
  }, 100);
}

export function settings(w, { durField, readDur, toneFields, readTone }) {
  switch (w.type) {
    case 'wheel': {
      const list = groups.list(), presetOpts = Object.entries(WHEEL_PRESETS).map(([k, v]) => `<option value="${k}" ${w.preset === k ? 'selected' : ''}>${v.name}</option>`).join('');
      return { body: `<label class="field">Wofür ist das Rad?<select name="preset" class="select">${presetOpts}</select></label>
        <div data-wh-items ${w.preset === 'gruppe' ? 'hidden' : ''}>${area('items', 'Felder <small class="muted">(eine Zeile je Feld, 2–40 Felder; Texte lassen sich einfügen)</small>', w.items, 8)}</div>
        <div data-wh-group ${w.preset === 'gruppe' ? '' : 'hidden'}><label class="field">Lerngruppe<select name="src" class="select">${list.map(g => `<option value="${esc(g.id)}" ${(w.src || groups.active()?.id) === g.id ? 'selected' : ''}>${esc(g.name)} (${g.students.length})</option>`).join('')}</select></label>
          <p class="muted small-text">Es stehen nur Kinder auf dem Rad, die im Bereich Gruppen nicht als „fehlt heute“ markiert sind.</p></div>
        <label class="check"><input type="checkbox" name="remove" ${w.remove ? 'checked' : ''}> Gezogene Felder herausnehmen, bis alle einmal dran waren</label>
        <label class="check"><input type="checkbox" name="sound" ${w.sound !== false ? 'checked' : ''}> Klicken beim Drehen und Ton am Ende</label>
        <p class="muted small-text">Wähle eine Vorlage und passe die Felder an – die Vorlage füllt die Liste neu. Gedreht wird mit einem Klick bzw. Tippen aufs Rad.</p>`,
        onOpen: el => {
          const sel = el.querySelector('[name=preset]'), ta = el.querySelector('[name=items]');
          sel.onchange = () => {
            const p = WHEEL_PRESETS[sel.value]; el.querySelector('[data-wh-items]').hidden = sel.value === 'gruppe'; el.querySelector('[data-wh-group]').hidden = sel.value !== 'gruppe';
            if (p && sel.value !== 'gruppe') ta.value = p.items.join('\n');
            const lab = el.querySelector('[name=label]'); if (lab && (/^Glücksrad( – .*)?$/.test(lab.value.trim()) || !lab.value.trim())) lab.value = 'Glücksrad – ' + (p?.name || '');
          };
        },
        apply: (fd, x) => {
          const preset = WHEEL_PRESETS[fd.get('preset')] ? String(fd.get('preset')) : 'eigene';
          const items = lines(fd.get('items'), 40, 60);
          if (preset !== 'gruppe' && items.length < 2) throw new Error('Bitte mindestens zwei Felder eintragen – eine Zeile je Feld.');
          const changed = preset !== x.preset || items.join('\n') !== String(x.items || '') || (preset === 'gruppe' && String(fd.get('src')) !== x.src);
          x.preset = preset; x.items = items.join('\n'); if (preset === 'gruppe') x.src = String(fd.get('src') || '');
          x.remove = fd.get('remove') === 'on'; x.sound = fd.get('sound') === 'on';
          if (!x.label || /^Glücksrad( – .*)?$/.test(x.label)) x.label = 'Glücksrad – ' + (preset === 'gruppe' ? groups.byId(x.src)?.name || 'Lerngruppe' : WHEEL_PRESETS[preset].name);
          if (changed || !x.remove) { x.used = []; x.spin = null; }
        } };
    }
    case 'pick': {
      const what = pickWhat(w), [lo, hi] = numRange(w), list = groups.list(), gsel = pickGroup(w)?.id;
      const opt = (v, l, on) => `<option value="${esc(v)}" ${on ? 'selected' : ''}>${esc(l)}</option>`;
      return { body: `<label class="field">Was wird gezogen?<select name="what" class="select">${Object.entries(PICK_WHAT).map(([k, [l]]) => opt(k, { person: 'Person (ein Kind)', group: 'Gruppe bzw. Team', roles: 'Rollen in den Gruppen verteilen', number: 'Zahl' }[k] || l, k === what)).join('')}</select></label>
        <div data-pk="person" ${what === 'person' ? '' : 'hidden'}><div class="two"><label class="field">Aus welcher Liste?<select name="psrc" class="select">${list.map(g => opt(g.id, `${g.name} (${g.students.length})`, w.src === g.id)).join('')}${opt('animals', 'Tiere des Kartenquiz', w.src === 'animals' || w.src === 'numbers')}</select></label>
          <label class="field">Anzahl Tiere<input class="input" type="number" name="count" min="1" max="40" value="${clamp(Number(w.count) || 16, 1, 40)}"></label></div>
          <p class="muted small-text">Es zählen nur Kinder, die im Bereich Gruppen nicht als „fehlt heute“ markiert sind. Mit Tieren steht kein Name am Beamer.</p></div>
        <div data-pk="group roles" ${what === 'group' || what === 'roles' ? '' : 'hidden'}><label class="field">Lerngruppe<select name="gsrc" class="select">${list.map(g => opt(g.id, `${g.name} (${g.students.length})`, gsel === g.id)).join('')}</select></label>
          <p class="muted small-text">Gelost wird unter den Gruppen bzw. Teams aus dem Bereich Gruppen – mit den anwesenden Kindern darunter. Gibt es noch keine Einteilung, stehen nur die Nummern zur Wahl.</p></div>
        <div data-pk="roles" ${what === 'roles' ? '' : 'hidden'}><label class="field">Rollen <small class="muted">(eine Zeile je Rolle, 2–8)</small><textarea class="input" name="roles" rows="4">${esc(roleList(w).join('\n'))}</textarea></label>
          <p class="muted small-text">Jede Gruppe bekommt jede Rolle einmal. Hat eine Gruppe mehr Kinder als Rollen, stehen die übrigen darunter; niemand bekommt dieselbe Rolle wie beim letzten Mal, wenn es sich vermeiden lässt.</p></div>
        <div data-pk="number" ${what === 'number' ? '' : 'hidden'}><div class="two"><label class="field">von<input class="input" type="number" name="lo" step="1" value="${lo}"></label><label class="field">bis<input class="input" type="number" name="hi" step="1" value="${hi}"></label></div>
          <p class="muted small-text">Höchstens 1000 Zahlen, z. B. 1 bis 1000.</p></div>
        <label class="field">Wie viele auf einmal?<select name="n" class="select">${[1, 2, 3, 4, 5, 6].map(n => `<option ${Number(w.n) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <label class="check"><input type="checkbox" name="norep" ${w.noRepeat !== false ? 'checked' : ''}> Ohne Wiederholung – wer gezogen wurde, kommt erst wieder dran, wenn alle an der Reihe waren</label>
        <label class="check"><input type="checkbox" name="fair" ${w.fair !== false ? 'checked' : ''}> Faire Auswahl über mehrere Stunden – wer seltener dran war, kommt eher dran</label>
        <p class="muted small-text"><input type="hidden" name="histreset" value="0"><button type="button" class="link" data-hist-reset>Zählung und „Zuletzt“ zurücksetzen</button></p>
        <label class="check"><input type="checkbox" name="anim" ${w.anim !== false ? 'checked' : ''}> Vor dem Ergebnis kurz mischen</label>
        <label class="check"><input type="checkbox" name="sound" ${w.sound !== false ? 'checked' : ''}> Klicken beim Mischen und Ton am Ende</label>`,
        onOpen: el => { const sel = el.querySelector('[name=what]'), upd = () => el.querySelectorAll('[data-pk]').forEach(d => { d.hidden = !d.dataset.pk.split(' ').includes(sel.value); }); sel.onchange = upd; upd();
          const hr = el.querySelector('[data-hist-reset]'); hr.onclick = () => { el.querySelector('[name=histreset]').value = '1'; hr.textContent = 'Wird beim Speichern zurückgesetzt ✓'; }; },
        apply: (fd, x) => {
          const nw = PICK_WHAT[fd.get('what')] ? String(fd.get('what')) : 'person', old = pickWhat(x), [olo, ohi] = numRange(x);
          let src = x.src === 'numbers' ? groups.active()?.id || 'animals' : x.src, lo = olo, hi = ohi;
          if (nw === 'person') src = String(fd.get('psrc') || 'animals');
          if (nw === 'group' || nw === 'roles') src = String(fd.get('gsrc') || src);
          if (nw === 'roles') { const rl = lines(fd.get('roles'), 8, 24); if (rl.length < 2) throw new Error('Bitte mindestens zwei Rollen eintragen – eine Zeile je Rolle.'); x.roleList = rl; }
          if (nw === 'number') {
            lo = Math.round(Number(fd.get('lo'))); hi = Math.round(Number(fd.get('hi')));
            if (String(fd.get('lo')).trim() === '' || String(fd.get('hi')).trim() === '' || !Number.isFinite(lo) || !Number.isFinite(hi)) throw new Error('Bitte bei „von“ und „bis“ ganze Zahlen eintragen.');
            if (hi < lo) [lo, hi] = [hi, lo];
            if (hi === lo) throw new Error('Bitte mindestens zwei Zahlen zur Wahl stellen, z. B. 1 bis 6.');
            if (hi - lo > 999) throw new Error('Höchstens 1000 Zahlen auf einmal, z. B. 1 bis 1000.');
          }
          const count = clamp(Math.round(Number(fd.get('count'))) || 16, 1, 40);
          const changed = nw !== old || src !== x.src || lo !== olo || hi !== ohi || (src === 'animals' && count !== x.count);
          Object.assign(x, { what: nw, src, lo, hi, count, n: clamp(Number(fd.get('n')) || 1, 1, 6), noRepeat: fd.get('norep') === 'on', fair: fd.get('fair') === 'on', anim: fd.get('anim') === 'on', sound: fd.get('sound') === 'on' });
          if (changed || !x.noRepeat) { x.drawn = []; if (changed) { x.current = []; x.assign = null; } x.roll = null; }
          if (fd.get('histreset') === '1') { x.hist = {}; x.recent = []; }
        } };
    }
    case 'mode': return { wide: true, body: `<label class="check"><input type="checkbox" name="mic" ${w.mic ? 'checked' : ''}> Lautstärke-Ampel unter der Arbeitsform zeigen</label>
      <div data-noise-opts ${w.mic ? '' : 'hidden'}>${srcSelect(w)}
      <fieldset class="nz-set"><legend>Ab wann ist es zu laut? <small class="muted">(je Arbeitsform; links strenger, rechts großzügiger)</small></legend>
        ${levelPreview()}
        ${Object.keys(MODES).map(k => limitSlider('lim_' + k, MODES[k].name, limitFor(w, k), MODES[k].color)).join('')}
        <p class="muted small-text">Gelb leuchtet es 10 Punkte unter der Grenze. <button type="button" class="link" data-lim-reset>Vorgaben wiederherstellen</button></p></fieldset>
      ${alarmFields(w)}</div>`,
      onOpen: el => { const box = el.querySelector('[name=mic]'); box.onchange = () => { el.querySelector('[data-noise-opts]').hidden = !box.checked; };
        el.querySelector('[data-lim-reset]').onclick = () => Object.keys(MODES).forEach(k => { const i = el.querySelector(`[name=lim_${k}]`); i.value = MODES[k].limit; i.dispatchEvent(new Event('input')); });
        noiseDialog(el); },
      apply: (fd, x) => { x.mic = fd.get('mic') === 'on'; if (fd.has('lim_stille')) { x.limits = Object.fromEntries(Object.keys(MODES).map(k => [k, clamp(Number(fd.get('lim_' + k)) || MODES[k].limit, 10, 95)])); x.adj = 0; } readAlarm(fd, x); if (!x.mic && !remote.sending) micStop(); } };
    case 'noise': return { wide: true, body: `${srcSelect(w)}
      <fieldset class="nz-set"><legend>Ab wann ist es zu laut?</legend>${levelPreview()}
        ${limitSlider('limit', 'Grenze (Rot)', limitOf(w), '#d0453a')}
        <label class="field">Gelb schon <output>${warnOf(w)}</output> Punkte vorher<input type="range" min="3" max="30" step="1" name="warn" value="${warnOf(w)}" oninput="this.parentElement.querySelector('output').value=this.value"></label></fieldset>
      ${alarmFields(w)}`,
      onOpen: noiseDialog,
      apply: (fd, x) => { x.limit = clamp(Number(fd.get('limit')) || 60, 10, 95); x.warn = clamp(Number(fd.get('warn')) || 10, 3, 30); readAlarm(fd, x); } };
    case 'calm': return { wide: true, body: `<label class="field">Welt<select name="scene" class="select"><option value="ocean" ${w.scene !== 'space' ? 'selected' : ''}>Ozean – Fische und andere Meeresbewohner</option><option value="space" ${w.scene === 'space' ? 'selected' : ''}>Weltall – Aliens, Raumschiffe und mehr</option></select></label>
      ${srcSelect(w)}<fieldset class="nz-set"><legend>Ab wann ist es zu laut?</legend>${levelPreview()}${limitSlider('limit', 'Grenze', calmLimit(w), '#d0453a')}</fieldset>
      <div class="two"><label class="field">Ein neuer Bewohner alle<select name="every" class="select">${[4, 6, 8, 10, 15, 20, 30, 45, 60].map(v => `<option value="${v}" ${Number(w.every || 8) === v ? 'selected' : ''}>${v} Sekunden Ruhe</option>`).join('')}</select></label>
        <label class="field">Höchstens<select name="max" class="select">${[6, 8, 10, 12, 14, 16, 20].map(v => `<option value="${v}" ${Number(w.max || 14) === v ? 'selected' : ''}>${v} Bewohner</option>`).join('')}</select></label></div>
      <div class="two"><label class="field">Wird es zu laut<select name="flee" class="select"><option value="all" ${w.flee !== 'some' ? 'selected' : ''}>verschwinden alle</option><option value="some" ${w.flee === 'some' ? 'selected' : ''}>verschwindet die Hälfte</option></select></label>
        <label class="field">nach<select name="delay" class="select">${[0.5, 1, 2, 3, 5].map(v => `<option value="${v}" ${Number(w.delay ?? 1) === v ? 'selected' : ''}>${String(v).replace('.', ',')} s zu laut</option>`).join('')}</select></label></div>
      <fieldset class="nz-set"><legend>Signalton</legend><label class="check"><input type="checkbox" name="alarm" ${w.alarm !== false ? 'checked' : ''}> Ton spielen, wenn sie wegen Lärm verschwinden</label>
        <div class="two"><label class="field">Ton${toneSelect('tone', calmTone(w))}</label>${volField(Number(w.volume ?? 80))}</div>
        <p class="muted small-text">Eigene Leise-Töne, anders als Timer-Ende und Ruhezeichen: „Leiser bitte (Kalimba)“, „Psst“, „Sonar mit Echo“, „Weltraum-Schimmer“.</p></fieldset>
      <p class="muted small-text">Das Mikrofon wird nur ausgewertet – nichts wird aufgenommen oder gespeichert. Das Gerät, das misst, zählt die Bewohner; alle anderen Geräte mit demselben Konto zeigen denselben Stand (meist unter 1 s später). „Handy als Mikrofon“: Auf dem Handy dieses Objekt öffnen und „Hier messen“ tippen. Der Ton erklingt auf den anzeigenden Geräten, wenn dort „Töne an“ eingeschaltet ist.</p>`,
      onOpen: noiseDialog,
      apply: (fd, x) => { if ((fd.get('scene') === 'space' ? 'space' : 'ocean') !== (x.scene === 'space' ? 'space' : 'ocean')) { x.cn = 0; x.cfled = null; } x.scene = fd.get('scene') === 'space' ? 'space' : 'ocean'; x.src = fd.get('src') === 'phone' ? 'phone' : 'here'; x.limit = clamp(Number(fd.get('limit')) || 55, 10, 95);
        x.every = clamp(Number(fd.get('every')) || 8, 3, 120); x.max = clamp(Number(fd.get('max')) || 14, 3, 20); x.flee = fd.get('flee') === 'some' ? 'some' : 'all'; x.delay = clamp(Number(fd.get('delay')) || 1, 0.5, 10);
        x.alarm = fd.get('alarm') === 'on'; x.tone = TONES[fd.get('tone')] ? String(fd.get('tone')) : 'quiet'; x.toneChosen = true; x.volume = clamp(Number(fd.get('volume')), 0, 100); } };
    case 'task': return { wide: true, body: `<div class="two">${area('must', 'Pflicht <small class="muted">(eine Zeile je Schritt; „6. …“ übernimmt die Nummer aus dem Hilfeheft)</small>', w.must, 6, 'Werkstück anreißen\nSägen\nKanten feilen')}${area('material', 'Material und Werkzeug <small class="muted">(eine Zeile je Teil)</small>', w.material, 6, 'Feinsäge\nSchraubzwinge')}</div>
      <div class="two">${area('extra', 'Zusatz <small class="muted">(für Schnelle)</small>', w.extra, 3)}${area('help', 'Hilfe', w.help, 3, 'Hilfeheft Seite 4\nErst Partner fragen')}</div>
      <label class="check"><input type="checkbox" name="pics" ${w.pics !== false ? 'checked' : ''}> Bilder zu Material und Werkzeug zeigen</label>
      <p class="muted small-text">Die App erkennt das Werkzeug am Wort, z. B. Raspel, Feile, Feinsäge, Laubsäge, Schraubstock, Schraubzwinge, Winkel, Stahlmaßstab, Bleistift, Schablone, Schleifpapier, Tischbohrmaschine, Bohrer, Hammer, Leim, Pinsel, Schutzbrille, Vorstecher, Rundstab, Brett, Laptop. Die Schrift passt sich der Größe der Karte an.</p>`,
      apply: (fd, x) => { for (const k of ['must', 'extra', 'material', 'help']) x[k] = lines(fd.get(k), 12, 160).join('\n'); x.pics = fd.get('pics') === 'on'; } };
    case 'agenda': {
      const modeOpts = v => `<option value="">–</option>${Object.entries(MODES).map(([k, m]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${m.name}</option>`).join('')}`;
      const row = (it = {}) => `<div class="ag-row"><input class="input" type="number" name="ag_min" min="1" max="300" value="${esc(it.min || 10)}" aria-label="Minuten"><input class="input" name="ag_text" maxlength="70" value="${esc(it.text || '')}" placeholder="Name der Phase" aria-label="Name"><select class="select" name="ag_mode" aria-label="Arbeitsform">${modeOpts(it.mode)}</select><label class="check ag-tchk" title="Den ersten Timer auf dem Bildschirm auf die Länge der Phase stellen und starten"><input type="checkbox" name="ag_timer" ${it.timer ? 'checked' : ''}> Timer</label><button type="button" class="icon-btn sm" data-ag-del aria-label="Phase entfernen">${icon('trash', 14)}</button></div>`;
      return { wide: true, body: `<label class="field">Beginn <small class="muted">(leer = mit „Jetzt beginnen“ starten)</small><input class="input" type="time" name="start" value="${esc(w.start || '')}"></label>
        <div class="field">Phasen <small class="muted">(Minuten, Name, Arbeitsform, Timer)</small><div class="ag-rows" data-ag-rows>${arr(w.items).map(it => row(it)).join('')}</div><button type="button" class="btn ghost sm" data-ag-add>${icon('plus', 14)} Phase</button></div>
        <p class="muted small-text">Beim Wechsel in eine Phase mit Arbeitsform stellt sich die Arbeitsform auf dem Bildschirm um; mit „Timer“ läuft der erste Timer des Bildschirms (Digital oder Kreis, sonst das Ei) bis zum Ende der Phase.</p>
        <label class="field">Ton beim Phasenwechsel${toneSelect('tone', w.tone || 'none', true)}</label>`,
      onOpen: el => {
        bindToneTest(el);
        const box = el.querySelector('[data-ag-rows]');
        const renum = () => box.querySelectorAll('.ag-row').forEach((r, i) => { r.querySelector('[type=checkbox]').name = 'ag_timer_' + i; });
        const bind = r => { r.querySelector('[data-ag-del]').onclick = () => { if (box.children.length > 1) { r.remove(); renum(); } }; };
        box.querySelectorAll('.ag-row').forEach(bind); renum();
        el.querySelector('[data-ag-add]').onclick = () => { if (box.children.length >= 14) return; box.insertAdjacentHTML('beforeend', row({ min: 10 })); bind(box.lastElementChild); renum(); box.lastElementChild.querySelector('[name=ag_text]').focus(); };
      },
      apply: (fd, x) => {
        const mins = fd.getAll('ag_min'), texts = fd.getAll('ag_text'), modes = fd.getAll('ag_mode');
        const items = mins.map((m, i) => ({ min: clamp(Math.round(Number(m)) || 0, 0, 300), text: String(texts[i] || '').trim().slice(0, 70) || 'Phase', mode: MODES[modes[i]] ? String(modes[i]) : '', timer: fd.get('ag_timer_' + i) === 'on' }))
          .filter(i => i.min > 0).map(i => ({ min: i.min, text: i.text, ...(i.mode ? { mode: i.mode } : {}), ...(i.timer ? { timer: true } : {}) }));
        if (!items.length) throw new Error('Bitte mindestens eine Phase mit Minuten eintragen.');
        x.items = items; x.start = /^\d{1,2}:\d{2}$/.test(fd.get('start')) ? String(fd.get('start')) : ''; x.tone = String(fd.get('tone'));
      } };
    }
    case 'checkin': {
      const opt = (o, cur) => Object.entries(o).map(([k, l]) => `<option value="${k}" ${cur === k ? 'selected' : ''}>${l}</option>`).join('');
      return { wide: true, body: `<div class="two"><label class="field">Welche Check-ins zieht „Zufall“?<select name="ci_mode" class="select">${opt(checkin.MODES, checkin.MODES[w.mode] ? w.mode : 'wechsel')}</select></label>
          <label class="field">Fachfragen<select name="ci_fach" class="select">${opt(checkin.FACH, w.fach || 'alle')}</select></label></div>
        <label class="check"><input type="checkbox" name="ci_norep" ${w.noRepeat !== false ? 'checked' : ''}> Nicht wiederholen, bis alle einmal dran waren</label>
        ${area('ci_own', 'Eigene Check-ins <small class="muted">(eine Zeile je Check-in; „Frage | A | B“ wird zu Entweder – oder)</small>', w.own, 4, 'Was war dein Highlight am Wochenende?\nWas lieber? | Kakao | Tee')}
        <div class="ci-chooser"><div class="two"><label class="field">Kategorie<select name="ci_cat" class="select">${Object.entries(checkin.KINDS).map(([k, kd]) => { const n = checkin.pool({ ...w, fach: 'alle' }, [k]).length; return n ? `<option value="${k}" ${(checkin.byId(w, w.cur)?.kind || 'skala') === k ? 'selected' : ''}>${esc(kd.name)} (${n})</option>` : ''; }).join('')}</select></label>
          <div class="field"><span>Check-in wählen</span><button type="button" class="btn ghost" data-ci-rand>${icon('dice', 16)} Zufällig aus der Kategorie</button></div></div>
          <input type="hidden" name="ci_pick" value=""><div class="ci-tiles" data-ci-tiles></div>
          <p class="muted small-text" data-ci-chosen>Antippen wählt den Check-in; „Speichern“ zeigt ihn.</p></div>
        <details class="ci9-manage"><summary><b>9er-Skalen mit eigenen Bildern</b> <span class="muted" data-ci9-n></span></summary>
          <p class="muted small-text">Die Bilder bleiben privat in deinem Konto (verschlüsselt) und sind auf allen deinen Geräten da – nicht öffentlich in der App.</p>
          <ul class="ci9-list" data-ci9-list></ul>
          <label class="btn ghost sm ci9-add">${icon('plus', 14)} Bild hinzufügen<input type="file" accept="image/*" multiple hidden data-ci9-add></label></details>
        <label class="check"><input type="checkbox" name="ci_reset"> Gezogene zurücksetzen (alle wieder neu)</label>
        <p class="muted small-text">„Abwechselnd“ folgt der Regel aus der Planung: Stimmungsbild (Skala 1–5) und Fragen-Check-in wechseln sich ab. Check-ins mit Material (Tierkarten, Klammerkarten) kommen nur, wenn „Mit Material“ oder „Alle“ gewählt ist. Die Knöpfe oben am Objekt stellen die Auswahl schnell um.</p>`,
        onOpen: el => {
          const cat = el.querySelector('[name=ci_cat]'), box = el.querySelector('[data-ci-tiles]'), pick = el.querySelector('[name=ci_pick]'), info = el.querySelector('[data-ci-chosen]');
          const thumb = c => { const n = c.img || c.imgA; return n ? (checkin.isOwnImg(n) ? images.imgTag(n) : `<img src="${checkin.imgUrl(n)}" alt="">`) : `<span class="ci-emo">${c.emo || [c.emoA, c.emoB].filter(Boolean).join('') || '💬'}</span>`; };
          const choose = id => { pick.value = id; box.querySelectorAll('[data-ci-id]').forEach(b => b.classList.toggle('on', b.dataset.ciId === id)); const c = checkin.byId(w, id); info.textContent = c ? `Gewählt: ${c.q}${c.a ? ` – ${c.a} oder ${c.b}` : ''}` : ''; };
          const fill = () => { const list = checkin.pool({ ...w, fach: 'alle' }, [cat.value]); box.innerHTML = list.map(c => `<button type="button" class="ci-tile" data-ci-id="${esc(c.id)}" title="${esc(c.q)}">${thumb(c)}<small>${esc(c.a ? `${c.a} / ${c.b}` : c.q)}</small></button>`).join(''); images.hydrate(box); if (pick.value) choose(pick.value); };
          cat.onchange = fill; fill();
          // 9er-Skalen verwalten (seit 2.59.0): Bild hinzufügen, Frage, Stufen, löschen – sofort im Konto
          const l9 = el.querySelector('[data-ci9-list]'), n9 = el.querySelector('[data-ci9-n]');
          const draw9 = () => { const xs = store.get().ci9 || []; n9.textContent = xs.length ? `(${xs.length})` : '';
            l9.innerHTML = xs.map(x => `<li data-ci9="${esc(x.id)}">${images.imgTag(x.img, 'ci9-thumb')}<input class="input sm" data-ci9-q maxlength="120" value="${esc(x.q)}" placeholder="Frage, z. B. Welches Schaf bist du heute?"><select class="select sm" data-ci9-n>${[5, 9].map(k => `<option value="${k}" ${k === x.n ? 'selected' : ''}>1–${k}</option>`).join('')}</select><button type="button" class="icon-btn sm" data-ci9-del title="Entfernen">${icon('trash', 14)}</button></li>`).join('');
            images.hydrate(l9); };
          const upd9 = (id, fn) => store.update(st => { const x = (st.ci9 ||= []).find(y => y.id === id); if (x) fn(x, st); });
          draw9();
          l9.onchange = e => { const li = e.target.closest('[data-ci9]'); if (!li) return; const v = e.target.value;
            if (e.target.matches('[data-ci9-q]')) upd9(li.dataset.ci9, x => { x.q = v.trim().slice(0, 120); });
            if (e.target.matches('[data-ci9-n]')) upd9(li.dataset.ci9, x => { x.n = Number(v) === 5 ? 5 : 9; });
            fill(); };
          l9.onclick = e => { const b = e.target.closest('[data-ci9-del]'); if (!b) return; const id = b.closest('[data-ci9]').dataset.ci9;
            store.update(st => { st.ci9 = (st.ci9 || []).filter(y => y.id !== id); }); draw9(); fill(); };
          el.querySelector('[data-ci9-add]').onchange = async e => {
            for (const f of [...e.target.files].slice(0, 20)) {
              try { const r = await images.addKeep(f, 1000); store.update(st => { const xs = (st.ci9 ||= []); if (!xs.some(y => y.img === r.id)) xs.push({ id: uid(), img: r.id, q: '', n: 9 }); });   /* schon angelegt (z. B. vorbereitet): nur das Bild ergänzen */ }
              catch (err) { toast(err.message, { kind: 'warn' }); }
            }
            e.target.value = ''; draw9(); fill();
          };
          box.onclick = e => { const b = e.target.closest('[data-ci-id]'); if (b) choose(b.dataset.ciId); };
          el.querySelector('[data-ci-rand]').onclick = () => { const list = checkin.pool({ ...w, fach: 'alle' }, [cat.value]).filter(c => c.id !== w.cur && c.id !== pick.value); if (!list.length) return; const c = list[Math.floor(Math.random() * list.length)]; choose(c.id); box.querySelector(`[data-ci-id="${CSS.escape(c.id)}"]`)?.scrollIntoView({ block: 'nearest' }); };
        },
        apply: (fd, x) => {
          x.mode = checkin.MODES[fd.get('ci_mode')] ? String(fd.get('ci_mode')) : 'wechsel';
          x.fach = checkin.FACH[fd.get('ci_fach')] ? String(fd.get('ci_fach')) : 'alle';
          x.noRepeat = fd.get('ci_norep') === 'on';
          x.own = String(fd.get('ci_own') || '').split(/\n/).map(l => l.trim()).filter(Boolean).slice(0, 60).map(l => l.slice(0, 160)).join('\n');
          if (fd.get('ci_reset') === 'on') x.used = [];
          const pick = String(fd.get('ci_pick') || '');
          if (pick && checkin.byId(x, pick)) { x.prev = x.cur || ''; x.cur = pick; x.used = [...arr(x.used).filter(u => u !== pick), pick]; }
        } };
    }
    case 'signal': return { body: `<label class="field">Ton${toneSelect('tone', w.tone || 'bowl')}</label>${volField(w.volume ?? 90)}`, onOpen: bindToneTest,
      apply: (fd, x) => { x.tone = String(fd.get('tone')); x.volume = clamp(Number(fd.get('volume')), 0, 100); } };
    case 'duty': {
      const c = dutyCfg(w);
      return { body: `${srcField(w)}${area('duties', 'Dienste <small class="muted">(je Zeile ein Dienst; Zahl am Ende = Anzahl Kinder bei „feste Anzahl“; feste Einteilung mit Doppelpunkt: „Saugdienst: Filip, Tom“)</small>', dutyText(c.list), 6, 'Saugdienst: Filip, Maximilian, Farzam\nWerkzeugdienst 3\nMaschinendienst 2\nLagerraumdienst 3')}
        <label class="field">Verteilung<select name="split" class="select"><option value="all" ${c.split !== 'count' ? 'selected' : ''}>alle Kinder, gleich viele je Dienst – „Weiter“: jede Gruppe zum nächsten Dienst</option><option value="count" ${c.split === 'count' ? 'selected' : ''}>feste Anzahl je Dienst (Zahl am Ende), reihum die Nächsten</option></select></label>
        <div data-duty-rot ${groups.byId(w.src) ? '' : 'hidden'}><div class="two"><label class="field">Wechsel<select name="rot" class="select">${Object.entries(DUTY_ROT).map(([k, l]) => `<option value="${k}" ${c.rot === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <label class="field" data-duty-day>am<select name="day" class="select">${[1, 2, 3, 4, 5].map(d => `<option value="${d}" ${Number(c.day) === d ? 'selected' : ''}>${WDAYS[d]}</option>`).join('')}</select></label></div>
          <div class="two"><label class="field">Reihenfolge<select name="order" class="select"><option value="list" ${c.order !== 'mixed' ? 'selected' : ''}>reihum nach der Liste</option><option value="mixed" ${c.order === 'mixed' ? 'selected' : ''}>gemischt (trotzdem jeder einmal)</option></select></label>
            <label class="check" style="align-self:end"><input type="checkbox" name="skip" ${c.own || c.skip !== false ? 'checked' : ''}> Fehlende überspringen</label></div>
          <p class="muted small-text">Die Dienste gehören zur Lerngruppe: Sie bleiben erhalten, auch wenn du dieses Objekt löschst, und gelten in jedem Dienste-Objekt dieser Lerngruppe. Mit automatischem Wechsel sind ab dem eingestellten Tag die Nächsten dran; „Weiter“ und „Zurück“ verschieben die Einteilung zusätzlich.</p></div>
        <p class="muted small-text" data-duty-own ${groups.byId(w.src) ? 'hidden' : ''}>Bei Tieren oder Nummern wechseln die Dienste nur mit „Weiter“.</p>`,
        onOpen: el => { const sel = el.querySelector('[name=src]'), rot = el.querySelector('[name=rot]');
          const upd = () => { const isG = !!groups.byId(sel?.value); el.querySelector('[data-duty-rot]').hidden = !isG; el.querySelector('[data-duty-own]').hidden = isG; el.querySelector('[data-duty-day]').style.visibility = ['weekly', 'biweekly'].includes(rot.value) ? '' : 'hidden'; };
          sel?.addEventListener('change', upd); rot.onchange = upd; upd(); },
        apply: (fd, x) => {
          readSrc(fd, x); const list = dutyParse(fd.get('duties')), g = groups.byId(x.src);
          const split = fd.get('split') === 'count' ? 'count' : 'all';
          if (!g) { x.duties = list; x.split = split; return; }
          const rot = DUTY_ROT[fd.get('rot')] ? String(fd.get('rot')) : 'weekly', day = clamp(Number(fd.get('day')) || 1, 1, 5), order = fd.get('order') === 'mixed' ? 'mixed' : 'list', skip = fd.get('skip') === 'on';
          store.update(s => { s.duties ||= {}; const old = s.duties[g.id];
            // Wechselart geändert: ab heute neu zählen, die jetzige Einteilung bleibt stehen
            const keep = old ? (Number(old.base) || 0) + dutyPeriods(old, clockNow()) : Number(x.offset) || 0;
            const changed = !old || old.rot !== rot || Number(old.day) !== day;
            s.duties[g.id] = { list, rot, day, order, skip, split, base: changed ? keep : old.base, anchor: changed ? isoDay(new Date(clockNow())) : old.anchor }; });
          x.duties = list;
        } };
    }
    case 'queue': return { body: `${srcField(w)}<p class="muted small-text">Du trägst ein, wer Hilfe braucht – per Namen oder über die Liste. Der Haken entfernt das Kind, die nächsten rücken auf.</p>`,
      apply: (fd, x) => { readSrc(fd, x); } };
    case 'score': return { body: `<div class="two"><label class="field">Team links<input class="input" name="an" maxlength="24" value="${esc(w.a?.name || '')}"></label><label class="field">Team rechts<input class="input" name="bn" maxlength="24" value="${esc(w.b?.name || '')}"></label></div>
      <label class="check"><input type="checkbox" name="timed" ${w.timed ? 'checked' : ''}> Mit Spielzeit</label>${durField('dur', 'Spielzeit', w.durationMs || 600000)}
      ${toneFields(w)}<label class="check"><input type="checkbox" name="zero"> Punkte auf 0 : 0 setzen</label>`,
      apply: (fd, x) => { readTone(fd, x); x.a = { name: String(fd.get('an')).trim().slice(0, 24) || 'Team A', pts: fd.get('zero') ? 0 : Number(x.a?.pts) || 0 }; x.b = { name: String(fd.get('bn')).trim().slice(0, 24) || 'Team B', pts: fd.get('zero') ? 0 : Number(x.b?.pts) || 0 };
        x.timed = fd.get('timed') === 'on'; const d = clamp(readDur(fd, 'dur'), 1000, 24 * 3600000); if (d !== x.durationMs || !x.timed) { x.durationMs = d; x.remainingMs = d; x.endsAt = null; } } };
    case 'board': return { body: `<label class="field">Hintergrund<select name="bg" class="select">${Object.entries(BOARD_BG).map(([k, v]) => `<option value="${k}" ${w.bg === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <p class="muted small-text">Schreiben mit Stift, Finger oder Maus. Verschieben lässt sich die Tafel an ihrer Kopfzeile. Das Tafelbild wird wie alle Objekte gespeichert und bleibt nach dem Neuladen stehen.</p>`,
      apply: (fd, x) => { x.bg = BOARD_BG[fd.get('bg')] ? String(fd.get('bg')) : 'white'; } };
    case 'stations': {
      const plans = hall.planList();
      return { wide: true, body: `<div class="two">${durField('train', 'Zeit je Station', w.trainMs)}${durField('pause', 'Zeit zum Wechseln', w.pauseMs)}</div>
        <div class="three"><label class="field">Stationen<input class="input" type="number" min="2" max="12" name="sets" value="${w.sets}"></label><label class="field">Gruppen<input class="input" type="number" min="1" max="12" name="groupsN" value="${w.groupsN}"></label>${volField(w.volume ?? 70)}</div>
        <div class="two">${area('names', 'Namen der Stationen <small class="muted">(optional, je Zeile)</small>', w.names, 4, 'Seilspringen\nBankdrücken')}<label class="field">Hallenplan daneben<select name="plan" class="select"><option value="">– keiner –</option>${plans.map(p => `<option value="${esc(p.id)}" ${p.id === w.planId ? 'selected' : ''}>${esc(p.title)}</option>`).join('')}</select></label></div>
        <p class="muted small-text">Jede Gruppe beginnt an ihrer Station (Gruppe 1 an Station 1 …) und rückt nach jedem Durchgang eine Station weiter. Es gibt so viele Durchgänge wie Stationen. Die Töne sind die des Intervalltimers (Start, Wechsel, Ende, 3-2-1).</p>`,
        apply: (fd, x) => {
          const next = { trainMs: Math.max(1000, readDur(fd, 'train')), pauseMs: readDur(fd, 'pause'), sets: clamp(Number(fd.get('sets')) || 2, 2, 12) };
          if (['trainMs', 'pauseMs', 'sets'].some(k => next[k] !== x[k])) { Object.assign(x, next); x.elapsedMs = 0; x.startedAt = null; }
          x.rounds = 1; x.roundPauseMs = 0; x.groupsN = clamp(Number(fd.get('groupsN')) || 1, 1, 12); x.volume = clamp(Number(fd.get('volume')), 0, 100);
          x.names = lines(fd.get('names'), 12, 40).join('\n'); x.planId = String(fd.get('plan') || '') || null;
        } };
    }
  }
  return null;
}
