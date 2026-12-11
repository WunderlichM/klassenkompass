// Seit 2.52.1: geplante Stunden lassen sich immer starten (auch vorbei oder später), die Zeit zeigt den Beginn der Stunde.
// Startseite „Heute“ (seit 2.44.0): die Stunden des Tages aus dem Stundenplan – je mit der geplanten Stunde
// („Stunde starten“, „Bearbeiten“) oder „Stunde planen“; Sport öffnet die Gruppen. Darunter der nächste Schultag und
// wie viele Stunden der Woche noch nicht geplant sind. Ohne Stundenplan: Hinweis zum Eintragen.
import * as store from './store.js';
import * as timetable from './timetable.js';
import * as lessons from './lessons.js';
import { esc, icon, todayISO } from './ui.js';

const pad = n => String(n).padStart(2, '0');
const isoOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hmOf = ms => { const d = new Date(ms); return `${d.getHours()}:${pad(d.getMinutes())}`; };
const dayLabel = d => d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
const sum = l => l.phases.reduce((a, p) => a + (p.min || 0), 0);
// ohne Lerngruppe (z. B. Projekt Technik, seit 2.57.5): Stunde ohne Lerngruppe am selben Tag zur selben Anfangszeit
const lessonOf = (r, iso) => store.get().lessons?.list?.find(l => l.date === iso && (r.gid ? l.gid === r.gid : !l.gid && l.start === hmOf(r.start).padStart(5, '0'))) || null;

function slotHtml(r, iso, now, big) {
  const l = lessonOf(r, iso), area = timetable.areaOf(r), sport = area === 'gruppen' && !l;
  const state = now >= r.end ? 'past' : now >= r.start - 5 * 60000 ? 'now' : 'later';
  const tpls = !l && area === 'bildschirm' && iso === todayISO() ? timetable.templatesFor(r) : [];
  let act = '', info = '';
  if (l) {
    info = `<p class="td-les"><b>${esc(l.title || 'Stunde')}</b><span class="muted">${l.phases.length} Phasen · ${sum(l)} Min.</span></p>
      <p class="td-ph">${l.phases.map(p => `<span class="fam-${lessons.KINDS[p.kind]?.fam || 'allg'}">${esc(p.title || lessons.KINDS[p.kind]?.label || '')}</span>`).join('')}</p>`;
    act = `<button type="button" class="btn ${big ? 'primary' : 'ghost'} sm" data-a="start" data-id="${esc(l.id)}">${icon('play', 14)} Stunde starten</button><button type="button" class="btn ghost sm" data-a="flip" data-id="${esc(l.id)}">${icon('list', 14)} Ablauf</button><button type="button" class="btn ghost sm" data-a="edit" data-id="${esc(l.id)}">${icon('edit', 14)} Bearbeiten</button>`;
  } else {
    info = `<p class="td-les muted">${sport ? 'Sport – Gruppen, Teams und Hallenpläne' : tpls.length ? `${tpls.length} Bildschirm-Vorlage${tpls.length === 1 ? '' : 'n'} für heute` : 'Noch nicht geplant'}</p>`;
    act = `${big && (sport || tpls.length) ? `<button type="button" class="btn primary sm" data-a="go" data-rid="${esc(r.id)}">${icon('play', 14)} ${sport ? 'Gruppen öffnen' : 'Vorlage öffnen'}</button>` : ''}${r.gid || !sport ? `<button type="button" class="btn ${sport || tpls.length ? 'ghost' : 'primary'} sm" data-a="plan" data-subject="${esc(r.subject || '')}" data-gid="${esc(r.gid || '')}" data-date="${iso}" data-start="${hmOf(r.start).padStart(5, '0')}">${icon('plus', 14)} Stunde planen</button>` : ''}`;
  }
  return `<li class="td-slot ${big ? state : ''} ${l ? 'planned' : sport ? 'other' : 'open'}">
    <div class="td-time"><b>${l && /^\d{1,2}:\d{2}$/.test(l.start || '') ? l.start.replace(/^0/, '') : hmOf(r.start)}</b><span>${hmOf(r.end)}</span><small>${r.a}.${r.b > r.a ? '–' + r.b + '.' : ''} Std.</small></div>
    <div class="td-main"><h3>${big && state === 'now' ? '<span class="nb-dot"></span>' : ''}${esc(timetable.labelOf(r))}</h3>${info}</div>
    <div class="td-act">${act}</div></li>`;
}

// Schnellstart (seit 2.46.0): die Werkzeuge, die man jeden Tag braucht – ein Tipp öffnet sie im Bildschirm
const TOOLS = [['#/bildschirm?neu=egg', 'egg', 'Ei-Timer'], ['#/bildschirm?neu=circle', 'clock', 'Kreis-Timer'], ['#/bildschirm?neu=pick', 'dice', 'Zufallsname'],
  ['#/sport', 'shuffle', 'Gruppen bilden'], ['#/bildschirm?neu=quizw', 'cards', 'Quiz'], ['#/bildschirm?checkin=wechsel&ansicht=gross', 'chat', 'Check-in'], ['#/bildschirm?neu=dcam', 'camera', 'Delay-Cam']];
const toolsHtml = () => `<section class="td-tools" aria-label="Schnellstart"><h2 class="td-h2">Schnellstart</h2><div class="td-tool-row">${TOOLS.map(([h, ic, l]) => `<a class="td-tool" href="${h}">${icon(ic, 22)}<span>${l}</span></a>`).join('')}</div></section>`;

