// Stundenplan (seit 2.41.0): Stundenzeiten und Unterricht je Wochentag. Die App weiß damit, welche Stunde gerade läuft
// oder als Nächstes kommt, zeigt das in der Leiste „Jetzt“ unter der Kopfzeile und wechselt auf Wunsch von selbst zur
// Lerngruppe und zum passenden Bereich (Technik und Informatik: Bildschirm mit der Vorlage „… 1 …“ des Tages, Sport: Teams).
// Gespeichert in store.timetable (mit Konto auf allen Geräten gleich):
//   times: [{ n, from: 'HH:MM', to: 'HH:MM' }]  rows: [{ id, day 1–5, a, b (Stunde von–bis), subject, cls, gid, area, rot? }]
//   rot: [{ from: 'YYYY-MM-DD', gid }] – Gruppenwechsel: ab diesem Tag gilt die andere Lerngruppe (rotierende Gruppen, seit 2.60.0)
//   free: Text mit unterrichtsfreien Tagen   mode: 'auto' | 'hint'
import * as store from './store.js';
import * as groups from './groups.js';
import { uid } from './engine.js';
import { esc, icon, dialog, toast } from './ui.js';

export const DAYS = ['', 'Mo', 'Di', 'Mi', 'Do', 'Fr'];
const DAY_RE = [null, /^mo/i, /^di/i, /^mi/i, /^do/i, /^fr/i];
export const AREAS = { '': 'Automatisch', bildschirm: 'Bildschirm', stunden: 'Stunden', gruppen: 'Gruppen (Sitzplan/Teams)', hallenplaene: 'Hallenpläne', quiz: 'Quiz' };
const LEAD = 5 * 60000;   // so lange vor Beginn gilt eine Stunde schon als „jetzt“ (Aufbauen, Ankommen)

