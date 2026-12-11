// Aufräumhilfe (seit 2.64.0, Lehrkraft 11.12.2026): schlägt alte Bildschirm-Vorlagen („<Lerngruppe> <TT.MM.> <Nr> <Phase>“,
// höchstens 100) und vergangene Stunden zum Löschen vor. Nichts wird ohne Bestätigung gelöscht: der Dialog listet alles mit
// Häkchen, gelöscht wird erst mit dem Knopf, danach kann man es 7 Sekunden lang rückgängig machen.
// Vorgewählt: Vorlagen von vergangenen Tagen und Stunden, die länger als 30 Tage her sind. Neuere Stunden stehen ohne Häkchen da.
import * as store from './store.js';
import { esc, dialog, toast, todayISO } from './ui.js';

const DATE_RE = /(?:^|\s)(\d{1,2})\.(\d{1,2})\.\s*\d+\b/, OLD_DAYS = 30;
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (isoDay, n) => { const d = new Date(isoDay + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };

// Datum aus dem Vorlagennamen; liegt es mehr als 4 Monate in der Zukunft, ist das Vorjahr gemeint (Name ohne Jahr)
export function tplDate(name, today = todayISO()) {
  const m = DATE_RE.exec(String(name || '')); if (!m) return '';
  const dd = +m[1], mm = +m[2]; if (dd < 1 || dd > 31 || mm < 1 || mm > 12) return '';
  let y = +today.slice(0, 4), d = `${y}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
  if (d > addDays(today, 120)) d = `${y - 1}${d.slice(4)}`;
  return d;
}

// Vorschläge: { tpls: [{id,name,date,pick}], lessons: [{id,title,date,pick}] }, älteste zuerst
export function suggestions(s = store.get(), today = todayISO()) {
  const old = addDays(today, -OLD_DAYS);
  const tpls = (s.screen?.layouts || []).map(l => ({ id: l.id, name: l.name, date: tplDate(l.name, today) }))
    .filter(x => x.date && x.date < today).map(x => ({ ...x, pick: true }));
  const lessons = (s.lessons?.list || []).filter(l => l.date && l.date < today && l.id !== s.screen?.lesson?.id)
    .map(l => ({ id: l.id, title: l.title || 'Stunde', date: l.date, pick: l.date < old }));
  const by = (a, b) => a.date.localeCompare(b.date);
  return { tpls: tpls.sort(by), lessons: lessons.sort(by) };
}
export const count = (s = store.get()) => { const g = suggestions(s); return g.tpls.length + g.lessons.filter(x => x.pick).length; };

const de = d => { const [y, m, t] = d.split('-'); return `${+t}.${+m}.${y}`; };

export function open() {
  const g = suggestions();
  if (!g.tpls.length && !g.lessons.length) { toast('Nichts zum Aufräumen: keine alten Vorlagen und keine vergangenen Stunden.'); return; }
  const row = (kind, x, label) => `<li><label class="cl-row"><input type="checkbox" name="${kind}" value="${esc(x.id)}" ${x.pick ? 'checked' : ''}><span>${esc(label)}</span><small class="muted">${de(x.date)}</small></label></li>`;
  const part = (title, hint, kind, list, label) => list.length ? `<h3 class="cl-h">${esc(title)} <small class="muted">${list.length}</small>
      <button type="button" class="link" data-all="${kind}">alle</button> · <button type="button" class="link" data-none="${kind}">keine</button></h3>
    <p class="muted small-text">${esc(hint)}</p><ul class="cl-list">${list.map(x => row(kind, x, label(x))).join('')}</ul>` : '';
  const d = dialog({ title: 'Aufräumen', submit: 'Ausgewählte löschen', danger: true, wide: true,
    body: `<p>Wähle aus, was weg kann. Gelöscht wird erst mit dem Knopf unten, und du kannst es danach kurz rückgängig machen.</p>
      ${part('Bildschirm-Vorlagen vergangener Tage', 'Diese Vorlagen gehören zu Stunden, die vorbei sind.', 'tpl', g.tpls, x => x.name)}
      ${part('Vergangene Stunden', `Vorgewählt sind nur Stunden, die länger als ${OLD_DAYS} Tage her sind. Die Stundendatei auf dem PC bleibt.`, 'lesson', g.lessons, x => x.title)}`,
    onOpen: el => {
      const btn = el.querySelector('button[type=submit]');
      const upd = () => { const n = el.querySelectorAll('input[type=checkbox]:checked').length; btn.textContent = n ? `${n} löschen` : 'Nichts ausgewählt'; btn.disabled = !n; };
      el.addEventListener('change', upd);
      el.addEventListener('click', e => { const b = e.target.closest('[data-all],[data-none]'); if (!b) return;
        el.querySelectorAll(`input[name=${b.dataset.all || b.dataset.none}]`).forEach(c => { c.checked = !!b.dataset.all; }); upd(); });
      upd();
    },
    onSubmit: fd => { remove(new Set(fd.getAll('tpl')), new Set(fd.getAll('lesson'))); } });
  return d;
}

export function remove(tplIds, lessonIds) {
  if (!tplIds.size && !lessonIds.size) return;
  let gone = { tpls: [], lessons: [] };
  store.update(s => {
    gone = { tpls: (s.screen.layouts || []).filter(l => tplIds.has(l.id)), lessons: (s.lessons.list || []).filter(l => lessonIds.has(l.id)) };
    s.screen.layouts = (s.screen.layouts || []).filter(l => !tplIds.has(l.id));
    s.lessons.list = (s.lessons.list || []).filter(l => !lessonIds.has(l.id));
  });
  const parts = [gone.tpls.length && `${gone.tpls.length} ${gone.tpls.length === 1 ? 'Vorlage' : 'Vorlagen'}`, gone.lessons.length && `${gone.lessons.length} ${gone.lessons.length === 1 ? 'Stunde' : 'Stunden'}`].filter(Boolean);
  toast(`${parts.join(' und ')} gelöscht.`, { action: 'Rückgängig', onAction: () => store.update(s => {
    const have = new Set((s.screen.layouts || []).map(l => l.id)), haveL = new Set(s.lessons.list.map(l => l.id));
    s.screen.layouts = [...(s.screen.layouts || []), ...gone.tpls.filter(l => !have.has(l.id))].slice(0, 100);
    s.lessons.list = [...s.lessons.list, ...gone.lessons.filter(l => !haveL.has(l.id))];
  }) });
}
