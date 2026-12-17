// Bereich Hilfehefte (seit 2.80.0, Lehrkraft 16.12.2026: „erstelle sie am besten auch in der App wie die Präsentationen –
// Vorlagen, die man übertragen lassen, aber auch anpassen kann“). Je Werkstück ein Heft im Aufbau des früheren
// Hilfeheft-Baukastens (hh_bauen.py): Titelseite mit Inhalt, dann je Arbeitsschritt eine Seite A4 quer – links große
// Bilder, rechts Achtung, Problemkarten („Problem – nächster Schritt“) und „Weiter“. Alles in der App änderbar
// (Seite bearbeiten, verschieben, kopieren), ein Heft dient als Vorlage für ein neues. Drucken: A4 quer oder A5
// (zwei Seiten auf einem A4-Blatt hochkant, in der Mitte schneiden). Bilder kommen aus Google Drive (js/driveimg.js).
// Daten: state.hefte (Format js/heftformat.js), Import „hilfehefte“ (docs/IMPORT.md). Direktlink: #/hilfehefte?heft=<Werkstück>.
import * as store from './store.js';
import * as groups from './groups.js';
import { uid } from './engine.js';
import { esc, icon, todayISO, dialog, confirmDialog, toast, downloadFile } from './ui.js';
import { imgsOf, shortOf, pageNo, nextText, imgRef, cardsToText, cardsFromText, tableToText, tableFromText, autoLayout, heftExport, metaOf, klassenOf, STOFFE, ARTEN, GUIDE, END, PAGE_MAX, IMG_MAX } from './heftformat.js';
import * as drive from './driveimg.js';
import { applyWork } from './arbeitsstand.js';
import { onHydrate } from './images.js';

const SEL_KEY = 'klassenkompass.heftSel';
const list = (s = store.get()) => s.hefte?.list || [];
const byId = id => list().find(b => b.id === id) || null;
let root = null, sel = { id: '', kl: '', q: '' };
// Farben der Teile in den Zeichnungen (wie teile_einfaerben.py): Nr.-Spalte der Teiletabelle
const TEILFARBEN = { 1: '#9ECAE1', 2: '#FFD166', 3: '#A7D38D', 4: '#F4A3A8', 5: '#CDB4DB' };

// ---------- Import ----------
// Gleiches Werkstück: mit „replace“ ersetzen, sonst als weiteres Heft „Titel (2)“ – eigene Änderungen gehen nie verloren
export function applyHefte(listIn, { replace = false } = {}) {
  let created = 0, replaced = 0;
  store.update(s => {
    s.hefte ||= { list: [] };
    for (const h of listIn) {
      const copy = withIds(h), old = s.hefte.list.find(x => x.title.toLowerCase() === h.title.toLowerCase());
      if (old && replace) { Object.assign(old, copy, { id: old.id, at: todayISO() }); replaced++; continue; }
      if (old) { let n = 2; while (s.hefte.list.some(x => x.title.toLowerCase() === `${h.title} (${n})`.toLowerCase())) n++; copy.title = `${h.title} (${n})`.slice(0, 40); }
      s.hefte.list.push({ ...copy, at: todayISO() }); created++;
    }
  });
  return { created, replaced };
}
const withIds = h => ({ ...structuredClone(h), id: uid(), pages: h.pages.map(p => ({ ...structuredClone(p), id: uid() })) });

export function mount(el) {
  root = el;
  try { sel = { ...sel, ...JSON.parse(localStorage.getItem(SEL_KEY) || '{}'), q: '' }; } catch {}
  const q = new URLSearchParams(location.hash.split('?')[1] || '');
  if (q.get('heft')) { const n = q.get('heft').toLowerCase(), b = list().find(x => x.title.toLowerCase() === n) || list().find(x => x.title.toLowerCase().includes(n)); sel.id = b?.id || ''; }
  el.onclick = onClick;
  el.oninput = e => { if (e.target.matches?.('.hh-search')) { sel.q = e.target.value; remember(); filterList(); } };
  const off = store.subscribe(() => { const d = document.querySelector('dialog[open]'); if (d) d.addEventListener('close', () => setTimeout(draw), { once: true }); else draw(); });
  draw();
  return () => { off(); el.onclick = null; el.oninput = null; root = null; document.body.classList.remove('hh-printing'); document.querySelector('.hh-print')?.remove(); };
}
const remember = () => { try { localStorage.setItem(SEL_KEY, JSON.stringify({ id: sel.id, kl: sel.kl })); } catch {} };   // Suche nicht merken