const tt = () => store.get().timetable || { times: [], rows: [], free: '', mode: 'hint' };
const hm = s => { const m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const at = (date, s) => { const d = new Date(date); d.setHours(0, 0, 0, 0); return d.getTime() + hm(s) * 60000; };
const pad = n => String(n).padStart(2, '0');
export const ddmm = d => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.`;

// ---------- Text lesen ----------
// Zeiten: „1. 7:45-8:35“, „3 9:40–10:25“, „4. 1025-1110“
export function parseTimes(text) {
  const out = [];
  for (const l of String(text || '').split(/\n/)) {
    const m = /^\s*(\d{1,2})\s*[.):]?\s*(\d{1,2})[:.]?(\d{2})\s*[-–—]\s*(\d{1,2})[:.]?(\d{2})/.exec(l);
    if (!m) continue;
    const n = Number(m[1]), from = `${pad(m[2])}:${m[3]}`, to = `${pad(m[4])}:${m[5]}`;
    if (n >= 1 && n <= 16 && hm(from) < hm(to) && !out.some(t => t.n === n)) out.push({ n, from, to });
  }
  return out.sort((a, b) => a.n - b.n);
}
// Unterricht: je Zeile ein Tag, Einträge mit Komma getrennt – „Montag 1-3 Technik (8b), 4 Informatik (8b)“;
// auch „Do 10-11 Sport 8ab“. Die Klasse in Klammern (oder am Ende) dient zum Finden der Lerngruppe.
export function parseRows(text) {
  const out = [];
  for (const line of String(text || '').split(/\n/)) {
    const dm = /^\s*([A-Za-zÄÖÜäöü]+)\.?\s*[:,]?\s*(.*)$/.exec(line); if (!dm) continue;
    const day = DAY_RE.findIndex(r => r && r.test(dm[1])); if (day < 1) continue;
    for (const part of dm[2].split(/[,;]/)) {
      const m = /^\s*(\d{1,2})\s*\.?\s*(?:[-–]\s*(\d{1,2})\s*\.?)?\s*(?:Std\.?|Stunde)?\s*(.*?)\s*$/.exec(part); if (!m || !m[3]) continue;
      let subject = m[3], cls = '';
      const br = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(subject);
      if (br) { subject = br[1]; cls = br[2]; }
      else { const t = /^(.*?)\s+(\d{1,2}[a-z]{0,3})$/i.exec(subject); if (t) { subject = t[1]; cls = t[2]; } }
      const a = Number(m[1]), b = Number(m[2] || m[1]);
      if (a >= 1 && b >= a && b <= 16) out.push({ day, a, b, subject: subject.trim().slice(0, 30), cls: cls.trim().slice(0, 20) });
    }
  }
  return out;
}
export const timesText = times => times.map(t => `${t.n}. ${t.from}-${t.to}`).join('\n');
export function rowsText(rows) {
  return [1, 2, 3, 4, 5].map(d => { const r = rows.filter(x => x.day === d).sort((x, y) => x.a - y.a); return r.length ? `${DAYS[d]} ${r.map(x => `${x.a}${x.b > x.a ? '-' + x.b : ''} ${x.subject}${x.cls ? ` (${x.cls})` : ''}`).join(', ')}` : ''; }).filter(Boolean).join('\n');
}
// Lerngruppe zu Klasse und Fach: Name enthält die Klasse (z. B. „8b“); bei mehreren gewinnt das passende Fach
const norm = s => String(s || '').toLocaleLowerCase('de').replace(/\s+/g, ' ').trim();
export function guessGroup(r, list = groups.list()) {
  const c = norm(r.cls), subj = norm(r.subject);
  const hit = list.filter(g => (c && norm(g.name).split(/[^a-z0-9äöü]+/).includes(c)) || (c && norm(g.name).includes(c)));
  if (!hit.length) return '';
  const best = hit.find(g => norm(g.subject) === subj || norm(g.name).includes(subj)) || hit.find(g => subj.includes(norm(g.subject))) || hit[0];
  return best.id;
}

// ---------- Unterrichtsfreie Tage: „22.12.2026, 23.12.2026–06.01.2027“ ----------
function parseDate(s) {
  const m = /^(\d{1,2})\.(\d{1,2})\.(\d{2,4})$/.exec(s.trim()); if (!m) return null;
  const y = Number(m[3]) < 100 ? 2000 + Number(m[3]) : Number(m[3]);
  return new Date(y, Number(m[2]) - 1, Number(m[1])).getTime();
}
export function freeRanges(text) {
  return String(text || '').split(/[,;\n]/).map(p => p.trim()).filter(Boolean).map(p => {
    const [a, b] = p.split(/\s*[-–—]\s*|\s+bis\s+/); const x = parseDate(a || ''), y = b ? parseDate(b) : x;
    return x && y ? [x, y] : null;
  }).filter(Boolean);
}
const isFree = (d, ranges) => { const t = new Date(d); t.setHours(0, 0, 0, 0); return ranges.some(([a, b]) => t.getTime() >= a && t.getTime() <= b); };

// ---------- Gruppenwechsel ----------
const isoOf = d => { const x = new Date(d); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; };
export function gidOn(r, date = Date.now()) {
  const iso = isoOf(date); let gid = r.gid;
  (r.rot || []).forEach(x => { if (x.from <= iso) gid = x.gid; });
  return gid;
}
export const dmy = iso => iso.split('-').reverse().join('.');

// ---------- Welche Stunde ist jetzt? ----------
// Stunden eines Tages mit Beginn und Ende (ms), sortiert
export function lessonsOn(date, t = tt()) {
  const day = new Date(date).getDay();
  if (day < 1 || day > 5 || isFree(date, freeRanges(t.free))) return [];
  const T = new Map(t.times.map(x => [x.n, x]));
  return t.rows.filter(r => r.day === day && T.has(r.a) && T.has(r.b)).map(r => ({ ...r, gid: gidOn(r, date), start: at(date, T.get(r.a).from), end: at(date, T.get(r.b).to) })).sort((x, y) => x.start - y.start);
}
export function nowNext(now = Date.now()) {
  const list = lessonsOn(now);
  return { cur: list.find(l => now >= l.start - LEAD && now < l.end) || null, next: list.find(l => l.start - LEAD > now) || null, list };
}
export const groupOf = r => (r?.gid ? groups.list().find(g => g.id === r.gid) || null : null);
export const labelOf = r => { const g = groupOf(r); return g ? (norm(g.name).includes(norm(r.subject)) ? g.name : `${r.subject} · ${g.name}`) : `${r.subject}${r.cls ? ' ' + r.cls : ''}`; };
const isSport = r => /sport/i.test(r.subject) || groups.isSport(groupOf(r));
export function areaOf(r) {
  if (r.area && AREAS[r.area]) return r.area;
  return isSport(r) ? 'gruppen' : 'bildschirm';
}
// Bildschirm-Vorlagen dieser Stunde: Name enthält das Datum („10.12.“) und die Klasse bzw. den Lerngruppennamen;
// sortiert nach der Nummer hinter dem Datum (1 Ablauf, 2 Arbeitsphase, 3 Aufräumen + Dienste)
export function templatesFor(r, date = Date.now()) {
  const d = ddmm(new Date(date)), g = groupOf(r);
  const keys = [r.cls, g?.name].map(norm).filter(Boolean).flatMap(k => [k, ...k.split(/\s+/).filter(x => /\d/.test(x))]);
  const nr = n => { const m = new RegExp(d.replace(/\./g, '\\.') + '\\s*(\\d+)').exec(n); return m ? Number(m[1]) : 99; };
  const today = (store.get().screen.layouts || []).filter(l => l.name.includes(d)), by = ks => today.filter(l => ks.some(k => norm(l.name).includes(k)));
  // ohne Treffer über die Klasse: erstes Wort des Fachs, wenn es kein Fachname ist (z. B. „Projekt 6 12.01. 2 Arbeitsphase“)
  const w = norm(r.subject).split(/\s+/)[0], hits = by(keys).length ? by(keys) : w && w.length > 3 && !/^(technik|informatik|sport)$/.test(w) ? by([w]) : [];
  return hits.sort((a, b) => nr(a.name) - nr(b.name));
}

// ---------- Hingehen ----------
let hooks = {};
export function go(r, { tpl } = {}) {
  if (r.gid && groupOf(r)) groups.setActive(r.gid);
  const area = areaOf(r), les = !tpl && hooks.lessonFor?.(r);
  // Gibt es für heute eine Stunde (Bereich Stunden), wird sie gezeigt – vor den Bildschirm-Vorlagen
  if (les && (area === 'bildschirm' || area === 'stunden')) { hooks.present?.(les); hooks.after?.(); return; }
  if (area === 'bildschirm') {
    const t = tpl || templatesFor(r)[0];
    location.hash = t ? '#/bildschirm?vorlage=' + encodeURIComponent(t.name) : '#/bildschirm';
  } else if (area === 'gruppen') { if (isSport(r)) hooks.showTeams?.(); location.hash = '#/'; }
  else location.hash = '#/' + area;
  hooks.after?.();
}

// ---------- Leiste „Jetzt“ ----------
let bar = null, lastCur, quiet = false, lastInput = Date.now(), timer = 0, offlineInfo = null;
const fmt = ms => { const d = new Date(ms); return `${d.getHours()}:${pad(d.getMinutes())}`; };
const span = r => (r.b > r.a ? `${r.a}.–${r.b}. Std.` : `${r.a}. Std.`);
export function setOfflineInfo(fn) { offlineInfo = fn; }
export const refresh = () => render();
function render() {
  if (!bar) return;
  const t = tt(), now = Date.now();
  if (!t.rows.length) { bar.hidden = true; return; }
  const { cur, next } = nowNext(now);
  const soon = !cur && next && next.start - now < 90 * 60000 ? next : null;
  const r = cur || soon;
  const off = offlineInfo?.();
  const offHtml = off ? `<span class="nb-off ${off.ok ? 'ok' : ''}" title="${esc(off.text)}">${icon(off.ok ? 'check' : 'download', 13)}<span>${off.ok ? 'offline bereit' : esc(off.short)}</span></span>` : '';
  if (!r) { bar.hidden = false; bar.innerHTML = `<div class="nb-in"><span class="nb-when">${icon('clock', 14)} Gerade kein Unterricht${next ? ` · als Nächstes ${fmt(next.start)} ${esc(labelOf(next))}` : ''}</span><span class="nb-sp"></span>${offHtml}<button type="button" class="link nb-edit" data-nb="edit">Stundenplan</button></div>`; return; }
  const les = hooks.lessonFor?.(r), tpls = !les && areaOf(r) === 'bildschirm' ? templatesFor(r).slice(0, 4) : [];
  bar.hidden = false;
  bar.innerHTML = `<div class="nb-in"><span class="nb-when ${cur ? 'cur' : ''}">${cur ? '<span class="nb-dot"></span>Jetzt' : 'Gleich'} · ${span(r)} · ${cur ? 'bis ' + fmt(r.end) : 'ab ' + fmt(r.start)}</span>
    <b class="nb-what">${esc(labelOf(r))}</b>
    <span class="nb-tpls">${tpls.map(l => `<button type="button" class="chip" data-nb="tpl" data-name="${esc(l.name)}" title="Vorlage laden">${esc(l.name.replace(/^.*?\d{1,2}\.\d{1,2}\.\s*/, '') || l.name)}</button>`).join('')}</span>
    ${les ? `<span class="nb-les">${esc(les.title || 'Stunde')} · ${les.phases.length} Phasen</span>` : ''}
    <button type="button" class="btn primary sm" data-nb="go">${icon('play', 14)} ${les ? 'Stunde starten' : tpls.length ? 'Stunde öffnen' : esc(AREAS[areaOf(r)].replace(/ \(.*/, '')) + ' öffnen'}</button>
    <span class="nb-sp"></span>${offHtml}<button type="button" class="link nb-edit" data-nb="edit">Stundenplan</button></div>`;
  bar.dataset.rid = r.id;
}
function tick() {
  render();
  const t = tt(); if (!t.rows.length) return;
  const { cur } = nowNext();
  const key = cur ? cur.id + ':' + new Date().toDateString() : '';
  if (lastCur === undefined) { lastCur = key; if (cur && !quiet && t.mode === 'auto' && hooks.canAuto?.('start')) go(cur); quiet = false; return; }
  if (key !== lastCur) {
    lastCur = key;
    // Beim Wechsel der Stunde: selbst wechseln, wenn gewünscht und gerade niemand bedient (90 s ohne Eingabe)
    if (cur && t.mode === 'auto' && Date.now() - lastInput > 90000 && hooks.canAuto?.('change')) { go(cur); toast(`${labelOf(cur)} geöffnet (Stundenplan).`); }
  }
}
export function start(el, h = {}) {
  bar = el; hooks = h;
  bar.onclick = e => {
    const b = e.target.closest('[data-nb]'); if (!b) return;
    const r = nowNext().list.find(x => x.id === bar.dataset.rid);
    if (b.dataset.nb === 'edit') editDialog();
    else if (b.dataset.nb === 'go' && r) go(nowNext().cur?.id === r.id || nowNext().next?.id === r.id ? { ...r } : r);
    else if (b.dataset.nb === 'tpl' && r) { const tpl = (store.get().screen.layouts || []).find(l => l.name === b.dataset.name); go(r, { tpl }); }
  };
  ['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => { lastInput = Date.now(); }, { passive: true, capture: true }));
  store.subscribe(render);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') tick(); });
  clearInterval(timer); timer = setInterval(tick, 20000);
  tick();
}

// ---------- Bearbeiten ----------
export function editDialog() {
  const t = tt(), list = groups.list();
  const gOpts = sel => `<option value="">– keine –</option>${list.map(g => `<option value="${esc(g.id)}" ${g.id === sel ? 'selected' : ''}>${esc(g.name)}${g.subject ? ' · ' + esc(g.subject) : ''}</option>`).join('')}`;
  const aOpts = sel => Object.entries(AREAS).map(([v, l]) => `<option value="${v}" ${v === (sel || '') ? 'selected' : ''}>${esc(l)}</option>`).join('');
  const keyOf = r => `${r.day}|${r.a}|${norm(r.subject)}|${norm(r.cls)}`;
  const prev = new Map(t.rows.map(r => [keyOf(r), r]));
  const preview = rows => rows.length ? `<table class="tt-table"><thead><tr><th>Tag</th><th>Std.</th><th>Fach</th><th>Lerngruppe</th><th>Bereich</th></tr></thead><tbody>${rows.map((r, i) => {
    const old = prev.get(keyOf(r)), gid = old?.gid ?? guessGroup(r, list), rot = old?.rot || [];
    const slots = [...rot, ...Array(Math.max(1, 3 - rot.length)).fill({ from: '', gid: '' })].slice(0, 6);
    return `<tr><td>${DAYS[r.day]}</td><td>${r.a}${r.b > r.a ? '–' + r.b : ''}</td><td>${esc(r.subject)}${r.cls ? ` <span class="muted">(${esc(r.cls)})</span>` : ''}</td><td><select class="select sm" name="g${i}">${gOpts(gid)}</select>
      <details class="tt-rot" ${rot.length ? 'open' : ''}><summary>${rot.length ? `Gruppenwechsel (${rot.length})` : 'Gruppenwechsel …'}</summary>
      <p class="muted small-text">Ab dem Datum gilt die andere Lerngruppe, z. B. für rotierende Gruppen. Leeres Datum = kein Wechsel.</p>
      ${slots.map((x, k) => `<div class="tt-rot-row"><span>ab</span><input type="date" class="input sm" name="rd${i}_${k}" value="${esc(x.from)}"><select class="select sm" name="rg${i}_${k}">${gOpts(x.gid)}</select></div>`).join('')}</details></td><td><select class="select sm" name="ar${i}">${aOpts(old?.area)}</select></td></tr>`;
  }).join('')}</tbody></table>` : '<p class="muted small-text">Noch kein Unterricht eingetragen.</p>';
  let rows = t.rows.map(r => ({ ...r }));
  dialog({ title: 'Stundenplan', wide: true, body: `
    <p class="muted small-text">Mit dem Stundenplan zeigt die Leiste unter der Kopfzeile, welche Stunde gerade läuft, und öffnet die passende Lerngruppe und den Bereich – Technik und Informatik den Bildschirm mit den Vorlagen des Tages (Name mit Datum und Klasse, z. B. „7ab Technik 10.12. 1 Ablauf“), Sport die Teams. Mit Konto auf allen Geräten gleich.</p>
    <div class="two tt-two">
      <label class="field">Stundenzeiten <small class="muted">(eine Zeile je Stunde)</small><textarea class="input mono" name="times" rows="9" placeholder="1. 7:45-8:35&#10;2. 8:35-9:20&#10;3. 9:40-10:25">${esc(timesText(t.times))}</textarea></label>
      <label class="field">Unterricht <small class="muted">(eine Zeile je Tag, Klasse in Klammern)</small><textarea class="input mono" name="rows" rows="9" placeholder="Mo 1-3 Technik (8b), 4 Informatik (8b)&#10;Do 1-2 Technik (6ab), 10-11 Sport (8ab)">${esc(rowsText(t.rows))}</textarea></label>
    </div>
    <div data-prev>${preview(rows)}</div>
    <label class="field">Unterrichtsfreie Tage <small class="muted">(Ferien, Ausfälle – mit Komma getrennt)</small><input class="input" name="free" maxlength="600" value="${esc(t.free)}" placeholder="22.12.2026, 23.12.2026–06.01.2027"></label>
    <label class="field">Zur Stunde wechseln<select class="select" name="mode"><option value="auto" ${t.mode === 'auto' ? 'selected' : ''}>automatisch – beim Öffnen der App und zu Beginn jeder Stunde (nicht, solange gerade jemand tippt)</option><option value="hint" ${t.mode !== 'auto' ? 'selected' : ''}>nur in der Leiste anzeigen</option></select></label>`,
    onOpen: el => {
      const upd = () => { rows = parseRows(el.querySelector('[name=rows]').value); el.querySelector('[data-prev]').innerHTML = preview(rows); };
      el.querySelector('[name=rows]').addEventListener('input', upd);
      upd();
    },
    onSubmit: fd => {
      const times = parseTimes(fd.get('times'));
      if (rows.length && !times.length) throw new Error('Bitte die Stundenzeiten eintragen, z. B. „1. 7:45-8:35“.');
      const missing = rows.filter(r => !times.some(x => x.n === r.a) || !times.some(x => x.n === r.b));
      if (missing.length) throw new Error(`Für ${missing.map(r => `${DAYS[r.day]} ${r.a}${r.b > r.a ? '–' + r.b : ''}`).join(', ')} fehlen Stundenzeiten.`);
      const rotOf = i => [0, 1, 2, 3, 4, 5].map(k => ({ from: String(fd.get(`rd${i}_${k}`) || ''), gid: String(fd.get(`rg${i}_${k}`) || '') })).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x.from)).sort((x, y) => x.from.localeCompare(y.from));
      const out = rows.map((r, i) => { const rot = rotOf(i); const { rot: _, ...rest } = r; return { id: prev.get(keyOf(r))?.id || uid(), ...rest, gid: String(fd.get('g' + i) || ''), area: String(fd.get('ar' + i) || ''), ...(rot.length ? { rot } : {}) }; });
      store.update(s => { s.timetable = { times, rows: out, free: String(fd.get('free') || '').trim().slice(0, 600), mode: fd.get('mode') === 'auto' ? 'auto' : 'hint' }; });
      lastCur = undefined; quiet = true; tick();   // nach dem Speichern nicht sofort wegspringen
      toast(out.length ? `Stundenplan gespeichert (${out.length} Einträge).` : 'Stundenplan geleert.');
    } });
}
