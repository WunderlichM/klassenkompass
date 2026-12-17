// Bereich Stunden (seit 2.42.0): Unterrichtsstunden mit Phasen wie in den KWS-PowerPoint-Vorlagen – Ankommen, Heute im
// Angebot, Check-in, Impuls, Vor der praktischen Arbeit, Arbeitsphase, Kurztest, Vortrag, Aufräumen + Dienste, Quiz,
// Abschluss, Pause. Eine Stunde ersetzt die bisherigen Bildschirm-Vorlagen je Phase: Beim Zeigen baut die App den
// Bildschirm der Phase (Auftragskarte, Timer, Stundenablauf mit fester Anfangszeit, Check-in …) und blättert mit
// Weiter/Zurück (Presenter: Bild ab/auf) oder – auf Wunsch – nach der Uhr. Bausteine (Ankommen, Vor der praktischen
// Arbeit, Aufräumen, Dienste) werden einmal gepflegt; eine Phase ohne eigenen Text nimmt den Baustein.
// Gespeichert in store.lessons ({ list, blocks }), mit Konto auf allen Geräten gleich. Import: docs/IMPORT.md („lessons“).
import * as stoff from './stoffplan.js';
import * as store from './store.js';
import * as groups from './groups.js';
import * as timetable from './timetable.js';
import { uid } from './engine.js';
import { clockNow } from './clock.js';
import { esc, icon, dialog, confirmDialog, toast, todayISO, enterPresenting, palStyle } from './ui.js';
import * as todayView from './today.js';
import { create as createWidget } from './widgets.js';
import { KINDS, readLessons, checkLessons } from './lessonformat.js';
import * as slides from './slides.js';
import * as work from './arbeitsstand.js';
import * as hefte from './hilfehefte.js';
import * as links from './links.js';
import { MUSTER, GROUPS } from './muster.js';
import * as images from './images.js';
import { previewHtml } from './screen.js';
import { startSet as quizStartSet } from './quiz.js';
import { startBoard as jeoStartBoard } from './jeopardy.js';
import { create as lgwCreate } from './lgwidget.js';
import * as exporter from './export.js';
import * as hall from './hall.js';

