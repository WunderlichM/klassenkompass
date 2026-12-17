// Bereich Arbeitsstand (seit 2.77.0, Lehrkraft 13.12.2026: „wo ich abhaken kann, wer wo ist – die Kinder haken auf der
// Liste ab und ich übertrage es“). Je Lerngruppe und Werkstück eine Tabelle: Zeilen = Kinder, Spalten = Arbeitsschritte
// (wie in Hilfeheft und Arbeitsübersicht). Ein Tipp hakt ab bzw. nimmt den Haken weg; „Bis hier“ hakt alle Schritte bis
// zum angetippten ab (zum schnellen Übertragen der Papierliste). Unten je Schritt, wie viele fertig sind; je Kind der
// nächste offene Schritt farbig. Daten: state.work (Format js/workformat.js), Import „arbeitsstand“ (docs/IMPORT.md).
// Direktlink: #/arbeitsstand?gruppe=<Name der Lerngruppe>; Import-Link #/arbeitsstand?import=<JSON, deflate-raw, base64url>
// (seit 2.77.1, erzeugt mit tools/stunden-link.py) öffnet den Import mit Vorschau.
import * as store from './store.js';
import * as groups from './groups.js';
import * as timetable from './timetable.js';
import { uid } from './engine.js';
import { esc, icon, todayISO, dialog, confirmDialog, toast } from './ui.js';
import { mergeSteps, stepsFromText, stepNr, STEP_MAX } from './workformat.js';

const SEL_KEY = 'klassenkompass.workSel';
const boards = (s = store.get()) => s.work?.list || [];
let root = null, sel = { gid: '', id: '', mode: 'eins' };

// ---------- Für andere Bereiche und den Import ----------
export const boardsOf = gid => boards().filter(b => b.gid === gid);
// Import: gleicher Titel und gleiche Lerngruppe → Schritte ersetzen (Haken gleicher Schritte bleiben), sonst neu anlegen
export function applyWork(list) {
  let created = 0, updated = 0;
  const all = groups.list();
  const gidOf = name => { if (!name) return groups.active()?.id || ''; const n = name.toLowerCase(); return (all.find(g => g.name.toLowerCase() === n) || all.find(g => g.name.toLowerCase().includes(n)))?.id || ''; };
  for (const b of list) if (b.group && !gidOf(b.group)) throw new Error(`Arbeitsstand „${b.title}“: Die Lerngruppe „${b.group}“ gibt es nicht.`);
  store.update(s => {
    s.work ||= { list: [] };
    for (const b of list) {
      const gid = gidOf(b.group), old = s.work.list.find(x => x.gid === gid && x.title.toLowerCase() === b.title.toLowerCase());
      if (old) { old.steps = mergeSteps(old.steps, b.steps); updated++; }
      else { s.work.list.push({ id: uid(), gid, title: b.title, steps: mergeSteps([], b.steps), done: {}, at: todayISO() }); created++; }
    }
  });
  return { created, updated };
}

export function mount(el) {
  root = el;
  try { sel = { ...sel, ...JSON.parse(localStorage.getItem(SEL_KEY) || '{}') }; } catch {}
  const q = new URLSearchParams(location.hash.split('?')[1] || '');
  // seit 2.84.0: läuft gerade eine Stunde, deren Lerngruppe einen Arbeitsstand hat, diese vorwählen
  if (!q.get('gruppe')) { const now = Date.now(), r = timetable.lessonsOn(now).find(x => x.gid && now >= x.start - 10 * 60000 && now < x.end && boardsOf(x.gid).length); if (r && r.gid !== sel.gid) sel = { ...sel, gid: r.gid, id: '' }; }
  if (q.get('gruppe')) { const n = q.get('gruppe').toLowerCase(), g = groups.list().find(x => x.name.toLowerCase() === n); if (g) sel = { ...sel, gid: g.id, id: '' }; }
  el.onclick = onClick;
  const off = store.subscribe(() => { const d = document.querySelector('dialog[open]'); if (d) d.addEventListener('close', () => setTimeout(draw), { once: true }); else draw(); });
  draw();
  return () => { off(); el.onclick = null; root = null; };
}
export async function openLink(p) {
  const a = p.get('import'); if (!a) return;
  try {
    const b64 = a.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((a.length + 3) % 4);
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const text = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    history.replaceState(null, '', '#/arbeitsstand');
    (await import('./importer.js')).open({ text: JSON.stringify(JSON.parse(text), null, 1) });
  } catch { toast('Der Import-Link ist unvollständig oder beschädigt.', { kind: 'warn' }); }
}
const remember = () => { try { localStorage.setItem(SEL_KEY, JSON.stringify(sel)); } catch {} };
function current() {
  const gl = groups.list();
  // zuerst Lerngruppen mit Arbeitsstand, dann die übrigen (Technik vor Sport)
  const withB = gl.filter(g => boardsOf(g.id).length), rest = gl.filter(g => !boardsOf(g.id).length && !groups.isSport(g));
  let g = gl.find(x => x.id === sel.gid) || withB[0] || groups.active() || gl[0] || null;
  if (g && !gl.includes(g)) g = gl[0] || null;
  sel.gid = g?.id || '';
  const list = g ? boardsOf(g.id) : [];
  const b = list.find(x => x.id === sel.id) || list[0] || null;
  sel.id = b?.id || '';
  return { gl: [...withB, ...rest.filter(x => !withB.includes(x))], g, list, b };
}

