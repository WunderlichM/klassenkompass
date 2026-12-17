// Bereich Stoffverteilungsplan (seit 2.69.0, Lehrkraft 12.12.2026: „Stoffverteilungsplan auch in KlassenKompass als Modul
// für die verschiedenen Fächer“ – und „nur noch KlassenKompass soll sie haben“). Reiter je Fach, darunter je Klasse ein Plan
// als Wochenliste: Termin, Stunde, Überthema, Thema, Hinweise (aufklappbar), Medien und Werkzeuge; entfallene Termine grau.
// Bearbeiten: Zeile antippen (alle Felder, Status geplant/gehalten/entfallen, löschen, darunter einfügen), „Termin entfällt“
// markiert alle Stunden des Tages und rückt die folgenden Themen je einen Termin weiter (Regel in KWS/AGENTS.md).
// Jeder Plan gehört zu einer Lerngruppe: je Termin „Stunde öffnen“ oder „Stunde planen“ (Thema aus dem Plan), „Heute“ zeigt
// das Thema laut Plan. Drucken (auch „bis Datum“, z. B. als Anhang zum Unterrichtsentwurf). Direktlink:
// #/stoffplan?plan=Technik%206[&alles=1] (alles = Hinweise aufgeklappt, z. B. zum Lesen als Text). Format: js/stoffformat.js.
import * as store from './store.js';
import * as groups from './groups.js';
import * as lessons from './lessons.js';
import { uid } from './engine.js';
import { esc, icon, todayISO, dialog, confirmDialog, toast } from './ui.js';
import { rowsOn, dayText, sortRows, cancelAndShift, applyUpdate } from './stoffformat.js';

const SEL_KEY = 'klassenkompass.stoffSel';
const plans = (s = store.get()) => s.stoff?.list || [];
const pad = n => String(n).padStart(2, '0');
const isoOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dOf = iso => new Date(iso + 'T12:00:00');
const mondayOf = iso => { const d = dOf(iso); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return isoOf(d); };
const kwOf = iso => { const d = dOf(iso); d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7)); const j = new Date(d.getFullYear(), 0, 4); return 1 + Math.round(((d - j) / 864e5 - 3 + ((j.getDay() + 6) % 7)) / 7); };
const dayLabel = iso => dOf(iso).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric', year: '2-digit' });
const SUBJ_ORDER = ['Technik', 'Sport', 'Informatik'];
const subjOf = p => p.subject || 'Sonstiges';
const subjects = () => [...new Set(plans().map(subjOf))].sort((a, b) => ((SUBJ_ORDER.indexOf(a) + 1) || 99) - ((SUBJ_ORDER.indexOf(b) + 1) || 99) || a.localeCompare(b, 'de'));