// seit 2.57.0 ein Reiter der Seite „Stunden“ (js/lessons.js): Heute · Woche · Liste (Lehrkraft 10.12.2026:
// „Stunden und Heute sollte man eigentlich sinnvoll zusammen machen können“)
export const sub = () => { const t = store.get().timetable; if (!t?.rows?.length) return ''; const now = Date.now(), slots = timetable.lessonsOn(now), rest = slots.filter(r => now < r.end);
  return slots.length ? rest.length ? `${slots.length} Stunde${slots.length === 1 ? '' : 'n'} heute${rest.length < slots.length ? `, noch ${rest.length}` : ''}.` : 'Für heute ist der Unterricht vorbei.' : 'Heute kein Unterricht.'; };
// noch nicht geplante Stunden bis Freitag dieser Woche (ab heute)
export function openCount() {
  const t = store.get().timetable; if (!t?.rows?.length) return 0;
  const now = Date.now(), today = new Date(); let open = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(today); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i); if (d.getDay() === 6 || d.getDay() === 0) { if (i) break; continue; }
    const di = isoOf(d); timetable.lessonsOn(d.getTime()).forEach(r => { if (r.gid && timetable.areaOf(r) !== 'gruppen' && !lessonOf(r, di) && !(i === 0 && now >= r.end)) open++; });
  }
  return open;
}
export function body() {
  const t = store.get().timetable, now = Date.now(), today = new Date();
  if (!t?.rows?.length) return `<div class="today-body"><div class="card ls-empty"><p><b>Noch kein Stundenplan.</b> Trag deinen Stundenplan einmal ein – dann steht hier jeden Morgen, was ansteht: deine Stunden mit „Stunde starten“ oder „Stunde planen“.</p>
      <button type="button" class="btn primary sm" data-a="tt">${icon('clock', 14)} Stundenplan eintragen</button></div>${toolsHtml()}</div>`;
  const iso = isoOf(today), slots = timetable.lessonsOn(today.getTime());
  // nächster Schultag mit Unterricht (bis 21 Tage)
  let nd = null, nslots = [];
  for (let i = 1; i <= 21; i++) { const d = new Date(today); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i); const s = timetable.lessonsOn(d.getTime()); if (s.length) { nd = d; nslots = s; break; } }
  const rest = slots.filter(r => now < r.end), hero = rest[0] || null, others = slots.filter(r => r !== hero);
  // Stunden von heute ohne Platz im Stundenplan (z. B. Vertretung) stehen auch hier
  const inTt = new Set(slots.map(r => lessonOf(r, iso)?.id).filter(Boolean));
  const extra = (store.get().lessons?.list || []).filter(l => l.date === iso && !inTt.has(l.id));
  return `<div class="today-body">
    ${hero ? `<p class="td-kicker">${now >= hero.start - 5 * 60000 ? 'Jetzt' : 'Als Nächstes'}</p><ol class="td-list td-hero">${slotHtml(hero, iso, now, true)}</ol>` : ''}
    ${toolsHtml()}
    ${others.length ? `<h2 class="td-h2">${hero ? 'Weitere Stunden heute' : 'Heute'}</h2><ol class="td-list">${others.map(r => slotHtml(r, iso, now, true)).join('')}</ol>` : ''}
    ${extra.length ? `<h2 class="td-h2">Außerdem heute</h2><ol class="td-list">${extra.map(l => extraHtml(l)).join('')}</ol>` : ''}
    ${nd ? `<h2 class="td-h2">${esc(dayLabel(nd))}</h2><ol class="td-list small">${nslots.map(r => slotHtml(r, isoOf(nd), now, false)).join('')}</ol>` : ''}
  </div>`;
}
function extraHtml(l) {
  return `<li class="td-slot planned"><div class="td-time"><b>${esc((l.start || '–').replace(/^0/, ''))}</b></div>
    <div class="td-main"><h3>${esc(l.title || 'Stunde')}</h3><p class="td-les"><span class="muted">${l.phases.length} Phasen · ${sum(l)} Min.</span></p></div>
    <div class="td-act"><button type="button" class="btn primary sm" data-a="start" data-id="${esc(l.id)}">${icon('play', 14)} Stunde starten</button><button type="button" class="btn ghost sm" data-a="flip" data-id="${esc(l.id)}">${icon('list', 14)} Ablauf</button><button type="button" class="btn ghost sm" data-a="edit" data-id="${esc(l.id)}">${icon('edit', 14)} Bearbeiten</button></div></li>`;
}

export function click(b) {
  const a = b.dataset.a;
  if (a === 'tt') { timetable.editDialog(); return true; }
  if (a === 'flip') { lessons.flip(lessons.byId(b.dataset.id)); return true; }
  if (a === 'start') { const l = lessons.byId(b.dataset.id); if (l) lessons.present(l); return true; }
  if (a === 'edit') { lessons.edit(b.dataset.id); return true; }
  if (a === 'plan') { lessons.plan({ gid: b.dataset.gid, date: b.dataset.date, start: b.dataset.start, subject: b.dataset.subject }); return true; }
  if (a === 'go') { const r = timetable.lessonsOn(Date.now()).find(x => x.id === b.dataset.rid); if (r) timetable.go(r); return true; }
  return false;
}
