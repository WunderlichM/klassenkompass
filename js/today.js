// Startseite „Heute“ (seit 2.44.0): die Stunden des Tages aus dem Stundenplan – je mit der geplanten Stunde
// („Stunde starten“, „Bearbeiten“) oder „Stunde planen“; Sport öffnet die Gruppen. Darunter der nächste Schultag und
// wie viele Stunden der Woche noch nicht geplant sind. Ohne Stundenplan: Hinweis zum Eintragen.
// Seit 2.52.1: geplante Stunden lassen sich immer starten (auch vorbei oder später), die Zeit zeigt den Beginn der Stunde.
import * as store from './store.js';
import * as timetable from './timetable.js';
import * as lessons from './lessons.js';
import { esc, icon, todayISO, confirmDialog, toast } from './ui.js';
import * as inbox from './inbox.js';
import * as importer from './importer.js';
import { themeFor, planOf, heldState, heldClick } from './stoffplan.js';

const pad = n => String(n).padStart(2, '0');
const isoOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hmOf = ms => { const d = new Date(ms); return `${d.getHours()}:${pad(d.getMinutes())}`; };
const dayLabel = d => d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
const sum = l => l.phases.reduce((a, p) => a + (p.min || 0), 0);
// ohne Lerngruppe (z. B. Projekt Technik, seit 2.57.5): Stunde ohne Lerngruppe am selben Tag zur selben Anfangszeit
const lessonOf = (r, iso) => store.get().lessons?.list?.find(l => l.date === iso && (r.gid ? l.gid === r.gid : !l.gid && l.start === hmOf(r.start).padStart(5, '0'))) || null;

function slotHtml(r, iso, now, big, hero = false) {
  const l = lessonOf(r, iso), area = timetable.areaOf(r), sport = area === 'gruppen' && !l;
  const svp = r.gid ? themeFor(r.gid, iso) : '';   // seit 2.69.0: Thema laut Stoffverteilungsplan
  // seit 2.74.0 führt die Zeile direkt zum Plan der Klasse (statt eigener Kasten „Stoffverteilungsplan“ darunter)
  const plan = svp ? planOf(r.gid) : null;
  const svpHtml = svp ? `<p class="td-svp"><a href="#/stoffplan?plan=${encodeURIComponent(plan?.title || '')}" title="Laut Stoffverteilungsplan – Plan öffnen">${icon('layers', 13)} ${esc(svp)}</a></p>` : '';
  const state = now >= r.end ? 'past' : now >= r.start - 5 * 60000 ? 'now' : 'later';
  const tpls = !l && area === 'bildschirm' && iso === todayISO() ? timetable.templatesFor(r) : [];
  // seit 2.78.0: nach Beginn der Stunde „Gehalten“ – setzt die Termine im Stoffverteilungsplan auf gehalten (mit Notiz)
  const hs = big && r.gid && state !== 'later' ? heldState(r.gid, iso) : null;
  const held = hs ? hs.held ? `<button type="button" class="chip on td-held" data-a="unheld" data-gid="${esc(r.gid)}" data-date="${iso}" title="Im Stoffverteilungsplan als gehalten eingetragen – antippen nimmt es zurück">${icon('check', 13)} gehalten</button>`
    : `<button type="button" class="btn ${state === 'past' ? 'primary' : 'ghost'} sm" data-a="held" data-gid="${esc(r.gid)}" data-date="${iso}" title="Im Stoffverteilungsplan als gehalten eintragen, mit kurzer Notiz">${icon('check', 14)} Gehalten</button>` : '';
  let act = '', info = '';
  if (l) {
    info = `<p class="td-les"><b>${esc(l.title || 'Stunde')}</b><span class="muted">${l.phases.length} Phasen · ${sum(l)} Min.</span></p>
      ${svpHtml}${warnHtml(l, Math.round((r.end - r.start) / 60000))}`;
    act = `<button type="button" class="btn ${big ? 'primary' : 'ghost'} sm ${hero ? 'td-go' : ''}" data-a="start" data-id="${esc(l.id)}">${icon('play', 14)} Stunde starten</button><button type="button" class="btn ghost sm" data-a="flip" data-id="${esc(l.id)}">${icon('list', 14)} Ablauf</button><button type="button" class="icon-btn sm" data-a="folder" data-id="${esc(l.id)}" title="${l.folder ? 'Ordner mit den Unterlagen öffnen (Google Drive)' : 'Unterlagen in Google Drive suchen'}" aria-label="Unterlagen in Google Drive">${icon('folder', 15)}</button><button type="button" class="btn ghost sm" data-a="edit" data-id="${esc(l.id)}">${icon('edit', 14)} Bearbeiten</button>`;
  } else {
    info = `<p class="td-les muted">${sport ? 'Sport – Gruppen, Teams und Hallenpläne' : tpls.length ? `${tpls.length} Bildschirm-Vorlage${tpls.length === 1 ? '' : 'n'} für heute` : 'Noch nicht geplant'}</p>${svpHtml}`;
    act = `${big && (sport || tpls.length) ? `<button type="button" class="btn primary sm" data-a="go" data-rid="${esc(r.id)}">${icon('play', 14)} ${sport ? 'Gruppen öffnen' : 'Vorlage öffnen'}</button>` : ''}${r.gid || !sport ? `<button type="button" class="btn ${sport || tpls.length ? 'ghost' : 'primary'} sm" data-a="plan" data-subject="${esc(r.subject || '')}" data-gid="${esc(r.gid || '')}" data-date="${iso}" data-title="${esc(svp.startsWith('Entfällt') ? '' : svp)}" data-start="${hmOf(r.start).padStart(5, '0')}">${icon('plus', 14)} Stunde planen</button>` : ''}`;
  }
  act += held;
  return `<li class="td-slot ${big ? state : ''} ${l ? 'planned' : sport ? 'other' : 'open'}">
    <div class="td-time"><b>${l && /^\d{1,2}:\d{2}$/.test(l.start || '') ? l.start.replace(/^0/, '') : hmOf(r.start)}</b><span>${hmOf(r.end)}</span><small>${r.a}.${r.b > r.a ? '–' + r.b + '.' : ''} Std.</small></div>
    <div class="td-main"><h3>${big && state === 'now' ? '<span class="nb-dot"></span>' : ''}${esc(timetable.labelOf(r))}</h3>${info}</div>
    <div class="td-act">${act}</div></li>`;
}

