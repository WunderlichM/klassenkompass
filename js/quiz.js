// Bereich Quiz: Kartenquiz mit gedruckten Antwortkarten (Fragen, Klassen, Kartendruck, Beamer-Ansicht, Scannen, Ergebnisse)
import * as store from './store.js';
import * as account from './account.js';
import { uid } from './engine.js';
import { esc, icon, dialog, confirmDialog, toast, todayISO, displayDate, downloadFile, toggleFullscreen, hooks, helpCard, onViewportChange, fitZoom, enterPresenting } from './ui.js';
import { ANIMALS, animalSvg } from './animals.js';
import { cardSvg, CARD_COUNT, LETTERS } from './cards.js';
import { openScanner } from './scan.js';
import * as images from './images.js';
import * as sound from './sound.js';
import * as groups from './groups.js';
import { modeSeg } from './jeopardy.js';
import * as links from './links.js';

// Jedes Gerät bekommt eine zufällige Kennung, damit klar ist, wo ein Quiz läuft
const DEVICE = (() => { const k = 'klassenkompass.device'; try { let d = localStorage.getItem(k); if (!d) { d = uid(); localStorage.setItem(k, d); } return d; } catch { return uid(); } })();
const TYPES = { abcd: { name: 'A – D (4 Antworten)', n: 4 }, abc: { name: 'A – C (3 Antworten)', n: 3 }, ab: { name: 'A – B (2 Antworten)', n: 2 }, tf: { name: 'Richtig / Falsch', n: 2 } };

const Q = () => store.get().quiz;
// Seit 1.17.0 nur Tiernamen: Jede Quiz-Klasse hat Name und Kinderzahl; Karte 1 ist immer der Adler, Karte 2 der Biber …
// Wer welches Tier ist, steht nur auf dem Zuordnungsblatt der Lehrkraft (Papier), nie in der App.
const cls = () => Q().classes.find(c => c.id === Q().activeClassId) || null;
const sym = (card, size = '1.35em') => animalSvg(card, { size, title: false });
// Fragensätze gehören zu einer Klasse (classId), bewusst zu allen Klassen (ALL) oder noch zu keiner ('').
// Angezeigt werden nur die Sätze, die zur gewählten Klasse passen – so startet kein Quiz in der falschen Klasse.
const ALL = '*';
const fits = (t, classId) => !t.classId || t.classId === ALL || t.classId === classId;
const setsFor = () => { const c = cls(); return c ? Q().sets.filter(t => fits(t, c.id)) : Q().sets; };
const qset = () => { const v = setsFor(); return v.find(t => t.id === Q().activeSetId) || v[0] || null; };
const setTag = t => (t.classId === ALL ? ' · alle Klassen' : t.classId ? '' : ' · ohne Klasse');
const running = () => Q().sessions.find(s => !s.done && !s.paused && s.device === DEVICE) || null;
// ---------- Abschnitte (seit 2.51.0): Fragen mit „part“ 1–9 lassen sich abschnittsweise spielen ----------
// Ein Abschnitt startet nur seine Fragen. Danach wird das Quiz pausiert (paused), der nächste Abschnitt hängt seine Fragen an
// denselben Durchgang an – die Punkte laufen weiter, Podium und Ergebnis erst nach dem letzten Abschnitt.
const partsOf = t => [...new Set((t?.questions || []).map(x => x.part).filter(Boolean))].sort((a, b) => a - b);
const partCount = (t, n) => (t?.questions || []).filter(x => x.options.length >= 2 && (!n || x.part === n)).length;
const pausedFor = setId => Q().sessions.find(x => x.paused && !x.done && x.setId === setId && x.date === todayISO()) || null;
const from = s => s.from || 0;                                       // erste Frage des laufenden Abschnitts
const partQs = s => s.questions.slice(from(s));
const nextPart = s => { const t = Q().sets.find(x => x.id === s.setId); return partsOf(t).find(n => n > (s.part || 0)) || 0; };
const bkey = s => s.id + ':' + (s.part || 0);                          // Startbildschirm je Abschnitt
const partNote = s => (s.part ? `Abschnitt ${s.part}` : '');
// Gewählter Abschnitt im Bereich Quiz: eigene Auswahl, sonst der nächste nach einer Pause, sonst Abschnitt 1
function partOf(t) {
  const ps = partsOf(t); if (!ps.length) return 0;
  if (partSel.set === t.id && (partSel.part === 0 || ps.includes(partSel.part))) return partSel.part;
  const pz = pausedFor(t.id), nx = pz && nextPart(pz);
  return nx || ps[0];
}
const present = s => s.students.filter(x => !s.absent?.includes(x.id));
const autoDone = new Set();
// „Fehlt heute“ vor dem Start – seit 2.61.0 gespeichert und auf allen Geräten gleich, gilt bis Tagesende (store.absentSet)
const absentFor = id => store.absentSet(id);
const optLabel = (q, i) => q.options[i] ? `${LETTERS[i]} · ${q.options[i]}` : LETTERS[i];

// ---------- Differenzierung (seit 2.5.0): alles abschaltbar, Standard wie bisher ----------
// second = Zweite Chance (erst Verteilung zeigen, beraten, neu scannen), levels = G- und M-Fassung einer Frage,
// goal = Klassenziel in Prozent (0 = aus), podium = Podium und Zwischenstand mit den Besten, speak = Vorlesen.
// Je Frage (immer möglich): bonus = Sternchenfrage (zählt nur, wenn sie richtig ist), tag = Thema, hint = Tipp, g = G-Fassung.
const DIFF0 = { second: false, levels: false, goal: 0, podium: true, speak: false, shuffle: false };
const diff = () => ({ ...DIFF0, ...(Q().diff || {}) });
const sdiff = s => ({ ...DIFF0, ...(s?.diff || {}) });           // Einstellungen, mit denen dieses Quiz gestartet wurde
const diffFor = t => (t?.diff ? { ...DIFF0, ...t.diff } : diff());   // seit 2.51.0: eigene Einstellung des Fragensatzes vor der allgemeinen
const onG = (s, id) => !!s.g?.includes(id);                        // Kind arbeitet auf G-Niveau (s.g = Kennungen)
const split = (s, q) => !!(q.g && s.g?.length);                    // Frage steht in zwei Fassungen am Beamer
const optsFor = (s, q, id) => (split(s, q) && onG(s, id) ? q.g.options : q.options);
const keyFor = (s, q, id) => (split(s, q) && onG(s, id) ? q.g.correct : q.correct);   // richtige Antwort für dieses Kind
const gradedOf = s => s.questions.filter(q => q.correct !== null && Object.keys(q.answers).length);
// Richtige und gewertete Fragen eines Kindes; Sternchenfragen zählen nur mit, wenn sie richtig sind
function tally(s, id, qs = gradedOf(s)) {
  let right = 0, asked = 0;
  for (const q of qs) { const ok = q.answers[id] !== undefined && q.answers[id] === keyFor(s, q, id); if (ok) right++; if (ok || !q.bonus) asked++; }
  return { right, asked };
}
// Auflösen: Nach einer zweiten Chance behalten Kinder, deren Karte beim zweiten Scannen fehlte, ihre erste Antwort
function setReveal(x, on) {
  const q = x.questions[x.index];
  if (on && q.round === 2 && q.first) for (const [id, v] of Object.entries(q.first)) if (q.answers[id] === undefined) q.answers[id] = v;
  x.reveal = on;
}
const countsOf = (answers, n, keep = () => true) => Array.from({ length: n }, (_, i) => Object.entries(answers).filter(([id, v]) => v === i && keep(id)).length);
let hintFor = '';
function speak(text) {
  if (!('speechSynthesis' in window)) return toast('Dieser Browser kann nicht vorlesen.', { kind: 'warn' });
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text); u.lang = 'de-DE'; u.rate = 0.9;
  speechSynthesis.speak(u);
}

let root = null, showNames = false, scanner = null, homeTimer = null, podiumId = null, rankId = null, partDoneId = null, partSel = { set: '', part: -1 };
// Nur für die Optik: welche Antworten schon gezeigt wurden (Kachel „springt“ nur beim ersten Mal), welche Auflösung schon animiert wurde, welches Podium schon Konfetti hatte
const seenAns = new Set(); let seenQ = '', revealAnim = '', confettiFor = '';
// Bühne: Animationen laufen ab einem festen Startzeitpunkt. Weil bei jeder Änderung neu gezeichnet wird, setzt die
// Zeichnung sie mit negativer Verzögerung (CSS-Variable) an der richtigen Stelle fort, statt sie neu zu starten.
const animAt = new Map(), begun = new Set();
// Zurück zum Startbildschirm (seit 2.60.3): z. B. um nachträglich ein Kind als fehlend zu markieren. Punkte, Antworten und
// die aktuelle Frage bleiben; „Los geht's“ macht an derselben Stelle weiter.
const back = new Set();
const go1 = s => { begun.add(bkey(s)); back.delete(bkey(s)); };
const toLobby = s => { begun.delete(bkey(s)); back.add(bkey(s)); };
const readyText = s => (back.has(bkey(s)) ? `Weiter mit Frage ${s.index - from(s) + 1}` : 'Karten bereithalten!');
const animT = key => { const now = performance.now(), first = !animAt.has(key); if (first) animAt.set(key, now); return { first, t: `-${Math.round(now - animAt.get(key))}ms` }; };
let boardFor = '', allInFor = '';
// Formen der Antworten (zusätzlich zur Farbe): A Dreieck, B Raute, C Kreis, D Quadrat
const SHAPES = ['<path d="M50 10 92 86H8Z"/>', '<path d="M50 6 94 50 50 94 6 50Z"/>', '<circle cx="50" cy="50" r="43"/>', '<rect x="10" y="10" width="80" height="80" rx="9"/>'];
const shape = i => `<span class="qs-shape"><svg viewBox="0 0 100 100" aria-hidden="true">${SHAPES[i]}</svg><b>${LETTERS[i]}</b></span>`;
const live = { remote: null, scanTimer: null, keep: null, lastControl: '', lastCmd: null, applied: new Map(), phoneAt: 0, lastScanAt: 0, error: '' };

export function mount(el) {
  root = el;
  const off = store.subscribe(() => draw());
  const onImages = () => draw();
  addEventListener('kk-images', onImages);
  root.onclick = onClick;
  root.onchange = onChange;
  closeStale();
  draw();
  const offView = onViewportChange(fitPresent);
  homeTimer = setInterval(pollHome, 4000); pollHome();
  document.addEventListener('visibilitychange', onVisible);
  document.addEventListener('keydown', onKey);
  return () => { document.removeEventListener('keydown', onKey); off(); offView(); removeEventListener('kk-images', onImages); document.removeEventListener('visibilitychange', onVisible); clearInterval(homeTimer); stopScanPoll(); scanner?.close(); podiumId = null; keepAwake(false); sound.quizMusic(false); root.onclick = root.onchange = null; root = null; };
}

