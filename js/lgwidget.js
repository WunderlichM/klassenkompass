// Bildschirm-Objekt „Lerngruppe“ (seit 2.52.0): Gruppentische bzw. Teams einer Lerngruppe auf dem Bildschirm, z. B. vor
// Jeopardy oder einer Gruppenarbeit. Namen antippen = fehlt heute (wie im Bereich Gruppen, gilt auf diesem Gerät bis zum
// Neuladen); die Einteilung passt sich sofort an. Tische und Teams sind dieselbe Einteilung (seit 2.12.0, js/groups.js):
// „Tische“ zeigt sie als Gruppentische (Tisch 1 = Team 1), „Teams“ mit den Teamnamen – Jeopardy übernimmt genau diese Teams.
// Objekt: { type: 'lgw', gid: Kennung der Lerngruppe ('' = die gewählte), view: 'tische' | 'teams' }
import * as store from './store.js';
import * as groups from './groups.js';
import { mixGroups, uid } from './engine.js';
import { esc, icon, toast, palStyle } from './ui.js';
import { planHtml } from './gruppen.js';
import { fitSeats } from './room.js';

export const MIN = [360, 280];
// Ansichten: Tische, Teams, Sitzplan (seit 2.57.5: fester Sitzplan im Raum mit den Gruppentischen)
const VIEWS = ['tische', 'teams', 'plan'];
export const create = (view = 'tische', gid = '') => ({ type: 'lgw', gid, view: VIEWS.includes(view) ? view : 'tische', width: 900, height: 600 });
const groupOf = w => (w.gid && groups.byId(w.gid)) || groups.active();