// Bereitschafts-Check (seit 2.62.0, lessons.readiness): was vor der Stunde noch fehlt – in Orange unter der Stunde
// seit 2.74.0 gleiche Hinweise zusammengefasst („Phasen 3, 5, 7: Der Hallenplan fehlt.“ statt fünf Zeilen)
export function groupWarnings(list) {
  const by = new Map(), out = [];
  list.forEach(m => { const x = /^Phase (\d+): (.+)$/.exec(m); if (!x) return out.push(m); if (!by.has(x[2])) { by.set(x[2], []); out.push(x[2]); } by.get(x[2]).push(x[1]); });
  return out.map(m => { const n = by.get(m); return n ? `${n.length > 1 ? 'Phasen ' + n.join(', ') : 'Phase ' + n[0]}: ${m}` : m; });
}
function warnHtml(l, slotMin = 0) {
  const w = groupWarnings(lessons.readiness(l, slotMin)); if (!w.length) return '';
  return `<ul class="td-warn">${w.slice(0, 4).map(m => `<li>${icon('x', 13)} ${esc(m)}</li>`).join('')}${w.length > 4 ? `<li>… und ${w.length - 4} weitere</li>` : ''}</ul>`;
}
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
    const di = isoOf(d); timetable.lessonsOn(d.getTime()).forEach(r => { if (r.gid && !lessonOf(r, di) && !(i === 0 && now >= r.end)) open++; });   // Sport zählt seit 2.76.3 mit
  }
  return open;
}
// Eingang (seit 2.63.0, js/inbox.js): vorbereitete Stunden und Fragensätze, ganz oben
function inboxHtml() {
  const it = inbox.list(); if (!it.length) return '';
  const when = x => new Date(x.at).toLocaleString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
  return `<section class="td-inbox"><h2 class="td-h2">${icon('download', 18)} Neu für dich</h2><ol class="td-list">${it.map(x => {
    const nl = x.files.filter(f => inbox.isLessons(f.text)).length, nd = x.files.length - nl;
    return `<li class="td-slot planned"><div class="td-main"><h3>${esc(x.title)}</h3><p class="td-les muted">${[nl ? `${nl} Stunden-Datei${nl === 1 ? '' : 'en'}` : '', nd ? `${nd} weitere Datei${nd === 1 ? '' : 'en'} (z. B. Fragensätze)` : ''].filter(Boolean).join(' · ') || 'leer'} · eingegangen ${esc(when(x))}</p></div>
      <div class="td-act">${x.broken ? '' : `<button type="button" class="btn primary sm" data-a="inbox-take" data-id="${esc(x.id)}">${icon('check', 14)} Übernehmen</button><button type="button" class="btn ghost sm" data-a="inbox-look" data-id="${esc(x.id)}" title="Erst im Import-Dialog ansehen">${icon('list', 14)} Ansehen</button>`}<button type="button" class="btn ghost sm" data-a="inbox-drop" data-id="${esc(x.id)}">${icon('trash', 14)} Verwerfen</button></div></li>`; }).join('')}</ol></section>`;
}
// Seit 2.71.0 (Lehrkraft 12.12.2026: „nur einmal den Knopf drücken, ohne Ansehen und nochmal Bestätigen“): „Übernehmen“
// übernimmt alles direkt, erst Fragensätze usw., dann Stunden. Nur wenn eine Angabe fehlt oder etwas nicht passt, kommt für
// diese Datei der gewohnte Import-Dialog. Danach wird der Eintrag gelöscht.
async function takeInbox(id, look = false) {
  const x = inbox.list().find(y => y.id === id); if (!x) return;
  const files = [...x.files.filter(f => !inbox.isLessons(f.text)), ...x.files.filter(f => inbox.isLessons(f.text))], msgs = [];
  const viaDialog = f => new Promise(res => {
    let ok = false; const fin = () => { ok = true; };
    const d = inbox.isLessons(f.text) ? lessons.openImport(f.text, fin) : importer.open({ text: f.text, onDone: fin });
    if (!d?.el) return res(false);
    d.el.addEventListener('close', () => setTimeout(() => res(ok), 50));
  });
  for (const f of files) {
    let msg = '';
    if (!look) try { msg = inbox.isLessons(f.text) ? (await lessons.applyLessons(f.text)).msg : importer.applyText(f.text); } catch { msg = ''; }
    if (msg) { msgs.push(msg); continue; }
    if (!(await viaDialog(f))) { if (msgs.length) toast(msgs.join(' ')); return toast('Nicht alles übernommen – der Eintrag bleibt unter „Neu für dich“.', { kind: 'warn' }); }
  }
  if (msgs.length) toast(msgs.join(' '));
  await inbox.remove(id).catch(() => {});
}
export function body() {
  const t = store.get().timetable, now = Date.now(), today = new Date();
  if (!t?.rows?.length) return `<div class="today-body">${inboxHtml()}<div class="card ls-empty"><p><b>Noch kein Stundenplan.</b> Trag deinen Stundenplan einmal ein – dann steht hier jeden Morgen, was ansteht: deine Stunden mit „Stunde starten“ oder „Stunde planen“.</p>
      <button type="button" class="btn primary sm" data-a="tt">${icon('clock', 14)} Stundenplan eintragen</button></div></div>`;
  const iso = isoOf(today), slots = timetable.lessonsOn(today.getTime());
  const rest = slots.filter(r => now < r.end), hero = rest[0] || null, others = slots.filter(r => r !== hero);
  // Stunden von heute ohne Platz im Stundenplan (z. B. Vertretung) stehen auch hier
  const inTt = new Set(slots.map(r => lessonOf(r, iso)?.id).filter(Boolean));
  const extra = (store.get().lessons?.list || []).filter(l => l.date === iso && !inTt.has(l.id));
  return `<div class="today-body">
    ${inboxHtml()}
    ${hero ? `<p class="td-kicker">${now >= hero.start - 5 * 60000 ? 'Jetzt' : 'Als Nächstes'}</p><ol class="td-list td-hero">${slotHtml(hero, iso, now, true, true)}</ol>` : ''}
    ${others.length ? `<h2 class="td-h2">${hero ? 'Weitere Stunden heute' : 'Heute'}</h2><ol class="td-list">${others.map(r => slotHtml(r, iso, now, true)).join('')}</ol>` : ''}
    ${extra.length ? `<h2 class="td-h2">Außerdem heute</h2><ol class="td-list">${extra.map(l => extraHtml(l)).join('')}</ol>` : ''}
    ${!slots.length && !extra.length ? '<div class="card ls-empty"><p class="muted">Heute kein Unterricht.</p></div>' : ''}
    ${nextDayHtml(today, now)}
  </div>`;
}
// Seit 2.74.0 (Lehrkraft 12.12.2026: „unübersichtlich mit Wiederholungen“) nur noch der nächste Unterrichtstag, knapp –
// die ganze Woche (auch vorige Wochen) steht im Reiter „Woche“, alle Stunden im Reiter „Liste“.
function nextDayHtml(today, now) {
  const list = store.get().lessons?.list || [];
  for (let i = 1; i <= 21; i++) {
    const d = new Date(today); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i);
    const di = isoOf(d), slots = timetable.lessonsOn(d.getTime()), inTt = new Set(slots.map(r => lessonOf(r, di)?.id).filter(Boolean));
    const extra = list.filter(l => l.date === di && !inTt.has(l.id));
    if (!slots.length && !extra.length) continue;
    const open = slots.filter(r => r.gid && !lessonOf(r, di)).length;
    return `<section class="td-next"><div class="td-weekhead"><h2 class="td-h2">${i === 1 ? 'Morgen' : 'Nächster Unterricht'} <small class="muted">${esc(dayLabel(d))}${open ? ` · <span class="td-open">${open} noch nicht geplant</span>` : ''}</small></h2>
      <button type="button" class="btn ghost sm" data-a="to-week">${icon('clock', 14)} Ganze Woche ${icon('forward', 14)}</button></div>
      <ol class="td-list small">${slots.map(r => slotHtml(r, di, now, false)).join('')}${extra.map(l => extraHtml(l)).join('')}</ol></section>`;
  }
  return '';
}
function extraHtml(l) {
  return `<li class="td-slot planned"><div class="td-time"><b>${esc((l.start || '–').replace(/^0/, ''))}</b></div>
    <div class="td-main"><h3>${esc(l.title || 'Stunde')}</h3><p class="td-les"><span class="muted">${l.phases.length} Phasen · ${sum(l)} Min.</span></p>${warnHtml(l)}</div>
    <div class="td-act"><button type="button" class="btn primary sm" data-a="start" data-id="${esc(l.id)}">${icon('play', 14)} Stunde starten</button><button type="button" class="btn ghost sm" data-a="flip" data-id="${esc(l.id)}">${icon('list', 14)} Ablauf</button><button type="button" class="icon-btn sm" data-a="folder" data-id="${esc(l.id)}" title="${l.folder ? 'Ordner mit den Unterlagen öffnen (Google Drive)' : 'Unterlagen in Google Drive suchen'}" aria-label="Unterlagen in Google Drive">${icon('folder', 15)}</button><button type="button" class="btn ghost sm" data-a="edit" data-id="${esc(l.id)}">${icon('edit', 14)} Bearbeiten</button></div></li>`;
}