// Tastatur (seit 2.47.1, wie ein Präsentations-Klicker): → / Bild ab / Leertaste nächste Frage (im Startbildschirm: Los geht's),
// ← / Bild auf vorige Frage, Enter bzw. L Lösung zeigen. Nicht in Eingabefeldern und Dialogen.
function onKey(e) {
  if (!root || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return;
  if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
  const s = running(); if (!s) return;
  const next = ['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(e.key), prev = ['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key);
  const sol = e.key === 'Enter' || e.key === 'l' || e.key === 'L';
  if (!next && !prev && !sol) return;
  e.preventDefault();
  if (!begun.has(bkey(s))) { if (next || sol) { go1(s); sound.quizFx('go'); draw(); } return; }
  if (sol) { boardFor = ''; return updateRun(x => setReveal(x, !x.reveal)); }
  if (next && s.index >= s.questions.length - 1) return toast(s.part && nextPart(s) ? `Das war die letzte Frage von Abschnitt ${s.part}. „Abschnitt ${s.part} fertig“ pausiert das Quiz.` : 'Das war die letzte Frage. „Beenden“ oben rechts zeigt die Auswertung.');
  go(next ? 1 : -1);
}

// Direktlink (seit 2.35.0): #/quiz?satz=Titel – wählt den Fragensatz und seine Quiz-Klasse (samt verknüpfter Lerngruppe).
// Gestartet wird nicht von selbst: Vorher lassen sich Fehlende markieren.
export function openLink(p) {
  const title = p.get('satz'); if (!title) return links.clear();
  links.resolve(() => links.byName(Q().sets, title, 'title'), t => {
    store.update(s => {
      if (t.classId && t.classId !== ALL && s.quiz.classes.some(c => c.id === t.classId)) {
        s.quiz.activeClassId = t.classId;
        const g = groups.groupOfQuiz(s.quiz.classes.find(c => c.id === t.classId), s); if (g) s.active = g.id;
      }
      s.quiz.activeSetId = t.id;
    });
    // seit 2.44.2: Link aus einer Stunde bzw. Folie startet das Quiz gleich (start=0 wählt nur aus). Läuft derselbe
    // Fragensatz schon, geht es dort weiter.
    if (/^(0|nein)$/i.test(p.get('start') || '')) return toast(`Fragensatz „${t.title}“ gewählt.`);
    const part = Math.max(0, Math.min(9, Math.round(Number(p.get('abschnitt') || p.get('part') || 0)) || 0));   // seit 2.51.0
    const r = running();
    if (!(r && r.setId === t.id && (r.part || 0) === part)) start(false, part);
    if (running()) { enterPresenting(); draw(); }
  }, `Kein Fragensatz „${title}“ gefunden. Den Titel im Quiz prüfen.`);
}

function draw() {
  if (!root) return;
  const s = running();
  if (s) { drawRun(s); startScanPoll(); syncControl(s); checkAuto(s); }
  else { sound.quizMusic(false); stopScanPoll(); const p = podiumId && Q().sessions.find(x => x.id === podiumId), pd = !p && partDoneId && Q().sessions.find(x => x.id === partDoneId && x.paused && !x.done), r = !p && !pd && rankId && Q().classes.find(x => x.id === rankId);
    if (p) drawPodium(p); else if (pd) drawPartDone(pd); else if (r) drawRanking(r); else { podiumId = rankId = partDoneId = null; drawHome(); } }
  images.hydrate(root);
  keepAwake(!!(s || podiumId || partDoneId));
  fitPresent();
}

// Große Ansicht (seit 2.18.0): die Fragekarte bzw. das Podium so groß wie möglich, aber ganz auf dem Bildschirm –
// auch nach dem Drehen des Geräts. Die Kinderliste darunter darf weiterhin gescrollt werden.
const stickyZoom = { key: '', z: 1 };
function fitPresent() {
  const el = root?.querySelector('.quiz-run .qs, .quiz-podium .qs'); if (!el) return;
  if (!document.body.classList.contains('presenting')) { el.style.zoom = ''; return; }
  // seit 2.44.2: Die Leiste mit den Tieren steht in der großen Ansicht fest am unteren Rand – die Fragekarte endet darüber
  const kids = root.querySelector('.quiz-run .kids-card'), vh = () => window.visualViewport?.height || innerHeight;
  const ok = kids ? () => el.getBoundingClientRect().bottom <= vh() - kids.offsetHeight - 6 : null;
  // seit 2.47.1 ruhig: Die Karte reicht immer bis zur Tierleiste, und die Vergrößerung wird im Lauf eines Quiz nur
  // kleiner, nie wieder größer – so springen Karte und Antworten zwischen den Fragen nicht hin und her.
  el.style.minHeight = '';
  const run = root.querySelector('.quiz-run') ? running() : null, key = run ? `${run.id}:${innerWidth}x${Math.round(vh())}` : '';
  let z = fitZoom(el, { own: true, max: 2.2, ok }) || 0.25;
  if (key && stickyZoom.key === key) z = Math.min(z, stickyZoom.z);
  if (key) Object.assign(stickyZoom, { key, z });
  el.style.zoom = String(z);
  if (kids) { const top = el.getBoundingClientRect().top, room = vh() - kids.offsetHeight - 6 - top; if (room > 0) el.style.minHeight = room / z + 'px'; }
  // Bilder, die erst noch laden, ändern die Höhe: danach noch einmal einpassen
  el.querySelectorAll('img').forEach(img => { if (!img.complete) img.addEventListener('load', () => fitPresent(), { once: true }); });
}

// ---------- Bildschirm anlassen, solange ein Quiz läuft oder das Podium steht (Screen Wake Lock) ----------
// Der Browser gibt die Sperre frei, sobald die Seite verdeckt ist; beim Zurückkehren wird sie neu angefordert.
let wakeLock = null, wakePending = false;
function keepAwake(want) {
  if (!('wakeLock' in navigator)) return;
  const held = wakeLock && !wakeLock.released;
  if (want && !held && !wakePending && document.visibilityState === 'visible') {
    wakePending = true;
    navigator.wakeLock.request('screen').then(l => { wakeLock = l; if (!root || !(running() || podiumId)) keepAwake(false); }).catch(() => {}).finally(() => { wakePending = false; });
  } else if (!want && held) { wakeLock.release().catch(() => {}); wakeLock = null; }
}
// Läuft gerade ein Quiz oder steht das Podium? (für die automatische App-Sperre)
export const busy = () => !!(root && (running() || podiumId));
function onVisible() { if (document.visibilityState === 'visible' && root) keepAwake(!!(running() || podiumId)); }

// Automatisch auflösen, sobald alle anwesenden Kinder geantwortet haben (je Frage nur einmal)
function checkAuto(s) {
  if (Q().autoReveal === false || s.reveal) return;
  const q = s.questions[s.index], pres = present(s);
  if (!pres.length || autoDone.has(q.id) || pres.some(x => q.answers[x.id] === undefined)) return;
  // Zweite Chance: Nach der ersten Runde entscheidet die Lehrkraft (beraten lassen oder gleich auflösen)
  if (sdiff(s).second && q.correct !== null && q.round !== 2) return;
  autoDone.add(q.id);
  setTimeout(() => updateRun(x => { if (x.questions[x.index].id === q.id) setReveal(x, true); }), 800);
}

// ======================================================================
// Podium nach dem Quiz: die besten drei Plätze (Gleichstand teilt sich einen Platz)
// ======================================================================
function ranking(s) {
  const graded = gradedOf(s);
  if (!graded.length) return { graded: 0, places: [] };
  const scores = s.students.map(x => ({ name: x.name, card: x.card, score: tally(s, x.id, graded).right })).filter(x => x.score > 0);
  const levels = [...new Set(scores.map(x => x.score))].sort((a, b) => b - a).slice(0, 3);
  return { graded: graded.length, places: levels.map((score, i) => ({ place: i + 1, score, names: scores.filter(x => x.score === score).sort((a, b) => a.name.localeCompare(b.name, 'de')) })) };
}
function drawPodium(s) {
  // Mit Podium: die besten drei. Ohne Podium (Differenzierung): nur das gemeinsame Ergebnis der Klasse, keine Namen.
  const d = sdiff(s), { graded, places } = ranking(s), a = animT('podium|' + s.id), pct = stats(s).pct, show = d.podium && places.length > 0;
  const hit = d.goal > 0 && pct !== null && pct >= d.goal;
  if (a.first && (show || pct !== null)) sound.quizFx(show ? 'podium' : hit || !d.goal ? 'reveal' : 'show');
  const step = n => { const p = places[n - 1]; if (!p) return `<div class="pod-col empty"></div>`;
    return `<div class="pod-col p${n}"><div class="pod-names ${p.names.length > 4 ? 'many' : ''}">${p.names.map(x => `<span>${sym(x.card, '1.2em')} ${esc(x.name)}</span>`).join('')}</div>
      <div class="pod-step"><span class="pod-place">${n}</span><span class="pod-score">${p.score} / ${graded} richtig</span></div></div>`; };
  const goal = d.goal > 0 && pct !== null ? `<p class="pod-goal ${hit ? 'hit' : ''}">${icon('target', 22)} Klassenziel ${d.goal} % · erreicht: <b>${pct} %</b> – ${hit ? 'geschafft!' : 'beim nächsten Mal schaffen wir das.'}</p>` : '';
  const classBox = pct !== null ? `<div class="pod-class"><b>${pct} %</b><span>aller Antworten waren richtig</span></div>${goal}` : '<p class="qs-empty">Dieses Quiz hatte keine Fragen mit richtiger Antwort.</p>';
  root.innerHTML = `
  <section class="page quiz quiz-podium">
    <div class="run-head">
      <div><p class="eyebrow">Kartenquiz · ${esc(s.className)} · ${esc(s.title)}</p><h1>${show ? 'Unsere Besten' : 'Unser Ergebnis'}<span class="dot">.</span></h1></div>
      <div class="tools">
        <button class="icon-btn" data-act="sound" title="Töne im Quiz" aria-label="Töne im Quiz">${icon(sound.quizSound().on ? 'volume' : 'mute')}</button>
        <button class="icon-btn" data-act="present" title="Vollbild" aria-label="Vollbild">${icon(document.body.classList.contains('presenting') ? 'shrink' : 'expand')}</button>
        <button class="btn ghost sm no-present" data-act="result" data-id="${esc(s.id)}">${icon('chart', 16)} Alle Ergebnisse</button>
        <button class="btn primary sm" data-act="podium-close">${icon('check', 16)} Fertig</button>
      </div>
    </div>
    <div class="qs pod-card ${show ? '' : 'no-podium'}" style="--tp:${a.t}">${show || hit ? confetti(s.id, show ? 3.5 : 0.3) : ''}${show ? `${goal}<div class="podium">${step(2)}${step(1)}${step(3)}</div>` : d.podium ? '<p class="qs-empty">Für ein Podium braucht es Fragen mit richtiger Antwort und mindestens eine richtige Antwort.</p>' : classBox}</div>
  </section>`;
}

// Konfetti nur beim ersten Anzeigen eines Podiums (bei „weniger Bewegung“ per CSS ausgeblendet)
// Zwischenstation nach einem Abschnitt (seit 2.51.0): nur das gemeinsame Ergebnis dieses Abschnitts, keine Namen –
// die Platzierung kommt erst nach dem letzten Abschnitt
function partHtml(s) {
  const st = stats({ ...s, questions: partQs(s) }), all = stats(s), nx = nextPart(s);
  return `<p class="ql-kicker">${esc(s.title)}</p><h2 class="ql-title">Abschnitt ${s.part} geschafft!</h2>
    ${st.pct !== null ? `<div class="pod-class"><b>${st.pct} %</b><span>der Antworten in diesem Abschnitt waren richtig</span></div>` : ''}
    <p class="ql-sub">${nx ? `Weiter geht's in Abschnitt ${nx}. Eure Punkte bleiben stehen${all.pct !== null && s.from ? ` (bisher ${all.pct} % richtig)` : ''} – wer vorne liegt, zeigt das Podium am Ende.` : 'Das war der letzte Abschnitt.'}</p>`;
}
function drawPartDone(s) {
  const a = animT('part|' + s.id + '|' + s.part); if (a.first) sound.quizFx('reveal');
  root.innerHTML = `
  <section class="page quiz quiz-podium">
    <div class="run-head">
      <div><p class="eyebrow">Kartenquiz · ${esc(s.className)} · ${esc(s.title)}</p><h1>Zwischenstopp<span class="dot">.</span></h1></div>
      <div class="tools">
        <button class="icon-btn" data-act="present" title="Vollbild" aria-label="Vollbild">${icon(document.body.classList.contains('presenting') ? 'shrink' : 'expand')}</button>
        <button class="btn ghost sm no-present" data-act="part-finish" data-id="${esc(s.id)}" title="Keine weiteren Abschnitte: jetzt auswerten und das Podium zeigen">${icon('trophy', 16)} Jetzt auswerten</button>
        ${nextPart(s) ? `<button class="btn ghost sm no-present" data-act="part-resume" data-id="${esc(s.id)}">${icon('play', 16)} Abschnitt ${nextPart(s)} starten</button>` : ''}
        <button class="btn primary sm" data-act="part-close">${icon('check', 16)} Fertig</button>
      </div>
    </div>
    <div class="qs pod-card no-podium part-done" style="--tp:${a.t}">${partHtml(s)}</div>
  </section>`;
}

function confetti(id, delay = 3.5) {
  if (confettiFor === id) return '';
  confettiFor = id;
  const cols = ['#e0533d', '#2f6fd0', '#e3a312', '#7a4fc4', '#3f9a5c', '#f2c14e'];
  return `<div class="confetti" aria-hidden="true">${Array.from({ length: 70 }, (_, i) => `<i style="left:${(Math.random() * 100).toFixed(1)}%;background:${cols[i % cols.length]};animation-delay:${(delay + Math.random() * 1.4).toFixed(2)}s;animation-duration:${(2.6 + Math.random() * 1.8).toFixed(2)}s;--dx:${(Math.random() * 160 - 80).toFixed(0)}px;--r:${(Math.random() * 720 - 360).toFixed(0)}deg;width:${6 + Math.round(Math.random() * 6)}px"></i>`).join('')}</div>`;
}

// ======================================================================
// Startseite
// ======================================================================
function drawHome() {
  const q = Q(), c = cls(), t = qset(), sets = setsFor();
  // Ergebnisse nur der gewählten Klasse; Ergebnisse gelöschter Klassen bleiben überall sichtbar (sonst wären sie unerreichbar)
  const known = id => q.classes.some(k => k.id === id);
  const done = q.sessions.filter(x => x.done && (x.classId === c?.id || !known(x.classId))).slice().reverse();
  const other = q.sessions.filter(x => !x.done && !x.paused && x.device !== DEVICE && x.id !== live.remote?.sessionId);
  const held = q.sessions.filter(x => x.paused && !x.done && (x.classId === c?.id || !known(x.classId)));
  const parts = partsOf(t), part = partOf(t), pz = t && pausedFor(t.id);
  root.innerHTML = `
  <section class="page quiz">
    <div class="page-head">
      <div>
        <p class="eyebrow">Quiz · Abfrage</p>
        <h1>Kartenquiz<span class="dot">.</span></h1>
        <p class="sub">Jede Karte eine Stimme – ohne Handys für die Kinder.</p>
        ${modeSeg('quiz')}
      </div>
      <div class="picker">
        <label class="eyebrow" for="quiz-class" title="Quiz-Klassen kennen keine Namen – nur Kinderzahl und Tierkarten">Quiz-Klasse</label>
        <div class="picker-row">
          <select id="quiz-class" class="select">${q.classes.map(x => `<option value="${esc(x.id)}" ${x.id === q.activeClassId ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}${q.classes.length ? '' : '<option>Noch keine Klasse</option>'}</select>
          <button class="icon-btn" data-act="classes" title="Klassen verwalten" aria-label="Klassen verwalten">${icon('sliders')}</button>
        </div>
      </div>
    </div>
    ${live.remote ? `<div class="card live-banner"><div><b>${icon('camera', 18)} Live-Quiz auf einem anderen Gerät</b><span class="muted">${esc(live.remote.className)} · Frage ${live.remote.index + 1}/${live.remote.total}</span></div><button class="btn primary big" data-act="scan-remote">${icon('camera')} Karten scannen</button></div>` : ''}
    <div class="work-grid">
      <div>
        <div class="card">
          <div class="card-head">
            <div><p class="eyebrow">Fragensatz</p>
              <div class="picker-row"><select id="quiz-set" class="select">${sets.map(x => `<option value="${esc(x.id)}" ${x.id === t?.id ? 'selected' : ''}>${esc(x.title)} (${x.questions.length})${setTag(x)}</option>`).join('')}${sets.length ? '' : `<option>${c ? 'Noch kein Fragensatz für diese Klasse' : 'Noch kein Fragensatz'}</option>`}</select>
              ${t ? `<button class="btn ghost sm" data-act="set-edit" title="Umbenennen, Klasse ändern, kopieren, exportieren oder löschen">${icon('edit', 15)} Bearbeiten</button>` : ''}
              ${t ? `<button class="btn ghost sm" data-act="set-link" title="Direktlink kopieren (z. B. für PowerPoint): öffnet das Quiz mit diesem Fragensatz">${icon('link', 15)} Link</button>` : ''}
              <button class="btn ghost sm" data-act="set-new" title="Neuen Fragensatz anlegen">${icon('plus', 15)} Neu</button>
              <button class="btn ghost sm" data-act="set-import" title="Fragensätze aus einer Datei oder eingefügtem Text übernehmen">${icon('upload', 15)} Importieren</button></div>
            </div>
          </div>
          ${t && c ? (!t.classId ? `<p class="notice">Dieser Fragensatz hat noch keine Klasse und lässt sich so nicht starten. <button class="link" data-act="set-assign">„${esc(c.name)}“ zuordnen</button> · <button class="link" data-act="set-edit">andere Auswahl</button></p>`
            : `<p class="muted small-text">${t.classId === ALL ? 'Für <b>alle Klassen</b> freigegeben.' : `Nur für <b>${esc(c.name)}</b> – in anderen Klassen erscheint dieser Fragensatz nicht.`}</p>`) : ''}
          ${pz ? `<p class="notice">${icon('pause', 15)} Pausiert nach Abschnitt ${pz.part}: ${nextPart(pz) ? `<button class="link" data-act="part-resume" data-id="${esc(pz.id)}">Abschnitt ${nextPart(pz)} starten</button> · ` : ''}<button class="link" data-act="part-finish" data-id="${esc(pz.id)}">jetzt auswerten</button></p>` : ''}
          ${t ? questionList(t) : `<p class="muted">Lege einen Fragensatz an oder starte „Ohne Fragen“ und stelle die Fragen mündlich oder an der Tafel.</p>`}
          <div class="card-foot">
            <div class="tools"><button class="btn ghost" data-act="q-add" ${t ? '' : 'disabled'}>${icon('plus', 16)} Frage hinzufügen</button>
            <button class="btn ghost" data-act="repeat" ${c ? '' : 'disabled'} title="Wiederholung: Fragen aus allen Fragensätzen der Klasse zusammenstellen – schwierige und lange nicht gefragte zuerst">${icon('repeat', 16)} Wiederholung</button></div>
            <div class="tools">
              <button class="btn ghost" data-act="start-quick" ${c ? '' : 'disabled'} title="Ohne vorbereitete Fragen: Du stellst jede Frage mündlich oder an der Tafel, die Kinder antworten mit den Karten A–D">Ohne Fragen starten</button>
              ${parts.length ? `<select id="quiz-part" class="select" title="Abschnitte der Stunde: jeder Abschnitt nur mit seinen Fragen, die Punkte laufen weiter, das Podium kommt am Ende" aria-label="Abschnitt"><option value="0" ${part ? '' : 'selected'}>Ganzer Fragensatz (${partCount(t)})</option>${parts.map(n => `<option value="${n}" ${part === n ? 'selected' : ''}>Abschnitt ${n} (${partCount(t, n)} ${partCount(t, n) === 1 ? 'Frage' : 'Fragen'})${pz && pz.part >= n ? ' ✓' : ''}</option>`).join('')}</select>` : ''}
              <button class="btn primary big" data-act="start" ${c && t?.questions.length ? '' : 'disabled'}>${icon('play', 16)} ${part ? `Abschnitt ${part} starten` : 'Quiz starten'}</button>
            </div>
          </div>
        </div>
        <div class="card">
          <h3>${icon('chart', 16)} Ergebnisse</h3>
          ${held.map(x => `<p class="notice">${icon('pause', 15)} Pausiert: ${esc(x.title)} nach Abschnitt ${x.part} · ${esc(x.className)}${x.date !== todayISO() ? ` · ${esc(displayDate(x.date))}` : ''} ${nextPart(x) && x.date === todayISO() ? `<button class="link" data-act="part-resume" data-id="${esc(x.id)}">Abschnitt ${nextPart(x)} starten</button> · ` : ''}<button class="link" data-act="part-finish" data-id="${esc(x.id)}">jetzt auswerten</button></p>`).join('')}
          ${(() => { const old = other.filter(x => Date.now() - (x.at || 0) > 3 * 3600e3), fresh = other.filter(x => !old.includes(x));   // seit 2.84.0: ältere als 3 Std. in einer Zeile
            return fresh.map(x => `<p class="notice">Auf einem anderen Gerät läuft noch: ${esc(x.title)} · ${esc(x.className)} <button class="link" data-act="end-other" data-id="${esc(x.id)}">als beendet markieren</button></p>`).join('')
              + (old.length ? `<p class="notice muted-notice">${old.length === 1 ? `Ein älteres Quiz (${esc(old[0].title)})` : `${old.length} ältere Quiz`} auf einem anderen Gerät nicht beendet. <button class="link" data-act="end-others" data-ids="${esc(old.map(x => x.id).join(' '))}">${old.length === 1 ? 'Als beendet markieren' : 'Alle als beendet markieren'}</button></p>` : ''); })()}
          ${done.length ? `<ul class="result-list">${done.map(x => { const st = stats(x); return `<li><button class="result-row" data-act="result" data-id="${esc(x.id)}"><span class="r-date">${esc(displayDate(x.date))}</span><span class="r-title"><b>${esc(x.title)}</b><small>${esc(x.className)} · ${x.questions.length} Frage(n) · ${st.answered} Antworten</small></span><span class="r-score">${st.pct === null ? '–' : st.pct + ' %'}</span></button></li>`; }).join('')}</ul>` : `<p class="muted small-text">Noch keine Ergebnisse${c ? ' für diese Klasse' : ''}. Nach jedem Quiz erscheinen sie hier.</p>`}
        </div>
        ${c ? rankCard(c) : ''}
      </div>
      <aside class="side">
        <div class="card">
          <div class="card-head small">
            <h3>${icon('cards', 16)} Klasse &amp; Karten ${c ? `<span class="badge">${c.students.length}</span>` : ''}</h3>
            ${c ? `<div class="tools"><button class="icon-btn sm" data-act="student-add" title="Kind hinzufügen (nächstes Tier)" aria-label="Kind hinzufügen" ${c.count >= CARD_COUNT ? 'disabled' : ''}>${icon('plus', 16)}</button><button class="icon-btn sm" data-act="class-edit" title="Name oder Kinderzahl ändern" aria-label="Klasse bearbeiten">${icon('edit', 16)}</button></div>` : ''}
          </div>
          ${c ? linkNote(c) : ''}
          ${c ? (() => { const off = absentFor(c.id), n = c.students.filter(x => off.has(x.id)).length, lv = diff().levels || diffFor(t).levels; return `<ul class="student-list card-list">${c.students.slice().sort((a, b) => a.card - b.card).map(s => `<li class="${off.has(s.id) ? 'off' : ''}"><span class="card-no">${s.card}</span>${sym(s.card)}<span class="name">${esc(s.name)}</span>${off.has(s.id) ? '<small class="muted">fehlt heute</small>' : ''}${lv ? `<button class="lv-btn ${c.g?.includes(s.card) ? 'g' : ''}" data-act="level" data-card="${s.card}" title="Fassung wechseln: ${c.g?.includes(s.card) ? 'bearbeitet G' : 'bearbeitet M'}">${c.g?.includes(s.card) ? 'G' : 'M'}</button>` : ''}<button class="icon-btn xs ${off.has(s.id) ? 'active' : ''}" data-act="student-absent" data-id="${esc(s.id)}" title="${off.has(s.id) ? 'Ist doch da' : 'Fehlt heute'}" aria-pressed="${off.has(s.id)}">${icon(off.has(s.id) ? 'sick' : 'user', 14)}</button></li>`).join('')}</ul>
          ${lv ? `<button class="btn ghost sm full" data-act="g-suggest" title="Aus den letzten Quiz: Wer lag unter der Hälfte? Du bestätigst die Auswahl.">${icon('sliders', 15)} G- und M-Einteilung vorschlagen</button>` : ''}
          <p class="muted small-text">${n ? `<b>${n === 1 ? '1 Kind fehlt' : n + ' Kinder fehlen'} heute</b> – im Quiz ist keine Antwort nötig. ` : ''}„Fehlt heute“ gilt bis zum nächsten Öffnen der App. Jedes Kind hat ein festes Tier (Karte 1 Adler, 2 Biber …) – in allen Klassen gleich. Wer welches Tier ist, steht nur auf deinem Zuordnungsblatt.</p>`; })() : `<p class="muted">Lege eine Klasse an: Name und Anzahl der Kinder genügen.</p><button class="btn primary full" data-act="class-new">${icon('plus')} Neue Klasse</button>`}
          <button class="btn ghost full" data-act="print">${icon('print', 16)} Karten drucken</button>
          <button class="btn ghost full" data-act="print-sheet" style="margin-top:8px">${icon('print', 16)} Zuordnungsblatt drucken</button>
        </div>
        <div class="card">
          <div class="card-head small"><h3>${icon('sliders', 16)} Differenzierung</h3><div class="tools"><button class="btn ghost sm" data-act="diff">Einstellen</button></div></div>
          <p class="muted small-text">${t?.diff ? `<b>„${esc(t.title)}“:</b> ${esc(diffSummary(t.diff))} <small>(eigene Einstellung des Fragensatzes, unter „Bearbeiten“)</small><br>Allgemein: ` : ''}${esc(diffSummary())}</p>
        </div>
        ${helpCard('quiz', `${icon('help', 16)} So geht’s`, `          <ol class="help-list steps small-text">
            <li>Einen Kartensatz drucken (am besten auf festem Papier) – er passt für alle Klassen. Jede Karte trägt Nummer und Tier. Mit dem Zuordnungsblatt notieren die Kinder einmal, welches Tier sie haben; das Blatt bleibt bei dir.</li>
            <li>Quiz starten und am Beamer zeigen. Die Kinder halten ihre Karte so, dass ihre Antwort <b>oben</b> steht.</li>
            <li>Mit dem Handy scannen: Mit Konto auf dem Handy einfach „Karten scannen“ – sonst das Quiz direkt auf dem Gerät mit Kamera starten.</li>
            <li>Fehlt ein Kind, vor dem Start bei „Klasse &amp; Karten“ auf das Personensymbol tippen (oder im Quiz auf sein Tier → „Fehlt heute“). Sobald alle anwesenden Kinder erfasst sind, wird automatisch aufgelöst (abschaltbar). „Auflösen“ zeigt die Verteilung. Nach „Beenden“ erscheint ein Podium mit den Besten; die Ergebnisse werden gespeichert.</li>
            <li>Unter „Differenzierung“ lassen sich bei Bedarf Zweite Chance, G- und M-Fassung, Klassenziel, ein Abschluss ohne Podium und das Vorlesen einschalten.</li>
          </ol>`)}
      </aside>
    </div>
  </section>`;
}

function questionList(t) {
  if (!t.questions.length) return '<p class="muted">Noch keine Fragen in diesem Satz.</p>';
  return `<ol class="q-list">${t.questions.map((x, i) => `<li>
    ${x.img ? images.imgTag(x.img, 'q-thumb') : ''}<div class="q-main"><b>${esc(x.text) || (x.img ? '<span class="muted">(Bildfrage)</span>' : '<span class="muted">(Frage ohne Text)</span>')}</b>
      <span class="q-opts">${x.options.map((o, k) => `<span class="l${k} ${x.correct === k ? 'ok' : ''}"><i>${LETTERS[k]}</i>${x.optImgs?.[k] ? ' ' + images.imgTag(x.optImgs[k], 'opt-thumb') : ''}${o ? ' ' + esc(o) : ''}</span>`).join('')}</span>
      ${x.part || x.bonus || x.tag || x.hint || x.g ? `<span class="q-marks">${x.part ? `<span title="Abschnitt der Stunde">Abschnitt ${x.part}</span>` : ''}${x.bonus ? `<span title="Sternchenfrage: zählt nur, wenn sie richtig ist">${icon('star', 12)} Sternchen</span>` : ''}${x.tag ? `<span title="Thema">${esc(x.tag)}</span>` : ''}${x.hint ? `<span title="${esc(x.hint)}">${icon('bulb', 12)} Tipp</span>` : ''}${x.g ? `<span title="G-Fassung: ${esc(x.g.options.map((o, k) => LETTERS[k] + ' ' + o).join(' · '))}">G-Fassung${diffFor(t).levels ? '' : ' (aus)'}</span>` : ''}</span>` : ''}</div>
    <div class="q-tools">
      <button class="icon-btn xs" data-act="q-up" data-i="${i}" ${i ? '' : 'disabled'} title="Nach oben" aria-label="Nach oben">${icon('back', 14)}</button>
      <button class="icon-btn xs" data-act="q-edit" data-i="${i}" title="Bearbeiten" aria-label="Bearbeiten">${icon('edit', 14)}</button>
      <button class="icon-btn xs" data-act="q-del" data-i="${i}" title="Löschen" aria-label="Löschen">${icon('trash', 14)}</button>
    </div></li>`).join('')}</ol>`;
}

function stats(sess) {
  let right = 0, graded = 0, answered = 0;
  for (const q of sess.questions) {
    const ids = Object.keys(q.answers); answered += ids.length;
    if (q.correct !== null) for (const id of ids) { const ok = q.answers[id] === keyFor(sess, q, id); if (ok) right++; if (ok || !q.bonus) graded++; }
  }
  return { answered, pct: graded ? Math.round(right / graded * 100) : null };
}

// ======================================================================
// Beamer-Ansicht eines laufenden Quiz
// ======================================================================
// Untertitel des Startbildschirms: Fragen (im Abschnitt), Tiere, bei späteren Abschnitten der Hinweis auf die Punkte
function lobbySub(s, pres) {
  const n = partQs(s).length;
  return `${s.part ? partNote(s) + ' · ' : ''}${n === 1 ? '1 Frage' : n + ' Fragen'} · ${pres.length === 1 ? '1 Tier' : pres.length + ' Tiere'} am Start${s.part && from(s) ? ' · eure Punkte laufen weiter' : ''}`;
}
function drawRun(s) {
  const q = s.questions[s.index];
  const byStudent = q.answers, pres = present(s), answered = pres.filter(x => byStudent[x.id] !== undefined).length;
  const full = pres.length > 0 && answered === pres.length;
  // Differenzierung: zwei Fassungen (M und G) nebeneinander, zweite Chance mit der Verteilung der ersten Runde
  const d = sdiff(s), two = split(s, q), second = q.round === 2, canSecond = d.second && q.correct !== null && !second && !s.reveal;
  const shown = s.reveal ? byStudent : second ? q.first || {} : null;   // welche Antworten als Verteilung zu sehen sind
  const tiles = (o, key, keep, cls = '') => {
    const counts = shown ? countsOf(shown, o.options.length, keep) : [], votes = counts.reduce((a, b) => a + b, 0), pct = i => (votes ? Math.round(counts[i] / votes * 100) : 0);
    return `<div class="qs-opts n${o.options.length} ${o.optImgs?.some(Boolean) ? 'with-img' : ''} ${shown && !s.reveal ? 'static' : ''} ${cls}">${o.options.map((t, i) => `
        <div class="qs-opt l${i} ${s.reveal && key === i ? 'correct' : ''} ${s.reveal && key !== null && key !== i ? 'wrong' : ''}" style="--d:${(0.35 + i * 0.12).toFixed(2)}s">
          ${shape(i)}${o.optImgs?.[i] ? `<span class="qs-opt-img">${images.imgTag(o.optImgs[i])}</span>` : ''}<span class="qs-text">${esc(t)}</span>
          ${shown ? `<span class="qs-stat"><b>${counts[i]}</b><small>${pct(i)} %</small></span><span class="qs-fill" style="--w:${pct(i)}%"></span>` : ''}
          ${s.reveal && key === i ? `<span class="qs-ok" title="Richtige Antwort">${icon('check', 22)}</span>` : ''}
        </div>`).join('')}</div>`;
  };
  const optsHtml = two ? `<div class="qs-lv"><div class="qs-lvcol"><p class="qs-lvtag">M</p>${tiles(q, q.correct, id => !onG(s, id))}</div>
        <div class="qs-lvcol"><p class="qs-lvtag g">G</p>${q.g.text ? `<p class="qs-lvq">${esc(q.g.text)}</p>` : ''}${tiles(q.g, q.g.correct, id => onG(s, id))}</div></div>` : tiles(q, q.correct);
  const badges = `${q.bonus ? `<span class="qs-badge star">${icon('star', 15)} Sternchenfrage – zählt nur, wenn sie richtig ist</span>` : ''}${second && !s.reveal ? `<span class="qs-badge">${icon('repeat', 15)} Zweite Chance – berate dich mit deinem Nachbarn, dann Karten noch einmal zeigen</span>` : ''}`;
  const hint = q.hint && hintFor === q.id && !s.reveal ? `<p class="qs-hint">${icon('bulb', 20)} ${esc(q.hint)}</p>` : '';
  const fs = `<button class="icon-btn" data-act="present" title="Vollbild" aria-label="Vollbild">${icon(document.body.classList.contains('presenting') ? 'shrink' : 'expand')}</button>`;
  const snd = `<button class="icon-btn" data-act="sound" title="Töne im Quiz" aria-label="Töne im Quiz">${icon(sound.quizSound().on ? 'volume' : 'mute')}</button>`;
  const phone = account.loggedIn() ? (Date.now() - live.phoneAt < 8000 ? `${icon('check', 14)} Handy verbunden` : `${icon('camera', 14)} Handy: auf dem Handy mit demselben Konto anmelden → Quiz → „Karten scannen“`) : `${icon('camera', 14)} Ohne Konto: auf diesem Gerät scannen oder das Quiz auf dem Handy starten`;

  // Startbildschirm, bis „Los geht's“ gedrückt oder die erste Antwort erfasst ist
  if (!begun.has(bkey(s)) && !back.has(bkey(s)) && (s.index > from(s) || s.reveal || partQs(s).some(x => Object.keys(x.answers).length))) begun.add(bkey(s));
  if (!begun.has(bkey(s))) {
    sound.quizMusic(false);
    const a = animT('lobby|' + s.id);
    root.innerHTML = `
  <section class="page quiz quiz-run">
    <div class="run-head">
      <div><p class="eyebrow">Kartenquiz · ${esc(s.className)}${s.part ? ' · ' + partNote(s) : ''}</p><h1>Gleich geht's los<span class="dot">.</span></h1></div>
      <div class="tools">${snd}${fs}<button class="btn ghost sm" data-act="end">${icon('x', 16)} Beenden</button></div>
    </div>
    <div class="qs qs-lobby" style="--ti:${a.t}">
      <p class="ql-kicker">Kartenquiz</p>
      <h2 class="ql-title">${esc(s.title)}</h2>
      <p class="ql-sub">${lobbySub(s, pres)}</p>
      <div class="ql-animals">${pres.slice().sort((x, y) => x.card - y.card).map((x, k) => `<button type="button" class="ql-a" data-act="ql-out" data-id="${esc(x.id)}" style="--d:${(k * 0.06).toFixed(2)}s" title="${esc(x.name)} (Karte ${x.card}) – antippen, wenn das Kind heute fehlt" aria-label="${esc(x.name)} fehlt heute">${sym(x.card, '1em')}</button>`).join('')}<button type="button" class="ql-a ql-add" data-act="ql-add" style="--d:${(pres.length * 0.06).toFixed(2)}s" title="Kind hinzufügen" aria-label="Kind hinzufügen">${icon('plus', 26)}</button></div>
      <p class="ql-ready">${readyText(s)}</p>
      <button class="btn primary big ql-go" data-act="begin">${icon('play', 20)} ${back.has(bkey(s)) ? 'Weiter geht\'s' : 'Los geht\'s'}</button>
    </div>
    <p class="hint no-present">${phone}${live.error ? ` · <span class="warn-text">${esc(live.error)}</span>` : ''}</p>
  </section>`;
    return;
  }

  // Töne und Animationen hängen an Zustandswechseln, nicht am Neuzeichnen
  const intro = animT('intro|' + q.id);
  if (intro.first) sound.quizFx('question');
  if (seenQ !== q.id) { seenQ = q.id; boardFor = ''; for (const [k, v] of Object.entries(byStudent)) seenAns.add(`${q.id}|${k}|${v}`); if (full) allInFor = q.id; }
  const fresh = id => { const k = `${q.id}|${id}|${byStudent[id]}`; if (seenAns.has(k)) return false; seenAns.add(k); return true; };
  const popped = new Set(pres.filter(x => byStudent[x.id] !== undefined && fresh(x.id)).map(x => x.id));
  if (full && allInFor !== q.id) { allInFor = q.id; sound.quizFx('allin'); } else if (popped.size) sound.quizFx('plop', answered);
  if (!full && allInFor === q.id) allInFor = '';
  let rev = null;
  if (s.reveal) { rev = animT('reveal|' + q.id); if (rev.first) sound.quizFx(q.correct === null ? 'show' : 'reveal'); } else animAt.delete('reveal|' + q.id);
  const board = s.reveal && boardFor === q.id;
  let brd = null;
  if (board) { brd = animT('board|' + q.id); if (brd.first) sound.quizFx('board'); } else animAt.delete('board|' + q.id);
  sound.quizMusic(!s.reveal && !full);
  const ring = pres.length ? answered / pres.length * 100 : 0;
  const right = s.reveal && q.correct !== null && answered ? Math.round(pres.filter(x => byStudent[x.id] !== undefined && byStudent[x.id] === keyFor(s, q, x.id)).length / answered * 100) : null;
  // Zweite Chance: Wie viele lagen in der ersten Runde richtig? (erst nach dem Auflösen zu sehen)
  const firstN = Object.keys(q.first || {}).length, firstRight = s.reveal && firstN ? Math.round(Object.entries(q.first).filter(([id, v]) => v === keyFor(s, q, id)).length / firstN * 100) : null;

  // Zwischenstand: die besten fünf nach den bisher aufgelösten Fragen
  const boardHtml = () => {
    const graded = s.questions.slice(0, s.index + 1).filter(x => x.correct !== null);
    const rows = pres.map(x => ({ x, score: tally(s, x.id, graded).right, plus: q.correct !== null && byStudent[x.id] !== undefined && byStudent[x.id] === keyFor(s, q, x.id) }))
      .filter(r => r.score > 0).sort((a, b) => b.score - a.score || a.x.name.localeCompare(b.x.name, 'de'));
    const top = rows.slice(0, 5), more = rows.filter(r => r.score === top[top.length - 1]?.score).length - top.filter(r => r.score === top[top.length - 1]?.score).length;
    let place = 0, last = -1;
    return `<div class="qs-board"><h2>${icon('trophy', 26)} Zwischenstand</h2>${top.length ? `<ol>${top.map((r, k) => { if (r.score !== last) { place = k + 1; last = r.score; }
      return `<li style="--d:${(0.15 + k * 0.14).toFixed(2)}s"><span class="qb-place">${place}</span>${sym(r.x.card, '1.5em')}<span class="qb-name">${esc(r.x.name)}</span>${r.plus ? '<i class="qb-plus">+1</i>' : ''}<b>${r.score}</b></li>`; }).join('')}</ol>
      ${more > 0 ? `<p class="qb-note">… und ${more} weitere mit ${last} ${last === 1 ? 'Punkt' : 'Punkten'}</p>` : ''}` : '<p class="qs-empty">Noch keine Punkte – das kommt noch!</p>'}</div>`;
  };

  root.innerHTML = `
  <section class="page quiz quiz-run">
    <div class="run-head">
      <div><p class="eyebrow">Kartenquiz · ${esc(s.className)} · ${esc(s.title)}${s.part ? ' · ' + partNote(s) : ''}</p><h1>Frage ${s.index - from(s) + 1}<span class="muted"> / ${partQs(s).length}</span></h1>
        ${partQs(s).length > 1 ? `<div class="run-dots" aria-hidden="true">${partQs(s).map((_, k) => `<i class="${k + from(s) < s.index ? 'past' : k + from(s) === s.index ? 'now' : ''}"></i>`).join('')}</div>` : ''}</div>
      <div class="tools">
        <button class="btn ghost sm" data-act="lobby" title="Zum Startbildschirm (z. B. ein Kind als fehlend markieren) – Punkte und Fortschritt bleiben">${icon('users', 16)} Startbildschirm</button>
        <button class="btn ghost sm" data-act="scan-here">${icon('camera', 16)} Hier scannen</button>
        <button class="btn ghost sm no-present" data-act="add-q" title="Weitere Frage spontan anhängen">${icon('plus', 16)} Frage</button>
        ${snd}${fs}
        <button class="btn ghost sm" data-act="end">${icon('x', 16)} Beenden</button>
      </div>
    </div>
    <div class="qs ${s.reveal ? 'revealed' : ''} ${board ? 'boarding' : ''}" style="--ti:${intro.t};--tr:${rev ? rev.t : '0ms'};--tb:${brd ? brd.t : '0ms'}">
      <div class="qs-head">
        <div class="qs-q">${badges ? `<div class="qs-badges">${badges}</div>` : ''}${q.text || !q.img ? `<p>${esc(q.text) || '<span class="qs-oral">Frage mündlich oder an der Tafel</span>'}</p>` : ''}${q.img && !board ? `<div class="qs-img">${images.imgTag(q.img)}</div>` : ''}${hint}</div>
        <div class="qs-count ${full ? 'full' : ''}" title="${answered} von ${pres.length} haben geantwortet">
          <svg viewBox="0 0 40 40" aria-hidden="true"><circle class="r-bg" cx="20" cy="20" r="17"/><circle class="r-fg" cx="20" cy="20" r="17" pathLength="100" stroke-dasharray="${ring.toFixed(1)} 100"/></svg>
          <span><b>${answered}</b><small>von ${pres.length}</small></span>
        </div>
      </div>
      ${board ? boardHtml() : optsHtml}
      <div class="qs-foot">
        <div class="qs-info">${right !== null ? `<span class="qs-right"><b>${right} %</b> richtig${firstRight !== null ? ` <small>· in der ersten Runde ${firstRight} %</small>` : ''}</span>` : s.reveal ? '' : full ? '<span class="qs-wait done">Alle haben geantwortet!</span>' : '<span class="qs-wait">Karten hochhalten …</span>'}</div>
        <div class="tools">
          ${q.correct === null ? `<label class="run-correct no-present">Richtig: <select class="select sm" data-act="set-correct"><option value="">–</option>${q.options.map((_, i) => `<option value="${i}">${LETTERS[i]}</option>`).join('')}</select></label>` : ''}
          ${d.speak && (q.text || q.options.some(Boolean)) ? `<button class="btn ghost" data-act="speak" title="Frage und Antworten vorlesen">${icon('volume', 16)} Vorlesen</button>` : ''}
          ${q.hint && !s.reveal ? `<button class="btn ghost" data-act="hint">${icon('bulb', 16)} ${hintFor === q.id ? 'Tipp ausblenden' : 'Tipp'}</button>` : ''}
          <button class="btn ghost" data-act="prev" ${s.index > from(s) ? '' : 'disabled'}>${icon('back', 16)} Zurück</button>
          ${canSecond ? `<button class="btn ${full ? 'primary' : 'ghost'}" data-act="second" ${answered ? '' : 'disabled'} title="Zeigt die Verteilung ohne Lösung; die Kinder beraten sich und zeigen ihre Karten noch einmal">${icon('repeat', 16)} Zweite Chance</button>` : ''}
          <button class="btn ${s.reveal || (canSecond && full) ? 'ghost' : 'primary'}" data-act="reveal">${icon('chart', 16)} ${s.reveal ? 'Verbergen' : 'Auflösen'}</button>
          ${s.reveal && d.podium ? `<button class="btn ghost" data-act="board">${icon('trophy', 16)} ${board ? 'Antworten' : 'Zwischenstand'}</button>` : ''}
          ${s.index < s.questions.length - 1 ? `<button class="btn ${s.reveal ? 'primary' : 'ghost'}" data-act="next">Weiter ${icon('forward', 16)}</button>` : `<button class="btn ${s.reveal ? 'primary' : 'ghost'}" data-act="end">${icon('check', 16)} ${s.part && nextPart(s) ? `Abschnitt ${s.part} fertig` : 'Fertig'}</button>`}
        </div>
      </div>
    </div>
    <div class="card kids-card">
      <div class="card-head small"><h3>${icon('users', 16)} ${esc(s.className)}</h3>
        <div class="tools no-present"><label class="check"><input type="checkbox" data-act="auto" ${Q().autoReveal !== false ? 'checked' : ''}> Automatisch auflösen, wenn alle geantwortet haben</label>
        <label class="check"><input type="checkbox" data-act="names" ${showNames ? 'checked' : ''}> Antworten bei den Tieren zeigen</label></div></div>
      <div class="tiles">${s.students.slice().sort((a, b) => a.card - b.card).map(x => {
        if (s.absent?.includes(x.id)) return `<button class="tile absent" data-act="tile" data-id="${esc(x.id)}" title="Fehlt heute – antippen zum Ändern"><span class="t-no">${x.card}</span>${sym(x.card)}<span class="t-name">${esc(x.name)}</span><small>fehlt</small></button>`;
        const a = byStudent[x.id], has = a !== undefined, open = s.reveal && showNames && has;
        const cl = !has ? '' : open && q.correct !== null ? (a === keyFor(s, q, x.id) ? 'right' : 'miss') : 'done';
        return `<button class="tile ${cl} ${popped.has(x.id) ? 'pop' : ''}" data-act="tile" data-id="${esc(x.id)}" title="Antwort von Hand setzen"><span class="t-no">${x.card}</span>${sym(x.card)}<span class="t-name">${esc(x.name)}</span>${open ? `<b class="t-ans">${LETTERS[a]}</b>` : has ? icon('check', 14) : ''}</button>`;
      }).join('')}</div>
      <p class="hint no-present">${phone}${live.error ? ` · <span class="warn-text">${esc(live.error)}</span>` : ''}</p>
    </div>
  </section>`;
}

// Töne im Quiz: an/aus, Denkmusik, Lautstärke (je Gerät) und Probehören
function soundDialog() {
  const p = sound.quizSound(); let demo = 0;
  const d = dialog({ title: 'Töne im Quiz', submit: 'Fertig', cancel: null, body: `
    <label class="check"><input type="checkbox" name="on" ${p.on ? 'checked' : ''}> Töne einschalten</label>
    <label class="check"><input type="checkbox" name="music" ${p.music ? 'checked' : ''}> Denkmusik, bis aufgelöst wird</label>
    <label class="field">Lautstärke<input type="range" name="vol" min="0" max="100" step="5" value="${Math.round(p.vol * 100)}" class="range"></label>
    <p class="field-label">Probehören</p>
    <div class="tools">${Object.entries(sound.QUIZ_FX_NAMES).map(([k, v]) => `<button type="button" class="btn ghost sm" data-fx="${k}">${esc(v)}</button>`).join('')}<button type="button" class="btn ghost sm" data-fx="music">Denkmusik (8 s)</button></div>
    <p class="muted small-text">Gilt für dieses Gerät. Die Töne kommen aus dem Gerät, auf dem das Quiz läuft – am Beamer also aus dessen Lautsprechern.</p>`,
    onOpen: el => {
      const read = () => sound.setQuizSound({ on: el.querySelector('[name=on]').checked, music: el.querySelector('[name=music]').checked, vol: Number(el.querySelector('[name=vol]').value) / 100 });
      el.addEventListener('input', read);
      el.addEventListener('click', e => { const b = e.target.closest('[data-fx]'); if (!b) return; read();
        if (b.dataset.fx === 'music') { clearTimeout(demo); sound.quizMusic(true); demo = setTimeout(() => { sound.quizMusic(false); draw(); }, 8000); } else sound.quizFx(b.dataset.fx, 8); });
    },
    onSubmit: () => {} });
  d.el.addEventListener('close', () => { clearTimeout(demo); sound.quizMusic(false); draw(); });
}

// ======================================================================
// Aktionen
// ======================================================================
function onChange(e) {
  const t = e.target;
  if (t.id === 'quiz-class') store.update(s => { s.quiz.activeClassId = t.value; const g = groups.groupOfQuiz(s.quiz.classes.find(x => x.id === t.value), s); if (g) s.active = g.id; });   // verknüpfte Lerngruppe mitwählen
  else if (t.id === 'quiz-set') store.update(s => { s.quiz.activeSetId = t.value; });
  else if (t.id === 'quiz-part') { partSel = { set: qset()?.id || '', part: Number(t.value) }; draw(); }
  else if (t.dataset.act === 'names') { showNames = t.checked; draw(); }
  else if (t.dataset.act === 'auto') store.update(s => { s.quiz.autoReveal = t.checked; });
  else if (t.dataset.act === 'set-correct' && t.value !== '') updateRun(s => { s.questions[s.index].correct = Number(t.value); });
}

function onClick(e) {
  const b = e.target.closest('[data-act]'); if (!b || b.tagName === 'SELECT' || b.tagName === 'INPUT') return;
  const act = b.dataset.act, i = Number(b.dataset.i);
  switch (act) {
    case 'classes': return classesDialog();
    case 'class-new': return classDialog();
    case 'class-edit': return classEditDialog(cls());
    case 'student-add': return addStudent(cls());
    case 'class-sync': { const c = cls(), n = Number(b.dataset.n); if (!c || !(n >= 1 && n <= CARD_COUNT)) return; store.update(s => { const k = s.quiz.classes.find(x => x.id === c.id); if (!k) return; k.count = n; k.students = store.quizStudents(k.id, n, k.students); k.demo = false; }); return toast(`Jetzt Karten 1 bis ${n} (${ANIMALS[0]} bis ${ANIMALS[n - 1]}).`); }
    case 'student-absent': { const off = absentFor(cls().id), id = b.dataset.id; off.has(id) ? off.delete(id) : off.add(id); return draw(); }
    case 'print': return printDialog();
    case 'print-sheet': return sheetDialog();
    case 'rank-show': rankId = cls()?.id || null; draw(); return scrollTo(0, 0);
    case 'rank-close': rankId = null; if (document.body.classList.contains('presenting')) toggleFullscreen(); return draw();
    case 'rank-csv': return rankCsv(cls());
    case 'rank-reset': return rankReset(cls());
    case 'set-new': return setDialog();
    case 'set-import': return hooks.importDialog?.();
    case 'set-edit': return setDialog(qset());
    case 'set-link': return qset() && links.copyLink('quiz', { satz: qset().title });
    case 'q-add': return questionDialog(qset());
    case 'q-edit': return questionDialog(qset(), i);
    case 'set-assign': { const t = qset(), c = cls(); if (t && c) store.update(s => { const x = s.quiz.sets.find(y => y.id === t.id); if (x) x.classId = c.id; }); return; }
    case 'q-up': return store.update(s => { const id = qset()?.id, t = s.quiz.sets.find(x => x.id === id); [t.questions[i - 1], t.questions[i]] = [t.questions[i], t.questions[i - 1]]; });
    case 'q-del': return (async () => { if (await confirmDialog('Frage löschen', `„${qset().questions[i].text || 'Frage ' + (i + 1)}“ löschen?`)) { const id = qset().id; store.update(s => { s.quiz.sets.find(x => x.id === id).questions.splice(i, 1); }); } })();
    case 'start': return start(false, partOf(qset()));
    case 'part-resume': return resumePaused(b.dataset.id);
    case 'part-finish': return finishPaused(b.dataset.id);
    case 'part-close': partDoneId = null; if (document.body.classList.contains('presenting')) toggleFullscreen(); return draw();
    case 'g-suggest': return gSuggestDialog(cls());
    case 'repeat': return repeatDialog();
    case 'start-quick': return start(true);
    case 'result': return resultDialog(b.dataset.id);
    case 'end-other': return store.update(s => finishIn(s, b.dataset.id));
    case 'end-others': return store.update(s => b.dataset.ids.split(' ').forEach(id => finishIn(s, id)));
    case 'scan-remote': return scanRemote();
    // laufendes Quiz
    case 'prev': return go(-1);
    case 'next': return go(1);
    case 'reveal': boardFor = ''; return updateRun(s => setReveal(s, !s.reveal));
    // Zweite Chance: erste Antworten merken, Frage bekommt eine neue Kennung (so beginnen Scannen und Handy-Abgleich frisch)
    case 'second': hintFor = ''; return updateRun(s => { const q = s.questions[s.index]; if (!Object.keys(q.answers).length) return; q.first = { ...q.answers }; q.answers = {}; q.round = 2; q.id = uid(); s.reveal = false; });
    case 'hint': { const s = running(); if (!s) return; const id = s.questions[s.index].id; hintFor = hintFor === id ? '' : id; return draw(); }
    case 'speak': { const s = running(); if (!s) return; const q = s.questions[s.index], say = o => o.options.map((t, i) => (t ? `${LETTERS[i]}: ${t}.` : '')).join(' ');
      return speak(split(s, q) ? `${q.text}. M-Fassung. ${say(q)} G-Fassung. ${q.g.text ? q.g.text + '. ' : ''}${say(q.g)}` : `${q.text}. ${say(q)}`); }
    case 'diff': return diffDialog();
    case 'level': { const c = cls(), card = Number(b.dataset.card); if (!c) return; return store.update(s => { const k = s.quiz.classes.find(x => x.id === c.id); if (!k) return; const g = new Set(k.g || []); g.has(card) ? g.delete(card) : g.add(card); k.g = [...g].sort((x, y) => x - y); }); }
    // Startbildschirm (seit 2.44.2): Tier antippen = Kind fehlt heute (fliegt raus), „+“ = Kind wieder bzw. neu dabei
    case 'ql-out': { const id = b.dataset.id; b.classList.add('ql-fly'); b.disabled = true; setTimeout(() => setAbsent(id, true), 420); return; }
    case 'ql-add': return lobbyAddDialog();
    case 'lobby': { const s = running(); if (s) toLobby(s); return draw(); }
    case 'begin': { const s = running(); if (s) go1(s); sound.quizFx('go'); return draw(); }
    case 'board': { const s = running(); if (!s) return; const id = s.questions[s.index].id; boardFor = boardFor === id ? '' : id; return draw(); }
    case 'sound': return soundDialog();
    case 'end': return endRun();
    case 'add-q': return updateRun(s => { s.questions.push({ id: uid(), text: '', options: ['', '', '', ''], correct: null, answers: {} }); s.index = s.questions.length - 1; s.reveal = false; });
    case 'present': toggleFullscreen(); return draw();
    case 'podium-close': podiumId = null; if (document.body.classList.contains('presenting')) toggleFullscreen(); return draw();
    case 'scan-here': return scanLocal();
    case 'tile': return tileDialog(b.dataset.id);
  }
}

function updateRun(fn) { store.update(st => { const s = st.quiz.sessions.find(x => !x.done && !x.paused && x.device === DEVICE); if (s) fn(s); }); }
function go(d) { hintFor = ''; window.speechSynthesis?.cancel(); updateRun(s => { const n = Math.max(from(s), Math.min(s.questions.length - 1, s.index + d)); if (n !== s.index) { s.index = n; s.reveal = false; } }); }

// Antworten neu mischen (seit 2.51.0, Differenzierung „Antworten mischen“): nicht bei Richtig/Falsch, Ja/Nein und
// Antworten, die sich auf andere beziehen („A und B“, „alle genannten“)
const FIXED = /^(richtig|falsch|ja|nein|stimmt|stimmt nicht)$/i, REFERS = /\b([A-D] und [A-D]|alle(?: oben)? genannten|keine der|beide)\b/i;
function mixed(o) {
  if (!o || o.options.length < 3 && o.options.every(x => FIXED.test(x.trim())) || o.options.some(x => REFERS.test(x))) return o;
  const order = o.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const out = { ...o, options: order.map(i => o.options[i]) };
  if (o.optImgs) out.optImgs = order.map(i => o.optImgs[i]);
  if (o.correct !== null && o.correct !== undefined) out.correct = order.indexOf(o.correct);
  return out;
}
const prep = (x, d) => { let q = { ...structuredClone(x), id: uid(), answers: {} }; if (d.shuffle) { q = mixed(q); if (q.g) q.g = mixed(q.g); } return q; };
// Durchgang beenden – ohne eine einzige Antwort wird er verworfen statt gespeichert (seit 2.65.1, Lehrkraft 11.12.2026:
// „Quiz sollten nur gespeichert werden, wenn es auch einen Inhalt gibt“). Nur innerhalb von store.update aufrufen.
const hasAnswers = x => x.questions.some(q => Object.keys(q.answers || {}).length);
function finishIn(st, id) {
  const i = st.quiz.sessions.findIndex(x => x.id === id); if (i < 0) return;
  const x = st.quiz.sessions[i]; if (!hasAnswers(x)) { st.quiz.sessions.splice(i, 1); return; }
  x.done = true; delete x.paused;
}
// Pausierte Durchgänge von früheren Tagen werden beendet (mit Antworten) bzw. verworfen (ohne);
// seit 2.65.1 verschwinden auch gespeicherte Ergebnisse ohne Antworten
function closeStale() {
  const today = todayISO(), old = Q().sessions.filter(x => (x.paused && !x.done && x.date !== today) || (x.done && !hasAnswers(x)));
  if (old.length) store.update(s => { s.quiz.sessions = s.quiz.sessions.filter(x => !(x.done && !hasAnswers(x))); });
  if (old.some(x => !x.done)) store.update(s => { s.quiz.sessions = s.quiz.sessions.filter(x => { if (!(x.paused && !x.done && x.date !== today)) return true; if (!x.questions.some(q => Object.keys(q.answers).length)) return false; x.done = true; delete x.paused; return true; }); });
}

// part (seit 2.51.0): nur die Fragen dieses Abschnitts; gibt es heute einen pausierten Durchgang des Satzes mit einem
// früheren Abschnitt, geht es dort weiter (Punkte laufen weiter)
function start(quick, part = 0) {
  const c = cls(), t = qset(); if (!c) return;
  if (!c.students.length) return toast('Die Klasse hat noch keine Schüler.', { kind: 'warn' });
  if (!quick) {
    if (!t) return;
    // Sperre gegen Verklicken: ein Fragensatz startet nur in seiner Klasse (oder wenn er bewusst für alle freigegeben ist)
    if (!t.classId) return toast(`„${t.title}“ hat noch keine Klasse. Bitte zuerst zuordnen.`, { kind: 'warn', action: `„${c.name}“ zuordnen`, onAction: () => store.update(s => { const x = s.quiz.sets.find(y => y.id === t.id); if (x) x.classId = c.id; }) });
    if (t.classId !== ALL && t.classId !== c.id) return toast(`„${t.title}“ gehört zu einer anderen Klasse.`, { kind: 'warn' });
  }
  closeStale();
  if (quick) part = 0;
  const d = quick ? diff() : diffFor(t), parts = quick ? [] : partsOf(t);
  if (part && !parts.includes(part)) { toast(`„${t.title}“ hat keinen Abschnitt ${part} – das ganze Quiz startet.`, { kind: 'warn' }); part = 0; }
  const old = Q().sessions.find(x => !x.done && !x.paused && x.device === DEVICE);
  const questions = quick ? [{ id: uid(), text: '', options: ['', '', '', ''], correct: null }] : t.questions.filter(x => x.options.length >= 2 && (!part || x.part === part));
  const pz = part ? pausedFor(t.id) : null, last = parts[parts.length - 1] || 0;
  if (pz && pz.classId === c.id && (pz.part || 0) < part) {
    store.update(s => {
      if (old) finishIn(s, old.id);
      const x = s.quiz.sessions.find(y => y.id === pz.id); if (!x) return;
      delete x.paused; x.device = DEVICE; x.part = part; x.last = last; x.from = x.questions.length; x.index = x.questions.length; x.reveal = false;
      x.questions.push(...questions.map(q => prep(q, sdiff(x))));
    });
  } else {
    // Ein älterer pausierter Durchgang desselben Satzes (z. B. Abschnitt 1 noch einmal) wird mit seinen Antworten beendet
    store.update(s => {
      if (old) finishIn(s, old.id);
      if (pz) finishIn(s, pz.id);
      s.quiz.sessions.push({ id: uid(), device: DEVICE, classId: c.id, className: c.name, setId: quick ? '' : t.id, title: quick ? 'Schnellstart' : t.title, date: todayISO(), at: Date.now(), index: 0, reveal: false, done: false, absent: c.students.filter(x => absentFor(c.id).has(x.id)).map(x => x.id),
        diff: d, g: d.levels ? c.students.filter(x => c.g?.includes(x.card)).map(x => x.id) : [],
        ...(part ? { part, from: 0, last } : {}),
        students: c.students.map(x => ({ id: x.id, name: x.name, card: x.card })), questions: questions.map(x => prep(x, d)) });
    });
  }
  live.applied.clear(); live.lastCmd = null; live.lastControl = '';
  scrollTo(0, 0);
}

async function endRun({ keepView = false } = {}) {
  const s = running(); if (!s) return;
  const st = stats(s), nx = s.part ? nextPart(s) : 0;
  // Abschnitte (seit 2.51.0): Kommt noch ein Abschnitt, wird nur pausiert – auf Wunsch gleich ganz beenden
  let whole = !nx;
  if (!(await new Promise(res => { let ok = false; const d = dialog({ title: nx ? `Abschnitt ${s.part} beenden` : 'Quiz beenden', submit: nx ? 'Pausieren' : 'Beenden',
    body: nx ? `<p>Das Quiz pausiert bis <b>Abschnitt ${nx}</b>. Die Punkte bleiben stehen; Podium und Ergebnis kommen nach dem letzten Abschnitt.</p><label class="check"><input type="checkbox" name="whole"> Quiz jetzt ganz beenden und auswerten</label>`
      : `<p>${st.answered ? `Die Ergebnisse (${st.answered} Antworten) werden unter „Ergebnisse“ gespeichert.` : 'Es wurden noch keine Antworten erfasst. Das Quiz wird ohne Ergebnis beendet.'}</p>`,
    onSubmit: fd => { ok = true; if (fd?.get?.('whole') === 'on') whole = true; res(true); } }); d.el.addEventListener('close', () => { if (!ok) res(false); }); }))) return;
  scanner?.close();
  stopScanPoll();
  account.liveClear().catch(() => {});
  live.lastControl = '';
  if (!whole) {
    hintFor = '';
    if (!keepView) partDoneId = s.id;
    store.update(x => { const ses = x.quiz.sessions.find(y => y.id === s.id); if (ses) { ses.paused = true; ses.reveal = false; } });
    toast(`Abschnitt ${s.part} geschafft – weiter mit Abschnitt ${nx}.`);
    if (!keepView) scrollTo(0, 0);
    return;
  }
  const showPodium = st.answered && (sdiff(s).podium ? ranking(s).places.length : st.pct !== null);
  if (showPodium && !keepView) podiumId = s.id;
  else if (!keepView && document.body.classList.contains('presenting')) toggleFullscreen();
  store.update(x => {
    const ses = x.quiz.sessions.find(y => y.id === s.id); if (!ses) return;
    if (!st.answered) x.quiz.sessions.splice(x.quiz.sessions.indexOf(ses), 1); else { ses.done = true; ses.reveal = false; delete ses.paused; }
  });
  toast(st.answered ? 'Quiz beendet – Ergebnis gespeichert.' : 'Quiz beendet.');
  if (!keepView) scrollTo(0, 0);
}
// Pausierten Durchgang ohne weitere Abschnitte auswerten (Podium wie nach dem letzten Abschnitt)
function finishPaused(id, { keepView = false } = {}) {
  const s = Q().sessions.find(x => x.id === id && x.paused && !x.done); if (!s) return;
  const st = stats(s);
  if (st.answered && !keepView && (sdiff(s).podium ? ranking(s).places.length : st.pct !== null)) podiumId = s.id;
  partDoneId = null;
  store.update(x => { const ses = x.quiz.sessions.find(y => y.id === id); if (!ses) return; if (!st.answered) x.quiz.sessions.splice(x.quiz.sessions.indexOf(ses), 1); else { delete ses.paused; ses.done = true; } });
}
// Nächsten Abschnitt eines pausierten Durchgangs starten (Klasse und Fragensatz werden mitgewählt)
function resumePaused(id) {
  const s = Q().sessions.find(x => x.id === id && x.paused && !x.done), nx = s && nextPart(s); if (!s) return false;
  if (!nx) { finishPaused(id); return false; }
  store.update(x => { if (x.quiz.classes.some(c => c.id === s.classId)) x.quiz.activeClassId = s.classId; x.quiz.activeSetId = s.setId; });
  partDoneId = null;
  start(false, nx);
  return true;
}

function setAbsent(studentId, on) {
  const s = running(); if (!s) return;
  const off = absentFor(s.classId); on ? off.add(studentId) : off.delete(studentId);
  updateRun(x => { x.absent ||= []; if (!on) x.absent = x.absent.filter(y => y !== studentId); else if (!x.absent.includes(studentId)) x.absent.push(studentId); });
}
// „+“ auf dem Startbildschirm: fehlende Kinder wieder dazunehmen oder ein Kind neu aufnehmen (nur für dieses Quiz,
// mit der nächsten freien Karte)
function lobbyAddDialog() {
  const s = running(); if (!s) return;
  const off = s.students.filter(x => s.absent?.includes(x.id)).sort((a, b) => a.card - b.card);
  const next = Math.max(0, ...s.students.map(x => x.card)) + 1, free = next <= ANIMALS.length;
  // seit 2.60.4 ohne Namen: Ein neues Kind bekommt einfach das nächste Tier (Lehrkraft 11.12.2026)
  const addNext = () => { updateRun(x => { x.students.push({ id: uid(), name: ANIMALS[next - 1], card: next }); }); toast(`Neu dabei: Karte ${next} (${ANIMALS[next - 1]}).`); };
  if (!off.length) return free ? addNext() : toast('Alle Karten sind vergeben.', { kind: 'warn' });
  dialog({ title: 'Kind hinzufügen', submit: free ? `Neu: ${ANIMALS[next - 1]} (Karte ${next})` : null, cancel: 'Schließen', body: `
    <p class="muted small-text">Fehlt laut Liste – antippen, wenn es doch da ist:</p><div class="ql-pick">${off.map(x => `<button type="button" class="btn ghost" data-back="${esc(x.id)}">${sym(x.card, '1.4em')} ${esc(x.name)} <small class="muted">Karte ${x.card}</small></button>`).join('')}</div>
    ${free ? `<p class="muted small-text">Oder ein neues Kind: Es bekommt Karte ${next} (${esc(ANIMALS[next - 1])}) – nur für dieses Quiz.</p>` : '<p class="muted small-text">Alle Karten sind vergeben.</p>'}`,
    onOpen: (el, close) => el.querySelectorAll('[data-back]').forEach(btn => btn.onclick = () => { setAbsent(btn.dataset.back, false); close(); }),
    onSubmit: () => addNext() });
}
function tileDialog(studentId) {
  const s = running(); if (!s) return;
  const stu = s.students.find(x => x.id === studentId), q = s.questions[s.index], cur = q.answers[studentId], mine = { options: optsFor(s, q, studentId) };
  const d = dialog({ title: `${stu.name} (Karte ${stu.card})`, submit: null, cancel: 'Schließen', body: `
    <p class="muted small-text">Antwort von Hand setzen, z. B. wenn die Karte fehlt.</p>
    <div class="answer-pick">${mine.options.map((o, i) => `<button type="button" class="btn ${cur === i ? 'primary' : 'ghost'}" data-a="${i}">${esc(optLabel(mine, i))}</button>`).join('')}
    <button type="button" class="btn ghost" data-a="-1">Keine Antwort</button>
    <button type="button" class="btn ghost" data-a="absent">${s.absent?.includes(studentId) ? 'Ist doch da' : 'Fehlt heute (zählt nicht mit)'}</button></div>`,
    onOpen: (el, close) => el.querySelectorAll('[data-a]').forEach(btn => btn.onclick = () => {
      if (btn.dataset.a === 'absent') {
        const off = absentFor(s.classId), now = !s.absent?.includes(studentId);
        now ? off.add(studentId) : off.delete(studentId);
        updateRun(x => { x.absent ||= []; if (!now) x.absent = x.absent.filter(y => y !== studentId); else if (!x.absent.includes(studentId)) x.absent.push(studentId); });
        return close();
      }
      const a = Number(btn.dataset.a);
      updateRun(x => { const qq = x.questions[x.index]; if (a < 0) delete qq.answers[studentId]; else qq.answers[studentId] = a; });
      close();
    }) });
  return d;
}

// ======================================================================
// Scannen
// ======================================================================
function localProvider() {
  return {
    state() {
      const s = running(); if (!s) return null;
      const q = s.questions[s.index], byCard = {};
      s.students.forEach(x => { if (q.answers[x.id] !== undefined) byCard[x.card] = q.answers[x.id]; });
      return { sessionId: s.id, title: s.className, index: s.index, total: s.questions.length, text: q.text, options: q.options, reveal: s.reveal, roster: present(s).map(x => ({ card: x.card, name: x.name })), answers: byCard };
    },
    answer(card, idx) { updateRun(s => { const stu = s.students.find(x => x.card === card); if (stu) s.questions[s.index].answers[stu.id] = idx; }); },
    command(c) { if (c === 'reveal') updateRun(s => setReveal(s, !s.reveal)); else go(c === 'next' ? 1 : -1); },
    subscribe(fn) { return store.subscribe(fn); },
  };
}
async function scanLocal() {
  if (scanner) return;
  scanner = { close() {} };
  scanner = await openScanner(localProvider(), { onClose: () => { scanner = null; } }) || null;
}

// Handy scannt für ein Quiz, das auf einem anderen Gerät (Beamer-PC) läuft
function remoteProvider() {
  let ctrl = live.remote, mine = {}, cmd = null, pushT = null, poll = null, missing = 0, beat = 0;
  const subs = new Set(), notify = () => subs.forEach(fn => fn());
  const names = () => {
    const ses = Q().sessions.find(x => x.id === ctrl?.sessionId), c = Q().classes.find(x => x.id === ctrl?.classId);
    return new Map((ses?.students || c?.students || []).map(x => [x.card, x.name]));
  };
  const push = () => { clearTimeout(pushT); if (ctrl) pushT = setTimeout(() => { if (ctrl) account.livePut('scans', { v: 1, sessionId: ctrl.sessionId, answers: mine, cmd, at: Date.now() }).catch(() => {}); }, 150); };
  const tick = async () => {
    try {
      const c = await account.liveGet('control');
      if (!c || c.ended || c.sessionId !== ctrl?.sessionId) { if (++missing >= 2 || (c && c.sessionId !== ctrl?.sessionId)) { ctrl = null; clearTimeout(pushT); notify(); toast('Das Quiz wurde am anderen Gerät beendet.'); return; } }
      else { missing = 0; const changed = JSON.stringify(c) !== JSON.stringify(ctrl); ctrl = c; if (changed) notify(); if (++beat % 3 === 0) push(); }
    } catch {}
    poll = setTimeout(tick, 1000);
  };
  poll = setTimeout(tick, 1000);
  push(); // meldet dem Beamer-Gerät: Handy ist verbunden
  return {
    state() {
      if (!ctrl) return null;
      const nm = names(), qid = ctrl.question.id;
      return { sessionId: ctrl.sessionId, title: ctrl.className, index: ctrl.index, total: ctrl.total, text: ctrl.question.text, options: ctrl.question.options, reveal: ctrl.reveal,
        roster: ctrl.cards.map(card => ({ card, name: nm.get(card) || `Karte ${card}` })), answers: { ...(ctrl.answers || {}), ...(mine[qid] || {}) } };
    },
    answer(card, idx) { const qid = ctrl.question.id; (mine[qid] ||= {})[card] = idx; push(); notify(); },
    command(c) { cmd = { id: uid(), type: c }; push(); },
    subscribe(fn) { subs.add(fn); return () => { subs.delete(fn); if (!subs.size) { clearTimeout(poll); clearTimeout(pushT); } }; },
  };
}
async function scanRemote() {
  if (scanner || !live.remote) return;
  scanner = { close() {} };
  scanner = await openScanner(remoteProvider(), { onClose: () => { scanner = null; pollHome(); } }) || null;
}

// ======================================================================
// Live-Abgleich zwischen Beamer-Gerät und Handy (nur mit Konto)
// ======================================================================
async function pollHome() {
  if (!root || running() || scanner || !account.loggedIn() || document.visibilityState !== 'visible') return;
  try {
    const c = await account.liveGet('control');
    const next = c && !c.ended && c.device !== DEVICE && Date.now() - (c.at || 0) < 6 * 3600e3 ? c : null;
    const changed = JSON.stringify(next && [next.sessionId, next.index, next.total, next.className]) !== JSON.stringify(live.remote && [live.remote.sessionId, live.remote.index, live.remote.total, live.remote.className]);
    live.remote = next;
    if (changed && root && !running()) drawHome();
  } catch {}
}

let controlT = null;
function syncControl(s) {
  if (!account.loggedIn()) return;
  const q = s.questions[s.index], answers = {};
  s.students.forEach(x => { if (q.answers[x.id] !== undefined) answers[x.card] = q.answers[x.id]; });
  const payload = { v: 1, device: DEVICE, sessionId: s.id, classId: s.classId, className: s.className, index: s.index, total: s.questions.length, reveal: s.reveal,
    question: { id: q.id, text: q.text, options: q.options }, cards: present(s).map(x => x.card), answers };
  const key = JSON.stringify(payload);
  if (key === live.lastControl) return;
  live.lastControl = key;
  clearTimeout(controlT);
  controlT = setTimeout(() => account.livePut('control', { ...payload, at: Date.now() }).then(() => { live.error = ''; }).catch(() => { live.error = 'Live-Verbindung gestört'; live.lastControl = ''; }), 120);
}
function startScanPoll() {
  if (live.scanTimer || !account.loggedIn()) return;
  clearInterval(live.keep);
  const tick = async () => {
    const cur = running();
    if (!cur) { live.scanTimer = null; return; }
    try {
      const p = await account.liveGet('scans');
      if (p && p.sessionId === cur.id) applyScans(cur, p);
    } catch {}
    if (live.scanTimer) live.scanTimer = setTimeout(tick, 1500);
  };
  live.scanTimer = setTimeout(tick, 300);
  // Bei abgelaufenem Zeitstempel wenigstens einmal pro Minute erneut senden, damit das Handy das Quiz findet
  live.keep = setInterval(() => { live.lastControl = ''; const r = running(); if (r) syncControl(r); }, 60000);
}
function stopScanPoll() { clearTimeout(live.scanTimer); live.scanTimer = null; clearInterval(live.keep); }

function applyScans(s, p) {
  const wasConnected = Date.now() - live.phoneAt < 8000;
  if (p.at && p.at !== live.lastScanAt) { live.lastScanAt = p.at; live.phoneAt = Date.now(); }
  const changes = [];
  for (const [qid, map] of Object.entries(p.answers || {})) for (const [card, idx] of Object.entries(map)) {
    const key = qid + ':' + card;
    if (live.applied.get(key) === idx) continue; // schon übernommen (Korrekturen am PC bleiben bestehen)
    live.applied.set(key, idx); changes.push([qid, Number(card), idx]);
  }
  const cmd = p.cmd && p.cmd.id !== live.lastCmd ? p.cmd : null;
  if (cmd) live.lastCmd = cmd.id;
  if (changes.length) updateRun(x => { for (const [qid, card, idx] of changes) { const q = x.questions.find(y => y.id === qid), stu = x.students.find(y => y.card === card); if (q && stu && idx >= 0 && idx < q.options.length) q.answers[stu.id] = idx; } });
  if (cmd) { if (cmd.type === 'reveal') updateRun(x => setReveal(x, !x.reveal)); else if (cmd.type === 'next' || cmd.type === 'prev') go(cmd.type === 'next' ? 1 : -1); }
  if (!changes.length && !cmd && wasConnected !== (Date.now() - live.phoneAt < 8000)) draw();
}

// ======================================================================
// Klassen
// ======================================================================
function classesDialog() {
  const q = Q();
  dialog({ title: 'Quiz-Klassen', submit: null, cancel: 'Schließen', body: `
    <ul class="manage-list">${q.classes.map(c => `<li><span class="name"><b>${esc(c.name)}</b> <small class="muted">${c.count} Kinder · ${esc(ANIMALS[0])} bis ${esc(ANIMALS[c.count - 1])}</small></span>
      <button type="button" class="icon-btn sm" data-m="edit" data-id="${esc(c.id)}" title="Name oder Kinderzahl ändern" aria-label="Bearbeiten">${icon('edit', 15)}</button>
      <button type="button" class="icon-btn sm" data-m="del" data-id="${esc(c.id)}" title="Löschen" aria-label="Löschen">${icon('trash', 15)}</button></li>`).join('') || '<li class="muted">Noch keine Klasse.</li>'}</ul>
    <button type="button" class="btn primary full" data-m="new">${icon('plus')} Neue Klasse</button>`,
    onOpen: (el, close) => el.querySelectorAll('[data-m]').forEach(b => b.onclick = async () => {
      const id = b.dataset.id, c = Q().classes.find(x => x.id === id);
      if (b.dataset.m === 'new') { close(); return classDialog(); }
      if (b.dataset.m === 'edit') { close(); return classEditDialog(c); }
      close();
      const n = Q().sessions.filter(x => x.done && x.classId === id).length;
      // Seit 1.23.0 gehen die Ergebnisse der Klasse mit (laufende Quiz bleiben unberührt)
      if (await confirmDialog('Klasse löschen', `Die Quiz-Klasse „${c.name}“ löschen? ${n ? `${n === 1 ? 'Ihr gespeichertes Ergebnis wird' : 'Ihre ' + n + ' gespeicherten Ergebnisse werden'} ebenfalls gelöscht, die Rangliste entfällt.` : 'Die Rangliste der Klasse entfällt.'} Ihre Fragensätze bleiben und stehen danach ohne Klasse da.`)) {
        store.update(s => { s.quiz.classes = s.quiz.classes.filter(x => x.id !== id); s.quiz.sessions = s.quiz.sessions.filter(x => !(x.done && x.classId === id)); s.quiz.sets.forEach(t => { if (t.classId === id) t.classId = ''; }); if (s.quiz.activeClassId === id) s.quiz.activeClassId = s.quiz.classes[0]?.id ?? null; });
        toast(n ? `Klasse und ${n === 1 ? '1 Ergebnis' : n + ' Ergebnisse'} gelöscht.` : 'Klasse gelöscht.');
      }
    }) });
}
const countField = (n = 16) => `<label class="field">Anzahl Kinder <small class="muted">(Karte 1 bis ${CARD_COUNT})</small><input name="count" type="number" class="input" min="1" max="${CARD_COUNT}" value="${n}" inputmode="numeric" required></label>`;
const readCount = fd => { const n = Math.round(Number(fd.get('count'))); if (!(n >= 1 && n <= CARD_COUNT)) throw new Error(`Bitte eine Anzahl von 1 bis ${CARD_COUNT} eingeben.`); return n; };
function classDialog() {
  // Seit 2.0.0: aus einer Lerngruppe übernehmen – nur Name und Kinderzahl, nie die Vornamen
  const lgs = groups.list().filter(g => g.students.length && !Q().classes.some(c => c.id === g.id || c.name === g.name));
  dialog({ title: 'Neue Quiz-Klasse', submit: 'Anlegen', body: `
    ${lgs.length ? `<label class="field">Aus Lerngruppe <small class="muted">– übernimmt nur Name und Kinderzahl</small><select name="lg" class="select"><option value="">– frei eingeben –</option>${lgs.map(g => `<option value="${esc(g.id)}">${esc(g.name)} (${Math.min(g.students.length, CARD_COUNT)} Kinder)</option>`).join('')}</select></label>` : ''}
    <label class="field">Name der Klasse<input name="name" class="input" maxlength="60" placeholder="z. B. Technik 6"></label>
    ${countField(16)}
    <p class="muted small-text">Die Kinder bekommen die Karten 1 bis zur Anzahl mit festem Tier (1 Adler, 2 Biber, 3 Dachs …). Bei weniger Kindern fallen die letzten Tiere weg. Vornamen kommen nicht ins Quiz – wer welches Tier ist, notierst du auf dem Zuordnungsblatt.</p>`,
    onOpen: el => {
      const sel = el.querySelector('[name=lg]'); if (!sel) return;
      sel.onchange = () => { const g = lgs.find(x => x.id === sel.value); if (!g) return; el.querySelector('[name=name]').value = g.name; el.querySelector('[name=count]').value = Math.min(g.students.length, CARD_COUNT); };
    },
    onSubmit: fd => {
      const g = lgs.find(x => x.id === fd.get('lg'));
      const name = String(fd.get('name')).trim() || g?.name || '', count = readCount(fd);
      if (!name) throw new Error('Bitte einen Namen eingeben.');
      const id = g ? g.id : uid(), c = { id, name, demo: false, count, resetAt: 0, students: store.quizStudents(id, count) };
      store.update(s => { s.quiz.classes.push(c); s.quiz.activeClassId = c.id; });
      toast(`Klasse angelegt: Karten 1 bis ${count} (${ANIMALS[0]} bis ${ANIMALS[count - 1]}).`);
    } });
}
// Hinweis, wenn die verknüpfte Lerngruppe (gleiche Kennung oder gleicher Name) eine andere Kinderzahl hat
function linkNote(c) {
  const g = groups.groupOfQuiz(c); if (!g) return '';
  const n = Math.min(g.students.length, CARD_COUNT);
  return n && n !== c.count ? `<p class="notice small-text">Die Lerngruppe „${esc(g.name)}“ hat ${n} Kinder, hier sind es ${c.count} Karten. <button class="link" data-act="class-sync" data-n="${n}">Auf ${n} Karten setzen</button></p>` : '';
}
// Ein Kind dazu: Die Klasse bekommt die nächste Karte mit ihrem festen Tier (bisherige Tiere bleiben)
function addStudent(c) {
  if (!c) return;
  if (c.count >= CARD_COUNT) return toast(`Mehr als ${CARD_COUNT} Karten gibt es nicht.`, { kind: 'warn' });
  const count = c.count + 1;
  store.update(s => { const k = s.quiz.classes.find(x => x.id === c.id); if (!k) return; k.count = count; k.students = store.quizStudents(k.id, count, k.students); k.demo = false; });
  toast(`Karte ${count} hinzugefügt: ${ANIMALS[count - 1]}.`);
}
function classEditDialog(c) {
  if (!c) return;
  dialog({ title: `Klasse ${c.name}`, submit: 'Speichern', body: `
    <label class="field">Name<input name="name" class="input" value="${esc(c.name)}" maxlength="60" required></label>
    ${countField(c.count)}
    <p class="muted small-text">Wird die Anzahl größer, kommen die nächsten Tiere dazu; wird sie kleiner, fallen die letzten weg. Frühere Ergebnisse bleiben gespeichert. Einzelne Kinder fügst du auch mit „+“ bei „Klasse &amp; Karten“ hinzu.</p>`,
    onSubmit: fd => {
      const name = String(fd.get('name')).trim(), count = readCount(fd);
      if (!name) throw new Error('Bitte einen Namen eingeben.');
      store.update(s => { const k = s.quiz.classes.find(x => x.id === c.id); if (!k) return; k.name = name; k.count = count; k.students = store.quizStudents(k.id, count, k.students); k.demo = false; });
    } });
}

// ======================================================================
// Rangliste je Klasse: alle beendeten Quiz seit dem letzten „Neu beginnen“, sortiert nach Anteil richtig
// ======================================================================
const sessTime = x => x.at || Date.parse(`${x.date}T00:00:00`) || 0;
const rankSessions = c => Q().sessions.filter(x => x.done && x.classId === c.id && sessTime(x) >= (c.resetAt || 0));
function classRanking(c) {
  const ses = rankSessions(c).slice().sort((a, b) => sessTime(a) - sessTime(b)), rows = new Map();
  for (let n = 1; n <= c.count; n++) rows.set(n, { card: n, name: ANIMALS[n - 1], quizzes: 0, right: 0, asked: 0, last: null, before: [0, 0] });
  for (const x of ses) {
    const graded = gradedOf(x);
    if (!graded.length) continue;
    for (const stu of x.students) {
      const r = rows.get(stu.card); if (!r) continue;
      if (x.absent?.includes(stu.id) && !graded.some(q => q.answers[stu.id] !== undefined)) continue;
      const t = tally(x, stu.id, graded);
      // Eigener Fortschritt: letztes Quiz im Vergleich zu allen davor
      r.before = [r.right, r.asked]; r.last = t.asked ? t.right / t.asked : null;
      r.quizzes++; r.asked += t.asked; r.right += t.right;
    }
  }
  const list = [...rows.values()].map(r => ({ ...r, pct: r.asked ? r.right / r.asked : null, trend: r.last === null || !r.before[1] ? 0 : Math.sign(Math.round((r.last - r.before[0] / r.before[1]) * 100)) }));
  list.sort((a, b) => (b.pct ?? -1) - (a.pct ?? -1) || b.right - a.right || a.card - b.card);
  let place = 0, prev = null;
  list.forEach((r, i) => { const key = r.pct === null ? null : `${r.pct}|${r.right}`; if (key === null) r.place = null; else { if (key !== prev) place = i + 1; prev = key; r.place = place; } });
  return { sessions: ses.length, list };
}
const pctText = r => r.pct === null ? '–' : `${Math.round(r.pct * 100)} %`;
function rankTable(c, limit = 0) {
  const { list } = classRanking(c), rows = limit ? list.filter(r => r.place !== null).slice(0, limit) : list;
  return `<table class="table-std rank-table"><thead><tr><th>Platz</th><th>Tier</th><th>Richtig</th><th>Antworten</th><th>Quiz</th><th title="Letztes Quiz im Vergleich zu den Quiz davor">Zuletzt</th></tr></thead><tbody>${rows.map(r => `
    <tr class="${r.place === 1 ? 'gold' : r.place === 2 ? 'silver' : r.place === 3 ? 'bronze' : ''} ${r.place === null ? 'none' : ''}"><td class="place">${r.place ?? '–'}</td><th>${sym(r.card)} <span>${esc(r.name)}</span> <small class="muted">${r.card}</small></th><td class="pct">${pctText(r)}</td><td>${r.asked ? `${r.right} / ${r.asked}` : '–'}</td><td>${r.quizzes}</td><td class="trend t${r.trend}">${r.last === null ? '–' : `${r.trend > 0 ? '▲' : r.trend < 0 ? '▼' : '='} ${Math.round(r.last * 100)} %`}</td></tr>`).join('')}</tbody></table>`;
}
function rankCard(c) {
  const { sessions, list } = classRanking(c), any = list.some(r => r.place !== null);
  return `<div class="card">
    <div class="card-head small"><h3>${icon('trophy', 16)} Rangliste · ${esc(c.name)}</h3>
      <div class="tools">${any ? `<button class="btn ghost sm" data-act="rank-show">${icon('expand', 15)} Zeigen</button><button class="icon-btn sm" data-act="rank-csv" title="Als Tabelle (CSV)" aria-label="Als Tabelle (CSV)">${icon('download', 15)}</button>` : ''}
      <button class="icon-btn sm" data-act="rank-reset" title="Neu beginnen" aria-label="Rangliste neu beginnen">${icon('reset', 15)}</button></div></div>
    ${any ? `<div class="table-scroll">${rankTable(c, 5)}</div><p class="muted small-text">Sortiert nach Anteil richtiger Antworten; bei Gleichstand zählen mehr richtige Antworten. ${sessions} Quiz${c.resetAt ? ` seit ${esc(displayDate(new Date(c.resetAt).toISOString().slice(0, 10)))}` : ''}. „Zeigen“ öffnet die ganze Liste.</p>`
      : `<p class="muted small-text">Noch keine Quiz mit richtiger Antwort${c.resetAt ? ' seit dem Neubeginn' : ''}. Nach jedem beendeten Quiz wächst die Rangliste der Klasse.</p>`}
  </div>`;
}
function drawRanking(c) {
  const { sessions } = classRanking(c);
  root.innerHTML = `
  <section class="page quiz quiz-rank">
    <div class="run-head">
      <div><p class="eyebrow">Kartenquiz · ${esc(c.name)} · ${sessions} Quiz</p><h1>Rangliste<span class="dot">.</span></h1></div>
      <div class="tools">
        <button class="icon-btn" data-act="present" title="Vollbild" aria-label="Vollbild">${icon(document.body.classList.contains('presenting') ? 'shrink' : 'expand')}</button>
        <button class="btn primary sm" data-act="rank-close">${icon('check', 16)} Fertig</button>
      </div>
    </div>
    <div class="card"><div class="table-scroll">${rankTable(c)}</div></div>
  </section>`;
}
function rankCsv(c) {
  if (!c) return;
  const { list } = classRanking(c);
  const lines = [['Platz', 'Karte', 'Tier', 'Anteil richtig', 'Richtig', 'Antworten', 'Quiz', 'Letztes Quiz'], ...list.map(r => [r.place ?? '', r.card, r.name, r.pct === null ? '' : Math.round(r.pct * 100) + ' %', r.right, r.asked, r.quizzes, r.last === null ? '' : Math.round(r.last * 100) + ' %'])];
  downloadFile(`Rangliste-${c.name}-${todayISO()}.csv`.replace(/[\\/:*?"<>|]/g, '_'), '﻿' + lines.map(l => l.join(';')).join('\r\n'), 'text/csv;charset=utf-8');
}
async function rankReset(c) {
  if (!c) return;
  if (!(await confirmDialog('Rangliste neu beginnen', `Die Rangliste von „${c.name}“ ab jetzt neu zählen? Die bisherigen Ergebnisse bleiben unter „Ergebnisse“ gespeichert.`, 'Neu beginnen'))) return;
  store.update(s => { const k = s.quiz.classes.find(x => x.id === c.id); if (k) k.resetAt = Date.now(); });
  toast('Die Rangliste beginnt neu.');
}

// ======================================================================
// Fragensätze und Fragen
// ======================================================================
function setDialog(t) {
  const q = Q(), c = cls(), cur = t ? t.classId : (c?.id ?? '');
  const className = id => (id === ALL ? 'alle Klassen' : q.classes.find(x => x.id === id)?.name || '');
  dialog({ title: t ? 'Fragensatz bearbeiten' : 'Neuer Fragensatz', submit: 'Speichern', body: `
    <label class="field">Titel<input name="title" class="input" value="${esc(t?.title || '')}" maxlength="80" placeholder="z. B. Werkzeugkunde – Wiederholung" required></label>
    <label class="field">Klasse <small class="muted">(nur dort erscheint der Fragensatz)</small><select name="classId" class="select">
      ${cur ? '' : '<option value="" selected>Bitte wählen …</option>'}
      ${q.classes.map(x => `<option value="${esc(x.id)}" ${x.id === cur ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}
      <option value="${ALL}" ${cur === ALL ? 'selected' : ''}>Alle Klassen (bewusst freigeben)</option></select></label>
    <details class="q-diff" ${t?.diff ? 'open' : ''}><summary>Differenzierung dieses Fragensatzes</summary>
      <label class="check"><input type="radio" name="own" value="" ${t?.diff ? '' : 'checked'}> Allgemeine Einstellung verwenden <small class="muted">(${esc(diffSummary())})</small></label>
      <label class="check"><input type="radio" name="own" value="1" ${t?.diff ? 'checked' : ''}> Eigene Einstellung – gilt bei jedem Start dieses Fragensatzes, auch aus einer Stunde:</label>
      <div class="own-diff">${diffFields(t?.diff ? { ...DIFF0, ...t.diff } : diff())}</div>
    </details>
    ${t ? `<div class="tools"><button type="button" class="btn ghost sm" data-m="copy" title="Legt eine Kopie für die oben gewählte Klasse an">Kopie für gewählte Klasse</button><button type="button" class="btn ghost sm" data-m="export">${icon('download', 15)} Exportieren</button><button type="button" class="btn ghost sm danger-text" data-m="del">${icon('trash', 15)} Löschen</button></div>` : ''}`,
    onOpen: (el, close) => {
      el.querySelector('[data-m=copy]')?.addEventListener('click', () => {
        const classId = el.querySelector('[name=classId]').value; if (!classId) return toast('Bitte zuerst eine Klasse wählen.', { kind: 'warn' });
        close(); const copy = { ...structuredClone(t), id: uid(), demo: false, classId, title: (classId === t.classId ? t.title + ' (Kopie)' : t.title).slice(0, 80) }; copy.questions.forEach(x => { x.id = uid(); });
        store.update(s => { s.quiz.sets.push(copy); if (fits(copy, s.quiz.activeClassId)) s.quiz.activeSetId = copy.id; });
        toast(`Kopie für ${classId === ALL ? 'alle Klassen' : '„' + className(classId) + '“'} angelegt.`);
      });
      el.querySelector('[data-m=export]')?.addEventListener('click', () => downloadFile(`Fragensatz-${t.title}.json`.replace(/[\\/:*?"<>|]/g, '_'), exportSets([t])));
      el.querySelector('[data-m=del]')?.addEventListener('click', async () => { close(); if (await confirmDialog('Fragensatz löschen', `„${t.title}“ mit ${t.questions.length} Frage(n) löschen? Gespeicherte Ergebnisse bleiben erhalten.`)) store.update(s => { s.quiz.sets = s.quiz.sets.filter(x => x.id !== t.id); }); });
    },
    onSubmit: fd => {
      const title = String(fd.get('title')).trim(); if (!title) throw new Error('Bitte einen Titel eingeben.');
      const classId = String(fd.get('classId') || '');
      if (!classId) throw new Error(q.classes.length ? 'Bitte eine Klasse wählen (oder bewusst „Alle Klassen“).' : 'Bitte zuerst eine Klasse anlegen (oder bewusst „Alle Klassen“ wählen).');
      if (t) {
        const own = fd.get('own') === '1' ? readDiff(fd) : null;
        store.update(s => { const x = s.quiz.sets.find(y => y.id === t.id); x.title = title; x.classId = classId; if (own) x.diff = own; else delete x.diff; });
        if (c && !fits({ classId }, c.id)) toast(`„${title}“ gehört jetzt zu „${className(classId)}“ und erscheint nur noch dort.`);
      } else {
        const n = { id: uid(), title, classId, questions: [], ...(fd.get('own') === '1' ? { diff: readDiff(fd) } : {}) }; store.update(s => { s.quiz.sets.push(n); if (fits(n, s.quiz.activeClassId)) s.quiz.activeSetId = n.id; });
        if (c && !fits(n, c.id)) toast(`Fragensatz für „${className(classId)}“ angelegt – wechsle die Klasse, um Fragen einzugeben.`);
        else setTimeout(() => questionDialog(qset()), 50);
      }
    } });
}

// ---------- Fragensätze als Datei: nur Texte (Bilder liegen auf dem Gerät und werden nicht mitgegeben)
const SETS_KIND = 'quiz-sets';
function exportSets(sets) {
  return JSON.stringify({ app: 'KlassenKompass', kind: SETS_KIND, v: 1, sets: sets.map(t => ({ title: t.title, ...(t.diff ? { diff: t.diff } : {}),
    questions: t.questions.map(x => ({ text: x.text, options: x.options, correct: x.correct === null ? null : LETTERS[x.correct], ...(x.part ? { part: x.part } : {}), ...(x.bonus ? { bonus: true } : {}), ...(x.tag ? { tag: x.tag } : {}), ...(x.hint ? { hint: x.hint } : {}),
      ...(x.g ? { g: { ...(x.g.text ? { text: x.g.text } : {}), options: x.g.options, correct: x.g.correct === null ? null : LETTERS[x.g.correct] } } : {}) })) })) }, null, 2);
}
// Fragensätze lesen: js/importformat.js (parseSets bleibt hier erreichbar). Importiert wird im gemeinsamen Dialog (js/importer.js).
export { parseSets } from './importformat.js';
// Übernimmt geprüfte Fragensätze. classId: Klasse für Sätze ohne eigene Angabe; className im Satz (aus der Datei) hat Vorrang.
export function applySets(sets, classId = Q().activeClassId ?? '') {
  const titles = new Set(Q().sets.map(x => x.title));
  const out = sets.map(({ className, ...t }) => {
    const base = t.title; let n = 2; while (titles.has(t.title)) t.title = `${base} (${n++})`.slice(0, 80); titles.add(t.title);
    const own = className === '*' ? '*' : className ? Q().classes.find(c => c.name.toLowerCase() === className.toLowerCase())?.id : null;
    return { ...t, classId: own ?? classId ?? '' };
  });
  // Bilder als data:-URL (seit 2.21.0): erst ohne Bild speichern, dann auf dem Gerät ablegen und die Kennung eintragen
  const todo = [];
  out.forEach(t => t.questions.forEach(q => { if (typeof q.img === 'string' && q.img.startsWith('data:')) { todo.push({ set: t.id, q: q.id, data: q.img }); delete q.img; } }));
  store.update(s => {
    s.quiz.sets.push(...out);
    const show = out.find(t => fits(t, s.quiz.activeClassId)); if (show) s.quiz.activeSetId = show.id;
  });
  if (todo.length) (async () => {
    let bad = 0;
    for (const x of todo) {
      try { const img = await images.fromDataUrl(x.data); store.update(s => { const q = s.quiz.sets.find(t => t.id === x.set)?.questions.find(y => y.id === x.q); if (q) q.img = img; }); }
      catch { bad++; }
    }
    if (bad) toast(`${bad === 1 ? 'Ein Bild' : bad + ' Bilder'} ließ${bad === 1 ? '' : 'en'} sich nicht übernehmen.`, { kind: 'warn' });
  })();
  return out;
}
function questionDialog(t, index = -1) {
  if (!t) return;
  const old = index >= 0 ? t.questions[index] : null;
  let type = !old ? 'abcd' : old.options.length === 2 && old.options[0] === 'Richtig' && old.options[1] === 'Falsch' && !old.optImgs ? 'tf' : ({ 4: 'abcd', 3: 'abc', 2: 'ab' })[old.options.length];
  let opts = old ? [...old.options] : ['', '', '', ''], correct = old ? old.correct : null;
  // Bilder: Frage und je Antwort eine Kennung (leer = kein Bild)
  let qImg = old?.img || '';
  const optImgs = Array.from({ length: 4 }, (_, i) => old?.optImgs?.[i] || '');
  const slot = (key, id) => `<div class="img-slot ${id ? 'has' : ''}" data-slot="${key}">${id ? `${images.imgTag(id, 'img-thumb')}<button type="button" class="icon-btn xs" data-img-del="${key}" title="Bild entfernen" aria-label="Bild entfernen">${icon('x', 14)}</button>`
    : `<label class="btn ghost sm img-pick" title="Bild wählen, fotografieren oder mit Strg+V einfügen">${icon('camera', 15)} Bild<input type="file" accept="image/*" data-img-file="${key}" hidden></label>`}</div>`;
  const optHtml = () => {
    const n = TYPES[type].n;
    return Array.from({ length: n }, (_, i) => `<div class="opt-row"><label class="opt-correct" title="Richtige Antwort"><input type="radio" name="correct" value="${i}" ${correct === i ? 'checked' : ''}><span>${LETTERS[i]}</span></label>
      <input name="o${i}" class="input" maxlength="120" value="${esc(type === 'tf' ? ['Richtig', 'Falsch'][i] : opts[i] || '')}" ${type === 'tf' ? 'readonly' : ''} placeholder="Antwort ${LETTERS[i]} (optional)">${type === 'tf' ? '' : slot('o' + i, optImgs[i])}</div>`).join('') +
      `<label class="check"><input type="radio" name="correct" value="" ${correct === null ? 'checked' : ''}> Keine richtige Antwort (Umfrage, Meinung)</label>`;
  };
  dialog({ title: old ? `Frage ${index + 1} bearbeiten` : 'Neue Frage', submit: old ? 'Speichern' : 'Hinzufügen', wide: true, body: `
    <label class="field">Frage<textarea name="text" class="input" rows="3" maxlength="400" placeholder="Was möchtest du fragen?">${esc(old?.text || '')}</textarea></label>
    <div class="q-img-row"><span class="muted small-text">Bild zur Frage (optional) – auch mit Strg+V einfügen</span><div data-qslot>${slot('q', qImg)}</div></div>
    <div class="two"><label class="field">Antwortart<select name="type" class="select">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}" ${k === type ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></label>
    <label class="field">Abschnitt der Stunde <small class="muted">(optional)</small><select name="part" class="select"><option value="0">– ohne –</option>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<option value="${n}" ${(old ? old.part : t.questions[t.questions.length - 1]?.part) === n ? 'selected' : ''}>Abschnitt ${n}</option>`).join('')}</select></label></div>
    <p class="eyebrow">Antworten · Kreis = richtige Antwort · Bild statt oder zusätzlich zum Text möglich</p>
    <div data-opts>${optHtml()}</div>
    <details class="q-diff" ${old?.bonus || old?.tag || old?.hint || old?.g ? 'open' : ''}><summary>Differenzierung (optional)</summary>
      <label class="check"><input type="checkbox" name="bonus" ${old?.bonus ? 'checked' : ''}> Sternchenfrage – zählt nur, wenn sie richtig beantwortet wird</label>
      <div class="two"><label class="field">Thema <small class="muted">(für die Auswertung)</small><input name="tag" class="input" maxlength="40" list="q-tags" value="${esc(old?.tag || '')}" placeholder="z. B. Messen"><datalist id="q-tags">${[...new Set(t.questions.map(x => x.tag).filter(Boolean))].map(v => `<option value="${esc(v)}">`).join('')}</datalist></label>
      <label class="field">Tipp <small class="muted">(im Quiz einblendbar)</small><input name="hint" class="input" maxlength="160" value="${esc(old?.hint || '')}" placeholder="z. B. Denk an die Sägerichtung."></label></div>
      <p class="eyebrow">G-Fassung · zweite, leichtere Fassung derselben Frage${diff().levels ? '' : ' – wird erst gezeigt, wenn „G- und M-Fassung“ eingeschaltet ist'}</p>
      <label class="field">Fragetext G <small class="muted">(leer = gleicher Text)</small><input name="gtext" class="input" maxlength="400" value="${esc(old?.g?.text || '')}"></label>
      ${[0, 1, 2, 3].map(i => `<div class="opt-row"><label class="opt-correct" title="Richtige Antwort der G-Fassung"><input type="radio" name="gcorrect" value="${i}" ${old?.g?.correct === i ? 'checked' : ''}><span>${LETTERS[i]}</span></label><input name="g${i}" class="input" maxlength="120" value="${esc(old?.g?.options[i] || '')}" placeholder="${i < 2 ? `Antwort ${LETTERS[i]}` : `Antwort ${LETTERS[i]} (optional)`}"></div>`).join('')}
      <p class="muted small-text">Die G-Fassung braucht 2 bis 4 Antworten (nicht mehr als die Frage oben) und eine richtige Antwort. Leer lassen = keine G-Fassung. Die Antworten oben sind die M-Fassung.</p>
    </details>
    ${old ? '' : '<label class="check"><input type="checkbox" name="more" checked> Danach gleich die nächste Frage anlegen</label>'}`,
    onOpen: el => {
      const sel = el.querySelector('[name=type]'), wrap = el.querySelector('[data-opts]'), qwrap = el.querySelector('[data-qslot]');
      const keep = () => {
        wrap.querySelectorAll('input[name^=o]').forEach((inp, i) => { if (type !== 'tf') opts[i] = inp.value; });
        const r = wrap.querySelector('[name=correct]:checked'); correct = r && r.value !== '' ? Number(r.value) : null;
      };
      const redraw = () => { keep(); wrap.innerHTML = optHtml(); qwrap.innerHTML = slot('q', qImg); images.hydrate(el); };
      const setImg = (key, id) => { if (key === 'q') qImg = id; else optImgs[Number(key.slice(1))] = id; redraw(); };
      const addFile = async (key, file) => {
        const err = el.querySelector('.form-error');
        try { err.hidden = true; setImg(key, await images.add(file)); }
        catch (e) { err.textContent = e.message; err.hidden = false; }
      };
      sel.onchange = () => { keep(); type = sel.value; if (correct !== null && correct >= TYPES[type].n) correct = null; redraw(); };
      el.addEventListener('change', e => { const k = e.target.dataset?.imgFile; if (k && e.target.files?.[0]) addFile(k, e.target.files[0]); });
      el.addEventListener('click', e => { const k = e.target.closest('[data-img-del]')?.dataset.imgDel; if (k) { e.preventDefault(); setImg(k, ''); } });
      // Einfügen aus der Zwischenablage: in die Antwortzeile mit dem Cursor, sonst zur Frage
      el.addEventListener('paste', e => {
        const file = [...(e.clipboardData?.items || [])].find(x => x.kind === 'file' && x.type.startsWith('image/'))?.getAsFile();
        if (!file) return;
        e.preventDefault();
        const row = document.activeElement?.closest?.('.opt-row'), inp = row?.querySelector('input[name^=o]');
        addFile(inp && type !== 'tf' ? inp.name : 'q', file);
      });
      images.hydrate(el);
    },
    onSubmit: fd => {
      const n = TYPES[fd.get('type')].n, tf = fd.get('type') === 'tf';
      const options = Array.from({ length: n }, (_, i) => String(fd.get('o' + i) || '').trim());
      const oi = tf ? [] : optImgs.slice(0, n);
      const c = fd.get('correct'), q = { id: old?.id || uid(), text: String(fd.get('text') || '').trim(), options, correct: c === null || c === '' ? null : Number(c) };
      if (qImg) q.img = qImg;
      if (oi.some(Boolean)) q.optImgs = oi;
      if (!q.text && !q.img && options.every(o => !o) && !oi.some(Boolean)) throw new Error('Bitte eine Frage, ein Bild oder Antworten eintragen.');
      if (fd.get('bonus') === 'on') q.bonus = true;
      const part = Math.round(Number(fd.get('part')) || 0); if (part >= 1 && part <= 9) q.part = part;
      const tag = String(fd.get('tag') || '').trim().slice(0, 40), hint = String(fd.get('hint') || '').trim().slice(0, 160);
      if (tag) q.tag = tag; if (hint) q.hint = hint;
      // G-Fassung: Antworten lückenlos von A an
      const gAll = [0, 1, 2, 3].map(i => String(fd.get('g' + i) || '').trim()), gN = gAll.findLastIndex(Boolean) + 1;
      if (gN) {
        const gc = fd.get('gcorrect'), g = { text: String(fd.get('gtext') || '').trim().slice(0, 400), options: gAll.slice(0, gN), correct: gc === null || gc === '' ? null : Number(gc) };
        if (gN < 2 || g.options.some(o => !o)) throw new Error('G-Fassung: Bitte mindestens die Antworten A und B ausfüllen, ohne Lücke.');
        if (gN > n) throw new Error(`G-Fassung: höchstens ${n} Antworten – so viele wie die Frage oben (sonst passt die Karte nicht).`);
        if (q.correct === null) throw new Error('G-Fassung: Eine Umfrage ohne richtige Antwort braucht keine zweite Fassung.');
        if (g.correct === null || g.correct >= gN) throw new Error('G-Fassung: Bitte die richtige Antwort markieren.');
        q.g = g;
      }
      store.update(s => { const set = s.quiz.sets.find(x => x.id === t.id); if (old) set.questions[index] = q; else set.questions.push(q); });
      if (!old && fd.get('more') === 'on') setTimeout(() => questionDialog(qset()), 50);
    } });
}

// ======================================================================
// Kartendruck
// ======================================================================
// Ein Kartensatz passt für alle Klassen: Karte n trägt immer dasselbe Tier.
function printDialog() {
  const c = cls(), n = c?.count || 16;
  dialog({ title: 'Antwortkarten drucken', submit: 'Drucken', body: `
    <div class="print-preview">${cardSvg(1, { size: '120', name: ANIMALS[0], animal: true })}<p class="small-text muted">Jede Karte hat ein eigenes Muster und trägt Nummer, Tiersymbol und Tiername. Karte 1 ist in jeder Klasse der Adler, Karte 2 der Biber … – ein Kartensatz reicht für alle Klassen. Die Kinder halten die Karte so, dass der Buchstabe ihrer Antwort oben steht.</p></div>
    <label class="field">Karten pro Seite (A4)<select name="per" class="select"><option value="2" selected>2 – groß, für Räume bis etwa 8 m</option><option value="1">1 – sehr groß, für Halle oder großen Raum</option><option value="4">4 – klein, für kleine Räume</option></select></label>
    <label class="field">Welche Karten<select name="which" class="select"><option value="16" ${n <= 16 ? 'selected' : ''}>Karten 1–16 (${ANIMALS[0]} bis ${ANIMALS[15]})</option><option value="32" ${n > 16 && n <= 32 ? 'selected' : ''}>Karten 1–32 (bis ${ANIMALS[31]})</option><option value="all" ${n > 32 ? 'selected' : ''}>Alle ${CARD_COUNT} Karten</option><option value="range">Bereich …</option></select></label>
    <div class="two" data-range hidden><label class="field">Von<input name="from" type="number" class="input" min="1" max="${CARD_COUNT}" value="1"></label><label class="field">Bis<input name="to" type="number" class="input" min="1" max="${CARD_COUNT}" value="${n}"></label></div>
    <p class="muted small-text">Geht eine Karte verloren, nur diese neu drucken (Bereich wählen). Tipp: auf festes Papier drucken oder laminieren (matte Folie spiegelt weniger). Im Druckdialog „Tatsächliche Größe“ wählen.</p>`,
    onOpen: el => { const w = el.querySelector('[name=which]'), r = el.querySelector('[data-range]'); const sync = () => { r.hidden = w.value !== 'range'; r.style.display = r.hidden ? 'none' : ''; }; w.onchange = sync; sync(); },
    onSubmit: fd => {
      const which = fd.get('which'); let a = 1, b = CARD_COUNT;
      if (which === '16') b = 16; else if (which === '32') b = 32;
      else if (which === 'range') { a = Math.max(1, Math.min(CARD_COUNT, Number(fd.get('from')) || 1)); b = Math.max(a, Math.min(CARD_COUNT, Number(fd.get('to')) || CARD_COUNT)); }
      printCards(Array.from({ length: b - a + 1 }, (_, i) => ({ n: a + i, name: ANIMALS[a + i - 1] })), Number(fd.get('per')));
    } });
}
// Zuordnungsblatt: Nummer, Symbol und Tier sind vorgedruckt, die Kinder tragen nur ihren Namen ein. Bleibt bei der Lehrkraft.
function sheetDialog() {
  const c = cls(), n = c?.count || 16;
  dialog({ title: 'Zuordnungsblatt drucken', submit: 'Drucken', body: `
    <p class="small-text">Auf dem Blatt stehen Nummer, Tiersymbol und Tiername schon. Die Kinder tragen nur Vor- und Nachnamen neben ihrem Tier ein. Das Blatt bleibt bei dir und wird <b>nicht</b> in die App übertragen.</p>
    <label class="field">Klasse (oben auf dem Blatt)<input name="cls" class="input" maxlength="60" value="${esc(c?.name || '')}"></label>
    <label class="field">Tiere<select name="which" class="select"><option value="1" ${n <= 16 ? 'selected' : ''}>1–16 (${ANIMALS[0]} bis ${ANIMALS[15]})</option><option value="2">17–32 (${ANIMALS[16]} bis ${ANIMALS[31]})</option><option value="3" ${n > 16 ? 'selected' : ''}>beide Blätter (1–32)</option></select></label>`,
    onSubmit: fd => {
      const w = fd.get('which'), pages = w === '1' ? [1] : w === '2' ? [17] : [1, 17];
      printSheet(String(fd.get('cls') || '').trim(), pages);
    } });
}
function printSheet(className, starts) {
  document.getElementById('print-cards')?.remove();
  const wrap = document.createElement('div');
  wrap.id = 'print-cards'; wrap.className = 'ps';
  wrap.innerHTML = starts.map(a => `<section class="ps-page">
    <div class="ps-head"><span>Klasse: <b>${esc(className)}</b></span><span>Datum:</span></div>
    <h1>Kartenquiz: Welches Tier bist du?</h1>
    <p>Suche dein Tier (es steht auch auf deiner Antwortkarte) und schreibe deinen Namen daneben.</p>
    <table><thead><tr><th>Nr.</th><th colspan="2">Tier</th><th>Vorname</th><th>Nachname</th></tr></thead><tbody>${Array.from({ length: 16 }, (_, i) => a + i).map(k => `<tr><td class="no">${k}</td><td class="sym">${animalSvg(k, { size: '9mm', title: false })}</td><td class="an">${esc(ANIMALS[k - 1])}</td><td></td><td></td></tr>`).join('')}</tbody></table>
    <p class="ps-foot">Bleibt bei der Lehrkraft – nicht in die App übertragen.</p></section>`).join('');
  document.body.append(wrap); document.body.classList.add('printing-cards');
  const done = () => { wrap.remove(); document.body.classList.remove('printing-cards'); removeEventListener('afterprint', done); };
  addEventListener('afterprint', done);
  setTimeout(() => print(), 60);
}
function printCards(cards, per) {
  document.getElementById('print-cards')?.remove();
  const wrap = document.createElement('div');
  wrap.id = 'print-cards'; wrap.className = 'pc-' + per;
  const pages = [];
  for (let i = 0; i < cards.length; i += per) pages.push(cards.slice(i, i + per));
  wrap.innerHTML = pages.map(p => `<section class="pc-page">${p.map(x => `<div class="pc-cell">${cardSvg(x.n, { name: x.name || '', animal: true })}</div>`).join('')}</section>`).join('');
  document.body.append(wrap); document.body.classList.add('printing-cards');
  const done = () => { wrap.remove(); document.body.classList.remove('printing-cards'); removeEventListener('afterprint', done); };
  addEventListener('afterprint', done);
  setTimeout(() => print(), 60);
}

// ======================================================================
// Ergebnisse
// ======================================================================
function resultDialog(id) {
  const s = Q().sessions.find(x => x.id === id); if (!s) return;
  const st = stats(s), graded = gradedOf(s), d = sdiff(s);
  const rows = s.students.slice().sort((a, b) => a.card - b.card).map(stu => {
    const { right, asked } = tally(s, stu.id, graded);
    if (s.absent?.includes(stu.id) && !s.questions.some(q => q.answers[stu.id] !== undefined)) return `<tr class="absent"><th>${sym(stu.card)} ${esc(stu.name)} <small class="muted">${stu.card}</small></th><td class="none" colspan="${s.questions.length + 1}">fehlte</td></tr>`;
    return `<tr><th>${sym(stu.card)} ${esc(stu.name)} <small class="muted">${stu.card}</small></th>${s.questions.map(q => { const a = q.answers[stu.id]; return `<td class="${a === undefined ? 'none' : q.correct === null ? '' : a === keyFor(s, q, stu.id) ? 'right' : 'miss'}">${a === undefined ? '–' : LETTERS[a]}</td>`; }).join('')}<td class="sum">${graded.length ? `${right}/${asked}` : '–'}</td></tr>`;
  }).join('');
  const share = (q, map) => { const e = Object.entries(map || {}); return q.correct === null || !e.length ? null : Math.round(e.filter(([id, v]) => v === keyFor(s, q, id)).length / e.length * 100); };
  const qpct = q => { const v = share(q, q.answers); return v === null ? '–' : v + ' %'; };
  // Nach Thema: Anteil richtig je Thema und die Tiere, die dort höchstens die Hälfte richtig hatten
  const tags = [...new Set(graded.map(q => q.tag).filter(Boolean))];
  const tagRows = tags.map(tag => {
    const qs = graded.filter(q => q.tag === tag); let right = 0, all = 0; const weak = [];
    for (const stu of s.students) { const t = tally(s, stu.id, qs.filter(q => q.answers[stu.id] !== undefined)); if (!t.asked) continue; right += t.right; all += t.asked; if (t.right * 2 <= t.asked) weak.push(stu); }
    return `<tr><th>${esc(tag)}</th><td>${qs.length}</td><td class="pct">${all ? Math.round(right / all * 100) + ' %' : '–'}</td><td class="weak">${weak.sort((a, b) => a.card - b.card).map(x => `<span>${sym(x.card)} ${esc(x.name)}</span>`).join('') || '–'}</td></tr>`;
  }).join('');
  dialog({ title: `${s.title} · ${s.className}`, submit: null, cancel: 'Schließen', wide: true, body: `
    <p class="muted">${esc(displayDate(s.date))} · ${s.questions.length} Frage(n) · ${st.answered} Antworten${st.pct !== null ? ` · <b>${st.pct} % richtig</b>` : ''}</p>
    <ol class="result-qs">${s.questions.map((q, i) => `<li>${q.img ? images.imgTag(q.img, 'opt-thumb') + ' ' : ''}<b>${esc(q.text) || `Frage ${i + 1}`}</b> <span class="muted">${q.correct !== null ? `richtig: ${LETTERS[q.correct]}${split(s, q) ? ` (G: ${LETTERS[q.g.correct]})` : ''} · ${qpct(q)}${q.first ? ` · erste Runde ${share(q, q.first)} %` : ''}${q.bonus ? ' · Sternchenfrage' : ''}${q.tag ? ' · ' + esc(q.tag) : ''}` : 'ohne richtige Antwort'}</span>
      <span class="q-dist">${q.options.map((o, k) => `<span class="${q.correct === k ? 'ok' : ''}">${LETTERS[k]}: ${Object.values(q.answers).filter(v => v === k).length}</span>`).join('')}</span></li>`).join('')}</ol>
    ${tagRows ? `<h3 class="result-h">${icon('target', 16)} Nach Thema</h3><div class="table-scroll"><table class="table-std tag-table"><thead><tr><th>Thema</th><th>Fragen</th><th>Richtig</th><th>Braucht hier noch Hilfe</th></tr></thead><tbody>${tagRows}</tbody></table></div>` : ''}
    <div class="table-scroll"><table class="table-std result-table"><thead><tr><th>Tier</th>${s.questions.map((q, i) => `<th>F${i + 1}${q.bonus ? '*' : ''}</th>`).join('')}<th>Richtig</th></tr></thead><tbody>${rows}</tbody></table></div>
    ${s.g?.length ? `<p class="muted small-text">${s.g.length === 1 ? '1 Kind hat' : s.g.length + ' Kinder haben'} die G-Fassung bearbeitet; gewertet wird jeweils gegen die eigene Fassung.</p>` : ''}
    <div class="tools">${(d.podium ? ranking(s).places.length : st.pct !== null) ? `<button type="button" class="btn ghost sm" data-m="podium">${icon('trophy', 15)} ${d.podium ? 'Podium zeigen' : 'Ergebnis zeigen'}</button>` : ''}<button type="button" class="btn ghost sm" data-m="csv">${icon('download', 15)} Als Tabelle (CSV)</button><button type="button" class="btn ghost sm danger-text" data-m="del">${icon('trash', 15)} Ergebnis löschen</button></div>`,
    onOpen: (el, close) => {
      images.hydrate(el);
      el.querySelector('[data-m=podium]')?.addEventListener('click', () => { close(); podiumId = id; draw(); scrollTo(0, 0); });
      el.querySelector('[data-m=csv]').onclick = () => downloadFile(`Kartenquiz-${s.date}-${s.className}.csv`.replace(/[\\/:*?"<>|]/g, '_'), csv(s), 'text/csv;charset=utf-8');
      el.querySelector('[data-m=del]').onclick = async () => { close(); if (await confirmDialog('Ergebnis löschen', `Ergebnis „${s.title}“ vom ${displayDate(s.date)} löschen?`)) store.update(x => { x.quiz.sessions = x.quiz.sessions.filter(y => y.id !== id); }); };
    } });
}
function csv(s) {
  const cell = v => { const t = String(v ?? ''); return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const graded = gradedOf(s), levels = !!s.g?.length;
  const lines = [['Tier', 'Karte', ...(levels ? ['Fassung'] : []), ...s.questions.map((q, i) => `F${i + 1}${q.bonus ? '*' : ''}${q.text ? ': ' + q.text : ''}`), 'Richtig', 'Bewertete Fragen']];
  if (s.questions.some(q => q.tag)) lines.push(['Thema', '', ...(levels ? [''] : []), ...s.questions.map(q => q.tag || ''), '', '']);
  lines.push(['Richtige Antwort', '', ...(levels ? ['M'] : []), ...s.questions.map(q => q.correct === null ? '' : LETTERS[q.correct]), '', '']);
  if (levels) lines.push(['Richtige Antwort', '', 'G', ...s.questions.map(q => q.correct === null ? '' : LETTERS[q.g ? q.g.correct : q.correct]), '', '']);
  for (const stu of s.students.slice().sort((a, b) => a.card - b.card)) {
    const lv = levels ? [onG(s, stu.id) ? 'G' : 'M'] : [];
    if (s.absent?.includes(stu.id) && !s.questions.some(q => q.answers[stu.id] !== undefined)) lines.push([stu.name, stu.card, ...lv, 'fehlte', ...s.questions.slice(1).map(() => ''), '', '']);
    else { const t = tally(s, stu.id, graded); lines.push([stu.name, stu.card, ...lv, ...s.questions.map(q => q.answers[stu.id] === undefined ? '' : LETTERS[q.answers[stu.id]]), t.right, t.asked]); }
  }
  return '\ufeff' + lines.map(l => l.map(cell).join(';')).join('\r\n');
}

// ======================================================================
// Differenzierung einstellen (gilt für alle Klassen; jedes Quiz merkt sich die Einstellung, mit der es gestartet wurde)
// ======================================================================
function diffSummary(dv = diff()) {
  const d = { ...DIFF0, ...dv }, on = [d.second && 'Zweite Chance', d.levels && 'G- und M-Fassung', d.shuffle && 'Antworten mischen', d.goal > 0 && `Klassenziel ${d.goal} %`, !d.podium && 'ohne Podium', d.speak && 'Vorlesen'].filter(Boolean);
  return on.length ? on.join(' · ') : 'Alles aus – das Quiz läuft wie gewohnt.';
}
// Schalter der Differenzierung – allgemein (diffDialog) und je Fragensatz (setDialog, seit 2.51.0)
const diffFields = d => `
    <label class="check"><input type="checkbox" name="second" ${d.second ? 'checked' : ''}> <span><b>Zweite Chance</b> – nach dem ersten Scannen zeigt „Zweite Chance“ nur die Verteilung, die Kinder beraten sich mit dem Nachbarn und zeigen ihre Karten noch einmal. Gewertet wird die zweite Antwort.</span></label>
    <label class="check"><input type="checkbox" name="levels" ${d.levels ? 'checked' : ''}> <span><b>G- und M-Fassung</b> – Fragen mit G-Fassung stehen in zwei Fassungen nebeneinander. Bei „Klasse &amp; Karten“ legst du fest, welches Tier G bearbeitet (auch per Vorschlag aus den letzten Quiz); alle anderen bearbeiten M.</span></label>
    <label class="check"><input type="checkbox" name="shuffle" ${d.shuffle ? 'checked' : ''}> <span><b>Antworten mischen</b> – bei jedem Start stehen die Antworten in neuer Reihenfolge. Gut für Wiederholungen: Niemand merkt sich nur „B“. Richtig/Falsch und Antworten wie „A und B“ bleiben, wie sie sind.</span></label>
    <label class="check"><input type="checkbox" name="podium" ${d.podium ? 'checked' : ''}> <span><b>Podium und Zwischenstand mit den Besten</b> – ausgeschaltet erscheint am Ende nur das gemeinsame Ergebnis der Klasse, ohne Tiernamen.</span></label>
    <label class="field">Klassenziel in Prozent <small class="muted">(0 = kein Ziel)</small><input class="input" type="number" name="goal" min="0" max="100" step="5" value="${d.goal}"></label>
    <label class="check"><input type="checkbox" name="speak" ${d.speak ? 'checked' : ''}> <span><b>Vorlesen</b> – ein Knopf im Quiz liest Frage und Antworten vor (Stimme des Geräts).</span></label>`;
const readDiff = fd => ({ second: fd.get('second') === 'on', levels: fd.get('levels') === 'on', shuffle: fd.get('shuffle') === 'on', podium: fd.get('podium') === 'on', goal: Math.max(0, Math.min(100, Math.round(Number(fd.get('goal')) || 0))), speak: fd.get('speak') === 'on' });
function diffDialog() {
  dialog({ title: 'Differenzierung im Quiz', submit: 'Speichern', body: `
    <p class="muted small-text">Alles ist freiwillig und einzeln schaltbar. Ausgeschaltet läuft das Quiz wie bisher. Ein Fragensatz kann eine eigene Einstellung haben (Fragensatz → Bearbeiten); dann gilt beim Start seine.</p>
    ${diffFields(diff())}
    <p class="muted small-text">Je Frage, im Fenster der Frage unter „Differenzierung“: <b>Sternchenfrage</b> (zählt nur, wenn sie richtig ist), <b>Thema</b> (die Auswertung zeigt je Thema, wer noch Hilfe braucht), <b>Tipp</b> und die <b>G-Fassung</b>. Welches Tier G bearbeitet, steht nur in der App; wer das Tier ist, weiterhin nur auf deinem Zuordnungsblatt.</p>`,
    onSubmit: fd => store.update(s => { s.quiz.diff = readDiff(fd); }) });
}

// ======================================================================
// G- und M-Einteilung vorschlagen (seit 2.51.0): Anteil richtig je Tier in den letzten fünf Quiz der Klasse.
// Vorgeschlagen für G: mindestens zwei gewertete Antworten und weniger als die Hälfte richtig. Die Lehrkraft bestätigt.
// ======================================================================
function gSuggestDialog(c) {
  if (!c) return;
  const ses = rankSessions(c).slice().sort((a, b) => sessTime(b) - sessTime(a)).filter(x => gradedOf(x).length).slice(0, 5);
  if (!ses.length) return toast('Noch keine Ergebnisse dieser Klasse – nach ein, zwei Quiz gibt es hier einen Vorschlag.', { kind: 'warn' });
  const rows = c.students.slice().sort((a, b) => a.card - b.card).map(stu => {
    let right = 0, asked = 0;
    for (const x of ses) { const me = x.students.find(y => y.card === stu.card); if (!me) continue; const t = tally(x, me.id, gradedOf(x).filter(q => q.answers[me.id] !== undefined)); right += t.right; asked += t.asked; }
    return { stu, right, asked, pct: asked ? Math.round(right / asked * 100) : null };
  });
  const draw = lim => rows.map(r => `<label class="check g-row"><input type="checkbox" name="g" value="${r.stu.card}" ${(r.asked >= 2 && r.pct < lim) ? 'checked' : ''}> ${sym(r.stu.card)} <span>${esc(r.stu.name)}</span> <small class="muted">${r.pct === null ? 'noch ohne Antwort' : `${r.pct} % richtig (${r.right}/${r.asked})`}${c.g?.includes(r.stu.card) ? ' · bisher G' : ''}</small></label>`).join('');
  dialog({ title: 'G- und M-Einteilung', submit: 'Übernehmen', body: `
    <p class="muted small-text">Grundlage: die letzten ${ses.length === 1 ? 'Quiz' : ses.length + ' Quiz'} von „${esc(c.name)}“. Angehakt = bearbeitet die G-Fassung. Vorgeschlagen sind Tiere unter der Grenze mit mindestens zwei Antworten – prüfe die Auswahl, du kennst die Kinder.</p>
    <label class="field ph-inline">Grenze <select class="select sm" data-lim>${[30, 40, 50, 60, 70].map(v => `<option value="${v}" ${v === 50 ? 'selected' : ''}>unter ${v} %</option>`).join('')}</select></label>
    <div class="g-list" data-rows>${draw(50)}</div>`,
    onOpen: el => { const sel = el.querySelector('[data-lim]'), box = el.querySelector('[data-rows]'); sel.onchange = () => { box.innerHTML = draw(Number(sel.value)); }; },
    onSubmit: fd => {
      const g = fd.getAll('g').map(Number).filter(n => n >= 1).sort((a, b) => a - b);
      store.update(s => { const k = s.quiz.classes.find(x => x.id === c.id); if (k) { if (g.length) k.g = g; else delete k.g; } });
      toast(g.length ? `${g.length === 1 ? '1 Tier bearbeitet' : g.length + ' Tiere bearbeiten'} jetzt die G-Fassung.` : 'Alle bearbeiten jetzt die M-Fassung.');
    } });
}

// ======================================================================
// Wiederholung zusammenstellen (seit 2.51.0): Fragen aus den Fragensätzen der Klasse, wahlweise nach Thema. Vorrang haben
// Fragen, die in früheren Quiz der Klasse schlecht liefen bzw. lange nicht dran waren. Ergebnis: ein neuer Fragensatz.
// Eine Frage erkennt die App an Text und Antworten (auch in Kopien und nach dem Mischen).
// ======================================================================
const qKey = q => `${String(q.text || '').trim().toLowerCase()}|${q.options.map(o => String(o).trim().toLowerCase()).sort().join('|')}`;
function history(classId) {
  const h = new Map();
  for (const x of Q().sessions) {
    if (!x.done || x.classId !== classId) continue;
    for (const q of x.questions) {
      const e = Object.entries(q.answers || {}); if (q.correct === null || !e.length) continue;
      const k = qKey(q), r = h.get(k) || { right: 0, n: 0, last: 0 };
      r.right += e.filter(([id, v]) => v === keyFor(x, q, id)).length; r.n += e.length; r.last = Math.max(r.last, sessTime(x));
      h.set(k, r);
    }
  }
  return h;
}
function repeatDialog() {
  const c = cls(); if (!c) return;
  const sets = Q().sets.filter(t => fits(t, c.id) && t.questions.length);
  if (!sets.length) return toast('Für diese Klasse gibt es noch keine Fragensätze.', { kind: 'warn' });
  const h = history(c.id), tags = [...new Set(sets.flatMap(t => t.questions.map(q => q.tag)).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'de'));
  const today = new Date(), title0 = `Wiederholung ${c.name} ${String(today.getDate()).padStart(2, '0')}.${String(today.getMonth() + 1).padStart(2, '0')}.`;
  // Auswahl: Pool filtern, doppelte Fragen nur einmal, nach Vorrang sortieren, am Ende von leicht nach schwer
  const pick = (fd, n) => {
    const use = new Set(fd.getAll('set')), want = new Set(fd.getAll('tag')), mode = fd.get('mode') || 'hard', seen = new Set();
    const pool = sets.filter(t => use.has(t.id)).flatMap(t => t.questions).filter(q => q.options.length >= 2 && q.correct !== null && (!want.size || want.has(q.tag)))
      .filter(q => { const k = qKey(q); if (seen.has(k)) return false; seen.add(k); return true; })
      .map(q => { const r = h.get(qKey(q)); return { q, pct: r ? r.right / r.n : null, last: r?.last || 0, rnd: Math.random() }; });
    const hard = x => (x.pct === null ? 0.6 : x.pct);
    const order = { hard: (a, b) => hard(a) - hard(b) || a.last - b.last || a.rnd - b.rnd, old: (a, b) => a.last - b.last || hard(a) - hard(b) || a.rnd - b.rnd, random: (a, b) => a.rnd - b.rnd }[mode];
    const chosen = pool.sort(order).slice(0, n);
    return { pool: pool.length, chosen: chosen.sort((a, b) => hard(b) - hard(a)) };
  };
  dialog({ title: 'Wiederholung zusammenstellen', submit: 'Anlegen', wide: true, body: `
    <p class="muted small-text">Die App sucht Fragen aus den Fragensätzen von „${esc(c.name)}“ und legt daraus einen neuen Fragensatz an. Was in früheren Quiz der Klasse schlecht lief oder lange nicht dran war, kommt zuerst. Die Fragen stehen am Ende von leicht nach schwer.</p>
    <div class="two"><label class="field">Titel<input name="title" class="input" maxlength="80" value="${esc(title0)}"></label>
    <label class="field">Anzahl Fragen <small class="muted">(Einzelstunde 3–4, Doppelstunde 6–8)</small><input name="n" type="number" class="input" min="1" max="20" value="4"></label></div>
    <p class="eyebrow">Vorrang</p>
    <div class="ql-pick"><label class="check"><input type="radio" name="mode" value="hard" checked> Schwierige zuerst</label><label class="check"><input type="radio" name="mode" value="old"> Lange nicht gefragt</label><label class="check"><input type="radio" name="mode" value="random"> Zufall</label></div>
    ${tags.length ? `<p class="eyebrow">Themen <small class="muted">(keins angehakt = alle)</small></p><div class="ql-pick">${tags.map(v => `<label class="check"><input type="checkbox" name="tag" value="${esc(v)}"> ${esc(v)}</label>`).join('')}</div>` : ''}
    <p class="eyebrow">Aus diesen Fragensätzen</p><div class="ql-pick">${sets.map(t => `<label class="check"><input type="checkbox" name="set" value="${esc(t.id)}" checked> ${esc(t.title)} <small class="muted">(${t.questions.length})</small></label>`).join('')}</div>
    <label class="check"><input type="checkbox" name="shuffle" checked> Antworten bei jedem Start neu mischen</label>
    <div class="repeat-prev muted small-text" data-prev></div>`,
    onOpen: el => {
      const form = el.querySelector('form') || el, pv = el.querySelector('[data-prev]');
      const upd = () => { const fd = new FormData(form), n = Math.max(1, Math.min(20, Math.round(Number(fd.get('n')) || 4))), r = pick(fd, n);
        pv.innerHTML = r.chosen.length ? `<p><b>${r.chosen.length} von ${r.pool} passenden Fragen:</b></p><ol>${r.chosen.map(x => `<li>${esc(x.q.text || '(Bildfrage)')} <small>${x.pct === null ? 'noch nie gefragt' : Math.round(x.pct * 100) + ' % richtig'}${x.q.tag ? ' · ' + esc(x.q.tag) : ''}</small></li>`).join('')}</ol>` : '<p>Keine passende Frage (nur Fragen mit richtiger Antwort).</p>'; };
      el.addEventListener('input', upd); el.addEventListener('change', upd); upd();
    },
    onSubmit: fd => {
      const n = Math.max(1, Math.min(20, Math.round(Number(fd.get('n')) || 4))), { chosen } = pick(fd, n);
      if (!chosen.length) throw new Error('Keine passende Frage gefunden – andere Themen oder Fragensätze wählen.');
      const titles = new Set(Q().sets.map(x => x.title)); let title = String(fd.get('title') || '').trim().slice(0, 80) || title0; const base = title; let k = 2; while (titles.has(title)) title = `${base} (${k++})`.slice(0, 80);
      const set = { id: uid(), title, classId: c.id, questions: chosen.map(x => { const q = structuredClone(x.q); q.id = uid(); delete q.part; return q; }), ...(fd.get('shuffle') === 'on' ? { diff: { ...diff(), shuffle: true } } : {}) };
      store.update(s => { s.quiz.sets.push(set); s.quiz.activeSetId = set.id; });
      toast(`Fragensatz „${title}“ mit ${set.questions.length} ${set.questions.length === 1 ? 'Frage' : 'Fragen'} angelegt.`);
    } });
}

// ======================================================================
// Quiz als Objekt im Bildschirm (seit 2.48.0): Fragensatz wählen, starten, Fragen durchgehen und auflösen, ohne den
// Bereich zu wechseln. Die Antworten kommen wie gewohnt vom Handy („Karten scannen“) oder werden im Bereich Quiz
// erfasst. Das Objekt zeigt nur den laufenden Durchgang dieses Geräts.
// ======================================================================
// Quiz-Objekt auf dem Bildschirm (seit 2.48.0, seit 2.50.0 im Aussehen der großen Quiz-Ansicht): Startbildschirm mit den
// Tieren, Fragekarte mit Zähler, Antworten mit Form und Farbe, nach dem Auflösen die Verteilung, unten die Tiere.
// Keine Fragenliste und keine Lösungen vorab – die stehen nur im Bereich Quiz.
// Nach dem letzten Abschnitt bzw. am Ende im Objekt (seit 2.51.0): die Platzierung – wie das Podium, nur kompakt
let wPodium = '';
function widgetPodium(s) {
  const d = sdiff(s), { graded, places } = ranking(s), pct = stats(s).pct, show = d.podium && places.length > 0, a = animT('wpod|' + s.id);
  if (a.first) sound.quizFx(show ? 'podium' : 'reveal');
  return `<div class="qw qw-big"><div class="qs qs-lobby qw-podium" style="--ti:${a.t}">${show ? confetti(s.id, 0.6) : ''}
    <p class="ql-kicker">${esc(s.title)}</p><h2 class="ql-title">${show ? 'Unsere Besten' : 'Unser Ergebnis'}</h2>
    ${show ? `<ol class="qw-pod">${places.map(p => `<li class="p${p.place}" style="--d:${(0.3 + (3 - p.place) * 0.5).toFixed(2)}s"><span class="qp-place">${p.place}</span><span class="qp-names">${p.names.map(x => `<span>${sym(x.card, '1.1em')} ${esc(x.name)}</span>`).join('')}</span><span class="qp-score">${p.score} / ${graded}</span></li>`).join('')}</ol>` : ''}
    ${pct !== null ? `<p class="ql-sub">${pct} % aller Antworten waren richtig${d.goal > 0 ? ` · Klassenziel ${d.goal} % ${pct >= d.goal ? 'geschafft!' : 'knapp verpasst'}` : ''}</p>` : ''}
    <div class="qw-ctl"><button type="button" class="btn ghost sm" data-act="qw-pod-close">${icon('check', 14)} Fertig</button></div></div></div>`;
}
export function widgetHtml() {
  const s = running();
  const wp = !s && wPodium && Q().sessions.find(x => x.id === wPodium && x.done);
  if (wp) return widgetPodium(wp);
  // Pausiert zwischen zwei Abschnitten (seit 2.51.0): Zwischenstand ohne Namen, Start des nächsten Abschnitts
  const pz = !s && Q().sessions.find(x => x.paused && !x.done && x.device === DEVICE && x.date === todayISO() && x.setId === Q().activeSetId);
  if (pz) {
    const nx = nextPart(pz), a = animT('wpart|' + pz.id + '|' + pz.part);
    return `<div class="qw qw-big"><div class="qs qs-lobby part-done" style="--ti:${a.t}">${partHtml(pz)}
      <div class="qw-ctl">${nx ? `<button class="btn primary ql-go" data-act="qw-resume" data-id="${esc(pz.id)}">${icon('play', 18)} Abschnitt ${nx} starten</button>` : ''}<button type="button" class="btn ghost sm no-present" data-act="qw-finish" data-id="${esc(pz.id)}">${icon('trophy', 14)} Jetzt auswerten</button></div></div></div>`;
  }
  if (!s) {
    const sets = Q().sets.filter(t => t.questions.length), cur = Q().activeSetId;
    return `<div class="qw qw-pick"><p class="qw-kick">${icon('cards', 18)} Kartenquiz</p>
      ${sets.length ? `<select class="select qw-sel" data-qw-set aria-label="Fragensatz">${sets.map(t => `<option value="${esc(t.id)}" ${t.id === cur ? 'selected' : ''}>${esc(t.title)} (${t.questions.length})</option>`).join('')}</select>
      <button type="button" class="btn primary qw-go" data-act="qw-start">${icon('play', 18)} Quiz starten</button>` : '<p class="muted">Noch kein Fragensatz – im Bereich Quiz anlegen.</p>'}
      <a class="link small-text no-present" href="#/quiz">Zum Bereich Quiz</a></div>`;
  }
  const pres = present(s);
  if (!begun.has(bkey(s)) && !back.has(bkey(s)) && (s.index > from(s) || s.reveal || partQs(s).some(x => Object.keys(x.answers).length))) begun.add(bkey(s));
  if (!begun.has(bkey(s))) {
    const a = animT('lobby|' + s.id);
    return `<div class="qw qw-big"><div class="qs qs-lobby" style="--ti:${a.t}">
      <p class="ql-kicker">Kartenquiz${s.part ? ' · ' + partNote(s) : ''}</p><h2 class="ql-title">${esc(s.title)}</h2>
      <p class="ql-sub">${lobbySub(s, pres)}</p>
      <div class="ql-animals">${pres.slice().sort((x, y) => x.card - y.card).map((x, k) => `<button type="button" class="ql-a" data-act="qw-out" data-id="${esc(x.id)}" style="--d:${(k * 0.06).toFixed(2)}s" title="${esc(x.name)} – antippen, wenn das Kind heute fehlt" aria-label="${esc(x.name)} fehlt heute">${sym(x.card, '1em')}</button>`).join('')}<button type="button" class="ql-a ql-add" data-act="qw-add" style="--d:${(pres.length * 0.06).toFixed(2)}s" title="Kind wieder dazunehmen oder neu aufnehmen" aria-label="Kind hinzufügen">${icon('plus', 22)}</button></div>
      <p class="ql-ready">${readyText(s)}</p>
      <div class="qw-ctl"><button class="btn primary ql-go" data-act="qw-begin">${icon('play', 18)} ${back.has(bkey(s)) ? 'Weiter geht\'s' : 'Los geht\'s'}</button><button type="button" class="btn ghost sm qw-end no-present" data-act="qw-end">${icon('x', 14)} Beenden</button></div></div></div>`;
  }
  const q = s.questions[s.index], byStudent = q.answers, answered = pres.filter(x => byStudent[x.id] !== undefined).length, full = pres.length > 0 && answered === pres.length;
  const shown = s.reveal ? byStudent : null, counts = shown ? countsOf(shown, q.options.length) : [], votes = counts.reduce((x, y) => x + y, 0), pct = i => (votes ? Math.round(counts[i] / votes * 100) : 0);
  const intro = animT('intro|' + q.id); if (intro.first) sound.quizFx('question');
  let rev = null; if (s.reveal) { rev = animT('reveal|' + q.id); if (rev.first) sound.quizFx(q.correct === null ? 'show' : 'reveal'); } else animAt.delete('reveal|' + q.id);
  const ring = pres.length ? answered / pres.length * 100 : 0;
  const right = s.reveal && q.correct !== null && answered ? Math.round(pres.filter(x => byStudent[x.id] !== undefined && byStudent[x.id] === keyFor(s, q, x.id)).length / answered * 100) : null;
  const last = s.index >= s.questions.length - 1;
  return `<div class="qw qw-big"><div class="qs ${s.reveal ? 'revealed' : ''}" style="--ti:${intro.t};--tr:${rev ? rev.t : '0ms'}">
    <div class="qw-top"><span class="qw-pos">${s.part ? partNote(s) + ' · ' : ''}Frage ${s.index - from(s) + 1}/${partQs(s).length}</span>${partQs(s).length > 1 ? `<span class="run-dots" aria-hidden="true">${partQs(s).map((_, k) => `<i class="${k + from(s) < s.index ? 'past' : k + from(s) === s.index ? 'now' : ''}"></i>`).join('')}</span>` : ''}<span class="qw-title">${esc(s.title)}</span></div>
    <div class="qs-head"><div class="qs-q">${q.text || !q.img ? `<p>${esc(q.text) || '<span class="qs-oral">Frage mündlich oder an der Tafel</span>'}</p>` : ''}${q.img ? `<div class="qs-img">${images.imgTag(q.img)}</div>` : ''}</div>
      <div class="qs-count ${full ? 'full' : ''}" title="${answered} von ${pres.length} haben geantwortet"><svg viewBox="0 0 40 40" aria-hidden="true"><circle class="r-bg" cx="20" cy="20" r="17"/><circle class="r-fg" cx="20" cy="20" r="17" pathLength="100" stroke-dasharray="${ring.toFixed(1)} 100"/></svg><span><b>${answered}</b><small>von ${pres.length}</small></span></div></div>
    <div class="qs-opts n${q.options.length} ${q.optImgs?.some(Boolean) ? 'with-img' : ''}">${q.options.map((t, i) => `<div class="qs-opt l${i} ${s.reveal && q.correct === i ? 'correct' : ''} ${s.reveal && q.correct !== null && q.correct !== i ? 'wrong' : ''}" style="--d:${(0.35 + i * 0.12).toFixed(2)}s">
      ${shape(i)}${q.optImgs?.[i] ? `<span class="qs-opt-img">${images.imgTag(q.optImgs[i])}</span>` : ''}<span class="qs-text">${esc(t)}</span>
      ${shown ? `<span class="qs-stat"><b>${counts[i]}</b><small>${pct(i)} %</small></span><span class="qs-fill" style="--w:${pct(i)}%"></span>` : ''}${s.reveal && q.correct === i ? `<span class="qs-ok">${icon('check', 20)}</span>` : ''}</div>`).join('')}</div>
    <div class="qs-foot"><div class="qs-info">${right !== null ? `<span class="qs-right"><b>${right} %</b> richtig</span>` : s.reveal ? '' : full ? '<span class="qs-wait done">Alle haben geantwortet!</span>' : '<span class="qs-wait">Karten hochhalten …</span>'}</div>
      <div class="qw-ctl"><button type="button" class="btn ghost sm" data-act="qw-lobby" title="Zum Startbildschirm (z. B. ein Kind als fehlend markieren) – Punkte und Fortschritt bleiben">${icon('users', 15)}</button><button type="button" class="btn ghost sm" data-act="qw-prev" ${s.index > from(s) ? '' : 'disabled'}>${icon('back', 15)}</button>
        <button type="button" class="btn ${s.reveal ? 'ghost' : 'primary'} sm" data-act="qw-reveal">${s.reveal ? 'Verbergen' : 'Auflösen'}</button>
        ${last ? `<button type="button" class="btn ${s.reveal ? 'primary' : 'ghost'} sm" data-act="qw-end">${icon('check', 15)} ${s.part && nextPart(s) ? `Abschnitt ${s.part} fertig` : 'Fertig'}</button>` : `<button type="button" class="btn ${s.reveal ? 'primary' : 'ghost'} sm" data-act="qw-next">Weiter ${icon('forward', 15)}</button>`}
        ${last ? '' : `<button type="button" class="btn ghost sm qw-end no-present" data-act="qw-end" title="Quiz beenden">${icon('x', 14)}</button>`}</div></div>
    <div class="qw-kids">${pres.slice().sort((x, y) => x.card - y.card).map(x => { const has = byStudent[x.id] !== undefined; return `<span class="qw-kid ${has ? 'done' : ''}" title="${esc(x.name)}">${sym(x.card, '1em')}${has ? `<i>${icon('check', 10)}</i>` : ''}</span>`; }).join('')}</div>
  </div></div>`;
}
// Fragensatz aus einer Stunde im Quiz-Objekt starten (seit 2.50.0) – ohne Wechsel in den Bereich Quiz und ohne Vollbild.
// Läuft derselbe Fragensatz schon, geht es dort weiter. true = gefunden
export function startSet(title, part = 0) {
  const t = links.byName(Q().sets, title, 'title'); if (!t) return false;
  wPodium = '';
  store.update(s => {
    if (t.classId && t.classId !== ALL && s.quiz.classes.some(c => c.id === t.classId)) {
      s.quiz.activeClassId = t.classId;
      const g = groups.groupOfQuiz(s.quiz.classes.find(c => c.id === t.classId), s); if (g) s.active = g.id;
    }
    s.quiz.activeSetId = t.id;
  });
  // Abschnitt (seit 2.51.0): Läuft derselbe Abschnitt schon, geht es dort weiter; ist er schon gespielt (pausiert danach), bleibt der Zwischenstopp stehen
  const r = running(), pz = part ? pausedFor(t.id) : null;
  if (r && r.setId === t.id && (r.part || 0) === part) return true;
  if (pz && (pz.part || 0) >= part && !r) return true;
  start(false, part);
  return true;
}
export const widgetRunning = () => !!running();
// Tastatur im Bildschirm (seit 2.50.0): → nächste Frage (im Startbildschirm: Los geht's), ← vorige, Enter/L auflösen.
// false = nicht zuständig (keine laufende Runde) oder letzte Frage → der Bildschirm blättert zur nächsten Phase
export function widgetKey(dir, sol = false) {
  const s = running(); if (!s) return false;
  if (!begun.has(bkey(s))) { if (dir > 0 || sol) { go1(s); sound.quizFx('go'); store.update(() => {}); return true; } return false; }
  if (sol) { updateRun(x => setReveal(x, !x.reveal)); return true; }
  if (dir > 0 && s.index >= s.questions.length - 1) return false;
  if (dir < 0 && s.index <= from(s)) return false;
  go(dir); return true;
}
export function widgetAct(act, b) {
  if (act === 'qw-start') {
    wPodium = '';
    const id = b.closest('.widget')?.querySelector('[data-qw-set]')?.value, t = Q().sets.find(x => x.id === id); if (!t) return;
    store.update(s => {
      if (t.classId && t.classId !== ALL && s.quiz.classes.some(c => c.id === t.classId)) s.quiz.activeClassId = t.classId;
      s.quiz.activeSetId = t.id;
    });
    if (!t.classId) store.update(s => { const c = s.quiz.classes.find(x => x.id === s.quiz.activeClassId); const x = s.quiz.sets.find(y => y.id === t.id); if (c && x) x.classId = c.id; });
    start(false);
    return;
  }
  if (act === 'qw-begin') { const s = running(); if (s) go1(s); sound.quizFx('go'); return store.update(() => {}); }
  if (act === 'qw-lobby') { const s = running(); if (s) toLobby(s); return store.update(() => {}); }
  if (act === 'qw-out') { const id = b.dataset.id; b.classList.add('ql-fly'); b.disabled = true; setTimeout(() => setAbsent(id, true), 420); return; }
  if (act === 'qw-add') return lobbyAddDialog();
  if (act === 'qw-prev' || act === 'qw-next') return go(act === 'qw-next' ? 1 : -1);
  if (act === 'qw-reveal') return updateRun(x => setReveal(x, !x.reveal));
  if (act === 'qw-end') { const s = running(); return endRun({ keepView: true }).then(() => { const x = s && Q().sessions.find(y => y.id === s.id && y.done); if (x && stats(x).answered) { wPodium = x.id; store.update(() => {}); } }); }
  if (act === 'qw-pod-close') { wPodium = ''; return store.update(() => {}); }
  if (act === 'qw-resume') { wPodium = ''; return resumePaused(b.dataset.id); }
  if (act === 'qw-finish') { finishPaused(b.dataset.id, { keepView: true }); const x = Q().sessions.find(y => y.id === b.dataset.id && y.done); if (x) wPodium = x.id; return store.update(() => {}); }
}
// Handy-Abgleich und automatisches Auflösen, solange ein Quiz-Objekt auf dem Bildschirm steht und der Bereich Quiz zu ist
let bgOff = null;
export function background(on) {
  if (!on) { bgOff?.(); bgOff = null; if (!root) stopScanPoll(); return; }
  if (bgOff) return;
  const tick = () => { if (root) return; const s = running(); if (s) { startScanPoll(); syncControl(s); checkAuto(s); } else stopScanPoll(); };
  bgOff = store.subscribe(tick); tick();
}