export function html(w) {
  const g = groupOf(w), all = groups.list();
  const sel = `<select class="select lgw-sel" data-lgw-group aria-label="Lerngruppe">${all.map(x => `<option value="${esc(x.id)}" ${x.id === g?.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>`;
  if (!g) return `<div class="lgw lgw-empty"><p class="lgw-kick">${icon('users', 18)} Lerngruppe</p><p class="muted">Noch keine Lerngruppe – im Bereich Lerngruppen anlegen.</p></div>`;
  // Kein ensureTeams beim Zeichnen (würde mitten im Zeichnen speichern): angepasst wird beim Antippen, bei der Anzahl und beim Zeigen der Phase
  const k = groups.sportView(g), off = groups.absent(g.id), names = new Map(g.students.map(p => [p.id, p.name]));
  const tische = w.view !== 'teams', word = tische ? 'Tisch' : 'Team';
  const away = g.students.filter(p => off.has(p.id));
  const plan = w.view === 'plan' ? planHtml(g) : null;
  const seg = `<span class="seg lgw-seg" role="group" aria-label="Ansicht"><button type="button" class="${w.view === 'plan' ? 'on' : ''}" data-act="lgw-view" data-v="plan">Sitzplan</button><button type="button" class="${tische && w.view !== 'plan' ? 'on' : ''}" data-act="lgw-view" data-v="tische">Tische</button><button type="button" class="${tische ? '' : 'on'}" data-act="lgw-view" data-v="teams">Teams</button></span>`;
  const awayHtml = `<p class="lgw-away">${away.length ? `<b>Fehlt heute:</b> ${away.map(p => `<button type="button" class="lgw-kid off" data-act="lgw-absent" data-id="${esc(p.id)}" title="Antippen: wieder da">${esc(p.name)}</button>`).join('')}` : `<span class="lgw-hint">${g.students.length - away.length} da · Namen antippen, wer heute fehlt</span>`}</p>`;
  if (plan) return `<div class="lgw is-plan">
    <div class="lgw-top"><span class="lgw-kick">${icon('users', 15)} Sitzplan</span>${sel}${seg}</div>
    <div class="lgw-plan">${plan.replace(/data-pid="([^"]+)"/g, 'data-act="lgw-absent" data-id="$1"')}</div>
  </div>`;
  if (w.view === 'plan') return `<div class="lgw">
    <div class="lgw-top"><span class="lgw-kick">${icon('users', 15)} Sitzplan</span>${sel}${seg}</div>
    <p class="muted">Für ${esc(g.name)} gibt es noch keinen festen Sitzplan – im Bereich Lerngruppen → Sitzordnung anlegen.</p></div>`;
  const cards = k.teams.map((t, i) => {
    const kids = t.members.filter(id => names.has(id) && !off.has(id));
    const title = tische ? `Tisch ${i + 1}` : (t.name || `Team ${i + 1}`);
    return `<div class="lgw-card ${tische ? 'tisch' : ''}" style="${palStyle(i)}"><p class="lgw-ct"><span class="gdot"></span>${esc(title)}<small>${kids.length}</small></p>
      <div class="lgw-kids">${kids.map(id => `<button type="button" class="lgw-kid" data-act="lgw-absent" data-id="${esc(id)}" title="Antippen: fehlt heute">${esc(names.get(id))}</button>`).join('')}</div></div>`;
  }).join('');
  return `<div class="lgw">
    <div class="lgw-top"><span class="lgw-kick">${icon('users', 15)} ${tische ? 'Gruppentische' : 'Teams'}</span>${sel}
      ${seg}
      <span class="lgw-tools"><select class="select sm lgw-n" data-lgw-count aria-label="Anzahl">${[2, 3, 4, 5, 6, 7, 8].map(n => `<option value="${n}" ${n === k.teamCount ? 'selected' : ''}>${n} ${tische ? 'Tische' : 'Teams'}</option>`).join('')}</select>
      <button type="button" class="btn ghost sm" data-act="lgw-mix" title="Neu mischen">${icon('shuffle', 14)} Mischen</button></span></div>
    <div class="lgw-grid" style="--n:${Math.max(1, k.teams.length)}">${cards || `<p class="muted">Noch keine ${word === 'Tisch' ? 'Tische' : 'Teams'} – „Mischen“ tippen.</p>`}</div>
    ${awayHtml}
  </div>`;
}

// nach dem Zeichnen: lange Namen im Sitzplan einpassen (einmal je Zeichnung)
export function live(el) {
  const p = el.querySelector('.lgw-plan'); if (!p || p.dataset.fit === String(p.clientWidth)) return;
  p.dataset.fit = String(p.clientWidth); fitSeats(p);
}
// Klick im Objekt; true = erledigt
export function click(act, w, b, patch) {
  if (!w || w.type !== 'lgw' || !act?.startsWith('lgw-')) return false;
  const g = groupOf(w); if (!g && act !== 'lgw-view') return true;
  if (act === 'lgw-view') { patch(w.id, x => { x.view = VIEWS.includes(b.dataset.v) ? b.dataset.v : 'tische'; }); return true; }
  if (act === 'lgw-absent') {
    const off = groups.absent(g.id), id = b.dataset.id;
    off.has(id) ? off.delete(id) : off.add(id);
    fit(g.id);
    return true;
  }
  if (act === 'lgw-mix') { mix(g); return true; }
  return false;
}
// Auswahl im Objekt (Lerngruppe, Anzahl); true = erledigt
export function change(e, w, patch) {
  const t = e.target; if (!w || w.type !== 'lgw') return false;
  if (t.matches('[data-lgw-group]')) { patch(w.id, x => { x.gid = t.value; }); groups.setActive(t.value); return true; }
  if (t.matches('[data-lgw-count]')) {
    const g = groupOf(w), n = Math.min(8, Math.max(2, Number(t.value) || 4)); if (!g) return true;
    store.update(s => { groups.sportPart(s, g.id).teamCount = n; });
    fit(g.id);
    return true;
  }
  return false;
}
function mix(g) {
  const k = groups.sportView(g);
  const res = mixGroups({ students: k.students, rules: k.rules, groupCount: k.teamCount }, groups.absent(g.id));
  if (!res.ok) return toast(res.message, { kind: 'warn' });
  store.update(s => { groups.sportPart(s, g.id).teams = res.groups.map((members, i) => ({ id: uid(), name: 'Team ' + (i + 1), members })); });
}
// Einteilung an Anwesenheit und Anzahl anpassen (wie im Bereich Gruppen) und neu zeichnen; Meldung, wenn es nicht geht
export function fit(id) {
  const g = groups.byId(id); if (!g) return;
  const r = groups.ensureTeams(g);
  if (r.error) toast(r.error, { kind: 'warn' });
  if (!r.changed) store.update(() => {});
}