function draw() {
  if (!root) return;
  const { gl, g, list, b } = current();
  const head = `<div class="page-head"><div><p class="eyebrow">Wer ist wo?</p><h1>Arbeitsstand<span class="dot">.</span></h1>
    <p class="sub">Die Kinder haken auf der Arbeitsübersicht ab – du überträgst es hier mit einem Tipp je Feld.</p></div>
    <div class="head-btns">${g ? `<button type="button" class="btn primary" data-a="new">${icon('plus', 16)} Werkstück</button>` : ''}</div></div>`;
  if (!gl.length) { root.innerHTML = `<section class="page work-page">${head}<div class="card ls-empty"><p><b>Noch keine Lerngruppe.</b> Lege sie unter Mehr → Lerngruppen an; dann kannst du hier je Werkstück abhaken.</p><a class="btn primary sm" href="#/">${icon('users', 14)} Zu den Lerngruppen</a></div></section>`; return; }
  const gChips = `<div class="sv-chips wk-groups">${gl.map(x => `<button type="button" class="chip ${x.id === g?.id ? 'on' : ''} ${boardsOf(x.id).length ? '' : 'empty'}" data-a="group" data-id="${esc(x.id)}"${boardsOf(x.id).length ? '' : ' title="Noch kein Werkstück"'}>${esc(x.name)}</button>`).join('')}</div>`;
  const bChips = list.length > 1 ? `<div class="seg work-boards" role="tablist">${list.map(x => `<button type="button" role="tab" class="${x.id === b?.id ? 'on' : ''}" data-a="board" data-id="${esc(x.id)}">${esc(x.title)}</button>`).join('')}</div>` : '';
  const body = b ? boardHtml(g, b) : `<div class="card ls-empty"><p><b>Noch kein Werkstück für ${esc(g.name)}.</b> „Werkstück“ legt eines an: Titel (z. B. „Katamaran“) und die Arbeitsschritte wie auf der Arbeitsübersicht, eine Zeile je Schritt.</p><button type="button" class="btn primary sm" data-a="new">${icon('plus', 14)} Werkstück anlegen</button></div>`;
  root.innerHTML = `<section class="page work-page">${head}${gChips}${bChips}${body}</section>`;
  remember();
}