// Phasenarten (KINDS) stehen seit 2.61.0 in js/lessonformat.js – ohne Browser lesbar für tools/import-check.mjs
export { KINDS };
// Reihenfolge der Knöpfe „Phase hinzufügen“ (wie der Ablauf einer Stunde)
// Quiz-Phase als Text mit Fragenzahl (AGENTS: die Fragenzahl steht immer dabei), seit 2.51.0 auch je Abschnitt
const boardOf = p => { const name = String(p.set || '').trim().toLowerCase(); return name ? (store.get().quiz.boards || []).find(b => b.title.trim().toLowerCase() === name) || null : null; };
function quizLabel(p) {
  const jb = boardOf(p);   // Jeopardy (seit 2.52.0 mit Fragenzahl)
  if (jb) { const n = jb.categories.reduce((a, c) => a + c.questions.filter(q => q?.text && q?.answer).length, 0); return `Jeopardy: ${p.set}${n ? ` · ${n} ${n === 1 ? 'Frage' : 'Fragen'}` : ''}`; }
  const name = String(p.set || '').trim().toLowerCase(), t = name ? (store.get().quiz.sets || []).find(x => x.title.trim().toLowerCase() === name) : null;
  const n = t ? t.questions.filter(q => q.options.length >= 2 && (!p.part || q.part === p.part)).length : 0;
  return `Kartenquiz${p.set ? ': ' + p.set : ''}${p.part ? ` · Abschnitt ${p.part}` : ''}${n ? ` · ${n} ${n === 1 ? 'Frage' : 'Fragen'}` : ''}`;
}
const ADD_ORDER = ['ankommen', 'angebot', 'checkin', 'wiederholung', 'frage', 'werkstueck', 'heft', 'text', 'bild', 'vorarbeit', 'arbeit', 'kurztest', 'vortrag', 'aufraeumen', 'gruppen', 'spiel', 'quiz', 'abschluss', 'pause'];
// Bausteine: Vorgabe aus den KWS-Vorlagen (Stand 12.11.2026), in „Bausteine“ änderbar
export const BLOCKS = {
  // seit 2.51.0 als kurze Stichpunkte (Rückmeldung 10.12.2026: wenige Wörter je Punkt)
  ankommen: { label: 'Ankommen', def: 'Nur mit Lehrkraft eintreten\nLeise eintreten\nMäppchen mitnehmen\nAlle Stühle runter' },   // Lehrkraft 10.12.2026: „Vor der Tür warten“ ist dasselbe wie Punkt 1
  vorarbeit: { label: 'Vor der praktischen Arbeit', def: 'Stifte und Lineal bereit\nBlätter in den Ordner\nBox unter den Werkzeugtisch\nSchreibsachen in den Rucksack' },
  aufraeumen: { label: 'Aufräumen', def: 'Werkzeug zurück\nWerkstück, Ordner in Box\nSchreibsachen in den Rucksack\nTisch abkehren\nStuhl hoch' },
  dienste: { label: 'Dienste (nur die Namen)', def: 'Saugdienst\nWerkzeugdienst\nMaschinendienst\nLagerraumdienst' },   // seit 2.50.0 vier Dienste (Einteilung 6ab, 7ab, 8b)
};
// frühere Vorgaben der Bausteine (lange Sätze bis 2.50.0) – gespeichert unverändert, gelten wie leer und nehmen die neue Vorgabe
const OLD_BLOCKS = { aufraeumen2: 'Werkzeug zurück\nWerkstück und Ordner in die Box\nSchreibsachen in den Rucksack\nTisch abkehren\nStuhl hoch', ankommen2: 'Vor der Tür warten\nNur Mäppchen mit\nErst mit mir rein\nLeise rein, Stühle runter\nLagerraumdienst: Kisten', ankommen: 'Vor der Tür warten.\nNur das Mäppchen mitnehmen.\nDen Raum nur mit der Lehrkraft betreten.\nLeise hinein, alle Stühle herunter.\nDer Lagerraumdienst verteilt die Kisten.', vorarbeit: 'Bleistift, Radiergummi und Lineal bereitlegen\nBlätter in den Ordner einsortieren\nBox unter den Werkzeugtisch stellen\nSchreibsachen in den Rucksack bringen', aufraeumen: 'Werkzeuge zurückbringen\nWerkstück und Ordner in die Box\nSchreibsachen in den Rucksack\nTisch mit dem Handfeger abkehren\nStuhl hochstellen' };
const data = () => store.get().lessons || { list: [], blocks: {} };
const OLD_DUTIES = 'Saugdienst\nMaschinendienst\nWerkzeugdienst\nLagerraumdienst\nMediendienst';   // frühere Vorgabe (fünf Dienste)
const block = k => { const v = (data().blocks?.[k] || '').trim(), n = v.replace(/\r/g, ''); return !v || (k === 'dienste' && n === OLD_DUTIES) || n === OLD_BLOCKS[k] || n === OLD_BLOCKS[k + '2'] ? BLOCKS[k].def : v; };
export const byId = id => data().list.find(l => l.id === id) || null;
const groupName = l => groups.list().find(g => g.id === l.gid)?.name || '';
const titleOf = p => p.title || KINDS[p.kind]?.label || 'Phase';
export const phaseTitle = titleOf;
// Stunden eines Tages nach Anfangszeit (Handy als Fernbedienung, seit 2.57.0)
export const onDay = (iso = todayISO()) => data().list.filter(l => l.date === iso && l.phases?.length).sort((a, b) => String(a.start || '').localeCompare(String(b.start || '')));
const pad = n => String(n).padStart(2, '0');
const hm = s => { const m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const fmtHM = mins => `${Math.floor(mins / 60)}:${pad(mins % 60)}`;
const dateLabel = iso => { if (!iso) return 'ohne Datum'; const d = new Date(iso + 'T12:00:00'); return d.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' }); };

// Stunde für eine Lerngruppe an einem Tag (für den Stundenplan)
// Bereitschafts-Check (seit 2.62.0): Was fehlt, bevor die Stunde läuft? Steht in „Heute“ unter der Stunde, damit es
// vor dem Unterricht auffällt und nicht erst am Beamer. Ergebnis: Liste kurzer Hinweise (leer = alles da).
export function readiness(l, slotMin = 0) {
  if (!l) return [];
  const out = [], q = store.get().quiz, low = v => String(v || '').trim().toLowerCase();
  const needsGroup = l.phases.some(p => ['gruppen', 'aufraeumen', 'quiz'].includes(p.kind));
  if (!l.gid && needsGroup) out.push('Keine Lerngruppe verknüpft – Gruppen, Dienste und Teams bleiben leer.');
  else if (l.gid && !groups.byId(l.gid)) out.push('Die Lerngruppe der Stunde gibt es nicht mehr.');
  l.phases.forEach((p, i) => {
    const at = `Phase ${i + 1}`;
    if (p.kind === 'quiz') {
      if (!p.set) out.push(`${at}: Quiz ohne Fragensatz.`);
      else if (!boardOf(p)) {
        const t = (q.sets || []).find(x => low(x.title) === low(p.set));
        if (!t) out.push(`${at}: Fragensatz „${p.set}“ fehlt.`);
        else if (p.part && !t.questions.some(x => x.part === p.part)) out.push(`${at}: „${p.set}“ hat keine Fragen in Abschnitt ${p.part}.`);
      }
    }
    if (p.kind === 'spiel' && p.hall && !hall.planList().some(x => x.id === p.hall)) out.push(`${at}: Der Hallenplan fehlt.`);
    (p.imgs || []).forEach(v => { if (v && !images.knownImg(v)) out.push(`${at}: Bild „${v}“ gibt es nicht.`); });
  });
  const total = l.phases.reduce((a, p) => a + (p.min || 0), 0);
  if (slotMin && Math.abs(total - slotMin) > 5) out.push(`Die Phasen dauern ${total} Min., die Stunde im Stundenplan ${slotMin} Min.`);
  return [...new Set(out)];
}
export function forGroupOn(gid, iso = todayISO()) { return data().list.find(l => l.gid === gid && l.date === iso) || null; }
// Anfangszeit aus dem Stundenplan (Datum und Lerngruppe)
function startFromTimetable(iso, gid) {
  if (!iso || !gid) return '';
  const l = timetable.lessonsOn(new Date(iso + 'T12:00:00').getTime()).find(r => r.gid === gid);
  if (!l) return '';
  const d = new Date(l.start); return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// ---------- Bildschirm einer Phase bauen ----------
// Links die Hauptkarte (Auftragskarte bzw. Check-in), rechts Timer und Stundenablauf mit fester Anfangszeit.
// „Heute im Angebot“ als Folie (seit 2.49.0): Phasen mit Symbol der POTM, Uhrzeit (mit Anfangszeit) und Minuten
const AG_IC = k => ({ wiederholung: 'wiederholung', frage: 'wiederholung', quiz: 'wiederholung', checkin: 'abschluss', abschluss: 'abschluss', aufraeumen: 'aufraeumen', pause: 'aufraeumen', werkstueck: 'arbeitsphasewerkstatt', heft: 'arbeitsphasewerkstatt', vorarbeit: 'arbeitsphasewerkstatt', arbeit: 'arbeitsphasewerkstatt', kurztest: 'arbeitsphasewerkstatt' }[k] || 'einstieg');
// seit 2.51.0 wie die Folie „Heute im Angebot“ der POTM (Rückmeldung zum Unterrichtsbesuch 10.12.2026: „viel zu überladen,
// Wiederholungen, die nichts aussagen“): nur die Stunde, in der die Folie steht (eine Pause trennt die Stunden einer
// Doppelstunde), nur was nach der Folie kommt, höchstens fünf Zeilen mit kurzem Namen – kein zweimal „Arbeitsphase“.
// Kurze Zwischenschritte (Organisation, Puffer, höchstens 3 Min.) gehen in der Zeile davor auf; nach dem Aufräumen
// kommt alles Kurze in dieselbe Zeile („Aufräumen, Quiz, Abschluss“). Rechts nur die Uhrzeit.
const AG_SHORT = { checkin: 'Check-in', quiz: 'Quiz', wiederholung: 'Wiederholung', werkstueck: 'Arbeit', arbeit: 'Arbeit', kurztest: 'Kurztest', vortrag: 'Vorträge', aufraeumen: 'Aufräumen', abschluss: 'Abschluss', pause: 'Pause', vorarbeit: 'Arbeit' };
const AG_DEF = new Set(Object.values(KINDS).map(k => k.label));
function agLabel(p) {
  if (AG_SHORT[p.kind]) return AG_SHORT[p.kind];
  const t = String(p.title || '').trim();
  if (!t || AG_DEF.has(t)) return KINDS[p.kind]?.label || 'Phase';
  const head = t.split(/\s*[:–—]\s*/)[0].replace(/[?!.]+$/, '').trim();
  return (head.length >= 4 ? head : t).slice(0, 34);
}
function agKey(p, l) {   // Stichwort rechts (wie „Bug formen und prüfen“ in der POTM): bei der Arbeit das Werkstück oder der Teil nach dem Doppelpunkt
  if (p.kind !== 'arbeit') return '';
  const m = /[:–—]\s*(.{3,34})$/.exec(String(p.title || '')); if (m && !/arbeitsfolge/i.test(m[1])) return m[1].trim();
  return werkOf(p.title, l.title)?.name || '';
}
function agendaRows(l, from = -1) {
  // Stunde der Folie: von der Pause davor bis zur nächsten Pause
  const ph = l.phases, at = []; let t = hm(l.start);
  ph.forEach(p => { at.push(t === null ? '' : fmtHM(t)); if (t !== null) t += p.min || 0; });
  let a = 0, b = ph.length;
  if (from >= 0) { for (let i = from; i >= 0; i--) if (ph[i].kind === 'pause' && i < from) { a = i + 1; break; } for (let i = from + 1; i < ph.length; i++) if (ph[i].kind === 'pause') { b = i + 1; break; } }
  const rows = []; let tidy = false;
  for (let i = Math.max(a, from + 1); i < b; i++) {
    const p = ph[i];
    if (p.kind === 'ankommen' || p.kind === 'angebot' || !(p.min > 0)) continue;
    const last = rows[rows.length - 1], lab = agLabel(p);
    const small = p.min <= 3 && ['text', 'bild', 'frage', 'vorarbeit'].includes(p.kind) || /puffer/i.test(p.title || '');
    if (small && last && !last.tidy) { last.min += p.min; continue; }
    if (tidy && last && (p.min <= 5 || ['abschluss', 'quiz'].includes(p.kind))) { if (!last.labs.includes(lab)) last.labs.push(lab); last.min += p.min; continue; }
    if (last && last.labs[last.labs.length - 1] === lab) { last.min += p.min; continue; }
    if (p.kind === 'aufraeumen') tidy = true;
    rows.push({ labs: [lab], key: agKey(p, l), at: at[i], min: p.min, img: 'potm:agenda_' + AG_IC(p.kind), work: ['arbeit', 'werkstueck', 'kurztest'].includes(p.kind), tidy: p.kind === 'aufraeumen' });
  }
  // höchstens fünf Zeilen: die zwei kürzesten benachbarten Zeilen (ohne Arbeit) zusammenlegen
  while (rows.length > 5) {
    let best = -1, bm = Infinity;
    for (let i = 0; i < rows.length - 1; i++) if (!rows[i].work && !rows[i + 1].work && rows[i].min + rows[i + 1].min < bm) { bm = rows[i].min + rows[i + 1].min; best = i; }
    if (best < 0) break;
    const x = rows[best], y = rows.splice(best + 1, 1)[0]; y.labs.forEach(v => { if (!x.labs.includes(v)) x.labs.push(v); }); x.min += y.min; x.tidy ||= y.tidy;
  }
  return rows.map(r => ({ t: r.labs.join(', '), key: r.key, at: r.at, img: r.img }));
}
function agendaWidget(l, y, h, wide = false) {
  const items = l.phases.filter(p => p.min > 0).map(p => ({ min: p.min, text: titleOf(p).slice(0, 70) }));
  return { id: uid(), label: 'Stundenablauf', type: 'agenda', start: l.start || '', items, tone: 'none', x: wide ? 240 : 900, y, width: wide ? 800 : 360, height: h };
}
// seit 2.54.0: Schriftgröße je Stunde (klein, normal, groß) skaliert das ganze Folien-Design über --sl-k
export const SIZES = { s: 0.88, l: 1.12 };
export function buildPhase(l, idx, now = clockNow()) {
  const ws = buildPhase0(l, idx, now), k = SIZES[l?.size];
  if (k) ws.forEach(w => { w.k = k; });
  return ws;
}
function buildPhase0(l, idx, now) {
  const p = l.phases[idx]; if (!p) return [];
  const K = KINDS[p.kind], ws = [];
  const timer = p.timer || K.timer, ms = Math.max(1, p.min || K.min) * 60000;
  const hasTimer = timer !== 'none' && p.kind !== 'quiz';
  const lines = (v, k) => (String(v || '').trim() || (k ? block(k) : ''));
  // seit 2.54.0 im Folien-Design: Farbband mit dem Titel der Phase, Schrift und Nummern wie auf den Folien
  const look = (band, fam = K.fam) => ({ look: 'sl', fam, band });
  const task = (fields, heads) => ({ id: uid(), label: titleOf(p), type: 'task', ...fields, ...(heads ? { heads } : {}), ...look(titleOf(p)), x: 20, y: 20, width: 860, height: 680 });
  if (p.kind === 'quiz' && p.set) { ws.push({ id: uid(), ...(boardOf(p) ? { label: 'Jeopardy', type: 'jeow' } : { label: 'Quiz', type: 'quizw' }), x: 20, y: 20, width: 1240, height: 680 }); return ws; }   // Jeopardy seit 2.52.0
  if (p.kind === 'gruppen') { ws.push({ id: uid(), label: 'Lerngruppe', ...lgwCreate(p.view, l.gid), x: 20, y: 20, width: 1240, height: 680 }); return ws; }   // seit 2.52.0
  if (K.slide) { ws.push(slideWidget(l, p)); return stopSignal(p, ws, false); }
  switch (p.kind) {
    // seit 2.50.0 immer das Objekt Check-in (mit Bild, Zufall und Auswahl nach Kategorie); Text und Bilder der Phase stehen darin, bis „Zufall“ wechselt
    case 'checkin': {
      const ci = (p.imgs || []).filter(images.knownImg);
      const fixed = String(p.must || '').trim() || ci.length ? { rows: textLines(p.must).slice(0, 8), imgs: ci.slice(0, 2), hint: textLines(p.extra).join(' ').slice(0, 200) } : null;
      const c = createWidget('checkin'); if (fixed) { c.fixed = fixed; c.cur = ''; c.used = []; }
      if (/9er|neuner/i.test(`${p.title || ''} ${p.must || ''} ${p.extra || ''}`) && (store.get().ci9 || []).length) { c.mode = 'neun'; if (!String(p.must || '').trim() || /^\s*9er/i.test(p.must)) { const xs = store.get().ci9; c.fixed = null; c.cur = 'n-' + xs[Math.floor(Math.random() * xs.length)].id; c.used = []; } }   // seit 2.59.0
      else if (/daumen|finger|große gruppe/i.test(`${p.must || ''} ${p.extra || ''}`)) {
        c.mode = 'gross';   // seit 2.57.3: „Zufall“ zieht dann nur Check-ins für große Gruppen
        if (c.fixed && !c.fixed.imgs.length) c.fixed.imgs = [/daumen/i.test(`${p.must || ''} ${p.extra || ''}`) ? 'potm:daumen' : 'potm:finger'];   // seit 2.57.5 mit Bild
      }
      ws.push({ id: uid(), label: 'Check-in', ...c, ...look(titleOf(p), 'allg'), x: 20, y: 20, width: 860, height: 680 }); break;
    }
    case 'arbeit': ws.push(task({ must: p.must, extra: p.extra, material: p.material, help: p.help })); break;
    // seit 2.58.0: Hallenplan groß, daneben Ablauf und Regeln (ohne eigene Stichpunkte die Regeln des Hallenplans)
    case 'spiel': ws.push({ id: uid(), label: titleOf(p), type: 'slide', fam: 'auftrag', head: titleOf(p), layout: 'hall', planId: p.hall || '', hint: textLines(p.extra).join(' · '), items: textLines(p.must).slice(0, 8).map(t => ({ t: noDot(t.replace(/^\d+[.)]\s*/, '')) })), x: 20, y: 20, width: 860, height: 680 }); break;
    // seit 2.51.0 ohne Dienstnamen auf der Karte, wenn rechts die Einteilung steht (Rückmeldung 10.12.2026)
    case 'aufraeumen': { const duty = hasTimer && l.gid && groups.byId(l.gid), ex = duty ? '' : lines(p.extra, 'dienste'); ws.push(task({ must: lines(p.must, 'aufraeumen'), extra: ex.trim() ? ex : '', material: '', help: '' }, { must: 'Aufräumen', extra: 'Dienste', material: '', help: '' })); break; }
    case 'ankommen': case 'vorarbeit': ws.push(task({ must: lines(p.must, K.block), extra: '', material: '', help: '' }, { must: titleOf(p), extra: '', material: '', help: '' })); break;
    case 'quiz': ws.push(task({ must: p.set ? quizLabel(p).replace(/^Kartenquiz: /, 'Quiz: ') : 'Kartenquiz', extra: '', material: '', help: '' }, { must: titleOf(p), extra: '', material: '', help: '' })); break;
    // seit 2.51.0 als Folie: groß „Pause“, wann es weitergeht, und ein Bild – keine nummerierte „1 Pause“ mehr
    case 'pause': { const win = phaseWindow(l, idx, now), endAt = win ? new Date(win[1]) : null, s0 = hm(l.start);
      const back = endAt ? `${endAt.getHours()}:${pad(endAt.getMinutes())}` : s0 !== null ? fmtHM(s0 + l.phases.slice(0, idx + 1).reduce((a, x) => a + (x.min || 0), 0)) : '';
      ws.push({ id: uid(), label: titleOf(p), type: 'slide', fam: 'info', head: titleOf(p), layout: 'pause', imgs: (p.imgs || []).filter(Boolean).length ? p.imgs.filter(Boolean) : ['potm:pause'], items: [...textLines(p.must), ...(back ? [`Weiter um ${back} Uhr`] : [])].slice(0, 4).map(t => ({ t })), x: 20, y: 20, width: 860, height: 680 }); break; }
    default: ws.push(task({ must: p.must, extra: '', material: '', help: '' }, { must: titleOf(p), extra: '', material: '', help: '' }));
  }
  if (hasTimer) {
    // Seit 2.46.2 passt sich der Timer der Uhr an, seit 2.65.0 an die Restzeit der ganzen Stunde (Lehrkraft 11.12.2026):
    // siehe fitDuration – die Stunde soll pünktlich enden, Aufräumen, Abschluss und Pause behalten ihre Minuten.
    const dur = fitDuration(l, idx, now) ?? ms;
    // seit 2.49.0 ohne Stundenablauf daneben (der steht auf „Heute im Angebot“); beim Aufräumen darunter, wer Dienst hat
    const duty = p.kind === 'aufraeumen' && l.gid && groups.byId(l.gid);
    // seit 2.57.3: Vortrag mit Zufallszahl (z. B. „1–12“) – wer als Nächstes vorträgt, rechts unter dem Timer (Lehrkraft 11.12.2026)
    const rng = p.kind === 'vortrag' && /^\s*(\d{1,3})\s*(?:-|–|bis)\s*(\d{1,3})\s*$/.exec(p.extra || '');
    const tm = { id: uid(), label: timer === 'egg' ? 'Ei' : 'Kreis', type: 'timer', look: 'sl', fam: K.fam, style: timer === 'egg' ? 'egg' : 'circle', durationMs: dur, remainingMs: dur, endsAt: now + dur, sound: true, ...(Math.abs(dur - ms) >= 60000 ? { fit: [Math.round(dur / 60000), Math.round(ms / 60000)] } : {}) };
    if (ws[0].type === 'task') {
      // seit 2.55.0 (Rückmeldung 10.12.2026): Die Karte füllt den ganzen Bildschirm, Timer (und Dienste) liegen als kleine
      // Karten oben rechts darüber; die Karte lässt dort Platz (ovt: oben in der Materialspalte, ovr: rechts)
      Object.assign(ws[0], { x: 0, y: 0, width: 1280, height: 720 });
      if (duty || rng) {
        ws[0].ovr = 520;
        // seit 2.57.2: Timer flacher, Dienste höher – alle Namen ohne Scrollen (Lehrkraft 11.12.2026)
        ws.push({ ...tm, ...TIMER_AT });
        if (duty) ws.push({ id: uid(), label: 'Dienste', ...createWidget('duty'), src: l.gid, ...look('Dienste', 'allg'), ov: true, x: 760, y: 326, width: 500, height: 382 });
        else { const a = Math.min(+rng[1], +rng[2]), b = Math.max(+rng[1], +rng[2]); ws.push({ id: uid(), label: 'Reihenfolge', ...createWidget('pick'), what: 'number', lo: a, hi: Math.min(b, a + 998), noRepeat: true, ...look('Wer ist dran?', 'allg'), ov: true, x: 760, y: 326, width: 500, height: 382 }); }
      } else { ws[0].ovt = 226; ws.push({ ...tm, ...TIMER_AT, ...(tm.style === 'egg' ? TIMER_WIDE : {}) }); }   // seit 2.60.4: Ei-Timer über die ganze Materialspalte (Ei links, Zeit groß rechts)   // seit 2.57.5 flacher: Platz für Material und Hilfe darunter
    } else {
      // seit 2.55.1 auch Pause, Check-in usw.: Folie über den ganzen Bildschirm, Timer klein oben rechts darüber
      Object.assign(ws[0], { x: 0, y: 0, width: 1280, height: 720, ovr: 290 });
      ws.push({ ...tm, ...TIMER_AT });
    }
  } else if (ws[0].type === 'task') Object.assign(ws[0], { x: 0, y: 0, width: 1280, height: 720 });
  else ws[0].width = 1240;
  return stopSignal(p, ws, hasTimer);
}
// seit 2.57.5 überall gleich: der Timer sitzt auf jeder Folie an derselben Stelle oben rechts (Lehrkraft 11.12.2026)
const TIMER_AT = { ov: true, x: 990, y: 100, width: 270, height: 214 }, TIMER_WIDE = { x: 830, width: 430 };
// seit 2.57.5: beim Zwischenstopp der Ruhezeichen-Knopf rechts auf der Folie (Lehrkraft 11.12.2026: „so kann ich das immer benutzen“)
function stopSignal(p, ws, hasTimer) {
  if (!/zwischenstopp/i.test(p.title || '') || ws.some(w => w.ov && w.type !== 'timer')) return ws;
  if (ws[0].type === 'slide' && !ws[0].ovr) Object.assign(ws[0], { x: 0, y: 0, width: 1280, height: 720, ovr: 290 });
  ws.push({ id: uid(), label: 'Ruhezeichen', ...createWidget('signal'), look: 'sl', fam: 'allg', band: 'Ruhezeichen', ov: true, x: 990, y: hasTimer ? 326 : TIMER_AT.y, width: 270, height: 214 });
  return ws;
}
// Abschlussformen ohne Inhalt der Stunde (seit 2.56.0, Lehrkraft 10.12.2026: „wie beim Check-in wechseln oder randomisieren“)
const AF = (name, a, b, hint, ia, ib) => ({ name, hint, items: [{ t: a, img: 'potm:' + ia }, { t: b, img: 'potm:' + ib }] });
// Standard seit 2.57.0 (Lehrkraft 11.12.2026): erst das Quiz, danach den Fortschritt in die Arbeitsübersicht eintragen
// seit 2.57.2 ohne Reflexionsfrage – die Wiederholung leistet das Quiz davor (Lehrkraft 11.12.2026)
// eine Karte: tischweise eintragen (gemeinsamer Aushang der Klasse, Technik-AGENTS „Rückblick und Plan“)
const AF_AUE = { name: 'Arbeitsübersicht', hint: 'Tischweise · nur Geprüftes eintragen', items: [{ t: 'In die Arbeitsübersicht eintragen', img: 'potm:arbeitsuebersicht' }] };
const ABSCHLUSS_FORMS = [
// seit 2.57.0 passt jedes Bild zu seiner Frage (Rückmeldung 11.12.2026): Skala zu „1 bis 5“, Glühbirne zu Idee/Lösung, Kreislauf zu „nächstes Mal“
  AF('Blitzlicht', 'Ein Wort zur Stunde', 'Was nimmst du mit?', 'Reihum · „Weiter“ erlaubt', 'abschluss_halbkreis', 'fragen_erfinden'),
  AF('Daumen-Check', 'Wie lief deine Arbeit?', 'Was klappt nächstes Mal besser?', 'Daumen zeigen · per Los', 'gesicht_werkzeug', 'agenda_wiederholung'),
  AF('Problem des Tages', 'Welches Problem hattest du?', 'Wie hast du es gelöst?', 'Zu zweit · dann per Los', 'agenda_fragen', 'fragen_erfinden'),
  AF('Ziel erreicht?', 'Ziel heute: 1 bis 5?', 'Was fehlt noch?', 'Finger zeigen · per Los', 'akku', 'ziel_berg'),
  AF('Fachbegriff reihum', 'Ein Fachbegriff von heute', 'Erklär ihn deinem Partner', 'Keiner doppelt · dann zu zweit', 'abschluss_halbkreis', 'agenda_abschluss'),
  AF('Stolz und Plan', 'Worauf bist du stolz?', 'Nächstes Mal mache ich …', 'Still denken · Partner sagen', 'ziel_berg', 'agenda_wiederholung'),
  AF('Tipp für andere', 'Dein bester Tipp heute', 'Wem hilft er?', 'Zu zweit · dann per Los', 'fragen_erfinden', 'hand'),
];
// Bildfolie (Objekt „Folie“, slides.js) über die ganze Bühne
// Stichpunkte ohne Schlusspunkt (seit 2.55.0), „…“ bleibt
const noDot = t => t.replace(/([^.])\.$/, '$1');
const textLines = v => String(v || '').split('\n').map(x => x.trim()).filter(Boolean);
// Bilder, wenn die Phase keine eigenen hat (seit 2.50.0, Regel: jede Folie mit Bild) – aus der PowerPoint-Vorlage bzw. dem Hilfeheft
const WERK = [[/katamaran/i, 'katamaran', 'Katamaran'], [/spardose/i, 'spardose', 'Spardose'], [/flaschen/i, 'flaschenoeffner', 'Flaschenöffner'], [/namensschild/i, 'namensschild', 'Namensschild'], [/padel/i, 'padel', 'Padel-Schläger']];
export const werkOf = (...t) => { const s = t.filter(Boolean).join(' '); const m = WERK.find(([re]) => re.test(s)); return m ? { img: 'potm:werk_' + m[1], name: m[2] } : null; };
const DEF_IMGS = { ankommen: ['potm:tuer', 'potm:hand'], vorarbeit: ['potm:maeppchen', 'potm:ordner', 'potm:box'], abschluss: ['potm:abschluss_halbkreis', 'potm:agenda_abschluss'], text: ['potm:agenda_einstieg'], quiz: ['potm:quizkarte'] };
export function phaseImgs(l, p) {
  // Bilder der Vorlage, die es in der App nicht gibt (z. B. vertippter Name), fallen weg – sonst bleibt ein leerer Platz (seit 2.51.0)
  const K = KINDS[p.kind] || {}, own = (p.imgs || []).slice(0, K.imgs || 0).map(v => (images.knownImg(v) ? v : ''));
  if (own.some(Boolean)) return own;
  if (groups.isSport(groups.list().find(x => x.id === l.gid)) && ['text', 'frage', 'bild', 'pause'].includes(p.kind)) return [];   // seit 2.58.0: Sport ohne Bilder aus der Technik-Vorlage
  if (p.kind === 'werkstueck') { const w = werkOf(p.title, l.title, groupName(l)); return w ? [w.img] : []; }
  if (p.kind === 'text' && /ziel/i.test(p.title || '')) return ['potm:ziel_berg'];
  if (/zwischenstopp/i.test(p.title || '') && /halbkreis/i.test(p.must || '')) return ['potm:abschluss_halbkreis'];   // seit 2.57.5
  // seit 2.55.0 (Rückmeldung 10.12.2026: Glühbirne „nichtssagend“): Bild nach Stichwörtern aus Titel und Text
  if (['text', 'frage', 'bild'].includes(p.kind)) { const m = imgsByWords(p.title, p.must); if (m.length) return m.slice(0, K.imgs || 1); }
  return DEF_IMGS[p.kind] || [];
}
const IMG_WORDS = [[/bohren|bohrmaschine/i, 'bohren'], [/faser|maserung/i, 'schleifen_maserung'], [/laubsäge|aussägen|sägen/i, 'laubsaege_1'], [/raspel|feile|feilen|bug\b/i, 'bug_feilen_zeichnung'], [/schleifpapier|schleifen/i, 'schleifpapier_foto'], [/katamaran/i, 'katamaran'],
  [/box|kiste/i, 'box'], [/arbeitsübersicht/i, 'arbeitsuebersicht'], [/ordner|blatt|blätter|arbeitsblatt/i, 'ordner'], [/mäppchen|stifte/i, 'maeppchen'], [/lineal|messen/i, 'lineal'], [/dübel/i, 'duebel_offen_verdeckt'],
  [/aufräum|abkehr|kehren|wegräum|tische/i, 'agenda_aufraeumen'], [/gäste|besuch/i, 'hand'], [/vorführ|zeigen|zuschau/i, 'agenda_vortrag'], [/frage|melden/i, 'agenda_fragen'],
  [/quiz/i, 'quizkarte'], [/roboter/i, 'roboter'], [/wiederhol/i, 'agenda_wiederholung'], [/werkstatt|arbeit/i, 'agenda_arbeitsphasewerkstatt'], [/pause/i, 'pause'], [/ziel/i, 'ziel_berg']];
// Bild zu einer Abschlussfrage: Stichwort im Text, sonst Fragezeichen (1. Karte) bzw. Idee (2. Karte)
const ABS_WORDS = [[/arbeitsübersicht|eintrag/i, 'arbeitsuebersicht'], [/ordner/i, 'ordner'], [/geschafft|erreicht|ziel|stolz/i, 'ziel_berg'], [/1 bis 5|skala|wie gut|wie lief/i, 'gesicht_werkzeug'],
  [/nächstes mal|besser|verbesser/i, 'agenda_wiederholung'], [/tipp|lösung|gelöst|idee|gelernt|mitnehm/i, 'fragen_erfinden'], [/erklär|partner|zu zweit/i, 'agenda_abschluss'], [/problem|schwierig|warum|wieso/i, 'agenda_fragen']];
function abschlussImg(t, i) {
  const w = imgsByWords(t).map(x => x.slice(5)), m = ABS_WORDS.find(([re]) => re.test(t));
  const n = w.find(x => !x.startsWith('agenda_')) || m?.[1] || w[0] || (i ? 'fragen_erfinden' : 'agenda_fragen');
  return 'potm:' + n;
}
function imgsByWords(...t) {
  const out = [];
  for (const s of t.filter(Boolean)) for (const [re, n] of IMG_WORDS) if (re.test(s) && !out.includes('potm:' + n) && images.knownImg('potm:' + n)) out.push('potm:' + n);
  return out;
}
function slideWidget(l, p) {
  const K = KINDS[p.kind], imgs = phaseImgs(l, p), base = { id: uid(), label: titleOf(p), type: 'slide', fam: K.fam, head: titleOf(p), x: 20, y: 20, width: 1240, height: 680, ...(p.url ? { link: p.url } : {}) };
  if (p.kind === 'wiederholung') {
    const t = textLines(p.extra), n = Math.min(4, Math.max(2, t.length, imgs.reduce((a, v, i) => (v ? i + 1 : a), 0)));
    return { ...base, layout: 'abcd', q: textLines(p.must).join(' '), items: Array.from({ length: n }, (_, i) => ({ t: t[i] || '', img: imgs[i] || '' })), sol: p.sol ?? -1, shown: false };
  }
  if (p.kind === 'heft') { const b = hefte.heftFor(p.set, p.title, l.title); return { ...base, head: '', layout: 'heft', heft: b?.id || '', pages: b ? hefte.pagesOf(b, p.must) : [], step: 0 }; }   // seit 2.80.0
  if (p.kind === 'werkstueck') { const t = textLines(p.must), wk = werkOf(p.title, l.title, groupName(l)); return { ...base, head: titleOf(p) === 'Werkstück heute' && wk ? `Werkstück heute: ${wk.name}` : titleOf(p), layout: 'progress', cur: p.cur ?? -1, notes: textLines(p.extra).slice(0, 10), items: (t.length ? t : ['']).map((x, i) => ({ t: x, img: i ? '' : imgs[0] || '' })) }; }
  if (p.kind === 'ankommen' || p.kind === 'vorarbeit') return { ...base, layout: 'steps', imgs: imgs.filter(Boolean), items: textLines(p.must || block(K.block)).slice(0, 10).map(t => ({ t: noDot(t.replace(/^\d+[.)]\s*/, '')), img: '' })) };
  if (p.kind === 'checkin') return { ...base, layout: 'ci', hint: textLines(p.extra).join(' '), imgs: imgs.filter(Boolean), items: textLines(p.must).slice(0, 8).map(t => ({ t })) };
  if (p.kind === 'angebot') return { ...base, layout: 'agenda', sub: l.title || '', items: agendaRows(l, l.phases.indexOf(p)) };
  if (p.kind === 'quiz' && boardOf(p)) return { ...base, layout: 'qa', hint: 'Das Team am Zug wählt ein Feld und antwortet gemeinsam.', imgs: [], shown: false, items: [{ t: quizLabel(p) }, { t: 'Bei falscher Antwort dürfen die anderen Teams klauen.' }] };
  if (p.kind === 'quiz') return { ...base, layout: 'qa', hint: 'Karte hochhalten, bis dein Tier bestätigt ist.', imgs: ['potm:quizkarte'], shown: false, items: [{ t: quizLabel(p) }, { t: 'Du antwortest mit deiner Karte – die Buchstabenseite oben zeigt deine Antwort.' }] };
  // Stiller Impuls Stück für Stück auch bei „Impuls / Erklärung“ mit Bildern (seit 2.55.0)
  if ((p.kind === 'bild' || p.kind === 'text') && p.cur >= 0 && imgs.some(Boolean) && (p.imgs || []).some(Boolean)) return { ...base, layout: 'build', imgs: imgs.filter(Boolean), step: 0, items: textLines(p.must).slice(0, 6).map(t => ({ t })) };
  // seit 2.72.0: Impuls/Erklärung oder Bildfolie mit Video-Link (Google Drive, YouTube) zeigt das Video direkt auf der Folie
  if ((p.kind === 'text' || p.kind === 'bild') && slides.embedUrl(p.url) && !(p.cur >= 0)) return { ...base, layout: 'video', items: textLines(p.must).slice(0, 4).map(t => ({ t: noDot(t) })) };
  if (p.kind === 'text') return { ...base, layout: 'qa', hint: '', imgs: imgs.filter(Boolean), shown: false, items: textLines(p.must).slice(0, 14).map(t => ({ t: noDot(t) })) };
  if (p.kind === 'frage') return { ...base, layout: 'qa', hint: textLines(p.extra).join(' '), imgs: imgs.filter(Boolean), shown: false, items: textLines(p.must).slice(0, 14).map(t => (/^(→|->)/.test(t) ? { t: t.replace(/^(→|->)\s*/, ''), sol: true } : { t })) };
  if (p.kind === 'abschluss') {
    const t = textLines(p.must);
    // ohne eigene Fragen: Arbeitsübersicht (Standard); eigene Fragen bekommen Bilder nach ihren Stichwörtern
    const g0 = groups.list().find(x => x.id === l.gid), tech0 = !g0 || /technik/i.test(`${g0.subject || ''} ${g0.name || ''}`);
    // ohne eigene Fragen: Technik die Arbeitsübersicht, andere Fächer (z. B. Sport, seit 2.58.0) die erste Abschlussform
    // seit 2.78.0: hat die Lerngruppe einen Arbeitsstand, folgt er als Form direkt auf die Arbeitsübersicht
    const wb = l.gid ? work.boardFor(l.gid, l.title, p.title) : null, AF_WORK = wb ? [{ name: `Arbeitsstand · ${wb.title}`, hint: 'Antippen = erledigt · noch einmal tippen = weg', work: wb.id, items: [] }] : [];
    if (!t.length) { const al = tech0 ? [AF_AUE, ...AF_WORK, ...ABSCHLUSS_FORMS] : [...ABSCHLUSS_FORMS, AF_AUE, ...AF_WORK]; return { ...base, layout: 'two', hint: al[0].hint, items: al[0].items, alt: 0, alts: al }; }
    const own = (p.imgs || []).some(Boolean), hint = textLines(p.extra).join(' ') || 'Erst still denken – dann antworten alle gleichzeitig.';
    const items = [0, 1].map(i => ({ t: t[i] || (i ? 'Frage zum zweiten Lernziel' : 'Frage zum ersten Lernziel'), img: own ? imgs[i] || '' : abschlussImg(t[i] || '', i) }));
    // Technik: die Arbeitsübersicht kommt zuerst, die eigenen Fragen sind die zweite Form (Pfeil bzw. „Zufall“);
    // andere Fächer (z. B. Informatik ohne Arbeitsübersicht) zeigen zuerst ihre eigenen Fragen
    const own1 = { name: 'Fragen der Stunde', hint, items }, g = groups.list().find(x => x.id === l.gid), tech = !g || /technik/i.test(`${g.subject || ''} ${g.name || ''}`);
    const first = tech ? AF_AUE : own1;
    return { ...base, layout: 'two', hint: first.hint, items: first.items, alt: 0, alts: tech ? [AF_AUE, ...AF_WORK, own1, ...ABSCHLUSS_FORMS] : [own1, AF_AUE, ...AF_WORK, ...ABSCHLUSS_FORMS] };
  }
  // Stiller Impuls (seit 2.51.0, wie in PowerPoint): Bilder als Ebenen übereinander, jeder Klick blendet das nächste ein;
  // die Frage erscheint erst, wenn das ganze Bild steht („Was ist das? Was weißt du darüber?“)
  return { ...base, layout: 'media', grid: !!p.grid, items: [...imgs.filter(Boolean).map(img => ({ t: '', img })), ...textLines(p.must).slice(0, 12).map(t => ({ t, img: '' }))] };
}
// Phase auf den Bildschirm (ersetzt den jetzigen Bildschirm; „Rückgängig“ nur beim ersten Zeigen)
export function show(l, idx, { from, big = false } = {}) {
  const p = l.phases[idx]; if (!p) return;
  // seit 2.52.0 bleibt auch Jeopardy auf dem Bildschirm: Jeopardy-Objekt über die ganze Bühne, das Spiel startet mit den Teams der Lerngruppe der Stunde
  if (p.kind === 'gruppen' && l.gid && groups.byId(l.gid)) { if (groups.active()?.id !== l.gid) groups.setActive(l.gid); groups.ensureTeams(groups.byId(l.gid)); }   // seit 2.52.0
  const board = p.kind === 'quiz' && p.set && boardOf(p);
  if (board && jeoStartBoard(p.set, l.gid) === 'teams') toast('Für Jeopardy braucht die Lerngruppe mindestens zwei Teams – im Objekt „Teams mischen“ tippen.', { kind: 'warn' });
  // seit 2.50.0 bleibt das Kartenquiz auf dem Bildschirm: Quiz-Objekt über die ganze Bühne, der Fragensatz startet darin
  if (p.kind === 'quiz' && p.set && !board && !quizStartSet(p.set, p.part || 0)) toast(`Kein Fragensatz „${p.set}“ gefunden. Den Titel im Quiz prüfen.`, { kind: 'warn' });
  const before = from === 'start' ? { background: store.get().screen.background, widgets: store.get().screen.widgets } : null;
  store.update(s => { s.screen.background = 'paper'; s.screen.widgets = buildPhase(l, idx); s.screen.lesson = { id: l.id, idx }; });
  if (!location.hash.startsWith('#/bildschirm')) location.hash = '#/bildschirm' + (big ? '?ansicht=gross' : '');   // Große Ansicht über den Direktlink (navigate setzt sie sonst zurück)
  if (before) toast(`${l.title || 'Stunde'} – ${titleOf(p)}.`, { action: 'Rückgängig', onAction: () => store.update(s => { s.screen.background = before.background; s.screen.widgets = before.widgets; delete s.screen.lesson; }) });
}
// seit 2.58.0 (Lehrkraft 11.12.2026, Sport): Ablauf zum Durchschauen – alle Folien der Stunde untereinander mit Uhrzeit,
// z. B. auf dem Handy in der Halle; nichts ändert sich am Bildschirm
// Teams zum Vorlesen (seit 2.59.0, Sport): je Team eine Zeile mit allen Namen, wer heute fehlt, steht nicht dabei
function teamsText(l) {
  const g = groups.byId(l.gid); if (!g) return '';
  const k = groups.sportView(g), off = groups.absent(g.id), names = new Map(g.students.map(x => [x.id, x.name]));
  if (!k.teams.length) return '';
  return `<ol class="fl-teams">${k.teams.map((t, i) => `<li style="${palStyle(i)}"><b>${esc(t.name || 'Team ' + (i + 1))}</b><span>${t.members.filter(id => names.has(id) && !off.has(id)).map(id => esc(names.get(id))).join(' · ')}</span></li>`).join('')}</ol>`;
}
export function flip(l) {
  if (!l) return;
  const s0 = hm(l.start);
  // seit 2.83.0 (Paket B): breiter Dialog mit Folien im Raster (2–4 je Zeile), Klick auf eine Folie startet dort
  dialog({ title: `Ablauf: ${l.title || 'Stunde'}`, wide: true, submit: null, cancel: 'Schließen', body: '<p class="muted small-text fl-hint">Folie antippen = Stunde ab dieser Phase starten.</p><ol class="fl-list fl-grid"></ol>',
    onOpen: (el, close) => {
      el.classList.add('flip-dlg');
      const list = el.querySelector('.fl-list'), full = Math.max(260, (list.clientWidth || innerWidth - 72) - 4), gap = 16;
      const cols = Math.max(1, Math.min(4, Math.floor((full + gap) / (340 + gap)))), w = Math.floor((full - gap * (cols - 1)) / cols);
      list.style.setProperty('--fl-cols', cols);
      let t = 0;
      list.innerHTML = l.phases.map((p, i) => { const at = s0 !== null ? fmtHM(s0 + t) : ''; t += p.min || 0;
        let pv = ''; try { pv = p.kind === 'gruppen' && teamsText(l) || previewHtml(buildPhase(l, i), { width: w }); } catch { pv = ''; }
        return `<li class="fl-item"><p class="fl-head"><b><span class="fl-no">${i + 1}</span>${at ? esc(at) + ' · ' : ''}${esc(titleOf(p))}</b><span class="muted">${p.min || 0} Min.</span></p><button type="button" class="fl-go" data-i="${i}" title="Stunde ab hier starten">${pv}</button></li>`; }).join('');
      list.onclick = e => { const b = e.target.closest('.fl-go'); if (!b) return; close(); present(l, Number(b.dataset.i)); };
      images.hydrate(el); el.querySelectorAll('.hall-mini').forEach(hall.hydrateSvg);
    } });
}
export function present(l, idx) {
  // Seit 2.46.2 ohne Sprung nach der Uhr: Beginn mit der ersten Phase, eine schon laufende Stunde geht an ihrer Stelle weiter
  const cur = store.get().screen.lesson, i = Number.isInteger(idx) ? idx : cur?.id === l.id && l.phases[cur.idx] ? cur.idx : 0;
  enterPresenting();   // seit 2.47.1 gleich echter Vollbildmodus (solange der Klick frisch ist)
  show(l, i, { from: 'start', big: true });
}
// Beginn und Ende einer Phase (ms) am Tag der Stunde; null ohne Anfangszeit oder an einem anderen Tag
function phaseWindow(l, idx, now) {
  const s = hm(l.start); if (s === null || l.date !== todayISO()) return null;
  const d = new Date(now); d.setHours(0, 0, 0, 0);
  let t = s; for (let i = 0; i < idx; i++) t += l.phases[i].min || 0;
  return [d.getTime() + t * 60000, d.getTime() + (t + (l.phases[idx].min || 0)) * 60000];
}
// Timerlänge (ms) nach der Restzeit der Stunde (seit 2.65.0); null = geplante Länge (anderer Tag, keine Anfangszeit,
// Stunde hat noch nicht begonnen oder ist schon vorbei). Stundenende = Anfangszeit + alle Phasen.
// Feste Phasen (Aufräumen, Abschluss, Pause) behalten ihre Minuten (früher dran: bis zur geplanten Endzeit).
// Die übrige Zeit bis zum Ende, abzüglich der festen Phasen danach, wird anteilig auf diese und die restlichen
// übrigen Phasen verteilt – wer hinterher ist, bekommt kürzere Arbeitsphasen, wer vorne liegt, längere. Mindestens 3 Min.
export const FIXED_KINDS = new Set(['aufraeumen', 'abschluss', 'pause']);
export function fitDuration(l, idx, now = clockNow()) {
  const p = l.phases[idx], win = p && phaseWindow(l, idx, now), first = phaseWindow(l, 0, now), last = phaseWindow(l, l.phases.length - 1, now);
  if (!win || !first || !last || now < first[0] - 5 * 60000 || now >= last[1]) return null;
  const plan = Math.max(1, p.min || KINDS[p.kind].min) * 60000, rest = l.phases.slice(idx + 1);
  if (FIXED_KINDS.has(p.kind)) return Math.max(plan, Math.round((win[1] - now) / 1000) * 1000);
  const fixedAfter = rest.filter(x => FIXED_KINDS.has(x.kind)).reduce((a, x) => a + (x.min || 0), 0) * 60000;
  const flexAfter = rest.filter(x => !FIXED_KINDS.has(x.kind)).reduce((a, x) => a + (x.min || 0), 0) * 60000;
  const budget = last[1] - now - fixedAfter, floor = Math.min(plan, 3 * 60000);
  return Math.max(floor, Math.round(budget * plan / (plan + flexAfter) / 1000) * 1000);
}
// Phase nach der Uhr (nur am Tag der Stunde und mit Anfangszeit); null = keine
export function phaseByClock(l, now = clockNow()) {
  const s = hm(l.start); if (s === null || l.date !== todayISO()) return null;
  const d = new Date(now), m = d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
  let t = s;
  for (let i = 0; i < l.phases.length; i++) { const p = l.phases[i]; if (!(p.min > 0)) continue; if (m >= t && m < t + p.min) return i; t += p.min; }
  return null;
}
// Weiter/Zurück auf dem Bildschirm
// Wie in PowerPoint: Weiter deckt zuerst die Lösung einer Wiederholung auf; nach der letzten Phase ein Hinweis
export function step(d) {
  const cur = store.get().screen.lesson, l = cur && byId(cur.id); if (!l) return false;
  if (d > 0 && slides.reveal(store.get().screen.widgets, (id, fn) => store.update(s => { const w = s.screen.widgets.find(x => x.id === id); if (w) fn(w); }))) return true;
  const i = Math.max(0, Math.min(l.phases.length - 1, cur.idx + d));
  if (i === cur.idx) { if (d > 0) toast('Das war die letzte Phase der Stunde. „×“ unten beendet die Stunde, der Bildschirm bleibt.'); return true; }
  show(l, i, { big: document.body.classList.contains('presenting') }); return true;
}
export function go(i) {
  const cur = store.get().screen.lesson, l = cur && byId(cur.id); if (!l || !l.phases[i]) return;
  show(l, i, { big: document.body.classList.contains('presenting') });
}
// Leiste der Stunde auf dem Bildschirm (screen.js)
export function navHtml() {
  const cur = store.get().screen.lesson, l = cur && byId(cur.id); if (!l) return '';
  const p = l.phases[cur.idx];
  return `<div class="ls-nav no-print" data-lsnav><button type="button" class="icon-btn sm" data-ls="prev" ${cur.idx ? '' : 'disabled'} aria-label="Vorige Phase" title="Vorige Phase (Bild auf)">${icon('back', 16)}</button>
    <button type="button" class="ls-pos" data-ls="menu" title="Alle Phasen – zu einer springen" aria-haspopup="true"><b>${cur.idx + 1}/${l.phases.length}</b> ${esc(p ? titleOf(p) : '')}</button>
    <div class="ls-menu" hidden role="menu">${l.phases.map((x, i) => `<button type="button" role="menuitem" class="fam-${KINDS[x.kind].fam} ${i === cur.idx ? 'on' : ''}" data-ls="go" data-i="${i}"><span>${i + 1}</span>${esc(titleOf(x))}<small>${x.min ? x.min + ' Min.' : ''}</small></button>`).join('')}</div>
    <button type="button" class="icon-btn sm" data-ls="next" ${cur.idx < l.phases.length - 1 ? '' : 'disabled'} aria-label="Nächste Phase" title="Nächste Phase (Bild ab)">${icon('forward', 16)}</button>
    <button type="button" class="icon-btn xs" data-ls="end" aria-label="Stunde verlassen" title="Stunde verlassen (Bildschirm bleibt)">${icon('x', 13)}</button></div>`;
}
// Leiste der Stunde auch im Quiz bzw. Jeopardy (seit 2.46.1): Springen über die Leiste, die Tastatur bleibt beim Quiz
let floatEl = null, floatOff = null;
export function floatNav(on) {
  if (!on) { floatOff?.(); floatOff = null; floatEl?.remove(); floatEl = null; document.body.classList.remove('ls-float'); return; }
  if (floatEl) return;
  floatEl = document.createElement('div'); floatEl.className = 'ls-float-wrap no-print'; document.body.append(floatEl);
  const draw = () => {
    if (!floatEl) return;
    const cur = store.get().screen.lesson, l = cur && byId(cur.id), quiz = l?.phases[cur.idx]?.kind === 'quiz';
    const h = quiz ? navHtml() : '';
    if (floatEl.dataset.h !== h) { floatEl.dataset.h = h; floatEl.innerHTML = h; }
    document.body.classList.toggle('ls-float', !!h);
  };
  floatEl.onclick = e => { const b = e.target.closest('[data-ls]'); if (b) { e.stopPropagation(); navClick(b); } };
  floatOff = store.subscribe(draw); draw();
}
export function navClick(b) {
  const a = b.dataset.ls;
  if (a === 'menu') { const m = b.parentElement.querySelector('.ls-menu'); if (m) m.hidden = !m.hidden; return; }
  if (a === 'go') return go(Number(b.dataset.i));
  if (a === 'prev') step(-1); else if (a === 'next') step(1);
  else if (a === 'end') store.update(s => { delete s.screen.lesson; });
}
export function clockTick() {}   // seit 2.46.2 kein automatisches Weiterblättern mehr – weiter nur per Klick, Taste oder Leiste

// ---------- Bereich ----------
let root = null, editing = null, offStore = null, tab = null, week = 0, pending = null, listGid = null;   // listGid: Filter der Liste (seit 2.83.0, null = alle)
const VIEW_KEY = 'klassenkompass.lessonsView';
// Von außen (Startseite Heute): neue Stunde planen bzw. eine Stunde bearbeiten
export function plan(o = {}) { pending = { plan: o }; if (root) consume(); else location.hash = '#/stunden'; }
export function edit(id) { pending = { edit: id }; if (root) consume(); else location.hash = '#/stunden'; }
function consume() {
  const p = pending; pending = null; if (!p) return;
  if (p.edit) { const l = byId(p.edit); if (l) { editing = structuredClone(l); drawEditor(); scrollTo(0, 0); } return; }
  if (p.plan) { editing = blank(p.plan); drawEditor(); scrollTo(0, 0); }
}
// seit 2.57.0: Heute ist ein Reiter dieser Seite (#/heute = Startseite, #/stunden = zuletzt gewählter Reiter)
export function mount(el, start) {
  root = el; editing = null;
  try { tab = localStorage.getItem(VIEW_KEY) || null; } catch { tab = null; }
  if (start === 'heute') tab = 'heute';
  if (!['heute', 'week', 'list'].includes(tab)) tab = store.get().timetable?.rows?.length ? 'week' : 'list';
  el.onclick = onClick; el.oninput = onInput; el.onchange = onInput;
  offStore = store.subscribe(() => { if (!editing) draw(); });
  const tT = setInterval(() => { if (tab === 'heute' && !editing && !document.querySelector('dialog[open]')) draw(); }, 30000);
  const onInbox = () => { if (tab === 'heute' && !editing && !document.querySelector('dialog[open]')) draw(); };   // seit 2.63.0: Eingang
  addEventListener('kk-inbox', onInbox);
  draw(); consume();
  return () => { removeEventListener('kk-inbox', onInbox); clearInterval(tT); offStore?.(); el.onclick = el.oninput = el.onchange = null; root = null; editing = null; };
}
// „⋯“-Menü (seit 2.82.0): seltene Aktionen (Herunterladen, Kopieren, Löschen) statt Dauersymbolen in jeder Zeile
const moreMenu = items => `<details class="kk-more"><summary class="icon-btn sm" title="Weitere Aktionen" aria-label="Weitere Aktionen">${icon('dots', 16)}</summary><div class="kk-menu" role="menu">${items}</div></details>`;
function sortKey(l) { return (l.date || '9999') + ' ' + (l.start || ''); }
function lessonRow(l) {
  const g = groupName(l), sum = l.phases.reduce((a, p) => a + (p.min || 0), 0);
  return `<li class="ls-row" data-id="${esc(l.id)}"><div class="ls-meta"><b>${esc(dateLabel(l.date))}${l.start ? ' · ' + esc(l.start) : ''}</b><span>${esc(g || 'ohne Lerngruppe')}</span></div>
    <div class="ls-main"><b>${esc(l.title || 'Stunde')}</b><span class="muted">${l.phases.length} Phasen · ${sum} Min.</span></div>
    <div class="ls-act"><button type="button" class="btn ${l.date === todayISO() ? 'primary' : 'ghost'} sm" data-a="present" title="Wie in PowerPoint: Klick, Leertaste oder → weiter, ← zurück">${icon('play', 14)} Starten</button><button type="button" class="btn ghost sm" data-a="flip" title="Ablauf: alle Folien untereinander ansehen">${icon('list', 14)} Ablauf</button><button type="button" class="btn ghost sm" data-a="folder" title="${l.folder ? 'Ordner mit den Unterlagen öffnen (Google Drive)' : 'Unterlagen in Google Drive suchen (Ordner mit dem Datum)'}">${icon('folder', 14)} Unterlagen</button><button type="button" class="btn ghost sm" data-a="edit">${icon('edit', 14)} Bearbeiten</button>${moreMenu('<button type="button" data-a="dl">' + icon('download', 15) + ' Folien herunterladen</button><button type="button" data-a="copy">' + icon('layers', 15) + ' Kopieren</button><button type="button" class="danger-text" data-a="del">' + icon('trash', 15) + ' Löschen</button>')}</div></li>`;
}
// Unterlagen der Stunde (seit 2.50.0): gespeicherter Link zum Ordner, sonst die Suche in Google Drive nach dem Datum
// im Ordnernamen (Ablage in KWS: „2026.12.10 - Thema“) – findet den Stundenordner ohne Einrichten
export function folderUrl(l) {
  if (l.folder) return l.folder;
  const d = l.date ? l.date.replace(/-/g, '.') : '', q = d ? `type:folder ${d}` : `type:folder ${l.title || ''}`;
  return 'https://drive.google.com/drive/search?q=' + encodeURIComponent(q.trim());
}
function openFolder(l) { window.open(folderUrl(l), '_blank', 'noopener'); }
function downloadDialog(l) {
  if (!l.phases.length) return toast('Die Stunde hat noch keine Phasen.');
  dialog({ title: 'Folien herunterladen', submit: null, cancel: 'Schließen', body: `<p class="muted small-text">Für die Unterrichtsskizze: alle ${l.phases.length} Folien dieser Stunde, so wie sie auf dem Bildschirm erscheinen.</p>
    <div class="menu-grid"><button type="button" class="menu-item" data-x="pdf">${icon('download')}<span><b>Als PDF</b><small>Eine Datei, eine Folie je Seite. Im Druckfenster „Als PDF speichern“ wählen.</small></span></button>
    <button type="button" class="menu-item" data-x="jpg">${icon('image')}<span><b>Als JPG-Bilder</b><small>Je Folie ein Bild (1920 × 1080). Der Browser fragt eventuell, ob mehrere Dateien geladen werden dürfen.</small></span></button></div>`,
    onOpen: (el, close) => el.querySelectorAll('[data-x]').forEach(b => b.onclick = async () => {
      close(); const opts = { build: buildPhase, titleOf };
      try { if (b.dataset.x === 'pdf') await exporter.pdf(l, opts); else { toast('Folien werden gespeichert …'); const n = await exporter.jpg(l, opts); toast(`${n} ${n === 1 ? 'Folie' : 'Folien'} als JPG gespeichert.`); } }
      catch (e) { toast('Herunterladen nicht möglich: ' + (e.message || e), { kind: 'warn' }); }
    }) });
}
// Archiv (seit 2.70.0, Lehrkraft 12.12.2026: „Vergangene Stunden nicht löschen, sondern als Vorlage für die nächsten Jahre“):
// vergangene Stunden nach Schuljahr (ab 1. August) und Lerngruppe, mit Suche; „Als Vorlage verwenden“ legt eine Kopie ohne Datum an.
export function schoolYear(iso) { const y = +iso.slice(0, 4), s = iso.slice(5) >= '08-01' ? y : y - 1; return `${s}/${String(s + 1).slice(2)}`; }
function archiveHtml(past) {
  if (!past.length) return '';
  const years = new Map();
  past.forEach(l => { const y = schoolYear(l.date); if (!years.has(y)) years.set(y, new Map()); const g = groupName(l) || 'ohne Lerngruppe', m = years.get(y); if (!m.has(g)) m.set(g, []); m.get(g).push(l); });
  const cur = schoolYear(todayISO());
  const yearHtml = [...years].map(([y, gs]) => `<details class="ls-sec ls-year" ${y === cur ? 'open' : ''}><summary>Schuljahr ${esc(y)} <span class="badge">${[...gs.values()].reduce((n, x) => n + x.length, 0)}</span></summary>
    ${[...gs].sort((a, b) => a[0].localeCompare(b[0], 'de')).map(([g, list]) => `<h3 class="ls-grp">${esc(g)} <small class="muted">${list.length}</small></h3><ul class="ls-list">${list.map(archiveRow).join('')}</ul>`).join('')}</details>`).join('');
  return `<details class="ls-sec ls-archive"><summary>Archiv · vergangene Stunden <span class="badge">${past.length}</span></summary>
    <p class="muted small-text">Vergangene Stunden bleiben hier als Vorlage für die nächsten Jahre. „Als Vorlage verwenden“ legt eine Kopie an, das Original bleibt unverändert.</p>
    <input type="search" class="input ls-search" data-a="archq" placeholder="Im Archiv suchen (Thema, Lerngruppe, Phase …)" aria-label="Im Archiv suchen">
    <p class="muted small-text ls-nohit" hidden>Keine Stunde gefunden.</p>${yearHtml}</details>`;
}
function archiveRow(l) {
  const hay = [l.title, groupName(l), dateLabel(l.date), l.date, ...l.phases.map(p => [titleOf(p), p.must, p.extra, p.note].join(' '))].join(' ').toLowerCase();
  return lessonRow(l).replace('<li class="ls-row"', `<li class="ls-row ls-past" data-q="${esc(hay)}"`)
    .replace('<button type="button" class="btn ghost sm" data-a="edit">', `<button type="button" class="btn primary sm" data-a="template" title="Kopie ohne Datum anlegen – Datum und Lerngruppe neu wählen">${icon('layers', 14)} Als Vorlage verwenden</button><button type="button" class="btn ghost sm" data-a="edit">`)
    .replace(/class="btn (primary|ghost) sm" data-a="present"/, 'class="btn ghost sm" data-a="present"');
}
function filterArchive(q) {
  const box = root?.querySelector('.ls-archive'); if (!box) return;
  const words = q.toLowerCase().split(/\s+/).filter(Boolean); let hits = 0;
  box.querySelectorAll('.ls-past').forEach(li => { const ok = words.every(w => li.dataset.q.includes(w)); li.hidden = !ok; if (ok) hits++; });
  box.querySelectorAll('.ls-grp').forEach(h => { const ul = h.nextElementSibling; h.hidden = ul.hidden = ![...ul.children].some(li => !li.hidden); });
  box.querySelectorAll('.ls-year').forEach(d => { const any = [...d.querySelectorAll('.ls-past')].some(li => !li.hidden); d.hidden = !any; if (words.length && any) d.open = true; });
  box.querySelector('.ls-nohit').hidden = !!hits;
}
function draw() {
  if (!root) return;
  if (editing) return drawEditor();
  const today = todayISO(), all = [...data().list].sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
  const sec = (t, list, open = true) => list.length ? `<details class="ls-sec" ${open ? 'open' : ''}><summary>${t} <span class="badge">${list.length}</span></summary><ul class="ls-list">${list.map(lessonRow).join('')}</ul></details>` : '';
    const open = todayView.openCount();
    const tabs = `<div class="seg ls-tabs" role="tablist">${[['heute', 'Heute', 'play'], ['week', 'Woche', 'calendar'], ['list', 'Liste', 'list']].map(([k, t, ic]) => `<button type="button" role="tab" class="${tab === k ? 'on' : ''}" aria-selected="${tab === k}" data-a="tab" data-tab="${k}">${icon(ic, 15)} ${t}${k === 'week' && open ? ` <span class="badge warn" title="Noch nicht geplant (bis Freitag)">${open}</span>` : ''}</button>`).join('')}</div>`;
  const next0 = all.filter(l => l.date >= today), none0 = all.filter(l => !l.date), past = all.filter(l => l.date && l.date < today).reverse();
  // seit 2.83.0 (Paket B): Liste nach Lerngruppe filtern und nach Kalenderwochen gliedern
  const gKey = l => l.gid || '', gl = [...new Map([...next0, ...none0].map(l => [gKey(l), groupName(l) || 'ohne Lerngruppe'])).entries()].sort((a, b) => a[1].localeCompare(b[1], 'de'));
  if (listGid !== null && !gl.some(([k]) => k === listGid)) listGid = null;
  const flt = l => listGid === null || gKey(l) === listGid, next = next0.filter(flt), none = none0.filter(flt);
  const filt = gl.length > 1 ? `<div class="sv-chips ls-filter" role="group" aria-label="Lerngruppe"><button type="button" class="chip ${listGid === null ? 'on' : ''}" data-a="lgf" data-gid="*">Alle <small>${next0.length + none0.length}</small></button>${gl.map(([k, n]) => `<button type="button" class="chip ${listGid === k ? 'on' : ''}" data-a="lgf" data-gid="${esc(k)}">${esc(n)} <small>${[...next0, ...none0].filter(l => gKey(l) === k).length}</small></button>`).join('')}</div>` : '';
  const kwOf = iso => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7)); const j = new Date(d.getFullYear(), 0, 4); return 1 + Math.round(((d - j) / 864e5 - 3 + ((j.getDay() + 6) % 7)) / 7); };
  const monOf = iso => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; };
  const byWeek = list => { const m = new Map(); list.forEach(l => { const k = isoOf(monOf(l.date)); if (!m.has(k)) m.set(k, []); m.get(k).push(l); }); return [...m].map(([mo, ls]) => { const fr = new Date(mo + 'T12:00:00'); fr.setDate(fr.getDate() + 4);
    return `<h3 class="ls-grp ls-kw">KW ${kwOf(mo)} <small class="muted">${esc(dateLabel(mo))} – ${esc(dateLabel(isoOf(fr)))}${mo === isoOf(monOf(today)) ? ' · diese Woche' : ''}</small></h3><ul class="ls-list">${ls.map(lessonRow).join('')}</ul>`; }).join(''); };
  const secW = (t, list) => list.length ? `<details class="ls-sec" open><summary>${t} <span class="badge">${list.length}</span></summary>${byWeek(list)}</details>` : '';
  root.innerHTML = `<section class="page lessons-page">
    <div class="page-head"><div><p class="eyebrow">${esc(new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }))}</p><h1>Stunden<span class="dot">.</span></h1>
      <p class="sub">${esc(todayView.sub()) || 'Planen, starten, bearbeiten.'}</p></div>
      <div class="head-btns"><button type="button" class="btn ghost" data-a="tt" title="Stundenplan eintragen oder ändern" aria-label="Stundenplan">${icon('clock', 16)}<span class="ls-btxt"> Stundenplan</span></button><button type="button" class="btn ghost" data-a="blocks" title="Texte für Ankommen, Aufräumen, Dienste …" aria-label="Bausteine">${icon('list', 16)}<span class="ls-btxt"> Bausteine</span></button><button type="button" class="btn ghost" data-a="import" title="Stunden importieren" aria-label="Importieren">${icon('upload', 16)}<span class="ls-btxt"> Importieren</span></button><button type="button" class="btn primary" data-a="new">${icon('plus', 16)} Neue Stunde</button></div></div>
    ${tabs}
    ${tab === 'heute' ? todayView.body() : tab === 'week' ? weekHtml(all) : all.length ? filt + (next.length || none.length ? secW('Geplant · ab heute', next) + sec('Ohne Datum', none) : '<p class="muted">Keine geplante Stunde für diese Lerngruppe.</p>') + archiveHtml(past)
      : `<div class="card ls-empty"><p><b>Noch keine Stunde.</b> „Neue Stunde“ legt eine Stunde mit dem üblichen Ablauf an (Ankommen, Heute im Angebot, Check-in, Vor der praktischen Arbeit, Arbeitsphase, Aufräumen + Dienste, Abschluss) – Phasen lassen sich ändern, verschieben, löschen und ergänzen.</p><p class="muted small-text">Steht eine Stunde für heute im Stundenplan, öffnet die Leiste „Jetzt“ sie direkt.</p></div>`}
  </section>`;
}
const newPhase = k => ({ id: uid(), kind: k, title: '', min: KINDS[k].min, must: '', extra: '', material: '', help: '', timer: '', set: '', part: 0, note: '', url: '', imgs: [], cur: -1, sol: -1, grid: false });
// ---------- Woche ----------
// Mo–Fr nach dem Stundenplan: je Stunde die geplante Stunde (Klick = bearbeiten, ▶ = starten) oder „+ planen“
const isoOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
function monday(off = 0) { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + off * 7); return d; }
const hmOf = ms => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
function weekHtml(all) {
  const t = store.get().timetable;
  if (!t?.rows?.length) return `<div class="card ls-empty"><p><b>Noch kein Stundenplan.</b> Mit Stundenplan zeigt die Woche jede deiner Stunden – geplant oder mit „+ planen“.</p><button type="button" class="btn primary sm" data-a="tt">${icon('clock', 14)} Stundenplan eintragen</button></div>`;
  const mo = monday(week), today = todayISO(), sum = l => l.phases.reduce((a, p) => a + (p.min || 0), 0);
  const days = [0, 1, 2, 3, 4].map(i => { const d = new Date(mo); d.setDate(mo.getDate() + i); return d; });
  // Seit 2.76.3: Sport zählt mit (Sport-Stunden gibt es seit 2.58.0), vergangene Tage ohne Stunde werden getrennt gezählt
  // (vorher stand bei einer vergangenen Woche mit offenen Stunden „alles geplant“).
  let open = 0, missed = 0;
  const cols = days.map(d => {
    const iso = isoOf(d), slots = timetable.lessonsOn(d.getTime()), used = new Set();
    const cards = slots.map(r => {
      const l = all.find(x => x.date === iso && (r.gid ? x.gid === r.gid : !x.gid && x.start === hmOf(r.start))); if (l) used.add(l.id);
      const svp = !l && r.gid ? stoff.themeFor(r.gid, iso) : '';
      if (!l) { if (iso >= today) open++; else missed++; }
      // seit 2.78.0: nach Beginn „Gehalten?“ bzw. „✓ gehalten“ (Stoffverteilungsplan, stoffplan.heldClick)
      const hs = r.gid && Date.now() >= r.start ? stoff.heldState(r.gid, iso) : null;
      const held = hs ? `<button type="button" class="link small-text wk-held ${hs.held ? 'on' : ''}" data-a="${hs.held ? 'unheld' : 'held'}" data-gid="${esc(r.gid)}" data-date="${iso}" title="${hs.held ? 'Im Stoffverteilungsplan als gehalten eingetragen – antippen nimmt es zurück' : 'Im Stoffverteilungsplan als gehalten eintragen'}">${icon('check', 12)} ${hs.held ? 'gehalten' : 'gehalten?'}</button>` : '';
      const missedSlot = !l && iso < today;
      return `<div class="wk-slot ${l ? 'planned' : missedSlot ? 'missed' : 'open'}" ${l ? `data-id="${esc(l.id)}"` : ''}>
        <span class="wk-time">${r.a}.${r.b > r.a ? '–' + r.b + '.' : ''} · ${hmOf(r.start)}</span><b class="wk-what">${esc(timetable.labelOf(r))}</b>
        ${l ? `<button type="button" class="wk-les" data-a="edit" title="Bearbeiten">${esc(l.title || 'Stunde')}<small>${l.phases.length} Phasen · ${sum(l)} Min.</small></button><span class="wk-btns"><button type="button" class="icon-btn xs" data-a="folder" title="Unterlagen in Google Drive">${icon('folder', 13)}</button><button type="button" class="icon-btn xs" data-a="present" title="Stunde starten">${icon('play', 13)}</button></span>`
          : `${svp ? `<small class="wk-svp" title="Laut Stoffverteilungsplan">${esc(svp)}</small>` : ''}${missedSlot ? '<small class="wk-missed">nicht geplant</small>' : ''}<button type="button" class="link wk-plan${missedSlot ? ' muted' : ''}" data-a="plan" data-date="${iso}" data-gid="${esc(r.gid || '')}" data-subject="${esc(r.subject || '')}" data-start="${hmOf(r.start)}" data-title="${esc(svp.startsWith('Entfällt') ? '' : svp)}">${icon('plus', 13)} planen</button>`}${held}
      </div>`;
    }).join('');
    const extra = all.filter(x => x.date === iso && !used.has(x.id)).map(l => `<div class="wk-slot planned" data-id="${esc(l.id)}"><span class="wk-time">${l.start ? esc(l.start) : 'ohne Zeit'}</span><b class="wk-what">${esc(groupName(l) || 'ohne Lerngruppe')}</b><button type="button" class="wk-les" data-a="edit">${esc(l.title || 'Stunde')}<small>${l.phases.length} Phasen · ${sum(l)} Min.</small></button><span class="wk-btns"><button type="button" class="icon-btn xs" data-a="folder" title="Unterlagen in Google Drive">${icon('folder', 13)}</button><button type="button" class="icon-btn xs" data-a="present" title="Stunde starten">${icon('play', 13)}</button></span></div>`).join('');
    const free = !slots.length && !extra;
    return `<div class="wk-day ${iso === today ? 'today' : ''} ${iso < today ? 'past' : ''}"><h3>${esc(dateLabel(iso))}</h3>${cards}${extra}${free ? '<p class="muted small-text wk-free">kein Unterricht</p>' : ''}</div>`;
  }).join('');
  const kw = (() => { const d = new Date(mo); d.setDate(d.getDate() + 3); const j = new Date(d.getFullYear(), 0, 4); return 1 + Math.round(((d - j) / 864e5 - 3 + ((j.getDay() + 6) % 7)) / 7); })();
  return `<div class="wk-head"><button type="button" class="icon-btn sm" data-a="wk" data-d="-1" aria-label="Vorige Woche">${icon('back', 16)}</button><b>KW ${kw}</b><span class="muted">${esc(dateLabel(isoOf(days[0])))} – ${esc(dateLabel(isoOf(days[4])))}</span><button type="button" class="icon-btn sm" data-a="wk" data-d="1" aria-label="Nächste Woche">${icon('forward', 16)}</button>${week ? '<button type="button" class="link small-text" data-a="wk" data-d="0">diese Woche</button>' : ''}<span class="wk-sp"></span>${open ? `<span class="badge warn">${open} noch nicht geplant</span>` : missed ? `<span class="muted small-text">${missed} ohne Stunde</span>` : '<span class="muted small-text">alles geplant</span>'}</div>
    <div class="wk-grid">${cols}</div>`;
}
// Letzte Stunde derselben Lerngruppe vor einem Datum (für „wie letzte Stunde“)
function prevOf(l) { return data().list.filter(x => x.gid && x.gid === l.gid && x.id !== l.id && x.date && (!l.date || x.date < l.date)).sort((a, b) => b.date.localeCompare(a.date))[0] || null; }
// Vorgabe für eine neue Stunde
function blank(o = {}) {
  // seit 2.57.5: aus einer Stunde im Stundenplan ohne Lerngruppe (subject gesetzt) auch ohne Lerngruppe
  const g = o.gid ? groups.list().find(x => x.id === o.gid) : o.subject ? null : groups.active(), date = o.date || todayISO();
  const ph = k => newPhase(k);
  // Projekt Technik (Lehrkraft 11.12.2026): immer Ankommen, Check-in, Arbeitsphase mit Timer, Aufräumen
  if (/projekt/i.test(o.subject || '')) {
    const phases = ['ankommen', 'checkin', 'arbeit', 'aufraeumen'].map(ph), a = phases[2];
    a.title = 'Projektarbeit'; a.min = Math.max(10, 45 - phases.reduce((n, p) => n + (p === a ? 0 : p.min || 0), 0));
    return { id: uid(), date, gid: '', title: o.subject, start: o.start || '', follow: true, phases };
  }
  // Sport (seit 2.58.0): Aufwärmen, Hauptteil, Abschlussspiel als Spiel / Station mit Hallenplan, dann Abschluss
  if (groups.isSport(g)) {
    const sp = (title, min) => ({ ...ph('spiel'), title, min });
    return { id: uid(), date, gid: g.id, title: String(o.title || '').slice(0, 80), start: o.start || startFromTimetable(date, g.id), follow: true,
      phases: [{ ...ph('text'), title: 'Begrüßung', min: 5, must: 'Thema der Stunde\nWas heute wichtig ist' }, sp('Aufwärmen', 10), { ...ph('gruppen'), title: 'Teams', min: 2, view: 'teams' }, sp('Hauptteil', 18), sp('Abschlussspiel', 10), { ...ph('abschluss'), min: 5 }] };
  }
  return { id: uid(), date, gid: g?.id || '', title: String(o.title || '').slice(0, 80), start: o.start || startFromTimetable(date, g?.id), follow: true,
    phases: ['ankommen', 'angebot', 'checkin', 'vorarbeit', 'arbeit', 'aufraeumen', 'quiz', 'abschluss'].map(ph) };
}