// ---------- Seiten zeichnen (Maße wie hilfeheft_vorlage.py, in cqw: 100 = Seitenbreite 297 mm) ----------
const img = ref => /^potm:/.test(ref) ? `<img src="./img/potm/${esc(ref.slice(5))}.webp" alt="">` : `<img data-ref="${esc(ref)}" alt="">`;
const foot = (left, n, N) => `<div class="hh-foot"><span>${esc(left)}</span><span>Seite ${n} von ${N}</span></div>`;
function titleHtml(b) {
  const N = b.pages.length + 1, size = Math.min(110, Math.floor(8600000 / 12700 / (0.6 * Math.max(1, b.title.length))));
  const cols = b.pages.length > 12 ? 4 : 3, per = Math.max(1, Math.ceil(b.pages.length / cols));
  return `<div class="hh-pg hh-title-pg" data-pg="0"><div class="hh-in">
    ${b.logo ? `<div class="hh-logo">${img(b.logo)}</div>` : ''}
    <div class="hh-chips"><span class="hh-chip${metaOf(b).art === 'konstr' ? ' hh-chip-k' : ''}">${metaOf(b).art === 'konstr' ? 'KONSTRUKTIONSAUFGABE' : 'HILFEHEFT'}</span>${[metaOf(b).stoff, metaOf(b).kl && 'Klasse ' + metaOf(b).kl.replace(/\//g, ' / ')].filter(Boolean).map(x => `<span class="hh-chip2">${esc(x)}</span>`).join('')}</div>
    <div class="hh-ws" style="--ws:${size}">${esc(b.title)}</div>
    <div class="hh-sub" style="--ws:${size}">Hilfe während der Arbeit</div>
    <div class="hh-guide"><b>SO BENUTZT DU DAS HEFT</b>${b.guide.map((g, i) => `<p><i>${i + 1}</i><span>${esc(g)}</span></p>`).join('')}</div>
    ${b.cover ? `<div class="hh-cover">${img(b.cover)}</div>` : ''}
    <div class="hh-toc"><b>INHALT</b><ol class="c${cols}" style="--rows:${per}">${b.pages.map((p, i) => `<li><b>${i + 1}</b><span>${esc(shortOf(p))}</span><small>S. ${pageNo(i)}</small></li>`).join('')}</ol></div>
    ${foot('', 1, N)}</div></div>`;
}
// Überschrift einer Karte: führende Nummer („1 Raspeln“) als runde Marke, damit die Reihenfolge sofort sichtbar ist (2.80.1)
function cardHead(h) {
  const m = String(h).match(/^\s*(\d{1,2})[.)]?\s+(\S[\s\S]*)$/);
  return m ? `<p class="hh-ch hh-chn"><i>${m[1]}</i><span>${esc(m[2])}</span></p>` : `<p class="hh-ch">${esc(h)}</p>`;
}
// „Weiter“-Feld: unten in der Spalte, Ziel groß, Seitenzahl als eigene Marke (2.80.1)
function nextHtml(b, i) {
  const t = nextText(b, i), last = !b.pages[i].next && i + 1 >= b.pages.length, m = String(t).match(/^(.*?)\s*·\s*(S\.\s*\d+)\s*$/);
  return `<div class="hh-next${last ? ' hh-end' : ''}"><i aria-hidden="true">${last ? '✓' : '→'}</i><span><small>${last ? 'Zum Schluss' : 'Weiter mit'}</small><b>${esc(m ? m[1] : t)}</b></span>${m ? `<em>${esc(m[2])}</em>` : ''}</div>`;
}
function stepHtml(b, i) {
  const p = b.pages[i], N = b.pages.length + 1, warn = p.warn || [], pos = warn.length ? Math.min(p.warnAt ?? 0, p.cards.length) : -1;
  const achtung = `<div class="hh-card hh-warn"><div class="hh-wh"><i aria-hidden="true">!</i>Achtung</div>${warn.map(t => `<p>${esc(t)}</p>`).join('')}</div>`;
  const cards = p.cards.map((c, k) => (k === pos ? achtung : '') + `<div class="hh-card">${c.h ? cardHead(c.h) : ''}${c.l.map(t => `<p>${esc(t)}</p>`).join('')}</div>`).join('') + (pos >= p.cards.length ? achtung : '');
  const teile = p.table && /teil|bauteil|werkstück/i.test(p.table[0].slice(1).join(' '));
  const table = p.table ? `<table class="hh-tab"><thead><tr>${p.table[0].map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${p.table.slice(1).map(r => `<tr>${r.map((c, j) => `<td${teile && j === 0 && TEILFARBEN[c] ? ` style="background:${TEILFARBEN[c]}"` : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '';
  return `<div class="hh-pg" data-pg="${i + 1}" data-pid="${esc(p.id)}"><div class="hh-in">
    <div class="hh-num${i + 1 > 9 ? ' hh-n2' : ''}">${i + 1}</div>
    <div class="hh-eye">HILFEHEFT · ${esc(b.title.toUpperCase())}</div>
    <div class="hh-prog" aria-label="Schritt ${i + 1} von ${b.pages.length}"><span>SCHRITT ${i + 1} VON ${b.pages.length}</span><span class="hh-track" style="--n:${b.pages.length}">${b.pages.map((_, k) => `<i class="${k < i ? 'd' : k === i ? 'c' : ''}"></i>`).join('')}</span></div>
    <div class="hh-t">${esc(p.t)}</div><div class="hh-rule"></div>
    <div class="hh-left"><div class="hh-imgs">${p.imgs.map(x => `<div class="hh-ib" style="left:${x.x * 100}%;top:${x.y * 100}%;width:${x.w * 100}%;height:${x.h * 100}%">${img(x.src)}</div>`).join('')}</div>
      ${p.hint?.length ? `<div class="hh-hint">${p.hint.map(t => `<p>${esc(t)}</p>`).join('')}</div>` : ''}</div>
    <div class="hh-col">${table}${cards}${nextHtml(b, i)}</div>
    ${foot('Hilfeheft ' + b.title, pageNo(i), N)}</div></div>`;
}
// Schrift der rechten Spalte wie im Baukasten: 30 pt, bei Bedarf bis 15 pt kleiner (in 0,5-pt-Schritten, binär gesucht)
function fitAll(host) {
  host.querySelectorAll('.hh-col').forEach(col => {
    const set = v => col.style.setProperty('--fs', v), over = () => col.scrollHeight > col.clientHeight + 1;
    set(30); if (!over()) return;
    let lo = 0, hi = 30;   // Schritte von 15 pt (lo) bis 30 pt (hi) à 0,5 pt
    while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); set(15 + mid / 2); if (over()) hi = mid - 1; else lo = mid; }
    set(15 + lo / 2); col.classList.toggle('hh-full', over());
  });
}

// ---------- Hilfeheft-Seiten in der Präsentation (seit 2.80.0, Lehrkraft 16.12.2026: „die Folien aus dem Hilfeheft in die
// Präsentation übertragen“): Phase „Hilfeheft-Seite“ (lessons.js) → Folie mit layout „heft“ (slides.js) ----------
// Heft zu einem Namen (Titel des Hefts, sonst Titel der Stunde/Phase, der den Heftnamen enthält)
export function heftFor(...names) {
  const l = list(), ns = names.filter(Boolean).map(x => String(x).toLowerCase());
  for (const n of ns) { const b = l.find(x => x.title.toLowerCase() === n); if (b) return b; }
  for (const n of ns) { const b = [...l].sort((a, c) => c.title.length - a.title.length).find(x => n.includes(x.title.toLowerCase()) || x.title.toLowerCase().includes(n)); if (b) return b; }
  return null;
}
export const heftTitles = () => list().map(b => b.title);
// „3“, „3–5“, „3, 5, 7“, „0“ (Titelseite) → Seitennummern (0 = Titelseite, n = Schritt n); leer = alle Schritte
export function pagesOf(b, text) {
  const n = b?.pages.length || 0, out = [];
  for (const part of String(text || '').split(/[\n,;]+/).map(x => x.trim()).filter(Boolean)) {
    const m = part.match(/^(\d{1,2})\s*(?:[-–—]|bis)\s*(\d{1,2})$/), one = part.match(/^(?:schritt\s*)?(\d{1,2})\b/i) || (/^titel/i.test(part) ? [0, '0'] : null);
    if (m) { const a = Number(m[1]), z = Number(m[2]); for (let k = Math.min(a, z); k <= Math.max(a, z); k++) out.push(k); }
    else if (one) out.push(Number(one[1]));
  }
  const ok = [...new Set(out)].filter(k => k >= 0 && k <= n);
  return ok.length ? ok : Array.from({ length: n }, (_, k) => k + 1);
}
export function slidePage(id, k) {
  const b = byId(id);
  if (!b) return '<p class="sl-vnone">Dieses Hilfeheft gibt es in der App nicht (mehr) – unter Mehr → Hilfehefte importieren.</p>';
  if (!(k >= 0 && k <= b.pages.length)) return '<p class="sl-vnone">Diese Seite gibt es im Hilfeheft nicht mehr.</p>';
  return k === 0 ? titleHtml(b) : stepHtml(b, k - 1);
}
// Nach jedem Zeichnen mit Bildern (images.hydrate): Drive-Bilder füllen, Schrift der Heftseiten auf Folien einpassen
onHydrate(el => {
  if (!el.querySelector?.('.hh-pg')) return;
  drive.hydrate(el);
  if (!el.closest?.('.hh-page') && !el.querySelector('.hh-page')) requestAnimationFrame(() => fitAll(el));
});

// ---------- Ansicht ----------
function draw() {
  if (!root) return;
  const b = byId(sel.id);
  if (!b) { sel.id = ''; root.innerHTML = listHtml(); filterList(); }
  else root.innerHTML = heftHtml(b);
  remember();
  drive.hydrate(root);
  if (b) (document.fonts?.ready || Promise.resolve()).then(() => root && fitAll(root));
}
// Übersicht (seit 2.81.0, Lehrkraft 17.12.2026: „mache die Hilfeheft-Übersicht besser und übersichtlicher“): nach Werkstoff
// gruppiert, je Gruppe nach Klasse und Name sortiert; Suche (Werkstück oder Schritt) und Klassenfilter blenden nur aus,
// ohne neu zu zeichnen (das Suchfeld behält den Fokus). Kachel: Titelbild, Klasse, Art, Schritte als Vorschau.
const STOFF_ICON = { Holz: '🪵', Metall: '🔩', Kunststoff: '🧪', Elektro: '⚡' };
const klLabel = kl => kl ? `Kl. ${kl.replace(/\//g, ' / ')}` : '';
const dateDE = iso => iso ? iso.split('-').reverse().slice(0, 2).join('.') + '.' : '';
function tileHtml(b) {
  const m = metaOf(b), steps = b.pages.map(shortOf), hay = [b.title, m.stoff, ...steps].join(' ').toLowerCase();
  return `<button type="button" title="${esc(b.title)}" class="hh-tile card${m.art === 'konstr' ? ' hh-konstr' : ''}" data-a="open" data-id="${esc(b.id)}" data-kl="${esc(klassenOf(m.kl).join(' '))}" data-q="${esc(hay)}">
    <span class="hh-tcover">${b.cover ? img(b.cover) : `<span class="hh-tph">${icon('image', 34)}</span>`}
      <span class="hh-tbadges">${m.kl ? `<em class="hh-bkl">${esc(klLabel(m.kl))}</em>` : ''}${m.art === 'konstr' ? '<em class="hh-bart">Konstruktionsaufgabe</em>' : ''}</span></span>
    <span class="hh-tinfo"><b>${esc(b.title)}</b>
      <small class="hh-tmeta">${m.art === 'konstr' ? '<span>Ohne Bauplan</span>' : ''}<span>${b.pages.length} Schritte</span>${b.at ? `<span>Stand ${esc(dateDE(b.at))}</span>` : ''}</small>
      <span class="hh-tsteps">${steps.slice(0, 8).map((t, i) => `<span><i>${i + 1}</i>${esc(t)}</span>`).join('')}</span></span></button>`;
}
function listHtml() {
  const l = list(), metas = new Map(l.map(b => [b.id, metaOf(b)]));
  const kls = [...new Set(l.flatMap(b => klassenOf(metas.get(b.id).kl)))].sort((a, c) => a - c);
  if (sel.kl && !kls.includes(sel.kl)) sel.kl = '';
  const order = [...STOFFE, ''], groupsOf = order.map(st => ({ st, items: l.filter(b => (metas.get(b.id).stoff || '') === st) })).filter(g => g.items.length);
  const sortKey = b => { const m = metas.get(b.id); return [m.art === 'konstr' ? 1 : 0, Number(klassenOf(m.kl)[0] || 99), b.title.toLowerCase()]; };
  const cmp = (a, c) => { const x = sortKey(a), y = sortKey(c); return x[0] - y[0] || x[1] - y[1] || x[2].localeCompare(y[2], 'de'); };
  const count = st => l.filter(b => metas.get(b.id).stoff === st).length;
  const summary = [`${l.length} ${l.length === 1 ? 'Heft' : 'Hefte'}`, ...STOFFE.filter(count).map(st => `${count(st)} ${st}`)].join(' · ');
  return `<section class="page hh-page">
    <div class="page-head"><div><p class="eyebrow">Technik · Werkstatt</p><h1>Hilfehefte<span class="dot">.</span></h1>
      <p class="sub">Je Werkstück ein Heft: ein Schritt je Seite, „Problem – nächster Schritt“. Antippen zum Ansehen, Anpassen und Drucken.</p></div>
      <div class="head-btns"><button type="button" class="btn ghost" data-a="import">${icon('upload', 16)} Importieren</button><button type="button" class="btn primary" data-a="new">${icon('plus', 16)} Neues Heft</button></div></div>
    ${l.length ? `<div class="hh-tools">
        <input type="search" class="input hh-search" placeholder="Werkstück oder Schritt suchen …" aria-label="Hilfehefte durchsuchen" value="${esc(sel.q || '')}" autocomplete="off">
        ${kls.length > 1 ? `<div class="seg hh-klf" role="group" aria-label="Klasse">${['', ...kls].map(k => `<button type="button" data-a="kl" data-kl="${k}" class="${sel.kl === k ? 'on' : ''}" aria-pressed="${sel.kl === k}">${k ? 'Kl. ' + k : 'Alle'}</button>`).join('')}</div>` : ''}
        <span class="hh-sum muted">${esc(summary)}</span></div>
      ${groupsOf.map(g => `<section class="hh-group" data-st="${esc(g.st)}"><h2 class="hh-gh"><span class="hh-gi" aria-hidden="true">${STOFF_ICON[g.st] || '📘'}</span>${esc(g.st || 'Weitere')}<small>${g.items.length}</small></h2>
        <div class="hh-grid">${[...g.items].sort(cmp).map(tileHtml).join('')}</div></section>`).join('')}
      <div class="card ls-empty hh-none" hidden><p><b>Kein Heft gefunden.</b> Anderen Suchbegriff oder „Alle“ Klassen wählen.</p></div>`
      : `<div class="card ls-empty"><p><b>Noch kein Hilfeheft.</b> „Neues Heft“ legt eines mit einer Beispielseite an. Fertige Hefte kommen über den Import oder den Eingang.</p><button type="button" class="btn primary sm" data-a="new">${icon('plus', 14)} Neues Heft</button></div>`}
    <p class="muted small-text hh-note">Bilder: aus Google Drive (Ordner „Bildquellen“ per Link freigegeben). Die App lädt jedes Bild einmal je Gerät und hält es dort vor – danach auch offline. Klasse, Werkstoff und Art: im Heft unter „Titelseite“.</p>
  </section>`;
}
// Suche und Klassenfilter: nur ausblenden, nicht neu zeichnen
function filterList() {
  if (!root) return;
  const q = String(sel.q || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  let shown = 0;
  root.querySelectorAll('.hh-group').forEach(g => {
    let n = 0;
    g.querySelectorAll('.hh-tile').forEach(t => { const ok = (!sel.kl || t.dataset.kl.split(' ').includes(sel.kl)) && q.every(w => t.dataset.q.includes(w)); t.hidden = !ok; n += ok; });
    g.hidden = !n; shown += n; const c = g.querySelector('.hh-gh small'); if (c) c.textContent = n;
  });
  const none = root.querySelector('.hh-none'); if (none) none.hidden = !!shown || !root.querySelector('.hh-group');
  root.querySelectorAll('.hh-klf button').forEach(b => { const on = b.dataset.kl === sel.kl; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
}
const metaChips = b => { const m = metaOf(b); return [m.stoff && `<em class="hh-chipm">${STOFF_ICON[m.stoff] || ''} ${esc(m.stoff)}</em>`, m.kl && `<em class="hh-chipm">${esc(klLabel(m.kl))}</em>`, `<em class="hh-chipm${m.art === 'konstr' ? ' hh-konstr' : ''}">${ARTEN[m.art]}</em>`].filter(Boolean).join(''); };
function heftHtml(b) {
  const pages = [titleHtml(b), ...b.pages.map((_, i) => stepHtml(b, i))];
  const bar = (i) => i === 0
    ? `<div class="hh-bar"><b>Titelseite</b><span class="wk-sp"></span><button type="button" class="btn ghost sm" data-a="edit-heft">${icon('edit', 14)} Titelseite</button><button type="button" class="btn ghost sm" data-a="add" data-i="-1">${icon('plus', 14)} Schritt davor</button></div>`
    : `<div class="hh-bar"><b>Schritt ${i}</b><small class="muted">Seite ${i + 1}</small><span class="wk-sp"></span>
      <button type="button" class="icon-btn" data-a="up" data-i="${i - 1}" ${i === 1 ? 'disabled' : ''} title="Nach vorn" aria-label="Schritt ${i} nach vorn">${icon('up', 16)}</button>
      <button type="button" class="icon-btn" data-a="down" data-i="${i - 1}" ${i === b.pages.length ? 'disabled' : ''} title="Nach hinten" aria-label="Schritt ${i} nach hinten">${icon('down', 16)}</button>
      <button type="button" class="icon-btn" data-a="dup" data-i="${i - 1}" title="Seite kopieren" aria-label="Schritt ${i} kopieren">${icon('layers', 16)}</button>
      <button type="button" class="icon-btn" data-a="del-page" data-i="${i - 1}" title="Seite löschen" aria-label="Schritt ${i} löschen">${icon('trash', 16)}</button>
      <button type="button" class="btn ghost sm" data-a="add" data-i="${i - 1}">${icon('plus', 14)} Schritt danach</button>
      <button type="button" class="btn primary sm" data-a="edit" data-i="${i - 1}">${icon('edit', 14)} Bearbeiten</button></div>`;
  return `<section class="page hh-page">
    <div class="page-head"><div><button type="button" class="btn ghost hh-back" data-a="back">${icon('back', 18)} Alle Hilfehefte</button><h1>${esc(b.title)}<span class="dot">.</span></h1>
      <p class="sub hh-hsub">${metaChips(b)}<span>${b.pages.length} Schritte · ${b.pages.length + 1} Seiten. Seite antippen zum Bearbeiten.</span></p></div>
      <div class="head-btns">
        <button type="button" class="btn ghost" data-a="print" data-f="a4">${icon('print', 16)} Drucken A4</button>
        <button type="button" class="btn ghost" data-a="print" data-f="a5" title="Zwei Seiten je A4-Blatt, beidseitig: drucken, in der Mitte schneiden, Stapel aufeinanderlegen">${icon('print', 16)} Drucken A5</button>
        <button type="button" class="btn ghost" data-a="more">${icon('sliders', 16)} Mehr</button></div></div>
    <div class="hh-pages">${pages.map((h, i) => `<div class="hh-wrap">${bar(i)}${h}</div>`).join('')}</div>
  </section>`;
}

// ---------- Dialoge ----------
const field = (name, label, v, attr = '') => `<label class="field">${label}<input class="input" name="${name}" value="${esc(v ?? '')}" ${attr}></label>`;
const area = (name, label, v, rows = 4, ph = '') => `<label class="field">${label}<textarea class="input" name="${name}" rows="${rows}" placeholder="${esc(ph)}">${esc(v ?? '')}</textarea></label>`;
const pct = v => Math.round(v * 100);
const imgsToText = imgs => imgs.map(x => `${x.src} | ${pct(x.x)} ${pct(x.y)} ${pct(x.w)} ${pct(x.h)}`).join('\n');
function imgsFromText(text) {
  const out = [];
  String(text || '').split('\n').map(l => l.trim()).filter(Boolean).forEach((l, i) => {
    const [a, b = ''] = l.split('|'), src = imgRef(a);
    if (!src) throw new Error(`Bild ${i + 1}: „${a.trim().slice(0, 40)}“ ist kein Drive-Link (Datei in Drive → Teilen → Link kopieren) und kein „drive:…“.`);
    const n = b.trim().split(/[\s;,]+/).map(Number).filter(Number.isFinite);
    out.push(n.length === 4 ? { src, x: n[0] / 100, y: n[1] / 100, w: n[2] / 100, h: n[3] / 100 } : { src, auto: true });
  });
  if (out.length > IMG_MAX) throw new Error(`Höchstens ${IMG_MAX} Bilder je Seite.`);
  return out;
}

function pageDialog(b, i) {
  const p = b.pages[i];
  dialog({ title: `Schritt ${i + 1} bearbeiten · ${b.title}`, wide: true, body: `
    <div class="two">${field('t', 'Titel', p.t, 'maxlength="60" required')}${field('k', 'Kurzname <small class="muted">– für Inhalt und „Weiter“, leer = Titel</small>', p.k, 'maxlength="30"')}</div>
    ${area('warn', 'Achtung <small class="muted">– eine Zeile je Punkt, leer = keine Achtung-Karte</small>', (p.warn || []).join('\n'), 2)}
    <label class="field">Achtung-Karte steht<select class="select" name="warnAt">${Array.from({ length: p.cards.length + 1 }, (_, k) => `<option value="${k}" ${k === (p.warnAt ?? 0) ? 'selected' : ''}>${k === 0 ? 'ganz oben' : `nach Karte ${k}`}</option>`).join('')}</select></label>
    ${area('cards', 'Problemkarten <small class="muted">– erste Zeile = Überschrift (z. B. „1  Messen“), darunter Zeilen mit „-“, leere Zeile = neue Karte</small>', cardsToText(p.cards), 9, '1  Messen\n- Vom Nullstrich aus.\n\n2  Anzeichnen\n- Anschlagwinkel fest an die Kante.')}
    ${area('hint', 'Hinweis unter den Bildern <small class="muted">– fett, eine Zeile je Satz</small>', (p.hint || []).join('\n'), 2)}
    ${area('imgs', 'Bilder <small class="muted">– eine Zeile je Bild: Drive-Link oder „drive:…“, dahinter optional „| links oben Breite Höhe“ in Prozent der Bildfläche</small>', imgsToText(p.imgs), 3, 'https://drive.google.com/file/d/…/view | 0 0 100 100')}
    <div class="hh-dthumbs">${p.imgs.map((x, k) => `<a href="${esc(/^drive:/.test(x.src) ? drive.driveLink(x.src) : '#')}" target="_blank" rel="noopener" title="Bild ${k + 1} in Drive öffnen"><span>${k + 1}</span>${img(x.src)}</a>`).join('')}</div>
    <label class="check"><input type="checkbox" name="auto"> Bilder automatisch anordnen</label>
    ${area('table', 'Teiletabelle <small class="muted">– optional, Spalten mit „|“, erste Zeile = Kopf</small>', tableToText(p.table), 3, 'Nr. | Teil | Maße in mm | Material\n1 | Rumpf | 300 × 60 × 20 | Kiefer')}
    ${field('next', '„Weiter“-Text <small class="muted">– leer = automatisch (nächster Schritt und Seite)</small>', p.next, `maxlength="80" placeholder="${esc(nextText({ ...b, pages: b.pages.map((x, k) => k === i ? { ...x, next: '' } : x) }, i))}"`)}
    <p class="muted small-text">Neues Bild: in Drive in den Ordner „Bildquellen“ des Werkstücks legen (der Ordner ist per Link freigegeben), Rechtsklick → Teilen → Link kopieren, hier einfügen.</p>`,
    onOpen: el => drive.hydrate(el),
    onSubmit: fd => {
      const t = String(fd.get('t') || '').trim().slice(0, 60); if (!t) throw new Error('Bitte einen Titel eingeben.');
      let imgs = imgsFromText(fd.get('imgs'));
      if (fd.get('auto') === 'on' || imgs.some(x => x.auto)) { const lay = autoLayout(imgs.length); imgs = imgs.map((x, k) => ({ src: x.src, ...lay[k] })); }
      const cards = cardsFromText(fd.get('cards')), warn = String(fd.get('warn') || '').split('\n').map(x => x.trim()).filter(Boolean);
      const table = tableFromText(fd.get('table')), hint = String(fd.get('hint') || '').split('\n').map(x => x.trim()).filter(Boolean);
      const k = String(fd.get('k') || '').trim(), next = String(fd.get('next') || '').trim();
      edit(b, h => { const x = h.pages.find(y => y.id === p.id); if (!x) return;
        Object.keys(x).forEach(key => key !== 'id' && delete x[key]);
        Object.assign(x, { t, imgs, cards }, k && k !== t ? { k } : {}, hint.length ? { hint } : {}, warn.length ? { warn, warnAt: Math.min(Number(fd.get('warnAt')) || 0, cards.length) } : {}, table.length > 1 ? { table } : {}, next ? { next } : {}); });
      toast('Gespeichert.');
    } });
}
function heftDialog(b) {
  dialog({ title: `Titelseite · ${b.title}`, wide: true, body: `
    <div class="two">${field('title', 'Werkstück', b.title, 'maxlength="40" required')}${field('end', '„Weiter“ auf der letzten Seite', b.end, 'maxlength="80"')}</div>
    <div class="three">${field('kl', 'Klasse <small class="muted">– z. B. 6, 7 oder 6/8</small>', metaOf(b).kl, 'maxlength="10"')}
      <label class="field">Werkstoff<select class="select" name="stoff"><option value="">– ohne –</option>${STOFFE.map(x => `<option ${metaOf(b).stoff === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label class="field">Art<select class="select" name="art">${Object.entries(ARTEN).map(([v, t]) => `<option value="${v}" ${metaOf(b).art === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
    <div class="two">${field('cover', 'Titelbild <small class="muted">– Drive-Link</small>', b.cover)}${field('logo', 'Logo <small class="muted">– Drive-Link, leer = ohne</small>', b.logo)}</div>
    ${area('guide', 'So benutzt du das Heft <small class="muted">– drei Sätze, eine Zeile je Satz</small>', b.guide.join('\n'), 3)}
    <p class="sv-dlg-acts"><button type="button" class="btn ghost sm danger-text" data-x="del">${icon('trash', 14)} Heft löschen</button></p>`,
    onOpen: (el, close) => el.querySelector('[data-x=del]').addEventListener('click', () => { close();
      confirmDialog('Hilfeheft löschen', `„${b.title}“ mit allen Seiten löschen? Die Bilder in Drive bleiben. Das lässt sich nicht rückgängig machen (außer über eine Sicherung).`).then(ok => { if (!ok) return; store.update(s => { s.hefte.list = s.hefte.list.filter(x => x.id !== b.id); }); sel.id = ''; }); }),
    onSubmit: fd => {
      const title = String(fd.get('title') || '').trim().slice(0, 40); if (!title) throw new Error('Bitte das Werkstück eingeben.');
      if (list().some(x => x.id !== b.id && x.title.toLowerCase() === title.toLowerCase())) throw new Error('Ein Heft mit diesem Namen gibt es schon.');
      const cover = String(fd.get('cover') || '').trim(), logo = String(fd.get('logo') || '').trim();
      if (cover && !imgRef(cover)) throw new Error('Das Titelbild ist kein Drive-Link.');
      if (logo && !imgRef(logo)) throw new Error('Das Logo ist kein Drive-Link.');
      const guide = String(fd.get('guide') || '').split('\n').map(x => x.trim()).filter(Boolean).slice(0, 3);
      const kl = String(fd.get('kl') || '').trim().slice(0, 10), stoff = STOFFE.includes(fd.get('stoff')) ? fd.get('stoff') : '', art = fd.get('art') === 'konstr' ? 'konstr' : 'bau';
      edit(b, h => { delete h.kl; delete h.stoff; delete h.art;
        Object.assign(h, { title, cover: imgRef(cover), logo: imgRef(logo), guide: guide.length ? guide : [...GUIDE], end: String(fd.get('end') || '').trim().slice(0, 80) || END, art }, kl ? { kl } : {}, stoff ? { stoff } : {}); });
      toast('Gespeichert.');
    } });
}
function newDialog() {
  const l = list();
  dialog({ title: 'Neues Hilfeheft', body: `
    ${field('title', 'Werkstück', '', 'maxlength="40" required placeholder="z. B. Vogelhaus"')}
    <label class="field">Vorlage<select class="select" name="from"><option value="">Leeres Heft mit einer Beispielseite</option>${l.map(b => `<option value="${esc(b.id)}">Kopie von „${esc(b.title)}“ (${b.pages.length} Schritte)</option>`).join('')}</select></label>
    <p class="muted small-text">Mit einer Vorlage übernimmt das neue Heft alle Seiten, Bilder und Karten – danach passt du sie an.</p>`,
    submit: 'Anlegen',
    onSubmit: fd => {
      const title = String(fd.get('title') || '').trim().slice(0, 40); if (!title) throw new Error('Bitte das Werkstück eingeben.');
      if (l.some(x => x.title.toLowerCase() === title.toLowerCase())) throw new Error('Ein Heft mit diesem Namen gibt es schon.');
      const src = byId(String(fd.get('from') || ''));
      const h = src ? { ...withIds(src), title, at: todayISO() }
        : { id: uid(), title, logo: '', cover: '', guide: [...GUIDE], end: END, at: todayISO(), pages: [{ id: uid(), t: 'Anzeichnen', imgs: [], warn: ['Erst nach Freigabe sägen.'], warnAt: 0, cards: [{ h: '1  Messen', l: ['Vom Nullstrich aus.'] }, { h: '2  Anzeichnen', l: ['Anschlagwinkel fest an die Kante.'] }] }] };
      store.update(s => { s.hefte ||= { list: [] }; s.hefte.list.push(h); });
      sel.id = h.id; toast(`„${title}“ angelegt.`);
    } });
}
function moreDialog(b) {
  const gl = groups.list().filter(g => !groups.isSport(g));
  dialog({ title: `${b.title} · Mehr`, submit: '', cancel: 'Schließen', body: `
    <div class="hh-more">
      <button type="button" class="btn ghost" data-x="offline">${icon('download', 16)} Bilder für offline aufs Gerät holen</button>
      <button type="button" class="btn ghost" data-x="reload">${icon('repeat', 16)} Bilder neu aus Drive laden <small class="muted">(nach Drehen oder Ersetzen in Drive)</small></button>
      <button type="button" class="btn ghost" data-x="copy">${icon('layers', 16)} Als Vorlage für ein neues Heft</button>
      <button type="button" class="btn ghost" data-x="export">${icon('download', 16)} Als Datei sichern (Import-Format)</button>
      ${gl.length ? `<div class="hh-work"><label class="field">Schritte in den Arbeitsstand der Lerngruppe<select class="select" name="gid">${gl.map(g => `<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('')}</select></label>
        <button type="button" class="btn ghost" data-x="work">${icon('check', 16)} Übernehmen</button></div>` : ''}
      <button type="button" class="btn ghost danger-text" data-x="del">${icon('trash', 16)} Heft löschen</button>
    </div>`,
    onOpen: (el, close) => el.addEventListener('click', async e => {
      const x = e.target.closest('[data-x]')?.dataset.x; if (!x) return;
      if (x === 'copy') { close(); return newDialogFrom(b); }
      if (x === 'export') return downloadFile(`Hilfeheft ${b.title}.json`, JSON.stringify({ app: 'KlassenKompass', kind: 'bundle', v: 1, hilfehefte: [heftExport(b)] }, null, 1));
      if (x === 'work') { const g = groups.list().find(y => y.id === el.querySelector('[name=gid]').value); if (!g) return;
        const r = applyWork([{ title: b.title, group: g.name, steps: b.pages.map((p, i) => ({ t: p.t, nr: String(i + 1) })) }]);
        close(); return toast(r.updated ? `Arbeitsstand „${b.title}“ in ${g.name} aktualisiert (Haken bleiben).` : `Arbeitsstand „${b.title}“ in ${g.name} angelegt.`); }
      if (x === 'del') { close(); return confirmDialog('Hilfeheft löschen', `„${b.title}“ mit allen Seiten löschen? Die Bilder in Drive bleiben. Das lässt sich nicht rückgängig machen (außer über eine Sicherung).`).then(ok => { if (!ok) return; store.update(s => { s.hefte.list = s.hefte.list.filter(y => y.id !== b.id); }); sel.id = ''; draw(); }); }
      if (x === 'reload') { const btn = e.target.closest('button'), refs = imgsOf(b); btn.disabled = true;
        const bad = await drive.reload(refs, (n, all) => { btn.textContent = `Bilder ${n} von ${all} …`; });
        btn.disabled = false; btn.textContent = bad ? `${bad} von ${refs.length} Bildern nicht erreichbar` : `Alle ${refs.length} Bilder neu geladen`; return draw(); }
      if (x === 'offline') { const btn = e.target.closest('button'), refs = imgsOf(b); btn.disabled = true;
        const bad = await drive.prefetch(refs, (n, all) => { btn.textContent = `Bilder ${n} von ${all} …`; });
        btn.disabled = false; btn.textContent = bad ? `${bad} von ${refs.length} Bildern nicht erreichbar` : `Alle ${refs.length} Bilder auf dem Gerät`; }
    }) });
}
function newDialogFrom(b) {
  dialog({ title: `Neues Heft aus „${b.title}“`, submit: 'Anlegen', body: `${field('title', 'Werkstück', '', 'maxlength="40" required placeholder="z. B. Vogelhaus"')}<p class="muted small-text">Alle Seiten, Bilder und Karten werden kopiert; danach passt du sie an. „${esc(b.title)}“ bleibt unverändert.</p>`,
    onSubmit: fd => {
      const title = String(fd.get('title') || '').trim().slice(0, 40); if (!title) throw new Error('Bitte das Werkstück eingeben.');
      if (list().some(x => x.title.toLowerCase() === title.toLowerCase())) throw new Error('Ein Heft mit diesem Namen gibt es schon.');
      const h = { ...withIds(b), title, at: todayISO() };
      store.update(s => { s.hefte.list.push(h); }); sel.id = h.id; toast(`„${title}“ angelegt.`);
    } });
}
function edit(b, fn) { store.update(s => { const h = s.hefte?.list.find(x => x.id === b.id); if (h) { fn(h); h.at = todayISO(); } }); }

// ---------- Drucken: A4 quer (eine Seite je Blatt) oder A5 (zwei Seiten untereinander auf A4 hochkant) ----------
async function print(b, f) {
  const src = root?.querySelector('.hh-pages'); if (!src) return;
  const refs = imgsOf(b).filter(r => drive.DRIVE_RE.test(r));
  if (refs.length) toast('Bilder werden für den Druck geladen …');
  const bad = await drive.prefetch(refs);
  const pgs = [...src.querySelectorAll('.hh-pg')].map(x => x.cloneNode(true));
  document.querySelector('.hh-print')?.remove();
  const host = document.createElement('div'); host.className = `hh-print ${f}`;
  // A5 wie a5_druck.py (Hilfeheft-Baukasten, seit 2.81.4): „Schneiden und Stapeln“ – S = ⌈N/4⌉ Blätter, Blatt b vorn oben 2b−1,
  // unten 2S+2b−1, hinten oben 2b, unten 2S+2b. Beidseitig drucken (lange Kante), in der Mitte schneiden, oberen Stapel auf
  // den unteren legen → Seiten 1 … N der Reihe nach. Schnittmarke am Rand der Vorderseiten.
  if (f === 'a5') {
    const S = Math.ceil(pgs.length / 4), at = n => pgs[n - 1] || Object.assign(document.createElement('div'), { className: 'hh-pg hh-blank' });
    for (let b = 1; b <= S; b++) for (const [front, top, bottom] of [[true, 2 * b - 1, 2 * S + 2 * b - 1], [false, 2 * b, 2 * S + 2 * b]]) {
      const sh = document.createElement('div'); sh.className = 'hh-sheet' + (front ? ' hh-front' : '');
      sh.append(at(top), at(bottom)); host.append(sh);
    }
  }
  else host.append(...pgs);
  document.body.append(host);
  drive.hydrate(host);
  await Promise.all([...host.querySelectorAll('img')].map(i => i.complete && i.src ? 0 : new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 4000); })));
  if (bad) toast(`${bad} Bild${bad === 1 ? '' : 'er'} nicht erreichbar – der Druck zeigt dort einen Hinweis.`, { kind: 'warn' });
  else if (f === 'a5') toast('A5: beidseitig drucken (an der langen Kante spiegeln), Stapel in der Mitte schneiden, obere Hälften auf die unteren legen – fertig ist das Heft in der richtigen Reihenfolge.');
  document.body.classList.add('hh-printing');
  const done = () => { document.body.classList.remove('hh-printing'); host.remove(); removeEventListener('afterprint', done); };
  addEventListener('afterprint', done);
  setTimeout(() => { window.print(); setTimeout(done, 500); }, 80);
}

function move(b, i, d) { edit(b, h => { const j = i + d; if (j < 0 || j >= h.pages.length) return; [h.pages[i], h.pages[j]] = [h.pages[j], h.pages[i]]; }); }
function onClick(e) {
  const t = e.target.closest('[data-a]');
  const b = byId(sel.id);
  if (!t || !root?.contains(t)) {
    // Seite antippen = bearbeiten
    const pg = e.target.closest('.hh-pg'); if (!pg || !b || !root?.contains(pg)) return;
    const n = Number(pg.dataset.pg); return n === 0 ? heftDialog(b) : pageDialog(b, n - 1);
  }
  const a = t.dataset.a, i = Number(t.dataset.i);
  if (a === 'import') return document.dispatchEvent(new CustomEvent('kk-import'));
  if (a === 'new') return newDialog();
  if (a === 'kl') { sel.kl = t.dataset.kl || ''; remember(); return filterList(); }
  if (a === 'open') { sel.id = t.dataset.id; scrollTo(0, 0); return draw(); }
  if (a === 'back') { sel.id = ''; return draw(); }
  if (!b) return;
  if (a === 'edit-heft') return heftDialog(b);
  if (a === 'edit') return pageDialog(b, i);
  if (a === 'up') return move(b, i, -1);
  if (a === 'down') return move(b, i, 1);
  if (a === 'dup') { if (b.pages.length >= PAGE_MAX) return toast(`Höchstens ${PAGE_MAX} Schritte je Heft.`, { kind: 'warn' });
    return edit(b, h => { const p = h.pages[i]; if (p) h.pages.splice(i + 1, 0, { ...structuredClone(p), id: uid(), t: (p.t + ' (Kopie)').slice(0, 60) }); }); }
  if (a === 'add') { if (b.pages.length >= PAGE_MAX) return toast(`Höchstens ${PAGE_MAX} Schritte je Heft.`, { kind: 'warn' });
    const id = uid(); edit(b, h => h.pages.splice(i + 1, 0, { id, t: 'Neuer Schritt', imgs: [], cards: [{ h: '1  …', l: ['…'] }] }));
    return setTimeout(() => { const x = byId(b.id), k = x?.pages.findIndex(p => p.id === id); if (x && k >= 0) pageDialog(x, k); }, 60); }
  if (a === 'del-page') { const p = b.pages[i]; if (!p) return;
    if (b.pages.length === 1) return toast('Ein Heft braucht mindestens einen Schritt.', { kind: 'warn' });
    return confirmDialog('Seite löschen', `Schritt ${i + 1} „${p.t}“ löschen?`).then(ok => ok && edit(b, h => { h.pages = h.pages.filter(x => x.id !== p.id); })); }
  if (a === 'print') return print(b, t.dataset.f);
  if (a === 'more') return moreDialog(b);
}