// ---------- Für andere Bereiche ----------
export const planOf = gid => (gid ? plans().find(p => p.gid === gid) || null : null);
// Kurztext laut Plan für eine Lerngruppe an einem Tag (z. B. „Bug fertig formen · Rundstäbe ablängen“), sonst ''
export function themeFor(gid, iso) { const p = planOf(gid); return p ? dayText(rowsOn(p, iso)) : ''; }
// „Stunde gehalten“ (seit 2.78.0, Ideenliste 13.12.2026 Nr. 3): aus „Heute“ heraus die Termine des Tages auf gehalten
// setzen; die Notiz (eine Zeile) kommt an die Hinweise des ersten Termins („Gehalten 17.12.: …“). null = kein Termin im Plan
export function heldState(gid, iso) {
  const p = planOf(gid), rows = p ? rowsOn(p, iso).filter(r => !r.off) : [];
  return rows.length ? { n: rows.length, held: rows.every(r => r.st === 'ok') } : null;
}
export function markHeld(gid, iso, note = '', on = true) {
  const p = planOf(gid); if (!p) return () => {};
  const before = JSON.parse(JSON.stringify(p.rows));   // für „Rückgängig“
  const tag = `Gehalten ${iso.slice(8, 10)}.${iso.slice(5, 7)}.: `, line = String(note || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  store.update(s => {
    const x = (s.stoff?.list || []).find(y => y.id === p.id); if (!x) return;
    const rows = x.rows.filter(r => r.d === iso && !r.off);
    rows.forEach(r => { if (on) r.st = 'ok'; else delete r.st; });
    if (on && line && rows[0]) rows[0].notes = [rows[0].notes, tag + line].filter(Boolean).join('\n').slice(0, 4000);
  });
  return () => store.update(s => { const x = (s.stoff?.list || []).find(y => y.id === p.id); if (x) x.rows = before; });
}
// Knöpfe „Gehalten“ / „gehalten“ (data-a held/unheld, data-gid, data-date) in „Heute“ und „Woche“; true = erledigt
export function heldClick(b) {
  const { a, gid, date } = b.dataset; if (!gid || !date) return false;
  if (a === 'unheld') { const undo = markHeld(gid, date, '', false); toast('Wieder auf „geplant“ gesetzt. Eine Notiz bleibt in den Hinweisen stehen.', { action: 'Rückgängig', onAction: undo }); return true; }
  if (a !== 'held') return false;
  dialog({ title: 'Stunde gehalten', submit: 'Als gehalten eintragen', body: `
    <p class="muted small-text">${esc(themeFor(gid, date) || 'Laut Stoffverteilungsplan')} – wird im Plan als „gehalten“ eingetragen.</p>
    <label class="field">Notiz <small class="muted">– optional, eine Zeile (z. B. „Bohren nur bei 6 Kindern geschafft“)</small>
      <input class="input" name="note" maxlength="300" autocomplete="off"></label>`,
    onSubmit: fd => { const undo = markHeld(gid, date, fd.get('note')); toast('Im Stoffverteilungsplan als gehalten eingetragen.', { action: 'Rückgängig', onAction: undo }); } });
  return true;
}
// Lerngruppe raten: gleiches Fach und die Klassenstufe aus dem Titel im Namen (z. B. „Technik 6“ → „6a · Technik“)
function guessGid(p) {
  const num = ((p.title.match(/\d+/) || [''])[0]), subj = (p.subject || '').toLowerCase();
  if (!num) return '';
  const proj = /projekt|padel/i.test(p.title);
  const fits = groups.list().filter(g => !g.demo && (String(g.subject || '').toLowerCase() === subj || g.name.toLowerCase().includes(subj))
    && new RegExp(`(^|[^0-9])${num}([^0-9]|$)`).test(g.name) && /projekt/i.test(g.name) === proj);
  return fits.length === 1 ? fits[0].id : '';
}
// Import (js/importer.js): gleicher Titel und gleiches Fach → ersetzt den Plan (Lerngruppe bleibt);
// mit "update": true nur die genannten Termine ändern bzw. ergänzen
export function applyStoff(list) {
  let replaced = 0, changed = 0;
  for (const p of list) if (p.update && !plans().some(x => x.title.toLowerCase() === p.title.toLowerCase() && (x.subject || '') === (p.subject || ''))) throw new Error(`Änderung für „${p.title}“: Diesen Plan gibt es noch nicht.`);
  store.update(s => {
    s.stoff ||= { list: [] };
    for (const p of list) {
      const old = s.stoff.list.find(x => x.title.toLowerCase() === p.title.toLowerCase() && (x.subject || '') === (p.subject || ''));
      if (p.update) {
        const r = applyUpdate(old.rows, p.rows, p.fields); old.rows = r.rows; changed += r.changed + r.added;
        continue;
      }
      const at = p.at || todayISO();
      if (old) { Object.assign(old, { sheet: p.sheet, src: p.src, at, rows: p.rows, notes: p.notes }); replaced++; }
      else s.stoff.list.push({ id: uid(), title: p.title, subject: p.subject, gid: '', sheet: p.sheet, src: p.src, at, rows: p.rows, notes: p.notes });
    }
    for (const p of s.stoff.list) if (!p.gid) { const g = guessGid(p); if (g) p.gid = g; }
  });
  return { replaced, changed };
}
const changePlan = (id, fn) => store.update(s => { const p = s.stoff?.list.find(x => x.id === id); if (p) fn(p); });

// ---------- Bereich ----------
let root = null, sel = { subject: '', id: '' }, jump = true, search = '', allOpen = false, until = '';
export function mount(el) {
  root = el; jump = true; until = '';
  try { sel = { ...sel, ...JSON.parse(localStorage.getItem(SEL_KEY) || '{}') }; } catch {}
  const q = new URLSearchParams(location.hash.split('?')[1] || '');
  allOpen = q.get('alles') === '1';
  if (q.get('plan')) { const p = plans().find(x => x.title.toLowerCase() === q.get('plan').toLowerCase()); if (p) sel = { subject: subjOf(p), id: p.id }; }
  el.onclick = onClick; el.onchange = onChange; el.oninput = onInput;
  const off = store.subscribe(() => { const d = document.querySelector('dialog[open]'); if (d) d.addEventListener('close', () => setTimeout(draw), { once: true }); else draw(); });
  draw();
  return () => { off(); el.onclick = el.onchange = el.oninput = null; root = null; document.body.classList.remove('sv-printing'); };
}
function remember() { try { localStorage.setItem(SEL_KEY, JSON.stringify(sel)); } catch {} }
function current() {
  const subs = subjects();
  if (!subs.includes(sel.subject)) sel.subject = subs[0] || '';
  const list = plans().filter(p => subjOf(p) === sel.subject);
  let p = list.find(x => x.id === sel.id);
  if (!p) { p = list[0] || null; sel.id = p?.id || ''; }
  return { subs, list, p };
}

function draw() {
  if (!root) return;
  const { subs, list, p } = current(), today = todayISO();
  const head = `<div class="page-head"><div><p class="eyebrow">Planung über das Schuljahr</p><h1>Stoffverteilungsplan<span class="dot">.</span></h1>
    <p class="sub">Je Fach und Klasse die Themen Woche für Woche – zum Bearbeiten antippen, mit den Stunden verknüpft.</p></div>
    <div class="head-btns">${p ? `<button type="button" class="btn ghost" data-a="print">${icon('print', 16)} Drucken</button>` : ''}<button type="button" class="btn ghost" data-a="import">${icon('upload', 16)} Importieren</button><button type="button" class="btn primary" data-a="new-plan">${icon('plus', 16)} Neuer Plan</button></div></div>`;
  if (!plans().length) {
    root.innerHTML = `<section class="page stoff-page">${head}<div class="card ls-empty"><p><b>Noch kein Stoffverteilungsplan.</b> „Neuer Plan“ legt einen leeren Plan an (Fach, Klasse, Lerngruppe). Vorhandene Pläne aus Excel kommen über „Importieren“ oder den Eingang unter „Heute“ (<code>tools/stoffplan.py</code>).</p></div></section>`;
    return;
  }
  const subTabs = `<div class="seg sv-tabs" role="tablist">${subs.map(s => `<button type="button" role="tab" class="${s === sel.subject ? 'on' : ''}" aria-selected="${s === sel.subject}" data-a="subject" data-s="${esc(s)}">${esc(s)} <span class="badge">${plans().filter(x => subjOf(x) === s).length}</span></button>`).join('')}</div>`;
  const planChips = `<div class="sv-chips">${list.map(x => `<button type="button" class="chip ${x.id === p?.id ? 'on' : ''}" data-a="plan" data-id="${esc(x.id)}">${esc(x.title)}</button>`).join('')}</div>`;
  root.innerHTML = `<section class="page stoff-page">${head}${subTabs}${planChips}${p ? planHtml(p, today) : ''}</section>`;
  if (jump && p) { jump = false; requestAnimationFrame(() => root?.querySelector('.sv-day2.now, .sv-day2.next')?.scrollIntoView({ block: 'center', behavior: 'instant' })); }
}

// Darstellung seit 2.73.0 (Lehrkraft 12.12.2026: „noch etwas schwer zu lesen“): Abschnitte nach Überthema mit Zeitraum und
// Fortschritt, darin eine Zeile je Termin (Datum links, Themen rechts, Medien und Hinweise hinter „Details“). Ferien und andere
// ganz entfallende Termine werden zu einer schmalen Zeile zusammengefasst; vergangene Abschnitte sind zugeklappt.
const shortDay = iso => dOf(iso).toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', '');
const dm = iso => dOf(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' });
function daysOf(p) {
  const days = [], byKey = new Map(); let topic = '';
  p.rows.forEach((r, i) => {
    if (r.topic) topic = r.topic;
    const key = r.d ? 'd' + r.d : r.w ? 'w' + r.w : 'offen';
    if (!byKey.has(key)) { const x = { key, d: r.d || '', label: r.d ? '' : r.w || 'Datum offen', rows: [] }; byKey.set(key, x); days.push(x); }
    byKey.get(key).rows.push({ ...r, i, topicNow: topic });
  });
  days.forEach(x => { x.off = x.rows.every(r => r.off); x.topic = (x.rows.find(r => !r.off) || x.rows[0]).topicNow || ''; });
  return days;
}
function sectionsOf(days) {
  const secs = [];
  for (const x of days) {
    const last = secs[secs.length - 1];
    if (x.off && last) { last.items.push(x); continue; }   // Ferien gehören zum laufenden Abschnitt
    if (!last || (!x.off && x.topic !== last.topic)) secs.push({ topic: x.topic, items: [x] }); else last.items.push(x);
  }
  return secs;
}
function planHtml(p, today) {
  const g = groups.list();
  const pick = `<label class="field sv-group">Lerngruppe <small class="muted">– für „Stunde öffnen/planen“ und „Heute“</small><select class="select" data-f="gid"><option value="">– keine –</option>${g.map(x => `<option value="${esc(x.id)}" ${x.id === p.gid ? 'selected' : ''}>${esc(x.name)}${x.subject && !x.name.includes(x.subject) ? ' · ' + esc(x.subject) : ''}</option>`).join('')}</select></label>`;
  const q = search.trim().toLowerCase();
  const hit = r => !q || [r.topicNow, r.theme, r.notes, r.media, r.off, r.grp, r.w].some(v => v && v.toLowerCase().includes(q));
  const thisMon = mondayOf(today);
  const lessonsList = store.get().lessons?.list || [];
  const lessonOn = iso => (p.gid && iso ? lessonsList.find(l => l.gid === p.gid && l.date === iso) : null);
  const days = daysOf(p).filter(x => (!until || (x.d && x.d <= until)) && (!q || x.rows.some(hit)));
  const nextDay = days.find(x => x.d && x.d >= today && !x.off);
  const secs = sectionsOf(days);
  let planned = 0, held = 0;
  p.rows.forEach(r => { if (r.d && !r.off) { planned++; if (r.st === 'ok') held++; } });

  const dayHtml = x => {
    const now = x.d && mondayOf(x.d) === thisMon, past = x.d && x.d < today && !now, l = lessonOn(x.d);
    const dateCell = x.d ? `<span class="sv-dw">${esc(shortDay(x.d))}</span><b>${esc(dm(x.d))}</b>` : `<b class="sv-dl">${esc(x.label)}</b>`;
    // Gleiches Thema in mehreren Stunden (Doppelstunde) nur einmal, mit „1.–2.“
    const groupsOfRows = [];
    x.rows.forEach(r => { const last = groupsOfRows[groupsOfRows.length - 1]; if (last && !r.off && !last.off && r.theme && r.theme === last.theme) last.ns.push(r.n); else groupsOfRows.push({ ...r, ns: [r.n] }); });
    const nLabel = ns => (ns.filter(Boolean).length ? (ns.length > 1 ? `${ns[0]}.–${ns[ns.length - 1]}.` : `${ns[0]}.`) : '');
    const lines = groupsOfRows.map(r => `<li class="${r.off ? 'off' : ''}"><span class="sv-n">${nLabel(r.ns)}</span><button type="button" class="sv-edit" data-a="row" data-i="${r.i}" title="Bearbeiten"><span class="sv-theme">${esc(r.theme || (r.off ? 'entfällt' : '–'))}</span>${r.off ? `<span class="sv-st off">${esc(r.off)}</span>` : r.st === 'ok' ? `<span class="sv-st ok">gehalten</span>` : ''}</button></li>`).join('');
    const det = x.rows.filter(r => r.media || r.notes || r.grp);
    const details = det.length ? `<details class="sv-det" ${q || allOpen ? 'open' : ''}><summary>Details</summary>${det.map(r => `<div class="sv-detrow">${x.rows.length > 1 && r.n ? `<b>${r.n}. Stunde</b>` : ''}${r.grp ? `<p><span class="muted">Gruppierung:</span> ${esc(r.grp)}</p>` : ''}${r.media ? `<p class="sv-media">${icon('clipboard', 13)} ${esc(r.media)}</p>` : ''}${r.notes ? `<p class="sv-hint">${esc(r.notes).replace(/\n/g, '<br>')}</p>` : ''}</div>`).join('')}</details>` : '';
    const acts = x.d && !x.off && (!past || l) ? `${l ? `<button type="button" class="sv-chip ok" data-a="open" data-id="${esc(l.id)}" title="Stunde in KlassenKompass öffnen">${icon('check', 13)} Stunde</button>` : p.gid ? `<button type="button" class="sv-chip ${x === nextDay ? 'go' : ''}" data-a="new" data-date="${x.d}" data-title="${esc(x.rows.find(r => !r.off && r.theme)?.theme || '')}">${icon('plus', 13)} planen</button>` : ''}${past ? '' : `<button type="button" class="icon-btn xs sv-x" data-a="cancel" data-date="${x.d}" title="Termin entfällt (folgende Themen rücken weiter)" aria-label="Termin entfällt">${icon('x', 13)}</button>`}` : '';
    return `<li class="sv-day2 ${now ? 'now' : ''} ${past ? 'past' : ''} ${x === nextDay ? 'next' : ''}"><div class="sv-date">${dateCell}${x === nextDay ? '<small class="sv-nexttag">als Nächstes</small>' : ''}</div><div class="sv-body"><ol class="sv-lines">${lines}</ol>${details}</div><div class="sv-acts">${acts}</div></li>`;
  };
  // Ganz entfallende Termine nacheinander mit gleichem Grund → eine schmale Zeile „24.12.–7.1. Weihnachtsferien“
  const itemsHtml = items => {
    const out = []; let run = null;
    const flush = () => { if (!run) return; const a = run[0], z = run[run.length - 1], why = a.rows[0].off;
      out.push(`<li class="sv-break ${z.d && z.d < today ? 'past' : ''}">${icon('moon', 13)} <span>${a.d ? esc(dm(a.d)) + (run.length > 1 ? '–' + esc(dm(z.d)) : '') : esc(a.label)}</span> <b>${esc(why)}</b>${run.length === 1 ? `<button type="button" class="link small-text" data-a="row" data-i="${a.rows[0].i}">ändern</button>` : ''}</li>`); run = null; };
    for (const x of items) {
      const why = x.off && new Set(x.rows.map(r => r.off)).size === 1 && !x.rows.some(r => r.theme) ? x.rows[0].off : null;
      if (why && run && run[0].rows[0].off === why) { run.push(x); continue; }
      flush();
      if (why) run = [x]; else out.push(dayHtml(x));
    }
    flush();
    return out.join('');
  };
  const secHtml = sc => {
    const dated = sc.items.filter(x => x.d && !x.off), first = dated[0]?.d, last = dated[dated.length - 1]?.d;
    const rows = sc.items.flatMap(x => x.rows).filter(r => r.d && !r.off), h = rows.filter(r => r.st === 'ok').length;
    const state = !first ? 'open' : last < thisMon ? 'past' : first > addDays(thisMon, 6) ? 'future' : 'now';
    const open = q || allOpen || state !== 'past';
    return `<details class="sv-sec ${state}" ${open ? 'open' : ''}><summary><span class="sv-sectitle">${esc((sc.topic || 'Ohne Überthema').replace(/\n/g, ' '))}</span>
      <span class="sv-secmeta">${first ? `${esc(dm(first))}${last !== first ? '–' + esc(dm(last)) : ''} · ` : ''}${rows.length || sc.items.length} ${(rows.length || sc.items.length) === 1 ? 'Stunde' : 'Stunden'}${h ? ` · ${h} gehalten` : ''}${state === 'now' ? ' · <b>läuft</b>' : ''}</span></summary>
      <ol class="sv-days">${itemsHtml(sc.items)}</ol></details>`;
  };
  const notes = `<details class="card sv-foot" ${allOpen ? 'open' : ''}><summary>Grundlage und Notizen zum Plan</summary>${p.notes.map(n => `<p>${n.k ? `<b>${esc(n.k)}:</b> ` : ''}${esc(n.t).replace(/\n/g, '<br>')}</p>`).join('') || '<p class="muted">Noch keine Notizen.</p>'}<button type="button" class="btn ghost sm" data-a="plan-edit">${icon('edit', 14)} Plan und Notizen bearbeiten</button></details>`;
  const src = `<p class="muted small-text sv-src">${planned} Stunden geplant · ${held} als gehalten markiert${p.src ? ` · übernommen aus ${esc(p.src)}${p.sheet ? ` (Blatt „${esc(p.sheet)}“)` : ''}` : ''}${p.at ? ` am ${esc(dOf(p.at).toLocaleDateString('de-DE'))}` : ''}</p>`;
  const nextBox = nextDay ? `<div class="sv-nextbox"><span class="muted">Als Nächstes</span> <b>${esc(shortDay(nextDay.d))} ${esc(dm(nextDay.d))}</b> · ${esc(dayText(nextDay.rows))}</div>` : '';
  return `<div class="sv-printhead"><h2>Stoffverteilungsplan ${esc(p.title)}</h2><p>${until ? `bis ${esc(dOf(until).toLocaleDateString('de-DE'))} · ` : ''}Stand ${esc(new Date().toLocaleDateString('de-DE'))}</p></div>
    <div class="sv-bar">${pick}<label class="field sv-search">Suchen<input class="input" type="search" data-f="q" value="${esc(search)}" placeholder="Thema, Hinweis, Werkzeug …"></label>
      <button type="button" class="btn ghost sm sv-jump" data-a="jump">${icon('clock', 14)} Zu heute</button><button type="button" class="btn ghost sm" data-a="add">${icon('plus', 14)} Termin</button></div>
    ${nextBox}
    ${secs.length ? `<div class="sv-secs">${secs.map(secHtml).join('')}</div>` : `<p class="muted">${p.rows.length ? 'Nichts gefunden.' : 'Noch keine Termine – „+ Termin“ legt den ersten an.'}</p>`}${notes}${src}`;
}
const addDays = (iso, n) => { const d = dOf(iso); d.setDate(d.getDate() + n); return isoOf(d); };
// Für „Heute“ (seit 2.73.0): je Plan mit Lerngruppe der nächste Termin ab heute – ein Punkt „Stoffverteilungsplan“
export function upcoming(today = todayISO()) {
  return plans().filter(p => p.gid).map(p => { const x = daysOf(p).find(d => d.d && d.d >= today && !d.off); return x ? { p, d: x.d, text: dayText(x.rows) } : null; })
    .filter(Boolean).sort((a, b) => a.d.localeCompare(b.d) || a.p.title.localeCompare(b.p.title, 'de'));
}
export const dayShort = iso => `${shortDay(iso)} ${dm(iso)}`;

// ---------- Bearbeiten ----------
const field = (name, label, v, attr = '') => `<label class="field">${label}<input class="input" name="${name}" value="${esc(v ?? '')}" ${attr}></label>`;
const area = (name, label, v, rows = 3) => `<label class="field">${label}<textarea class="input" name="${name}" rows="${rows}">${esc(v ?? '')}</textarea></label>`;
function rowDialog(p, i, insertAfter = false) {
  const base = p.rows[i] || {}, r = insertAfter || i < 0 ? { d: base.d || '', n: base.n ? base.n + 1 : 1, w: base.w || '' } : base;
  const isNew = insertAfter || i < 0;
  const st = r.off ? 'off' : r.st === 'ok' ? 'ok' : '';
  dialog({ title: isNew ? 'Termin hinzufügen' : 'Termin bearbeiten', wide: true, body: `
    <div class="two">${field('d', 'Datum <small class="muted">(leer = Datum offen)</small>', r.d, 'type="date"')}${field('n', 'Stunde', r.n || '', 'type="number" min="1" max="12"')}</div>
    ${r.w || (!r.d && p.rows.some(x => x.w)) ? field('w', 'Projektwoche', r.w, 'maxlength="40" placeholder="z. B. Woche 3"') : ''}
    <div class="two">${field('topic', 'Überthema <small class="muted">(nur beim ersten Termin des Themas nötig)</small>', r.topic, 'maxlength="80"')}${field('theme', 'Thema der Stunde', r.theme, 'maxlength="300"')}</div>
    ${p.subject === 'Sport' || r.grp ? field('grp', 'Gruppierung', r.grp, 'maxlength="80"') : ''}
    ${area('notes', 'Hinweise', r.notes, 5)}${area('media', 'Medien und Werkzeuge', r.media, 2)}
    <fieldset class="sv-status"><legend>Status</legend>${[['', 'geplant'], ['ok', 'gehalten (bestätigt)'], ['off', 'entfällt']].map(([v, t]) => `<label class="check"><input type="radio" name="st" value="${v}" ${st === v ? 'checked' : ''}> ${t}</label>`).join('')}</fieldset>
    ${field('off', 'Grund, falls entfällt', r.off, 'maxlength="200" placeholder="z. B. Weihnachtsferien, Klassenfahrt"')}
    <p class="muted small-text">„Gehalten“ nur nach eigener Rückmeldung setzen – ein abgelaufenes Datum heißt nicht, dass die Stunde stattfand. Soll ein Ausfall die folgenden Themen verschieben, „Termin entfällt“ am Tag nutzen.</p>
    ${isNew ? '' : `<p class="sv-dlg-acts"><button type="button" class="btn ghost sm" data-x="below">${icon('plus', 14)} Termin darunter einfügen</button><button type="button" class="btn ghost sm danger-text" data-x="del">${icon('trash', 14)} Zeile löschen</button></p>`}`,
    onOpen: (el, close) => {
      el.querySelector('[data-x=below]')?.addEventListener('click', () => { close(); rowDialog(p, i, true); });
      el.querySelector('[data-x=del]')?.addEventListener('click', () => { close(); confirmDialog('Zeile löschen', `„${r.theme || r.off || 'Termin'}“ aus dem Plan löschen?`).then(ok => ok && changePlan(p.id, x => { x.rows.splice(i, 1); })); });
    },
    onSubmit: fd => {
      const v = k => String(fd.get(k) ?? '').trim(), stv = v('st');
      const o = { id: isNew ? uid() : base.id || uid() };
      const d = v('d'); if (d) o.d = d;
      const n = Math.round(Number(v('n'))); if (n >= 1 && n <= 12) o.n = n;
      for (const k of ['w', 'topic', 'theme', 'grp', 'notes', 'media']) if (v(k)) o[k] = v(k);
      if (stv === 'off') o.off = v('off') || 'entfällt'; else if (stv === 'ok') o.st = 'ok';
      if (!o.theme && !o.off && !o.topic) throw new Error('Bitte ein Thema eintragen (oder „entfällt“ wählen).');
      changePlan(p.id, x => {
        if (isNew) x.rows.splice(i < 0 ? x.rows.length : i + 1, 0, o); else x.rows[i] = o;
        if (o.d !== base.d || isNew) x.rows = sortRows(x.rows);
      });
    } });
}
function planDialog(p = null) {
  const subs = [...new Set([...SUBJ_ORDER, ...plans().map(subjOf)])];
  dialog({ title: p ? 'Plan bearbeiten' : 'Neuer Stoffverteilungsplan', wide: true, body: `
    <div class="two">${field('title', 'Titel <small class="muted">(Fach und Klasse, z. B. „Technik 7“)</small>', p?.title, 'maxlength="60" required')}
      <label class="field">Fach<input class="input" name="subject" list="sv-subj" maxlength="30" value="${esc(p?.subject || sel.subject || 'Technik')}"><datalist id="sv-subj">${subs.map(s => `<option value="${esc(s)}">`).join('')}</datalist></label></div>
    ${(p?.notes?.length ? p.notes : [{ k: 'Grundlage', t: '' }]).map((n, k) => `<div class="two sv-note">${field('k' + k, 'Überschrift', n.k, 'maxlength="60"')}${area('t' + k, 'Text', n.t, 3)}</div>`).join('')}
    ${field('k_new', 'Weitere Notiz – Überschrift', '', 'maxlength="60"')}${area('t_new', 'Text', '', 2)}
    ${p ? `<p class="sv-dlg-acts"><button type="button" class="btn ghost sm danger-text" data-x="del">${icon('trash', 14)} Plan löschen</button></p>` : ''}`,
    onOpen: (el, close) => el.querySelector('[data-x=del]')?.addEventListener('click', () => { close();
      confirmDialog('Plan löschen', `„${p.title}“ mit allen ${p.rows.length} Zeilen löschen? Das lässt sich nicht rückgängig machen (außer über eine Sicherung).`).then(ok => ok && store.update(s => { s.stoff.list = s.stoff.list.filter(x => x.id !== p.id); })); }),
    onSubmit: fd => {
      const v = k => String(fd.get(k) ?? '').trim(), title = v('title');
      if (!title) throw new Error('Bitte einen Titel eingeben.');
      if (plans().some(x => x.id !== p?.id && x.title.toLowerCase() === title.toLowerCase() && (x.subject || '') === v('subject'))) throw new Error('Einen Plan mit diesem Titel gibt es schon.');
      const notes = [...(p?.notes?.length ? p.notes : [{}]).map((_, k) => ({ k: v('k' + k), t: v('t' + k) })), { k: v('k_new'), t: v('t_new') }].filter(n => n.t);
      if (p) changePlan(p.id, x => { x.title = title; x.subject = v('subject'); x.notes = notes; });
      else { const id = uid(); store.update(s => { s.stoff ||= { list: [] }; const np = { id, title, subject: v('subject'), gid: '', sheet: '', src: '', at: todayISO(), rows: [], notes }; np.gid = guessGid(np); s.stoff.list.push(np); }); sel = { subject: v('subject') || 'Sonstiges', id }; remember(); }
    } });
}
function cancelDialog(p, d) {
  const idx = p.rows.map((r, i) => i).filter(i => p.rows[i].d === d && !p.rows[i].off);
  if (!idx.length) return;
  const later = p.rows.filter(r => r.d > d && !r.off).length;
  dialog({ title: `Termin ${dayLabel(d)} entfällt`, submit: 'Entfällt', body: `
    ${field('reason', 'Grund', '', 'maxlength="200" placeholder="z. B. Klassenfahrt, Krankheit, Projekttag"')}
    <label class="check"><input type="checkbox" name="shift" checked> Folgende Themen je einen Termin nach hinten schieben (${later} Termin${later === 1 ? '' : 'e'} danach; was hinten überläuft, kommt zu „Datum offen“)</label>
    <p class="muted small-text">Ohne Haken wird nur dieser Tag als entfallen markiert, seine Themen bleiben stehen. Eine schon geplante Stunde in KlassenKompass bleibt unverändert – bei Bedarf dort das Datum ändern.</p>`,
    onSubmit: fd => {
      const reason = String(fd.get('reason') || '').trim() || 'Ausfall';
      changePlan(p.id, x => {
        if (fd.get('shift') === 'on') x.rows = cancelAndShift(x.rows, idx[0], reason, idx.length);
        else idx.forEach(i => { x.rows[i].off = reason; delete x.rows[i].st; });
      });
      toast(fd.get('shift') === 'on' ? 'Termin entfällt, folgende Themen verschoben.' : 'Termin als entfallen markiert.');
    } });
}
function printDialog(p) {
  dialog({ title: 'Drucken', submit: 'Drucken', body: `<p class="muted small-text">Druckt „${esc(p.title)}“ mit allen Hinweisen (oder als PDF speichern im Druckdialog).</p>
    ${field('until', 'Nur bis Datum <small class="muted">(leer = ganzer Plan; z. B. Termin des Unterrichtsbesuchs)</small>', '', 'type="date"')}`,
    onSubmit: fd => {
      until = String(fd.get('until') || ''); const was = allOpen; allOpen = true; draw();
      document.body.classList.add('sv-printing');
      setTimeout(() => { window.print(); document.body.classList.remove('sv-printing'); until = ''; allOpen = was; draw(); }, 80);
    } });
}

function onClick(e) {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a, { p } = current();
  if (a === 'subject') { sel.subject = b.dataset.s; sel.id = ''; jump = true; remember(); return draw(); }
  if (a === 'plan') { sel.id = b.dataset.id; jump = true; remember(); return draw(); }
  if (a === 'jump') { const w = root.querySelector('.sv-day2.now, .sv-day2.next'); if (w) w.scrollIntoView({ block: 'center', behavior: 'smooth' }); else toast('Keine kommende Woche im Plan.'); return; }
  if (a === 'open') return lessons.edit(b.dataset.id);
  if (a === 'new') { if (p?.gid) lessons.plan({ gid: p.gid, date: b.dataset.date, title: b.dataset.title }); return; }
  if (a === 'import') return document.dispatchEvent(new CustomEvent('kk-import'));
  if (a === 'new-plan') return planDialog();
  if (!p) return;
  if (a === 'plan-edit') return planDialog(p);
  if (a === 'row') return rowDialog(p, Number(b.dataset.i));
  if (a === 'add') return rowDialog(p, -1);
  if (a === 'cancel') return cancelDialog(p, b.dataset.date);
  if (a === 'print') return printDialog(p);
}
function onChange(e) {
  const f = e.target.closest('[data-f="gid"]'); if (!f) return;
  const { p } = current(); if (p) changePlan(p.id, x => { x.gid = f.value; });
}
let qTimer = 0;
function onInput(e) {
  const f = e.target.closest('[data-f="q"]'); if (!f) return;
  clearTimeout(qTimer); qTimer = setTimeout(() => { search = f.value; draw(); const i = root?.querySelector('[data-f="q"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250);
}