export function click(b) {
  const a = b.dataset.a;
  if (a === 'tt') { timetable.editDialog(); return true; }
  if (a === 'inbox-take') { takeInbox(b.dataset.id); return true; }
  if (a === 'inbox-look') { takeInbox(b.dataset.id, true); return true; }
  if (a === 'inbox-drop') { confirmDialog('Verwerfen', 'Diesen Eintrag löschen, ohne ihn zu übernehmen?', 'Verwerfen').then(ok => ok && inbox.remove(b.dataset.id).catch(e => toast(e.message, { kind: 'warn' }))); return true; }
  if (a === 'folder') { const l = lessons.byId(b.dataset.id); if (l) window.open(lessons.folderUrl(l), '_blank', 'noopener'); return true; }
  if (a === 'flip') { lessons.flip(lessons.byId(b.dataset.id)); return true; }
  if (a === 'start') { const l = lessons.byId(b.dataset.id); if (l) lessons.present(l); return true; }
  if (a === 'edit') { lessons.edit(b.dataset.id); return true; }
  if (a === 'plan') { lessons.plan({ gid: b.dataset.gid, date: b.dataset.date, start: b.dataset.start, subject: b.dataset.subject, title: b.dataset.title || '' }); return true; }
  if (heldClick(b)) return true;
  if (a === 'go') { const r = timetable.lessonsOn(Date.now()).find(x => x.id === b.dataset.rid); if (r) timetable.go(r); return true; }
  return false;
}