// ---------- Bearbeiten ----------
// Live-Vorschau einer Phase (seit 2.47.0): dieselben Objekte wie beim Zeigen, verkleinert
function phasePreview(l, i, width = 336) {
  try { return previewHtml(buildPhase(l, i), { width }); } catch { return ''; }
}
let pvT = 0;
// Editor übersichtlicher (seit 2.82.1… 2.83.0): eingeklappte Phasen und geöffnete Link-Felder (nur für diese Sitzung, nicht gespeichert)
const folded = new Set(), linkOpen = new Set();
function refreshPreview(i) {
  clearTimeout(pvT);
  pvT = setTimeout(() => { const el = root?.querySelector(`.ph-card[data-i="${i}"] .ph-pv`); if (el && editing) { el.innerHTML = phasePreview(editing, i); images.hydrate(el); } }, 200);
}
// Stichpunkte statt Sätze (Rückmeldung 10.12.2026): Hinweis bei langen Zeilen auf Folien und Karten
const WORDS_MAX = 4;   // seit 2.55.0 (Rückmeldung 10.12.2026: „nur Stichpunkte“)
function longLines(p) {
  const fields = ['must', 'extra'].filter(k => KINDS[p.kind]?.fields?.[k]);
  const words = t => t.replace(/^\d+[.)]\s*/, '').split(/\s+/).filter(w => /\p{L}/u.test(w)).length;   // nur Wörter mit Buchstaben
  const long = fields.flatMap(k => textLines(p[k] || '')).filter(t => !/^(→|->)/.test(t) && words(t) > (/\?$/.test(t) ? WORDS_MAX + 2 : WORDS_MAX));
  return long.length ? `<p class="ph-long small-text">${icon('help', 13)} ${long.length === 1 ? 'Eine Zeile hat' : `${long.length} Zeilen haben`} mehr als ${WORDS_MAX} Wörter – als Stichpunkt kürzen: „${esc(long[0].slice(0, 60))}${long[0].length > 60 ? '…' : ''}“</p>` : '';
}
// zur Phase scrollen, unter der festen Leiste (Kopfzeile + Editorleiste)
function jumpTo(i) {
  const el = root?.querySelector(`#ph-${i}`), bar = root?.querySelector('.ls-edbar'); if (!el) return;
  const top = el.getBoundingClientRect().top + scrollY - (bar ? bar.getBoundingClientRect().bottom - Math.max(0, bar.getBoundingClientRect().top) + (parseFloat(getComputedStyle(bar).top) || 0) : 0) - 10;
  scrollTo({ top, behavior: 'smooth' });
}
function drawEditor() {
  const l = editing, list = groups.list(), sum = l.phases.reduce((a, p) => a + (p.min || 0), 0);
  const slot = l.date && l.gid ? timetable.lessonsOn(new Date(l.date + 'T12:00:00').getTime()).find(r => r.gid === l.gid) : null;
  const avail = slot ? Math.round((slot.end - slot.start) / 60000) : null;
  const end = hm(l.start) !== null ? fmtHM(hm(l.start) + sum) : '';
  const phaseCard = (p, i) => {
    const K = KINDS[p.kind], f = Object.entries(K.fields);
    const ph = k => (K.block && k === 'must' ? block(K.block) : p.kind === 'aufraeumen' && k === 'extra' ? block('dienste') : '');
    const fold = folded.has(p.id);
    return `<li class="ph-card fam-${K.fam}${fold ? ' folded' : ''}" data-i="${i}" id="ph-${i}">
      <button type="button" class="ph-pv" data-p="show" title="So sieht die Folie aus – antippen zum Zeigen">${phasePreview(l, i)}</button>
      <div class="ph-head"><button type="button" class="icon-btn xs ph-fold" data-p="fold" aria-expanded="${!fold}" title="${fold ? 'Aufklappen' : 'Zuklappen'}">${icon(fold ? 'down' : 'up', 14)}</button><span class="ph-no">${i + 1}</span>
        <select class="select sm" data-f="kind">${ADD_ORDER.map(k => [k, KINDS[k]]).map(([k, v]) => `<option value="${k}" ${k === p.kind ? 'selected' : ''}>${v.label}</option>`).join('')}</select>
        <input class="input sm" data-f="title" maxlength="60" value="${esc(p.title)}" placeholder="${esc(K.label)}">
        <label class="ph-min"><input class="input sm" type="number" min="0" max="240" data-f="min" value="${p.min}"> Min.</label>
        ${K.timer !== 'none' && p.kind !== 'quiz' ? `<select class="select sm" data-f="timer" title="Timer">${[['', (K.timer === 'egg' ? 'Ei-Timer' : 'Kreis-Timer') + ' (Standard)'], ['egg', 'Ei-Timer'], ['circle', 'Kreis-Timer'], ['none', 'ohne Timer']].filter(([v]) => v !== K.timer).map(([v, t]) => `<option value="${v}" ${p.timer === v ? 'selected' : ''}>${t}</option>`).join('')}</select>` : ''}
        <span class="ph-tools"><button type="button" class="icon-btn xs" data-p="up" ${i ? '' : 'disabled'} aria-label="Nach oben">${icon('up', 14)}</button><button type="button" class="icon-btn xs" data-p="down" ${i < l.phases.length - 1 ? '' : 'disabled'} aria-label="Nach unten">${icon('down', 14)}</button><button type="button" class="icon-btn xs" data-p="save-muster" title="Als Vorlage speichern – wie eine Musterfolie wiederverwenden">${icon('star', 14)}</button><button type="button" class="icon-btn xs" data-p="show" title="Diese Phase zeigen">${icon('play', 14)}</button><button type="button" class="icon-btn xs" data-p="del" aria-label="Phase löschen">${icon('trash', 14)}</button></span></div>
      ${f.length ? `<div class="ph-fields ${f.length > 2 ? 'four' : f.length === 2 ? 'two' : ''}">${f.map(([k, lab]) => `<label class="field">${esc(lab)}<textarea class="input" rows="${k === 'must' ? 4 : 3}" data-f="${k}" placeholder="${esc(ph(k) ? ph(k).split('\n').join(' · ') + ' (Baustein)' : 'eine Zeile je Punkt')}">${esc(p[k])}</textarea></label>`).join('')}</div>` : ''}
      ${p.kind === 'quiz' ? `<div class="ph-quiz"><label class="field">Fragensatz bzw. Spielbrett (Titel)<input class="input" data-f="set" list="ls-sets" value="${esc(p.set)}"></label>
        <label class="field">Abschnitt <small class="muted">(Fragen mit diesem Abschnitt)</small><select class="select" data-f="part"><option value="0">ganzer Fragensatz</option>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<option value="${n}" ${p.part === n ? 'selected' : ''}>Abschnitt ${n}</option>`).join('')}</select></label>
        <small class="muted">${esc(quizLabel(p))}</small></div>` : ''}
      ${K.imgs ? `<div class="ph-imgs">${Array.from({ length: K.imgs }, (_, k) => { const id = p.imgs?.[k]; const lab = p.kind === 'wiederholung' ? 'ABCD'[k] : p.kind === 'abschluss' ? 'Karte ' + (k + 1) : p.kind === 'werkstueck' ? 'Werkstück' : 'Bild ' + (k + 1);
        return id && !images.knownImg(id) ? `<span class="ph-img missing" title="Dieses Bild gibt es in der App nicht: ${esc(id)}"><small>fehlt</small><button type="button" class="icon-btn xs" data-p="img-del" data-k="${k}" aria-label="Bild entfernen">${icon('x', 12)}</button></span>` : id ? `<span class="ph-img"><img data-img="${esc(id)}" alt=""><small>${lab}</small><button type="button" class="icon-btn xs" data-p="img-del" data-k="${k}" aria-label="Bild entfernen">${icon('x', 12)}</button></span>` : `<button type="button" class="ph-img add" data-p="img" data-k="${k}">${icon('plus', 14)}<small>${lab}</small></button>`; }).join('')}<span class="muted small-text">Bild aus Datei – transparente PNG bleiben transparent</span></div>` : ''}
      ${p.kind === 'wiederholung' ? `<label class="field ph-inline">Richtige Antwort<select class="select sm" data-f="sol"><option value="-1">– keine (ohne Aufdecken) –</option>${[0, 1, 2, 3].map(i => `<option value="${i}" ${p.sol === i ? 'selected' : ''}>${'ABCD'[i]}</option>`).join('')}</select><small class="muted">Der erste Klick deckt sie auf, der nächste blättert weiter.</small></label>` : ''}
      ${p.kind === 'werkstueck' ? `<label class="field ph-inline">Heute bei Schritt<select class="select sm" data-f="cur"><option value="-1">– noch keiner –</option>${String(p.must || '').split('\n').filter(x => x.trim()).map((x, i) => `<option value="${i}" ${p.cur === i ? 'selected' : ''}>${i + 1}. ${esc(x.trim().slice(0, 40))}</option>`).join('')}</select><small class="muted">Davor: erledigt, dieser: heute, danach: offen.</small></label>` : ''}
      ${p.kind === 'heft' ? (b => `<label class="field ph-inline">Hilfeheft<select class="select sm" data-f="set"><option value="">– passend zum Titel der Stunde${b && !p.set ? ` (${esc(b.title)})` : ''} –</option>${hefte.heftTitles().map(t => `<option ${t === p.set ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label><p class="muted small-text">${b ? `Zeigt ${hefte.pagesOf(b, p.must).map(k => k ? 'Schritt ' + k : 'Titelseite').join(', ')} aus „${esc(b.title)}“ als Folie – „Weiter“ blättert Seite für Seite, danach kommt die nächste Phase.` : 'Noch kein passendes Hilfeheft – unter Mehr → Hilfehefte anlegen oder importieren.'}</p>`)(hefte.heftFor(p.set, p.title, l.title)) : ''}
      ${p.kind === 'spiel' ? `<label class="field ph-inline">Hallenplan<select class="select sm" data-f="hall"><option value="">– ohne Hallenplan –</option>${hall.planList().map(x => `<option value="${esc(x.id)}" ${x.id === p.hall ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select></label>` : ''}
      ${p.kind === 'gruppen' ? `<label class="field ph-inline">Ansicht<select class="select sm" data-f="view"><option value="plan" ${p.view === 'plan' ? 'selected' : ''}>Fester Sitzplan im Raum</option><option value="tische" ${!p.view || p.view === 'tische' ? 'selected' : ''}>Gruppentische (gemischt)</option><option value="teams" ${p.view === 'teams' ? 'selected' : ''}>Teams (z. B. vor Jeopardy)</option></select></label><p class="muted small-text">Zeigt die Lerngruppe der Stunde. Namen antippen = fehlt heute; Tische und Teams passen sich an.</p>` : ''}
      ${KINDS[p.kind]?.slide && !p.url && !linkOpen.has(p.id) ? `<button type="button" class="link small-text ph-addlink" data-p="link">${icon('plus', 13)} Video oder Link</button>` : ''}
      ${KINDS[p.kind]?.slide && (p.url || linkOpen.has(p.id)) ? `<label class="field ph-inline">Link <small class="muted">(Video in Google Drive oder YouTube läuft direkt auf der Folie, sonst Knopf „Öffnen“)</small><input class="input sm" type="url" data-f="url" value="${esc(p.url || '')}" placeholder="https://drive.google.com/file/d/…"></label>` : ''}
      ${p.kind === 'text' ? `<label class="check"><input type="checkbox" data-f="build" ${p.cur >= 0 ? 'checked' : ''}> Bilder Stück für Stück einblenden (stiller Impuls)</label>` : ''}${p.kind === 'bild' ? `<label class="check"><input type="checkbox" data-f="grid" ${p.grid ? 'checked' : ''}> Kariert wie ein Tafelbild</label> <label class="check"><input type="checkbox" data-f="build" ${p.cur >= 0 ? 'checked' : ''}> Stück für Stück einblenden (stiller Impuls)</label><small class="muted">Bilder als Ebenen gleicher Größe (transparente PNG): jeder Klick legt das nächste darüber, danach erscheint der Text.</small>` : ''}
      ${longLines(p)}
      ${p.kind === 'checkin' ? '<p class="muted small-text">Ohne Text zieht das Objekt beim Zeigen einen Check-in mit Bild (Stimmungsbild und Frage im Wechsel). Auf dem Bildschirm wechselt „Zufall“ ihn; am Zahnrad wählst du nach Kategorie.</p>' : ''}
      ${p.kind === 'angebot' ? '<p class="muted small-text">Zeigt den Stundenablauf groß – aus den Phasen und Minuten dieser Stunde.</p>' : ''}
    </li>`;
  };
  const sets = [...(store.get().quiz.sets || []).map(t => t.title), ...(store.get().quiz.boards || []).map(b => b.title)];
  root.innerHTML = `<section class="page lessons-page ls-edit">
    <div class="page-head"><div><p class="eyebrow">Stunden · ${data().list.some(x => x.id === l.id) ? 'bearbeiten' : 'neu'}</p><h1>${esc(l.title || 'Neue Stunde')}<span class="dot">.</span></h1></div>
</div>
    <div class="ls-edbar"><div class="ls-edrow"><span class="ls-edsum ${avail !== null && sum > avail ? 'warn' : ''}">${l.phases.length} Phasen · ${sum} Min.${avail !== null ? ` von ${avail}` : ''}${end ? ` · Ende ${end}` : ''}</span><span class="head-btns"><button type="button" class="btn ghost" data-a="cancel">Abbrechen</button><button type="button" class="btn ghost" data-a="ed-dl" title="Folien herunterladen (PDF oder JPG)">${icon('download', 16)} Folien</button><button type="button" class="btn ghost" data-a="save-show">${icon('play', 16)} Speichern und zeigen</button><button type="button" class="btn primary" data-a="save">${icon('check', 16)} Speichern</button></span></div>
      ${l.phases.length ? `<div class="ph-jumps" role="navigation" aria-label="Zu Phase springen">${l.phases.map((p, i) => `<button type="button" class="ph-jump fam-${KINDS[p.kind].fam}${folded.has(p.id) ? ' folded' : ''}" data-jump="${i}" title="Zu Phase ${i + 1} springen">${i + 1} ${esc((p.title || KINDS[p.kind].label).slice(0, 22))} <small>${p.min}'</small></button>`).join('')}<button type="button" class="link small-text ph-foldall" data-a="fold-all">${l.phases.every(p => folded.has(p.id)) ? 'Alle aufklappen' : 'Alle zuklappen'}</button></div>` : ''}</div>
    <div class="card ls-form">
      <div class="ls-grid">
        <label class="field">Datum<input class="input" type="date" data-l="date" value="${esc(l.date)}"></label>
        <label class="field">Lerngruppe<select class="select" data-l="gid"><option value="">– keine –</option>${list.map(g => `<option value="${esc(g.id)}" ${g.id === l.gid ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select></label>
        <label class="field">Thema${(t => t ? ` <small class="muted ls-svp" title="Laut Stoffverteilungsplan">${icon('layers', 12)} ${esc(t)}</small>` : '')(l.gid && l.date ? stoff.themeFor(l.gid, l.date) : '')}<input class="input" data-l="title" maxlength="80" value="${esc(l.title)}" placeholder="z. B. Bug raspeln und feilen"></label>
        <label class="field ls-folder">Unterlagen in Google Drive <small class="muted">(Link zum Stundenordner; leer = Suche nach dem Datum)</small><span class="ls-start"><input class="input" type="url" data-l="folder" value="${esc(l.folder || '')}" placeholder="https://drive.google.com/drive/folders/…"><button type="button" class="link small-text" data-a="ed-folder">öffnen</button></span></label>
        <label class="field">Schriftgröße der Folien<select class="select" data-l="size">${[['s', 'klein'], ['', 'normal'], ['l', 'groß']].map(([v, t]) => `<option value="${v}" ${(l.size || '') === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="field">Beginn<span class="ls-start"><input class="input" type="time" data-l="start" value="${esc(l.start)}">${slot ? `<button type="button" class="link small-text" data-a="from-tt">aus Stundenplan</button>` : ''}</span></label>
      </div>
      ${(() => { const pv = prevOf(l); return pv ? `<p class="ls-prev"><button type="button" class="btn ghost sm" data-a="like-prev">${icon('repeat', 14)} Wie letzte Stunde</button> <span class="muted small-text">übernimmt Thema und Phasen von ${esc(dateLabel(pv.date))} („${esc(pv.title || 'Stunde')}“); „Werkstück heute“ rückt einen Schritt weiter</span></p>` : ''; })()}
      <p class="muted small-text">Weiter geht es nur per Klick, Taste oder Leiste. Die Timer richten sich nach der Uhr: Klickst du früher weiter, laufen sie länger, kommst du später, kürzer – so endet die Stunde pünktlich.</p>
      <p class="ls-sum ${avail !== null && sum > avail ? 'warn' : ''}">${sum} Min. geplant${avail !== null ? ` von ${avail} Min. laut Stundenplan` : ''}${end ? ` · Ende ${end}` : ''}</p>
    </div>
    <ol class="ph-list">${l.phases.map(phaseCard).join('')}</ol>
    <div class="ph-add"><button type="button" class="btn primary sm" data-a="from-muster">${icon('layers', 14)} Aus Vorlage …</button><button type="button" class="btn ghost sm" data-a="from-hall">${icon('hall', 14)} Aus Hallenplänen …</button><span class="muted small-text">oder leer:</span>${ADD_ORDER.map(k => `<button type="button" class="chip fam-${KINDS[k].fam}" data-add="${k}">${esc(KINDS[k].label)}</button>`).join('')}</div>
    <datalist id="ls-sets">${sets.map(t => `<option value="${esc(t)}">`).join('')}</datalist>
  </section>`;
  images.hydrate(root);
  const tb = document.querySelector('.topbar'); root.style.setProperty('--ed-top', (tb && getComputedStyle(tb).position === 'sticky' ? tb.offsetHeight : 0) + 'px');
}
function onInput(e) {
  if (!editing && e.target.dataset?.a === 'archq') return filterArchive(e.target.value);
  if (!editing) return;
  const t = e.target, card = t.closest('[data-i]');
  if (t.dataset.l) {
    const k = t.dataset.l; editing[k] = k === 'follow' ? t.checked : t.value;
    if ((k === 'date' || k === 'gid') && e.type === 'change') { if (!editing.start) editing.start = startFromTimetable(editing.date, editing.gid); drawEditor(); }
    if (k === 'start' && e.type === 'change') drawEditor();
    return;
  }
  if (card && t.dataset.f) {
    const p = editing.phases[Number(card.dataset.i)], k = t.dataset.f;
    refreshPreview(Number(card.dataset.i));
    if (k === 'min') { p.min = Math.max(0, Math.min(240, Math.round(Number(t.value) || 0))); if (e.type === 'change') drawEditor(); return; }
    if (k === 'sol' || k === 'cur' || k === 'part') { p[k] = Number(t.value); if (k === 'part' && e.type === 'change') drawEditor(); return; }
    if (k === 'grid') { p.grid = t.checked; return; }
    if (k === 'build') { p.cur = t.checked ? 0 : -1; return; }
    if (k === 'must' && p.kind === 'werkstueck' && e.type === 'change') { p.must = t.value; return drawEditor(); }
    if ((k === 'set' || k === 'must') && p.kind === 'heft' && e.type === 'change') { p[k] = t.value; return drawEditor(); }
    if (k === 'kind') { p.kind = t.value; if (!p.min) p.min = KINDS[p.kind].min; p.timer = ''; drawEditor(); return; }
    p[k] = t.value;
  }
}
function save() {
  const l = editing; if (!l) return null;
  const clean = store.normLessons({ list: [l] }).list[0];
  store.update(s => { s.lessons ||= { list: [], blocks: {} }; const i = s.lessons.list.findIndex(x => x.id === l.id); if (i >= 0) s.lessons.list[i] = clean; else s.lessons.list.push(clean); });
  editing = null; return byId(clean.id);
}
async function onClick(e) {
  const b = e.target.closest('button'); if (!b) return;
  if (editing) {
    const card = b.closest('[data-i]'), i = card ? Number(card.dataset.i) : -1, ps = editing.phases;
    if (b.dataset.add) { const k = b.dataset.add; ps.push(newPhase(k)); drawEditor(); root.querySelector('.ph-list > li:last-child')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    if (b.dataset.p === 'up' && i > 0) { [ps[i - 1], ps[i]] = [ps[i], ps[i - 1]]; return drawEditor(); }
    if (b.dataset.p === 'down' && i < ps.length - 1) { [ps[i + 1], ps[i]] = [ps[i], ps[i + 1]]; return drawEditor(); }
    if (b.dataset.p === 'del') { ps.splice(i, 1); return drawEditor(); }
    if (b.dataset.p === 'fold') { const id = ps[i].id; folded.has(id) ? folded.delete(id) : folded.add(id); return drawEditor(); }
    if (b.dataset.p === 'link') { linkOpen.add(ps[i].id); drawEditor(); root.querySelector(`#ph-${i} [data-f=url]`)?.focus(); return; }
    if (b.dataset.jump) { const j = Number(b.dataset.jump); if (folded.delete(ps[j].id)) drawEditor(); jumpTo(j); return; }
    if (b.dataset.a === 'fold-all') { const all = ps.every(p => folded.has(p.id)); ps.forEach(p => all ? folded.delete(p.id) : folded.add(p.id)); return drawEditor(); }
    if (b.dataset.p === 'save-muster') return saveMusterDialog(ps[i]);
    if (b.dataset.p === 'img-del') { ps[i].imgs[Number(b.dataset.k)] = ''; return drawEditor(); }
    if (b.dataset.p === 'img') {
      const p = ps[i], k = Number(b.dataset.k), inp = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*' });
      inp.onchange = async () => { const f = inp.files?.[0]; if (!f) return; try { const { id } = await images.addKeep(f, 1280); p.imgs = [...(p.imgs || [])]; while (p.imgs.length < k) p.imgs.push(''); p.imgs[k] = id; if (editing) drawEditor(); } catch (err) { toast(err.message); } };
      inp.click(); return;
    }
    if (b.dataset.p === 'show') { const l = save(); if (l) present(l, i); return; }
    if (b.dataset.a === 'from-hall') return hallDialog(ps => { editing.phases.push(...ps); drawEditor(); root.querySelector('.ph-list > li:last-child')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
    if (b.dataset.a === 'from-muster') return musterDialog(p => { editing.phases.push(p); drawEditor(); root.querySelector('.ph-list > li:last-child')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
    if (b.dataset.a === 'like-prev') {
      const pv = prevOf(editing); if (!pv) return;
      if (editing.phases.some(p => p.must || p.extra || p.title) && !(await confirmDialog('Wie letzte Stunde', 'Die Phasen dieser Stunde durch die der letzten Stunde ersetzen?'))) return;
      editing.title ||= pv.title;
      editing.phases = pv.phases.map(p => ({ ...structuredClone(p), id: uid(), ...(p.kind === 'werkstueck' ? { cur: Math.min((p.cur ?? -1) + 1, String(p.must || '').split('\n').filter(x => x.trim()).length - 1) } : {}), ...(p.kind === 'wiederholung' ? {} : {}) }));
      toast(`Ablauf von ${dateLabel(pv.date)} übernommen – Texte jetzt anpassen.`); return drawEditor();
    }
    if (b.dataset.a === 'from-tt') { editing.start = startFromTimetable(editing.date, editing.gid); return drawEditor(); }
    if (b.dataset.a === 'cancel') { editing = null; return draw(); }
    if (b.dataset.a === 'save') { save(); toast('Stunde gespeichert.'); return draw(); }
    if (b.dataset.a === 'save-show') { const l = save(); if (l) present(l); return; }
    if (b.dataset.a === 'ed-dl') return downloadDialog(editing);
    if (b.dataset.a === 'ed-folder') return openFolder(editing);
    return;
  }
  if (tab === 'heute' && b.closest('.today-body') && b.dataset.a !== 'to-week') { const r = todayView.click(b); if (r === 'redraw') return draw(); if (r) return; }
  const row = b.closest('[data-id]'), l = row ? byId(row.dataset.id) : null;
  switch (b.dataset.a) {
    case 'new': editing = blank(); return drawEditor();
    case 'lgf': listGid = b.dataset.gid === '*' ? null : b.dataset.gid; return draw();
    case 'tab': tab = b.dataset.tab; try { localStorage.setItem(VIEW_KEY, tab); } catch {} history.replaceState(null, '', tab === 'heute' ? '#/heute' : '#/stunden'); return draw();
    case 'to-week': tab = 'week'; week = 0; try { localStorage.setItem(VIEW_KEY, tab); } catch {} history.replaceState(null, '', '#/stunden'); draw(); return scrollTo(0, 0);   // seit 2.74.0 von „Heute“ aus
    case 'wk': week = b.dataset.d === '0' ? 0 : week + Number(b.dataset.d); return draw();
    case 'plan': editing = blank({ date: b.dataset.date, gid: b.dataset.gid, start: b.dataset.start, subject: b.dataset.subject, title: b.dataset.title || '' }); drawEditor(); scrollTo(0, 0); return;
    case 'held': case 'unheld': stoff.heldClick(b); return;
    case 'tt': return timetable.editDialog();
    case 'edit': if (l) { editing = structuredClone(l); drawEditor(); scrollTo(0, 0); } return;
    case 'present': if (l) present(l); return;
    case 'flip': return flip(l);
    case 'folder': if (l) openFolder(l); return;
    case 'dl': if (l) downloadDialog(l); return;
    case 'template': if (l) { editing = { ...structuredClone(l), id: uid(), date: '', start: '', phases: l.phases.map(p => ({ ...p, id: uid() })) }; drawEditor(); scrollTo(0, 0); toast('Kopie aus dem Archiv – Datum und Lerngruppe wählen, dann speichern. Das Original bleibt.'); } return;
    case 'copy': if (l) { editing = { ...structuredClone(l), id: uid(), date: '', phases: l.phases.map(p => ({ ...p, id: uid() })) }; drawEditor(); scrollTo(0, 0); } return;
    case 'del': if (l && await confirmDialog('Stunde löschen', l.date && l.date < todayISO() ? `„${l.title || 'Stunde'}“ (${dateLabel(l.date)}) ist eine vergangene Stunde und bleibt sonst als Vorlage im Archiv. Wirklich löschen?` : `„${l.title || 'Stunde'}“ (${dateLabel(l.date)}) löschen?`)) store.update(s => { s.lessons.list = s.lessons.list.filter(x => x.id !== l.id); }); return;
    case 'blocks': return blocksDialog();
    case 'import': return importDialog();
  }
}

// ---------- Phasen-Vorlagen (seit 2.45.0) ----------
// Musterfolien der POTM (muster.js) und eigene Vorlagen (store.lessons.patterns); eine eigene Vorlage mit gleichem
// Namen ersetzt die Vorgabe. Einfügen legt eine Kopie an – die Vorlage selbst bleibt, wie sie ist.
function allMuster() {
  const own = (data().patterns || []).map(x => ({ ...x, own: true })), names = new Set(own.map(x => x.name.toLowerCase()));
  return [...own, ...MUSTER.filter(m => !names.has(m.name.toLowerCase()))];
}
// seit 2.58.0 (Sport): die Hallenpläne einer Stunde (Sammlung „nach Stunden“) als Phasen „Spiel / Station“ einfügen,
// in der Reihenfolge ihrer Phase; Regeln kommen live aus dem Hallenplan
function hallDialog(onPick) {
  const all = store.get().sport.halls || [], names = [...new Set(all.map(h => h.lesson).filter(Boolean))].sort((a, b) => b.localeCompare(a, 'de'));
  const plansOf = n => all.filter(h => h.lesson === n).sort((a, b) => (a.phase || 99) - (b.phase || 99));
  const toPhase = h => ({ ...newPhase('spiel'), title: h.title.slice(0, 60), hall: h.id });
  dialog({ title: 'Aus Hallenplänen', submit: null, cancel: 'Schließen', body: names.length || all.length ? `<p class="muted small-text">Eine ganze Stunde übernimmt alle ihre Hallenpläne als Phasen „Spiel / Station“ – Regeln und Plan kommen aus dem Bereich Hallenpläne.</p>
    ${names.length ? `<h4>Ganze Stunde</h4><ul class="hl-pick">${names.map(n => `<li><button type="button" class="btn ghost sm" data-hl="${esc(n)}">${icon('hall', 14)} ${esc(n)} <small class="muted">· ${plansOf(n).length} ${plansOf(n).length === 1 ? 'Plan' : 'Pläne'}</small></button></li>`).join('')}</ul>` : ''}
    <h4>Einzelner Hallenplan</h4><ul class="hl-pick">${hall.planList().map(x => `<li><button type="button" class="link" data-hp="${esc(x.id)}">${esc(x.title)}</button></li>`).join('')}</ul>` : '<p class="muted">Noch keine Hallenpläne – im Bereich Hallenpläne anlegen.</p>',
    onOpen: (el, close) => { el.onclick = e => {
      const a = e.target.closest('[data-hl]'), b = e.target.closest('[data-hp]');
      if (a) { close(); onPick(plansOf(a.dataset.hl).map(toPhase)); }
      else if (b) { const h = all.find(x => x.id === b.dataset.hp); if (h) { close(); onPick([toPhase(h)]); } }
    }; } });
}
function musterDialog(onPick) {
  const list = allMuster();
  const groupsOf = [...new Set([...list.filter(x => x.own && !GROUPS.includes(x.group)).map(x => x.group || 'Eigene'), ...GROUPS])];
  const item = m => { const K = KINDS[m.phase.kind]; return `<li class="mu-item fam-${K.fam}" data-mid="${esc(m.id)}" data-q="${esc((m.name + ' ' + K.label + ' ' + m.phase.must).toLowerCase())}"><button type="button" class="mu-pick" data-mid="${esc(m.id)}"><span class="mu-thumb">${phasePreview({ id: 'pv', date: '', start: '', title: '', phases: [m.phase] }, 0, 232)}</span><b>${esc(m.name)}</b><small>${esc(K.label)}${m.phase.min ? ' · ' + m.phase.min + ' Min.' : ''}${m.own ? ' · eigene' : ''}${(m.phase.imgs || []).some(Boolean) ? ' · mit Bild' : ''}</small><span class="mu-prev">${esc(String(m.phase.must || '').split('\n').filter(Boolean).slice(0, 3).join(' · '))}</span></button>${m.own ? `<button type="button" class="icon-btn xs" data-mdel="${esc(m.id)}" title="Eigene Vorlage löschen">${icon('trash', 13)}</button>` : ''}</li>`; };
  const d = dialog({ title: 'Phase aus Vorlage', wide: true, submit: null, cancel: 'Schließen', body: `<p class="muted small-text">Wie die Musterfolien der PowerPoint-Vorlage: einfügen, dann Text und Bilder anpassen. Eigene Vorlagen speicherst du mit dem Stern an einer Phase.</p>
    <input class="input" data-search placeholder="Suchen, z. B. Daumen, Ankommen, Abschluss …">
    <div class="mu-groups">${groupsOf.map(g => { const xs = list.filter(m => (m.group || (m.own ? 'Eigene' : '')) === g); return xs.length ? `<section class="mu-g"><h4>${esc(g)}</h4><ul>${xs.map(item).join('')}</ul></section>` : ''; }).join('')}</div>`,
    onOpen: (el, close) => {
      images.hydrate(el);
      el.querySelector('[data-search]').oninput = e => { const q = e.target.value.trim().toLowerCase(); el.querySelectorAll('.mu-item').forEach(li => { li.hidden = q && !li.dataset.q.includes(q); }); el.querySelectorAll('.mu-g').forEach(g => { g.hidden = ![...g.querySelectorAll('.mu-item')].some(li => !li.hidden); }); };
      el.onclick = async e => {
        const del = e.target.closest('[data-mdel]');
        if (del) { const m = list.find(x => x.id === del.dataset.mdel); if (m && await confirmDialog('Vorlage löschen', `Eigene Vorlage „${m.name}“ löschen? Stunden, in die sie eingefügt wurde, bleiben, wie sie sind.`)) { store.update(s => { s.lessons.patterns = (s.lessons.patterns || []).filter(x => x.id !== m.id); }); del.closest('li').remove(); } return; }
        const b = e.target.closest('.mu-pick'); if (!b) return;
        const m = list.find(x => x.id === b.dataset.mid); if (!m) return;
        const p = { ...newPhase(m.phase.kind), ...structuredClone(m.phase), id: uid() }; if (!p.min) p.min = KINDS[p.kind].min;
        close(); onPick(p); toast(`„${m.name}“ eingefügt – jetzt anpassen.`);
      };
    } });
  return d;
}
function saveMusterDialog(p) {
  const K = KINDS[p.kind], guess = (({ ankommen: 'Ankommen', angebot: 'Einstieg', checkin: 'Einstieg', wiederholung: 'Wiederholung', quiz: 'Wiederholung', werkstueck: 'Erarbeitung', text: 'Erarbeitung', bild: 'Erarbeitung', vortrag: 'Erarbeitung', vorarbeit: 'Arbeitsphase', arbeit: 'Arbeitsphase', kurztest: 'Arbeitsphase', aufraeumen: 'Aufräumen', pause: 'Aufräumen', abschluss: 'Abschluss', frage: p.title?.startsWith('Abschluss') ? 'Abschluss' : 'Wiederholung' }[p.kind]) || 'Eigene');
  dialog({ title: 'Als Vorlage speichern', submit: 'Speichern', body: `<p class="muted small-text">Die Phase mit Text, Minuten und Bildern wird zur Vorlage – wie eine eigene Musterfolie. Gleicher Name ersetzt die vorhandene Vorlage.</p>
    <label class="field">Name<input class="input" name="name" maxlength="60" value="${esc(p.title || K.label)}"></label>
    <label class="field">Gruppe<select class="select" name="group">${[...GROUPS, 'Eigene'].map(g => `<option ${g === guess ? 'selected' : ''}>${g}</option>`).join('')}</select></label>`,
    onSubmit: fd => {
      const name = String(fd.get('name') || '').trim().slice(0, 60); if (!name) throw new Error('Bitte einen Namen eingeben.');
      const phase = { ...structuredClone(p), id: uid() };
      store.update(s => { s.lessons ||= { list: [], blocks: {} }; s.lessons.patterns ||= []; const old = s.lessons.patterns.find(x => x.name.toLowerCase() === name.toLowerCase()); if (old) { old.phase = phase; old.group = String(fd.get('group')); } else s.lessons.patterns.push({ id: uid(), name, group: String(fd.get('group')), phase }); });
      toast(`Vorlage „${name}“ gespeichert – im Editor unter „Aus Vorlage …“.`);
    } });
}

// ---------- Bausteine ----------
function blocksDialog() {
  const b = data().blocks || {};
  dialog({ title: 'Bausteine', wide: true, body: `<p class="muted small-text">Einmal pflegen, überall nutzen: Phasen ohne eigenen Text zeigen diese Bausteine. Eine Zeile je Schritt. Leer lassen = Vorgabe aus den KWS-Vorlagen.</p>
    <div class="two">${Object.entries(BLOCKS).map(([k, v]) => `<label class="field">${esc(v.label)}<textarea class="input" rows="6" name="${k}" placeholder="${esc(v.def || 'z. B. leise an den Platz, Material bereitlegen …')}">${esc(b[k] || '')}</textarea></label>`).join('')}</div>`,
    onSubmit: fd => { store.update(s => { s.lessons ||= { list: [], blocks: {} }; s.lessons.blocks = Object.fromEntries(Object.keys(BLOCKS).map(k => [k, String(fd.get(k) || '').trim()])); }); toast('Bausteine gespeichert.'); } });
}

// ---------- Import ----------
// { "lessons": [ { "date": "2026-12-17", "group": "6ab", "title": "…", "start": "07:45", "follow": true,
//   "phases": [ { "kind": "arbeit", "title": "…", "min": 40, "must": "…\n…", "extra": "…", "material": "…", "help": "…" } ] } ] }
export function parseLessons(text) {
  const { lessons } = readLessons(text, { groups: groups.list() });
  return lessons.map(({ _gid, ...l }) => ({ ...l, id: uid(), gid: _gid, phases: l.phases.map(p => ({ ...p, id: uid() })) }));
}
// Import-Link (seit 2.44.0): #/stunden?import=<JSON mit „lessons“, deflate-raw gepackt, base64url> – erzeugt mit
// tools/stunden-link.py (z. B. von Claude zu einer Stundenplanung). Öffnet den Import mit Vorschau; nichts wird ohne Klick übernommen.
export async function openLink(p) {
  const a = p.get('import'); if (!a) return;
  links.clear();
  try {
    const b64 = a.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((a.length + 3) % 4);
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const text = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    editing = null; draw();
    importDialog(JSON.stringify(JSON.parse(text), null, 1));
  } catch { toast('Der Import-Link ist unvollständig oder beschädigt.', { kind: 'warn' }); }
}
// Für den Probelauf (tools/probe-run.mjs): Import-Dialog mit Text öffnen
export function openImport(text = '', onDone) { editing = null; draw(); return importDialog(text, onDone); }
function importDialog(text = '', onDone) {
  return dialog({ title: 'Stunden importieren', wide: true, submit: 'Importieren', body: `<p class="muted small-text">JSON mit „lessons“ einfügen oder eine Datei wählen (Format in docs/IMPORT.md, Bilder als data:-URL). Gleiche Lerngruppe und gleiches Datum: die vorhandene Stunde wird ersetzt.</p>
    <p><label class="btn ghost sm">${icon('upload', 14)} Datei wählen …<input type="file" accept=".json,application/json,text/plain" data-file hidden></label></p>
    <textarea class="input mono" name="t" rows="12" placeholder='{ "lessons": [ { "date": "2026-12-17", "group": "6ab", "title": "Bug fertig formen", "start": "07:45", "phases": [ { "kind": "arbeit", "min": 40, "must": "…" } ] } ] }'>${esc(text)}</textarea><p class="muted small-text" data-prev></p>`,
    onOpen: el => { const ta = el.querySelector('[name=t]'), pv = el.querySelector('[data-prev]');
      el.querySelector('[data-file]').onchange = async e => { const f = e.target.files?.[0]; if (!f) return; ta.value = await f.text(); ta.dispatchEvent(new Event('input')); }; const upd = () => { if (!ta.value.trim()) { pv.textContent = ''; return; } try { const ls = parseLessons(ta.value); const q = store.get().quiz, w = checkLessons(ta.value, { groups: groups.list(), sets: q.sets.map(t => t.title), boards: (q.boards || []).map(b => b.title), knownImg: images.knownImg }).warnings;   // seit 2.61.0 mit Hinweisen (js/lessonformat.js)
        pv.innerHTML = esc(ls.map(l => l._folderOnly ? `${dateLabel(l.date)} · ${l._group || ''} · Ordnerlink nachtragen` : `${dateLabel(l.date)} · ${l.title || 'Stunde'} · ${l.phases.length} Phasen`).join(' | ')) + (w.length ? `<span class="imp-warn">${w.slice(0, 8).map(m => '<br>⚠ ' + esc(m.replace(/^Stunde 1( \(„[^“]*“\))?, /, ''))).join('')}${w.length > 8 ? `<br>… und ${w.length - 8} weitere Hinweise` : ''}</span>` : ''); } catch (e) { pv.textContent = '⚠ ' + e.message; } }; ta.addEventListener('input', upd); upd(); },
    onSubmit: async fd => { const r = await applyLessons(String(fd.get('t') || '')); toast(r.msg || 'Keine Stunde gefunden.'); onDone?.(r.lessons); } });
}
// Stunden übernehmen ohne Dialog (seit 2.71.0, Eingang „Übernehmen“ mit einem Klick; auch vom Import-Dialog genutzt).
// Gleiche Lerngruppe und gleiches Datum ersetzt die vorhandene Stunde, ihr Ordnerlink bleibt, wenn die neue keinen hat.
export async function applyLessons(text) {
  const all = parseLessons(text);
  // seit 2.68.0: Einträge ohne Phasen tragen nur den Ordnerlink in die vorhandene Stunde ein (gleiche Lerngruppe, gleiches Datum)
  const links = all.filter(l => l._folderOnly), raw = all.filter(l => !l._folderOnly);
  for (const l of raw) for (const p of l.phases) p.imgs = await Promise.all(p.imgs.map(v => (images.DATA_RE.test(v) ? images.fromDataUrl(v).catch(() => '') : v)));
  const ls = raw.map(l => store.normLessons({ list: [l] }).list[0]);
  let replaced = 0, linked = 0;
  store.update(s => { s.lessons ||= { list: [], blocks: {} };
    // beim Ersetzen bleibt ein schon gesetzter Ordnerlink erhalten, wenn die neue Fassung keinen mitbringt (seit 2.68.0)
    for (const l of ls) { const i = l.date && l.gid ? s.lessons.list.findIndex(x => x.date === l.date && x.gid === l.gid) : -1; if (i >= 0) { l.id = s.lessons.list[i].id; if (!l.folder && s.lessons.list[i].folder) l.folder = s.lessons.list[i].folder; s.lessons.list[i] = l; replaced++; } else s.lessons.list.push(l); }
    for (const l of links) { const x = l.gid ? s.lessons.list.find(y => y.date === l.date && y.gid === l.gid) : null; if (x) { x.folder = l.folder; linked++; } } });
  const parts = [];
  if (ls.length) parts.push(`${ls.length} Stunde${ls.length === 1 ? '' : 'n'} importiert${replaced ? ` (${replaced} ersetzt)` : ''}`);
  if (links.length) parts.push(`Ordnerlink bei ${linked} von ${links.length} Stunde${links.length === 1 ? '' : 'n'} eingetragen${linked < links.length ? ` (${links.length - linked} ohne passende Stunde)` : ''}`);
  return { msg: parts.length ? parts.join(', ') + '.' : '', lessons: ls };
}