function boardHtml(g, b) {
  const kids = g.students, n = b.steps.length;
  const doneOf = k => b.done[k.id] || {};
  const count = k => b.steps.filter(s => doneOf(k)[s.id]).length;
  const nextOf = k => b.steps.findIndex(s => !doneOf(k)[s.id]);
  const per = b.steps.map(s => kids.filter(k => doneOf(k)[s.id]).length);
  const allDone = kids.filter(k => n && count(k) === n).length;
  const tools = `<div class="work-tools">
    <div class="seg sm" role="group" aria-label="Antippen">
      <button type="button" class="${sel.mode !== 'bis' ? 'on' : ''}" data-a="mode" data-m="eins">Einzeln</button>
      <button type="button" class="${sel.mode === 'bis' ? 'on' : ''}" data-a="mode" data-m="bis" title="Hakt alle Schritte bis zum angetippten ab">Bis hier</button>
    </div>
    <span class="muted small-text">${kids.length} Kinder · ${n} Schritte${allDone ? ` · ${allDone} ganz fertig` : ''}</span>
    <span class="wk-sp"></span>
    <button type="button" class="btn ghost sm" data-a="edit">${icon('edit', 14)} Schritte</button></div>`;
  const th = b.steps.map((s, i) => `<th scope="col" class="work-step" title="${esc(s.t)}"><span class="work-t">${esc(s.t)}</span><span class="work-num">${esc(stepNr(s, i))}</span></th>`).join('');
  const rows = kids.map(k => {
    const d = doneOf(k), nx = nextOf(k), c = count(k);
    return `<tr><th scope="row" class="work-name">${esc(k.name)}</th>${b.steps.map((s, i) => {
      const on = !!d[s.id];
      return `<td><button type="button" class="work-cell ${on ? 'on' : ''} ${i === nx ? 'next' : ''}" data-a="tick" data-k="${esc(k.id)}" data-i="${i}" aria-pressed="${on}" aria-label="${esc(k.name)}: ${esc(stepNr(s, i))}. ${esc(s.t)}${on ? ' – erledigt' : ''}" title="${on ? `erledigt · eingetragen ${esc(d[s.id].split('-').reverse().join('.'))}` : i === nx ? 'nächster Schritt' : ''}">${on ? icon('check', 16) : ''}</button></td>`;
    }).join('')}<td class="work-sum"><span class="work-bar"><i style="width:${n ? Math.round(c / n * 100) : 0}%"></i></span><small>${c}/${n}</small></td></tr>`;
  }).join('');
  const foot = `<tr><th scope="row" class="muted small-text">fertig</th>${per.map(c => `<td class="work-foot ${c === kids.length && c ? 'all' : ''}">${c}</td>`).join('')}<td></td></tr>`;
  // seit 2.84.0: Schritte als Legende mit vollem Namen (die gedrehten Spaltenköpfe sind oft abgeschnitten)
  const legend = `<ol class="work-legend">${b.steps.map((s, i) => `<li><b>${esc(stepNr(s, i))}</b> ${esc(s.t)}</li>`).join('')}</ol>`;
  return `${tools}${legend}<div class="card work-wrap"><table class="work-table"><thead><tr><th class="work-corner">${esc(b.title)}</th>${th}<th class="work-sum-h">Stand</th></tr></thead><tbody>${rows}</tbody><tfoot>${foot}</tfoot></table></div>
    <p class="muted small-text work-hint">Orange umrandet: der nächste offene Schritt des Kindes. Ein Tipp auf einen Haken nimmt ihn wieder weg.</p>`;
}

function tick(b, kid, i, mode = sel.mode) {
  const s = b.steps[i]; if (!s) return;
  const today = todayISO();
  store.update(st => {
    const x = st.work.list.find(y => y.id === b.id); if (!x) return;
    const row = x.done[kid] ||= {};
    if (mode === 'bis') {
      if (row[s.id] && x.steps.slice(i + 1).every(t => !row[t.id])) delete row[s.id];   // letzter Haken erneut getippt → weg
      else x.steps.forEach((t, j) => { if (j <= i) row[t.id] ||= today; else delete row[t.id]; });
    } else if (row[s.id]) delete row[s.id]; else row[s.id] = today;
    if (!Object.keys(row).length) delete x.done[kid];
    x.at = today;
  });
}

// ---------- Abschluss der Stunde (seit 2.78.0, Ideenliste 13.12.2026 Nr. 1) ----------
// Die Tabelle als Form „Arbeitsstand“ auf der Abschlussfolie: am Beamer oder Tablet direkt abhaken (immer „Einzeln“).
// Passt ein Werkstück zum Titel der Stunde (z. B. „Katamaran“), kommt es zuerst, sonst das zuletzt geänderte.
export function boardFor(gid, ...words) {
  const list = boardsOf(gid); if (!list.length) return null;
  const t = words.filter(Boolean).join(' ').toLowerCase();
  return list.find(b => t.includes(b.title.toLowerCase())) || [...list].sort((a, b) => String(b.at).localeCompare(String(a.at)))[0];
}
export function slideTable(bid) {
  const b = boards().find(x => x.id === bid), g = b && groups.list().find(x => x.id === b.gid);
  if (!b || !g) return '<p class="sl-vnone">Dieses Werkstück gibt es im Arbeitsstand nicht mehr.</p>';
  const kids = g.students, row = k => b.done[k.id] || {};
  const th = b.steps.map((s, i) => `<th title="${esc(s.t)}"><span class="slw-t">${esc(s.t)}</span><b>${esc(stepNr(s, i))}</b></th>`).join('');
  const rows = kids.map(k => { const d = row(k), nx = b.steps.findIndex(s => !d[s.id]);
    return `<tr><th>${esc(k.name)}</th>${b.steps.map((s, i) => `<td><button type="button" class="slw-c ${d[s.id] ? 'on' : ''} ${i === nx ? 'next' : ''}" data-act="sl-work" data-b="${esc(b.id)}" data-k="${esc(k.id)}" data-i="${i}" aria-label="${esc(k.name)}: ${esc(s.t)}">${d[s.id] ? icon('check', 14) : ''}</button></td>`).join('')}</tr>`; }).join('');
  return `<div class="slw n${Math.min(30, kids.length)}"><table><thead><tr><th class="slw-corner">${esc(b.title)}</th>${th}</tr></thead><tbody>${rows}</tbody></table></div>`;
}
export function slideTick(bid, kid, i) { const b = boards().find(x => x.id === bid); if (b && kid && Number.isInteger(i)) tick(b, kid, i, 'eins'); }

const field = (name, label, v, attr = '') => `<label class="field">${label}<input class="input" name="${name}" value="${esc(v ?? '')}" ${attr}></label>`;
function boardDialog(g, b = null) {
  dialog({ title: b ? `${b.title} bearbeiten` : `Neues Werkstück · ${g.name}`, wide: true, body: `
    ${field('title', 'Werkstück', b?.title, 'maxlength="60" required placeholder="z. B. Katamaran"')}
    <label class="field">Arbeitsschritte <small class="muted">– eine Zeile je Schritt, wie auf der Arbeitsübersicht (höchstens ${STEP_MAX})</small>
      <textarea class="input" name="steps" rows="10" placeholder="3 Bug anzeichnen&#10;4 Aussparung anzeichnen&#10;5 Aussparung aussägen&#10;…">${esc((b?.steps || []).map(s => (s.nr ? s.nr + ' ' : '') + s.t).join('\n'))}</textarea></label>
    <p class="muted small-text">Steht vorne eine Zahl (z. B. „3 Bug anzeichnen“), zeigt die Tabelle diese Nummer – so passt sie zur Nummer im Hilfeheft. Ohne Zahl zählt die App 1, 2, 3 …</p>
    ${b ? `<p class="muted small-text">Schritte mit gleichem Text behalten ihre Haken, auch wenn du die Reihenfolge änderst.</p>
    <p class="sv-dlg-acts"><button type="button" class="btn ghost sm danger-text" data-x="del">${icon('trash', 14)} Werkstück löschen</button></p>` : ''}`,
    onOpen: (el, close) => el.querySelector('[data-x=del]')?.addEventListener('click', () => { close();
      confirmDialog('Werkstück löschen', `„${b.title}“ mit allen Haken löschen? Das lässt sich nicht rückgängig machen (außer über eine Sicherung).`).then(ok => ok && store.update(s => { s.work.list = s.work.list.filter(x => x.id !== b.id); })); }),
    onSubmit: fd => {
      const title = String(fd.get('title') || '').trim().slice(0, 60);
      const steps = stepsFromText(fd.get('steps'));
      if (!title) throw new Error('Bitte einen Titel eingeben.');
      if (!steps.length) throw new Error('Bitte mindestens einen Arbeitsschritt eingeben.');
      if (steps.length > STEP_MAX) throw new Error(`Höchstens ${STEP_MAX} Arbeitsschritte.`);
      if (boardsOf(g.id).some(x => x.id !== b?.id && x.title.toLowerCase() === title.toLowerCase())) throw new Error('Dieses Werkstück gibt es in der Lerngruppe schon.');
      if (b) store.update(s => { const x = s.work.list.find(y => y.id === b.id); if (!x) return; x.title = title; x.steps = mergeSteps(x.steps, steps);
        const ids = new Set(x.steps.map(t => t.id)); for (const k of Object.keys(x.done)) { for (const sid of Object.keys(x.done[k])) if (!ids.has(sid)) delete x.done[k][sid]; if (!Object.keys(x.done[k]).length) delete x.done[k]; } });
      else { const id = uid(); store.update(s => { s.work ||= { list: [] }; s.work.list.push({ id, gid: g.id, title, steps: mergeSteps([], steps), done: {}, at: todayISO() }); }); sel.id = id; }
      toast(b ? 'Gespeichert.' : `„${title}“ angelegt.`);
    } });
}

function onClick(e) {
  const t = e.target.closest('[data-a]'); if (!t || !root?.contains(t)) return;
  const a = t.dataset.a, { g, b } = current();
  if (a === 'group') { sel.gid = t.dataset.id; sel.id = ''; return draw(); }
  if (a === 'board') { sel.id = t.dataset.id; return draw(); }
  if (a === 'mode') { sel.mode = t.dataset.m; return draw(); }
  if (a === 'new' && g) return boardDialog(g);
  if (a === 'edit' && g && b) return boardDialog(g, b);
  if (a === 'tick' && b) return tick(b, t.dataset.k, Number(t.dataset.i));
}
