// Bereich Bildschirm: frei anordnbare Timer, Stoppuhren, Intervalltimer und QR-Codes
import { clockNow } from './clock.js';
import * as store from './store.js';
import { SCREEN_H, SCREEN_W, SCREEN_W_WIDE } from './store.js';
import { uid } from './engine.js';
import { esc, icon, dialog, confirmDialog, toast, palStyle, toggleFullscreen, downloadFile, todayISO, onViewportChange, enterPresenting } from './ui.js';
import * as links from './links.js';
import { qrSvg } from './qr.js';
import * as hall from './hall.js';
import { petIndex, petSvg, petText, petName, petCount, petCard } from './hatch.js';
import { mochiSvg, setMochi, mouseSvg, setMouse } from './timerart.js';
import * as groups from './groups.js';
import { play, scheduleEnd, endToneSeconds, endToneId, previewEnd, stopPreview, END_TONES, TONES, DEFAULT_INTERVAL_TONES, INTERVAL_TONE_LABELS } from './sound.js';
import * as extra from './widgets.js';
import * as account from './account.js';
import * as delaycam from './delaycam.js';
import * as lessons from './lessons.js';
import * as slides from './slides.js';
import * as images from './images.js';
import * as quiz from './quiz.js';
import * as jeopardy from './jeopardy.js';
import * as lgw from './lgwidget.js';
import * as cleanup from './cleanup.js';

const MAX_WIDGETS = 30, MAX_RESULTS = 200, MAX_LAYOUTS = 100;   // seit 2.38.0 (2.36.0: 40, vorher 12): je Stunde und Phase eine Vorlage
const ADD = [
  { kind: 'digital', label: 'Digitaler Timer', ic: 'clock' },
  { kind: 'circle', label: 'Kreistimer', ic: 'reset' },
  { kind: 'egg', label: 'Ei-Timer', ic: 'egg' },
  { kind: 'mochi', label: 'Mochi-Timer', ic: 'mochi' },
  { kind: 'mouse', label: 'Mäuse-Timer', ic: 'cheese' },
  { kind: 'qr', label: 'QR-Code', ic: 'qr' },
  { kind: 'quizw', label: 'Quiz', ic: 'cards' },   // seit 2.48.0
  { kind: 'jeow', label: 'Jeopardy', ic: 'grid' },   // seit 2.52.0
  { kind: 'lgw', label: 'Lerngruppe', ic: 'users' },   // seit 2.52.0: Gruppentische bzw. Teams, fehlt heute
  { kind: 'stopwatch', label: 'Stoppuhr', ic: 'stopwatch' },
  { kind: 'people', label: 'Mehrpersonen-Stoppuhr', ic: 'users' },
  { kind: 'interval', label: 'Intervalltimer', ic: 'repeat' },
  { kind: 'hall', label: 'Hallenplan', ic: 'hall' },
  { kind: 'dcam', label: 'Delay-Cam', ic: 'camera' },   // seit 2.41.0 Objekt statt eigener Bereich
];
const MIN = { ...extra.MIN, mochi: [230, 300], mouse: [260, 280], hall: [260, 200], qr: [220, 300], stopwatch: [280, 210], people: [300, 380], interval: [300, 370], circle: [240, 320], egg: [240, 320], digital: [280, 210], dcam: delaycam.MIN, jeow: [420, 320], lgw: lgw.MIN };
const minFor = w => MIN[w.type === 'timer' ? w.style : w.type === 'stopwatch' && w.mode === 'people' ? 'people' : w.type] || [220, 200];
// Objekte mit Countdown (Timer, Anzeigetafel mit Spielzeit) und mit Phasen (Intervalltimer, Stationen)
const isTimer = w => w.type === 'timer' || (w.type === 'score' && w.timed);
const isPhased = w => w.type === 'interval' || w.type === 'stations';
const allAdd = [...ADD, ...extra.ADD];
// Leiste unten nach Art geordnet (seit 2.17.0); Objekte, die hier fehlen, landen unter „Weitere“
const ADD_GROUPS = (() => {
  const g = [['Zeit', ['digital', 'circle', 'egg', 'mochi', 'mouse', 'stopwatch', 'people', 'interval']],
    ['Ablauf', ['checkin', 'agenda', 'mode', 'noise', 'calm', 'task', 'signal', 'stations']],
    ['Klasse', ['quizw', 'jeow', 'lgw', 'pick', 'wheel', 'duty', 'queue', 'score']],
    ['Anzeige', ['board', 'qr', 'hall', 'dcam']]];
  const rest = allAdd.map(a => a.kind).filter(k => !g.some(([, ks]) => ks.includes(k)));
  return rest.length ? [...g, ['Weitere', rest]] : g;
})();

// Leiste (seit 2.46.0): vorn nur die meistgenutzten Objekte (auf diesem Gerät gezählt), der Rest unter „Weitere“
const USE_KEY = 'klassenkompass.addUse', ALL_KEY = 'klassenkompass.addAll', TOP_N = 8;
const TOP_DEFAULT = ['egg', 'circle', 'pick', 'quizw', 'checkin', 'task', 'noise', 'board'];
const readUse = () => { try { return JSON.parse(localStorage.getItem(USE_KEY) || '{}') || {}; } catch { return {}; } };
function countUse(kind) { const u = readUse(); u[kind] = (u[kind] || 0) + 1; try { localStorage.setItem(USE_KEY, JSON.stringify(u)); } catch {} }
let topCache = null;   // je Aufruf des Bereichs fest, damit die Knöpfe beim Klicken nicht springen
function topKinds() {
  if (topCache) return topCache;
  const u = readUse(), ok = k => allAdd.some(a => a.kind === k);
  const used = Object.keys(u).filter(ok).sort((a, b) => u[b] - u[a]).slice(0, TOP_N);
  return (topCache = [...used, ...TOP_DEFAULT.filter(k => !used.includes(k))].slice(0, TOP_N));
}
let showAll = (() => { try { return localStorage.getItem(ALL_KEY) === '1'; } catch { return false; } })();
const sportOn = () => { try { if (localStorage.getItem('klassenkompass.showSport') === '1') return true; } catch {} return groups.list().some(groups.isSport); };
const addBtn = a => `<button class="add-btn" data-act="add" data-kind="${a.kind}">${icon(a.ic, 18)}<span>${a.label}</span></button>`;

let root = null, raf = 0, selected = null, scale = 1, muted = false;
const alarms = new Map(); // eingeplante Endtöne je Timer: Schlüssel id:endsAt → Wiedergabe
const lastPhase = new Map(), lastCount = new Map();

// Eigene Bereiche (seit 2.50.0): Delay-Cam und Ruhe-Welt stehen unter „Mehr“ auch allein – ein Objekt über die ganze Bühne,
// unabhängig vom Bildschirm (der bleibt, wie er ist). Das Objekt liegt nur auf diesem Gerät (localStorage), nicht im Konto.
let area = null, areaW = null;
export const AREAS = {
  dcam: { title: 'Delay-Cam', eyebrow: 'Bewegung ausführen, umdrehen, sich selbst sehen', make: () => delaycam.create() },
  calm: { title: 'Ruhe-Welt', eyebrow: 'Je leiser die Klasse, desto lebendiger die Welt', make: () => extra.create('calm') },
};
const AREA_KEY = k => 'klassenkompass.area.' + k;
function areaLoad(k) {
  let w = null; try { w = JSON.parse(localStorage.getItem(AREA_KEY(k)) || 'null'); } catch {}
  if (!w || w.type !== (k === 'dcam' ? 'dcam' : 'calm')) w = { id: 'area-' + k, label: AREAS[k].title, ...AREAS[k].make() };
  return { ...w, id: 'area-' + k, x: 20, y: 20, width: 1240, height: 680 };
}
const areaSave = () => { try { if (area && areaW) localStorage.setItem(AREA_KEY(area), JSON.stringify(areaW)); } catch {} };
const scr = () => (area ? { ...store.get().screen, widgets: [areaW], background: 'night', lesson: null } : store.get().screen);
export function mountArea(el, k) {
  if (!AREAS[k]) k = 'dcam';
  area = k; areaW = areaLoad(k); extra.setAreaPatch(areaPatch);
  const off = mount(el);
  return () => { off(); areaSave(); area = null; areaW = null; extra.setAreaPatch(null); };
}
function areaPatch(id, fn) { if (!area || !areaW || areaW.id !== id) return false; fn(areaW); areaSave(); draw(); return true; }
// Kompakte Ansicht (seit 2.30.0, Knopf „Kompakt“ seit 2.30.1): fürs Handy – nur Name, Anzeige und Knöpfe je Objekt, ohne große Bilder.
// Der Abgleich mit dem Beamer hängt nicht davon ab; er läuft immer, solange der Bildschirm offen ist.
// Gilt nur für dieses Gerät. Änderungen gehen über das Konto meist in unter einer Sekunde an den Bildschirm am Beamer (account.watchRemote).
const REMOTE_KEY = 'klassenkompass.remoteView';
let remoteView = (() => { try { return localStorage.getItem(REMOTE_KEY) === '1'; } catch { return false; } })();
// Bühnenbreite: 16:9 oder – auf Breitbildschirmen ab etwa 2:1 (z. B. 3440 × 1440) – 21:9. Wird je Gerät erkannt,
// nicht eingestellt. Liegen Objekte weiter rechts (an einem Breitbildschirm angeordnet), wächst die Bühne mit.
const deviceWide = () => { const a = Math.max(screen.width, screen.height), b = Math.min(screen.width, screen.height) || 1; return a / b >= 2; };
const W = () => Math.min(SCREEN_W_WIDE, Math.max(deviceWide() ? SCREEN_W_WIDE : SCREEN_W, ...scr().widgets.map(w => w.x + w.width)));
// Ansicht (Zoom) gilt nur für dieses Gerät und wird nicht abgeglichen; Standard: Automatisch
const ZOOM_KEY = 'klassenkompass.screenZoom', ZOOMS = ['auto', 'fit', '0.5', '0.75', '1', '1.25', '1.5'];
let zoom = (() => { try { const z = localStorage.getItem(ZOOM_KEY); return ZOOMS.includes(z) ? z : 'auto'; } catch { return 'auto'; } })();
const wid = id => scr().widgets.find(w => w.id === id);
const patch = (id, fn, opts) => { if (areaPatch(id, fn)) return; store.update(s => { const w = s.screen.widgets.find(x => x.id === id); if (w) fn(w); }, opts); };

export function mount(el) {
  root = el; shellKey = ''; topCache = null;
  const off = store.subscribe(() => draw());
  el.onclick = onClick;
  el.onchange = onChange;
  el.onpointerdown = onPointerDown;
  el.onkeydown = onKey;
  el.oncontextmenu = onContext;
  document.addEventListener('keydown', onDocKey);
  const offView = onViewportChange(() => { if (presenterOn() !== !!root?.querySelector('.presenter')) { shellKey = ''; draw(); } else fit(); });
  draw();
  raf = requestAnimationFrame(tick);
  account.watchRemote(true);
  store.screenOpen(true);   // seit 2.60.2: andere Tabs überschreiben den laufenden Bildschirm nicht
  const lsT = setInterval(lessons.clockTick, 2000);   // Stunde: nach der Uhr weiterblättern (seit 2.42.0)
  return () => { store.screenOpen(false); document.body.classList.remove('presenter-on', 'kk-black'); quiz.background(false); clearInterval(lsT); off(); cancelAnimationFrame(raf); keepAwake(false); offView(); account.watchRemote(false); delaycam.closeAll(); document.removeEventListener('keydown', onDocKey); el.onclick = el.onchange = el.onpointerdown = el.onkeydown = el.oncontextmenu = null; root = null; };
}

// Direktlink (seit 2.35.0): #/bildschirm?vorlage=Name[&ansicht=gross][&start=1] – siehe js/links.js
export function openLink(p) {
  const name = p.get('vorlage'), big = /^(gross|groß|1|ja)$/i.test(p.get('ansicht') || ''), go = /^(1|ja)$/i.test(p.get('start') || '');
  const show = () => { if (big && !document.body.classList.contains('presenting')) { enterPresenting(); draw(); } };
  if (!name && (p.has('a') || p.has('pflicht'))) {   // seit 2.37.0: Auftrag direkt im Link
    links.clear();
    links.taskFrom(p).then(t => {
      const now = clockNow(), before = { background: scr().background, widgets: scr().widgets };
      const timer = t.ms ? [{ id: uid(), label: 'Ei', type: 'timer', style: 'egg', durationMs: t.ms, remainingMs: t.ms, endsAt: go ? now + t.ms : null, sound: true, x: 940, y: 20, width: 320, height: 400 }] : [];   // seit 2.41.0 Ei-Timer bei Arbeitsaufträgen
      store.update(s => { s.screen.background = 'paper'; s.screen.widgets = [{ id: uid(), label: t.title || 'Auftragskarte', type: 'task', must: t.must, extra: t.extra, material: t.material, help: t.help, x: 20, y: 20, width: t.ms ? 900 : 1240, height: 680 }, ...timer]; });
      show();
      toast(`${t.title || 'Auftrag'} geöffnet.`, { action: 'Rückgängig', onAction: () => store.update(s => { s.screen.background = before.background; s.screen.widgets = before.widgets; }) });
    }).catch(() => toast('Der Auftrag im Link ist beschädigt oder unvollständig.', { kind: 'warn', action: 'OK', onAction: () => {} }));
    return;
  }
  if (!name && p.has('checkin')) {   // seit 2.40.0: Check-in direkt aus dem Link, z. B. #/bildschirm?checkin=wechsel&ansicht=gross
    links.clear();
    const before = { background: scr().background, widgets: scr().widgets }, mode = String(p.get('checkin') || '').toLowerCase();
    const w = { id: uid(), label: 'Check-in', ...extra.create('checkin'), x: 140, y: 30, width: 1000, height: 660 };
    const old = scr().widgets.find(x => x.type === 'checkin');   // Gezogene der bisherigen Check-in-Karte mitnehmen
    if (old) Object.assign(w, { mode: old.mode, fach: old.fach, own: old.own, noRepeat: old.noRepeat, used: old.used || [], cur: old.cur || '' });
    if (/^[a-z]+$/.test(mode) && extra.CHECKIN_MODES[mode]) w.mode = mode;
    const n = extra.checkinNext(w); if (n) { w.prev = w.cur; w.cur = n.id; w.used = [...(w.used || []).filter(u => u !== n.id), n.id]; }
    store.update(s => { s.screen.background = 'paper'; s.screen.widgets = [w]; });
    show();
    toast('Check-in geöffnet.', { action: 'Rückgängig', onAction: () => store.update(s => { s.screen.background = before.background; s.screen.widgets = before.widgets; }) });
    return;
  }
  if (!name && p.has('neu')) {   // seit 2.46.0: ein Objekt dazulegen, z. B. #/bildschirm?neu=egg (Schnellstart auf „Heute“)
    links.clear();
    const kind = String(p.get('neu') || '');
    if (allAdd.some(a => a.kind === kind)) { addWidget(kind); toast(`${allAdd.find(a => a.kind === kind).label} hinzugefügt.`); }
    show(); return;
  }
  if (!name) { links.clear(); show(); return; }
  links.resolve(() => links.byName(scr().layouts || [], name, 'name'), l => {
    const now = clockNow();
    setTpl(l.name);
    store.update(s => { s.screen.background = l.background; s.screen.widgets = l.widgets.map(freshCopy); if (go) s.screen.widgets.forEach(w => { if (w.type === 'timer') w.endsAt = now + w.remainingMs; }); delete s.screen.lesson; });
    show();
    toast(`Vorlage „${l.name}“ geladen.`);
  }, `Keine Bildschirm-Vorlage „${name}“ gefunden. Unten unter „Vorlagen“ den Namen prüfen.`);
}

// Zeichnen (seit 2.30.0 schonend): Ändert sich nur ein Objekt, wird nur dieses ersetzt – die anderen bleiben stehen,
// laufende Animationen (Mischen, Konfetti, Schlüpfen, Glücksrad) springen nicht neu an und Eingaben bleiben erhalten.
// Rahmen der Seite (Kopf, Leiste) und Objekte werden getrennt verglichen; ändert sich der Rahmen, wird alles neu gezeichnet.
let shellKey = '';
const wHtml = new Map();
const EMPTY = '<div class="stage-empty">Füge unten ein Objekt hinzu, z. B. einen Timer, die Zufallsauswahl oder eine Auftragskarte.</div>';
function draw() {
  if (!root) return;
  const s = scr(), presenting = document.body.classList.contains('presenting');
  if (presenterOn()) { drawPresenter(s); return; }
  document.body.classList.remove('presenter-on');
  const shell = shellHtml(s, presenting), stage = root.querySelector('#stage');
  quiz.background(s.widgets.some(w => w.type === 'quizw'));   // Handy-Abgleich fürs Quiz-Objekt (seit 2.48.0)
  if (shell === shellKey && stage) { patchStage(stage, s); delaycam.adopt(root, s.widgets); images.hydrate(stage); fit(); updateLive(clockNow(), false); return; }
  shellKey = shell; wHtml.clear();
  root.innerHTML = shell.replace('<!--stage-->', s.widgets.map(w => { const h = widgetHtml(w); wHtml.set(w.id, h); return h; }).join('') + (s.widgets.length ? '' : EMPTY));
  delaycam.adopt(root, s.widgets);
  images.hydrate(root);
  root.querySelector('#stage').style.width = W() + 'px';
  fit();
  root.querySelectorAll('.hall-mini').forEach(hall.hydrateSvg);
  updateLive(clockNow(), false);
}
function patchStage(stage, s) {
  stage.style.width = W() + 'px';
  const old = new Map([...stage.querySelectorAll(':scope > .widget')].map(e => [e.dataset.wid, e]));
  let prev = null;
  for (const w of s.widgets) {
    const h = widgetHtml(w); let el = old.get(w.id);
    if (!el || wHtml.get(w.id) !== h) {
      const t = document.createElement('template'); t.innerHTML = h.trim(); const nel = t.content.firstElementChild;
      if (el) { const had = el.contains(document.activeElement) && document.activeElement.matches('.widget'); el.replaceWith(nel); if (had) nel.focus({ preventScroll: true }); }
      el = nel; wHtml.set(w.id, h); el.querySelectorAll('.hall-mini').forEach(hall.hydrateSvg);
    }
    old.delete(w.id);
    const want = prev ? prev.nextElementSibling : stage.firstElementChild;
    if (el !== want) stage.insertBefore(el, want);
    prev = el;
  }
  old.forEach((el, id) => { el.remove(); wHtml.delete(id); });
  const empty = stage.querySelector(':scope > .stage-empty');
  if (s.widgets.length && empty) empty.remove(); else if (!s.widgets.length && !empty) stage.insertAdjacentHTML('beforeend', EMPTY);
}
function shellHtml(s, presenting) {
  if (area) return `
  <section class="page screen area-mode bg-night">
    <div class="page-head no-present"><div><p class="eyebrow">${esc(AREAS[area].eyebrow)}</p><h1>${esc(AREAS[area].title)}<span class="dot">.</span></h1></div>
      <div class="tools"><button class="btn ghost" data-act="present">${icon(presenting ? 'shrink' : 'expand', 16)} ${presenting ? 'Ansicht verkleinern' : 'Große Ansicht'}</button></div></div>
    <div class="stage-wrap" id="stage-wrap"><div class="stage" id="stage" style="height:${SCREEN_H}px"><!--stage--></div></div>
    <p class="muted small-text no-present area-note">Auch als Objekt im Bildschirm: unten in der Leiste unter „Weitere“.</p>
  </section>`;
  return `
  <section class="page screen bg-${s.background} ${remoteView ? 'remote' : ''}">
    ${remoteView ? `<p class="remote-note">${account.status().state === 'off' ? 'Kompakte Ansicht. Damit das Handy den Bildschirm am Beamer steuert, auf beiden Geräten mit demselben Konto anmelden (Zahnrad oben rechts).' : 'Kompakte Ansicht – was du hier tippst, erscheint sofort am Beamer (meist unter 1 s). Das gilt immer, auch in der normalen Ansicht.'}</p>` : ''}
    <div class="page-head no-present">
      <div><p class="eyebrow">Bildschirm · Gemeinsam im Blick</p><h1>Unterrichtsbildschirm<span class="dot">.</span></h1></div>
      <div class="tools">
        ${isPhone() ? `<button class="btn primary sm" data-act="pr-on" title="Handy als Fernbedienung: Weiter/Zurück, Vorschau, Timer und Mikrofon">${icon('hand', 16)} Fernbedienung</button>` : ''}
        <button class="btn ${remoteView ? 'primary' : 'ghost'} sm remote-btn" data-act="remote" aria-pressed="${remoteView}" title="Kompakte Ansicht: jedes Objekt klein mit seinen Knöpfen – praktisch, um vom Handy aus zu steuern. Der Abgleich mit dem Beamer läuft immer, auch ohne diese Ansicht.">${icon('hand', 16)} Kompakt</button>
        <button class="btn ghost sm" data-act="help">${icon('help', 16)} Hilfe</button>
        <button class="btn ghost sm" data-act="mute" title="Signaltöne ein/aus">${icon(muted ? 'mute' : 'volume', 16)} ${muted ? 'Töne aus' : 'Töne an'}</button>
        <button class="btn ghost" data-act="present">${icon(presenting ? 'shrink' : 'expand', 16)} ${presenting ? 'Ansicht verkleinern' : 'Große Ansicht'}</button>
      </div>
    </div>
    <div class="stage-wrap" id="stage-wrap">
      <div class="stage" id="stage" style="height:${SCREEN_H}px"><!--stage--></div>
    </div>
    ${lessons.navHtml() || tplNavHtml()}
    <div class="dock no-present">
      ${favRow(s)}<div class="add-row top-row" role="group" aria-label="Häufig"><span class="add-cat">Häufig</span>${topKinds().map(k => addBtn(allAdd.find(a => a.kind === k))).join('')}<button class="add-btn more-btn" data-act="add-all" aria-expanded="${showAll}">${icon(showAll ? 'up' : 'down', 18)}<span>${showAll ? 'Weniger' : 'Weitere'}</span></button></div>
      ${showAll ? ADD_GROUPS.map(([cat, kinds]) => `<div class="add-row" role="group" aria-label="${cat}"><span class="add-cat">${cat}</span>${kinds.map(k => allAdd.find(a => a.kind === k)).filter(Boolean).filter(a => a.kind !== 'hall' || sportOn()).map(addBtn).join('')}</div>`).join('') : ''}
      <div class="dock-row">
        <span class="muted small-text dock-hint">Objekte an freien Stellen ziehen · Ecke für die Größe · Pfeiltasten zum Verschieben</span><span class="muted small-text stack-hint">Auf dem Handy stehen alle Objekte groß untereinander; „Große Ansicht“ füllt den ganzen Bildschirm. Die freie Anordnung zeigen PC und Tablet.</span>
        <button class="btn ghost sm" data-act="layouts" title="Anordnungen speichern und wieder laden, z. B. Ankommen, Arbeitsphase, Aufräumen">${icon('layers', 15)} Vorlagen${s.layouts?.length ? ` <span class="badge">${s.layouts.length}</span>` : ''}</button>
        <span class="swatches" role="group" aria-label="Hintergrund">${['mint', 'paper', 'night'].map(b => `<button class="swatch sw-${b} ${s.background === b ? 'on' : ''}" data-act="bg" data-bg="${b}" title="${{ mint: 'Mint', paper: 'Papier', night: 'Nacht' }[b]}"></button>`).join('')}</span>
        <label class="small-text" title="Gilt nur für dieses Gerät. Das Format (16:9 oder 21:9) passt sich dem Bildschirm automatisch an.">Ansicht <select class="select sm" id="zoom">${[['auto', 'Automatisch'], ['fit', 'Alles anzeigen'], ['0.5', '50 %'], ['0.75', '75 %'], ['1', '100 %'], ['1.25', '125 %'], ['1.5', '150 %']].map(([v, l]) => `<option value="${v}" ${zoom === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      </div>
    </div>
  </section>`;
}

// ---------- Handy als Fernbedienung (seit 2.57.0) ----------
// Auf dem Handy steuert man den Beamer wie mit einem Presenter: große Tasten Zurück/Weiter, Vorschau der aktuellen
// und der nächsten Phase, Timer und „Handy als Mikrofon“. Das Objekt-Raster bleibt über „Objekte zeigen“ erreichbar.
// Gilt nur für dieses Gerät (Lehrkraft 10.12.2026: „mehr als Presenter … und Mikrofon wenn benötigt“).
const PRES_KEY = 'klassenkompass.presenter';
let presOff = (() => { try { return localStorage.getItem(PRES_KEY) === 'off'; } catch { return false; } })();
const presenterOn = () => !area && !!root && isPhone() && !presOff;
function setPresenter(on) { presOff = !on; try { localStorage.setItem(PRES_KEY, on ? 'on' : 'off'); } catch {} shellKey = ''; draw(); }
let nextCache = { key: '', html: '' };
const noWid = h => h.replace(/data-wid="/g, 'data-pwid="').replace(/data-act="/g, 'data-pact="');
// seit 2.57.4 aufs Wichtigste reduziert (Lehrkraft 11.12.2026): Zurück/Weiter immer an derselben Stelle unten,
// Timer einfach (Zeit antippen = Start/Pause, −1/+1 Min.), „Handy als Mikrofon“ nur, wenn ein Objekt am Beamer ein Mikrofon nutzt
function presenterHtml(s) {
  const cur = s.lesson, l = cur && lessons.byId(cur.id), q = !l && tplSeq();
  const pw = Math.min(560, Math.max(240, Math.min(innerWidth, document.documentElement.clientWidth || innerWidth) - 24)), mm = ms => { const t = Math.ceil(ms / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
  const n = l ? l.phases.length : q ? q.list.length : 0, i = l ? cur.idx : q ? q.idx : 0;
  const name = l ? lessons.phaseTitle(l.phases[i]) : q ? q.list[i].name : '';
  const nextName = l ? (l.phases[i + 1] ? lessons.phaseTitle(l.phases[i + 1]) : '') : q ? (q.list[i + 1]?.name || '') : '';
  const tm = s.widgets.find(isTimer), mics = s.widgets.filter(extra.isMicWidget), micOn = extra.phoneMic.on(), run = tm && tm.endsAt !== null;
  const today = !l && !q ? lessons.onDay() : [];
  return `<section class="page screen presenter">
    <div class="pr-top">
      <div class="pr-head">${n ? `<p class="pr-pos">${i + 1}/${n}${nextName ? ` · danach: ${esc(nextName)}` : ' · letzte Phase'}</p><h1>${esc(name)}</h1>` : '<h1>Keine Stunde läuft</h1>'}</div>
      ${s.widgets.length ? `<div class="pr-pv" aria-hidden="true">${noWid(previewHtml(s.widgets, { width: pw, bg: s.background }))}</div>` : ''}
      ${tm?.fit && l ? `<p class="pr-fit">${tm.fit[0] < tm.fit[1] ? 'Hinter dem Plan' : 'Vor dem Plan'}: Timer ${tm.fit[0]} statt ${tm.fit[1]} Min., damit die Stunde pünktlich endet.</p>` : ''}
      ${tm ? `<div class="pr-timer ${run ? 'run' : ''}" data-wid="${esc(tm.id)}">
        <button type="button" class="btn ghost pr-tbtn" data-act="pr-min" data-d="-1" aria-label="Eine Minute weniger">−1</button>
        <button type="button" class="pr-time" data-act="toggle" aria-label="${run ? 'Pause' : 'Start'}"><span data-live="time">${mm(timerRemaining(tm, clockNow()))}</span><small>${icon(run ? 'pause' : 'play', 14)} ${run ? 'Pause' : 'Start'}</small></button>
        <button type="button" class="btn ghost pr-tbtn" data-act="pr-min" data-d="1" aria-label="Eine Minute mehr">+1</button></div>` : ''}
      ${mics.length ? `<button type="button" class="btn ${micOn ? 'primary' : 'ghost'} pr-mic" data-act="pr-mic" aria-pressed="${micOn}">${icon('mic', 18)} ${micOn ? 'Handy-Mikrofon an – beenden' : 'Handy als Mikrofon'}</button>` : ''}
      ${today.length ? `<div class="pr-list">${today.map(x => `<button type="button" class="pr-ph" data-act="pr-start" data-id="${esc(x.id)}"><span>${esc(x.start || '')}</span>${esc(x.title || 'Stunde')}</button>`).join('')}</div>` : ''}
      <div class="pr-foot">${window.__kkUpdate ? '<button type="button" class="link" data-act="pr-update">Neue Version laden</button>' : '<span></span>'}<button type="button" class="link" data-act="pr-off">Objekte zeigen</button></div>
    </div>
    <div class="pr-nav">
      <button type="button" class="btn pr-btn" data-act="pr-prev" ${n && i ? '' : 'disabled'} aria-label="Zurück">${icon('back', 34)}<span>Zurück</span></button>
      <button type="button" class="btn primary pr-btn" data-act="pr-next" ${n ? '' : 'disabled'} aria-label="Weiter">${icon('forward', 40)}<span>Weiter</span></button>
    </div>
  </section>`;
}
let presKey = '';
function drawPresenter(s) {
  const h = presenterHtml(s);
  if (h === presKey && root.querySelector('.presenter')) { updateLive(clockNow(), false); return; }
  const y = scrollY;
  presKey = h; shellKey = ''; wHtml.clear();
  document.body.classList.add('presenter-on');   // seit 2.57.2 Vollbild: ohne Kopfzeile, Leiste und Fußzeile
  root.innerHTML = h;
  images.hydrate(root);
  updateLive(clockNow(), false);
  if (scrollY !== y) scrollTo(0, y);
}
// Vollbild (Android, Tablet): beim ersten Tippen; iPhone kennt es für Seiten nicht – dort reicht die Ansicht ohne Leisten
function presFull() { const d = document.documentElement; if (!document.fullscreenElement && d.requestFullscreen) d.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); }
async function presenterAct(act, b) {
  const s = scr(), now = clockNow();
  if (act !== 'pr-off' && act !== 'pr-exitfull') presFull();
  switch (act) {
    case 'pr-prev': stepAny(-1); return true;
    case 'pr-next': if (!stepAny(1)) toast('Keine Stunde läuft – unten eine Stunde von heute wählen.'); return true;
    case 'pr-go': { const i = Number(b.dataset.i); if (s.lesson) lessons.go(i); return true; }
    case 'pr-start': { const l = lessons.byId(b.dataset.id); if (l) lessons.show(l, 0, { from: 'start' }); return true; }
    case 'pr-end': store.update(x => { delete x.screen.lesson; }); return true;
    case 'pr-off': if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); setPresenter(false); return true;
    case 'pr-update': window.__kkUpdate?.(); return true;
    case 'pr-on': setPresenter(true); return true;
    case 'pr-min': { const tm = s.widgets.find(isTimer), d = Number(b.dataset.d) * 60000; if (tm) patch(tm.id, x => {
      const rem = timerRemaining(x, now); if (rem + d < 10000) return;
      x.durationMs = Math.max(10000, x.durationMs + d); if (x.endsAt !== null) x.endsAt += d; else x.remainingMs = (x.remainingMs > 0 ? x.remainingMs : x.durationMs - d) + d; }); return true; }
    // nur für Objekte, die schon da sind (Lautstärke-Ampel, Ruhe-Welt, Arbeitsform mit Mikrofon): sie hören dann über das Handy
    case 'pr-mic': {
      if (extra.phoneMic.on()) { extra.phoneMic.stop(); draw(); return true; }
      await extra.phoneMic.start();
      if (extra.phoneMic.on()) store.update(x => { x.screen.widgets.forEach(w => { if (extra.isMicWidget(w)) w.src = 'phone'; }); });
      draw(); return true;
    }
  }
  return false;
}

// Handy: Objekte groß untereinander statt verkleinerter 16:9-Bühne – immer, unabhängig von der
// (mitsynchronisierten) Ansicht-Einstellung des PCs; in der großen Ansicht füllen sie den Bildschirm.
const isStack = () => root?.querySelector('#stage-wrap')?.classList.contains('stack');
const isTouch = () => matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
const isPhone = () => isTouch() && Math.min(innerWidth, innerHeight) < 600;
// Unterer Sicherheitsabstand (Home-Balken am iPad/iPhone), gemessen statt geschätzt
let insetProbe = null;
function bottomInset() {
  if (!insetProbe) { insetProbe = document.createElement('div'); insetProbe.style.cssText = 'position:fixed;left:0;bottom:0;width:0;visibility:hidden;pointer-events:none;height:env(safe-area-inset-bottom,0px)'; document.body.append(insetProbe); }
  return insetProbe.offsetHeight || 0;
}

// Folie über den ganzen Bildschirm (seit 2.47.1): Sie wird für eine Breite von etwa 1280 px gesetzt und dann auf den
// Bildschirm vergrößert – Schrift, Bilder und Abstände wachsen mit, jedes Seitenverhältnis wird ganz gefüllt. Passt der
// Inhalt nicht, wird schrittweise kleiner gesetzt.
function fitSlide(sl, vw, vh) {
  let k = Math.min(vw / 1280, vh / 640);
  for (let i = 0; i < 12; i++) {
    Object.assign(sl.style, { position: 'absolute', left: '0', top: '0', width: vw / k + 'px', height: vh / k + 'px', transform: `scale(${k})`, transformOrigin: '0 0' });
    if (sl.scrollHeight <= sl.clientHeight + 2 && sl.scrollWidth <= sl.clientWidth + 2) return;
    k *= 0.93;
  }
}

// Große Ansicht auf einer Fläche vw × vh (seit 2.80.1 eigene Funktionen, damit der PDF-/JPG-Export die Folien genauso setzt):
// layoutSolo – ein Objekt füllt alles (Folie über fitSlide, Timer & Co. mit w.ov oben rechts im selben Maßstab), gibt den Maßstab zurück
function layoutSolo(stage, ws, vw0, vh0) {
  stage.style.width = vw0 + 'px'; stage.style.height = vh0 + 'px';
  const sl = stage.querySelector('.widget.slide-w .sl');
  if (sl) {
    fitSlide(sl, vw0, vh0);
    // Timer über der Folie (seit 2.55.1): im selben Maßstab wie die Folie, oben rechts
    const k = parseFloat((sl.style.transform.match(/scale\(([\d.]+)\)/) || [])[1]) || 1;
    for (const w of ws.filter(w => w.ov)) {
      const el = stage.querySelector(`.widget[data-wid="${CSS.escape(w.id)}"]`); if (!el) continue;
      Object.assign(el.style, { left: (vw0 - (1280 - w.x) * k) + 'px', top: (w.y * k) + 'px', width: w.width + 'px', height: w.height + 'px', transform: `scale(${k})`, transformOrigin: '0 0' });
    }
    return 1;
  }
  // Auftragskarte, Check-in usw. (seit 2.55.0): genauso groß wie eine Folie – gleiche Schrift, gleiches Farbband
  const k = Math.min(vw0 / 1280, vh0 / 640), Wl = vw0 / k, Hl = vh0 / k;
  Object.assign(stage.style, { width: Wl + 'px', height: Hl + 'px', transform: `scale(${k})` });
  for (const w of ws.filter(w => w.ov)) {
    const el = stage.querySelector(`.widget[data-wid="${CSS.escape(w.id)}"]`); if (!el) continue;
    // am rechten Rand verankert; eine Karte, die bis unten reicht, wächst mit der Höhe des Bildschirms
    const h = w.y + w.height >= 680 ? Hl - 20 - w.y : w.height;
    Object.assign(el.style, { left: (w.x + Wl - 1280) + 'px', top: w.y + 'px', width: w.width + 'px', height: h + 'px' });
  }
  return k;
}
// layoutBox – mehrere Objekte: der Bereich mit den Objekten füllt die Fläche (seit 2.18.0), gibt den Maßstab zurück
function layoutBox(stage, ws, availW, availH, emptyW = SCREEN_W) {
  const pad = 16;
  const b = ws.length ? ws.reduce((a, w) => [Math.min(a[0], w.x), Math.min(a[1], w.y), Math.max(a[2], w.x + w.width), Math.max(a[3], w.y + w.height)], [Infinity, Infinity, -Infinity, -Infinity]) : [0, 0, emptyW, SCREEN_H];
  const bx = Math.max(0, b[0] - pad), by = Math.max(0, b[1] - pad), bw = Math.max(1, b[2] + pad - bx), bh = Math.max(1, b[3] + pad - by);
  const k = Math.min(availW / bw, availH / bh, 4);
  const tx = (availW - bw * k) / 2 - bx * k, ty = (availH - bh * k) / 2 - by * k;
  stage.style.transform = `translate(${tx}px, ${ty}px) scale(${k})`;
  return k;
}
// Für den Export (js/export.js): Objekte einer Phase wie in der großen Ansicht. stageHtml liefert die Objekte mit Startwerten
// (Timer zeigt die volle Zeit), presentLayout setzt sie auf vw × vh – dieselben Regeln wie fit() beim Präsentieren.
export const isSolo = ws => ws.filter(w => !w.ov).length === 1;
export function stageHtml(ws) { return ws.map(widgetHtml).join(''); }
export function stageLive(host, ws) { updateLive(clockNow(), false, host, ws); }
export function presentLayout(wrap, stage, ws, vw, vh) {
  const solo = isSolo(ws);
  wrap.classList.toggle('solo', solo);
  if (solo) return layoutSolo(stage, ws, vw, vh);
  stage.style.width = Math.min(SCREEN_W_WIDE, Math.max(SCREEN_W, ...ws.map(w => w.x + w.width))) + 'px'; stage.style.height = SCREEN_H + 'px';
  return layoutBox(stage, ws, vw, vh);
}

function fit() {
  const wrap = root?.querySelector('#stage-wrap'), stage = root?.querySelector('#stage'); if (!wrap || !stage) return;
  const z = zoom, availW = wrap.clientWidth;
  const presenting = document.body.classList.contains('presenting');
  // Große Ansicht mit nur einem Objekt (seit 2.31.1): Es füllt ohne Rahmen den ganzen Bildschirm
  // seit 2.55.0: Objekte mit w.ov (z. B. Timer, Dienste) liegen über dem Hauptobjekt einer Stunde und zählen nicht mit
  const solo = presenting && scr().widgets.filter(w => !w.ov).length === 1;
  wrap.classList.toggle('solo', solo);
  if (solo) {
    const vh0 = window.visualViewport?.height || innerHeight;
    scale = 1; stage.style.transform = 'none'; stage.style.marginLeft = '0'; wrap.classList.remove('scroll-x', 'stack');
    root.querySelector('.screen')?.classList.remove('stacked');
    // die Bühne liegt fest über dem ganzen Fenster (CSS .stage-wrap.solo)
    const vw0 = window.visualViewport?.width || innerWidth;
    wrap.style.height = '';
    scale = layoutSolo(stage, scr().widgets, vw0, vh0);
    return;
  }
  stage.querySelectorAll('.sl[style]').forEach(el => el.removeAttribute('style'));
  for (const w of scr().widgets.filter(w => w.ov)) { const el = stage.querySelector(`.widget[data-wid="${CSS.escape(w.id)}"]`); if (el) Object.assign(el.style, { left: w.x + 'px', top: w.y + 'px', width: w.width + 'px', height: w.height + 'px', transform: '' }); }
  stage.style.width = W() + 'px'; stage.style.height = SCREEN_H + 'px';
  // Tablett hochkant in der großen Ansicht: Objekte groß untereinander statt einer kleinen 16:9-Bühne
  const stack = isPhone() || (availW < 640 && (z === 'auto' || presenting)) || (presenting && isTouch() && innerHeight > innerWidth);
  wrap.classList.toggle('stack', stack);
  root.querySelector('.screen')?.classList.toggle('stacked', stack);
  if (stack) {
    scale = 1; stage.style.transform = 'none'; stage.style.marginLeft = '0'; wrap.style.height = ''; wrap.classList.remove('scroll-x');
    return;
  }
  const vh = window.visualViewport?.height || innerHeight;
  const top = wrap.getBoundingClientRect().top + (window.scrollY || 0);
  const availH = presenting ? vh - top - Math.max(12, bottomInset()) - 2 : Math.max(320, vh - wrap.getBoundingClientRect().top - 150);
  if (presenting) {
    // Große Ansicht (seit 2.18.0): Nicht die ganze 16:9-Bühne, sondern der Bereich mit den Objekten füllt den
    // Bildschirm – bei jedem Seitenverhältnis (4:3-Beamer, Tablet, Handy quer) ohne breite leere Ränder.
    scale = layoutBox(stage, scr().widgets, availW, availH, W());
    stage.style.marginLeft = '0'; wrap.style.height = availH + 'px'; wrap.classList.remove('scroll-x');
    return;
  }
  if (z === 'fit') scale = Math.min(availW / W(), availH / SCREEN_H);
  else if (z === 'auto') scale = Math.max(0.4, Math.min(availW / W(), 1.6, innerWidth >= 1800 ? availH / SCREEN_H : Infinity));
  else scale = Number(z) || 1;
  stage.style.transform = `scale(${scale})`;
  wrap.style.height = SCREEN_H * scale + 'px';
  wrap.classList.toggle('scroll-x', W() * scale > availW + 1);
  stage.style.marginLeft = W() * scale < availW ? (availW - W() * scale) / 2 + 'px' : '0';
}

// Vorschau (seit 2.47.0): Objekte als kleine, nicht bedienbare Folie – z. B. neben einer Phase im Editor
export function previewHtml(widgets, { width = 336, bg = 'paper' } = {}) {
  const k = width / SCREEN_W, mmss = ms => { const t = Math.round(ms / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
  const inner = widgets.map(w => { let h = widgetHtml(w); if (w.type === 'timer') h = h.replace('data-live="time"></div>', `data-live="time">${mmss(w.durationMs)}</div>`); return h; }).join('')
    .replace(/<(\/?)(button|form|a)\b/g, '<$1span').replace(/<(textarea|select)\b[\s\S]*?<\/\1>/g, '');   // nicht bedienbar, darf in Knöpfen stehen
  return `<div class="pv-wrap screen bg-${bg}" style="width:${width}px;height:${Math.round(SCREEN_H * k)}px" aria-hidden="true"><div class="stage pv-stage" style="width:${SCREEN_W}px;height:${SCREEN_H}px;transform:scale(${k})">${inner}</div></div>`;
}

// ---------- Widgets ----------
function frame(w, inner, cls = '') {
  // seit 2.31.1: ohne Titelzeile – Zahnrad und Papierkorb schweben oben rechts und erscheinen beim Darüberfahren bzw.
  // Antippen; der Titel bleibt als Name für Vorleseprogramme (aria-label)
  // seit 2.54.0: Objekte einer Stunde im Folien-Design (w.look 'sl'): gleiche Schrift, Größen und Farbband wie die Folien
  const sl = w.look === 'sl', fam = ['info', 'allg', 'auftrag'].includes(w.fam) ? w.fam : 'info';
  if (sl) cls += ` sl-look fam-${fam}`;
  if (w.ov) cls += ' ov';
  if (w.ovr > 0 && !['slide', 'task'].includes(w.type)) cls += ' has-ovr';
  return `<div class="widget ${cls} ${selected === w.id ? 'selected' : ''}" data-wid="${esc(w.id)}" tabindex="0" aria-label="${esc(w.label || '')}" style="left:${w.x}px;top:${w.y}px;width:${w.width}px;height:${w.height}px;order:${Math.round(w.y / 20) * 10000 + Math.round(w.x)}${w.k > 0 && w.k < 2 ? `;--sl-k:${Number(w.k)}` : ''}${w.ovr > 0 && !['slide', 'task'].includes(w.type) ? `;--ovr:${Math.min(600, Number(w.ovr))}px` : ''}">
    <div class="w-head" data-drag>
      <span class="w-tools">${w.type === 'timer' ? `<button class="icon-btn xs" data-act="reset" title="Zurücksetzen">${icon('reset', 15)}</button>${w.style === 'egg' && albumGroup() ? `<button class="icon-btn xs" data-act="album" title="Album: geschlüpfte Tiere">${icon('star', 15)}</button>` : ''}` : ''}<button class="icon-btn xs" data-act="fav" title="Als Favorit speichern – steht dann oben in der Leiste">${icon('star', 15)}</button><button class="icon-btn xs" data-act="settings" title="Einstellungen">${icon('gear', 15)}</button><button class="icon-btn xs" data-act="remove" title="Entfernen">${icon('trash', 15)}</button></span></div>
    ${sl && w.band ? `<h3 class="sl-band">${esc(String(w.band).slice(0, 70))}</h3>` : ''}<div class="w-body">${inner}</div><div class="w-resize" data-resize title="Größe ändern"></div></div>`;
}
const ctrl = (w, running, extra = '') => `<div class="w-ctrl">
  <button class="round-btn primary" data-act="${running ? 'pause' : 'start'}" aria-label="${running ? 'Pause' : 'Start'}">${icon(running ? 'pause' : 'play', 18)}</button>
  <button class="round-btn" data-act="reset" aria-label="Zurücksetzen">${icon('reset', 18)}</button>${extra}</div>`;

function widgetHtml(w) {
  if (w.type === 'timer') {
    const running = w.endsAt !== null;
    const sound = `<button class="round-btn" data-act="sound" aria-label="Ton ein/aus" title="${w.sound ? 'Ton an' : 'Ton aus'}">${icon(w.sound ? 'volume' : 'mute', 18)}</button>`;
    if (w.style === 'circle') return frame(w, `<div class="circle-timer"><svg viewBox="0 0 100 100" data-act="toggle" role="button" aria-label="Start oder Pause"><circle cx="50" cy="50" r="44" class="ct-track"/><circle data-live="arc" cx="50" cy="50" r="44" pathLength="100" class="ct-arc" transform="rotate(-90 50 50)"/></svg><div class="ct-center"><div class="time" data-live="time" data-act="settings" role="button" title="Zeit ändern"></div><small class="ct-total" data-live="total"></small></div></div>${ctrl(w, running)}<p class="w-state" data-live="state"></p>${endPickHtml(w)}`, 'timer circle' + (running ? ' running' : ''));
    const ep = endPickHtml(w);
    if (w.style === 'egg') return frame(w, `<div class="egg-wrap"><div class="egg-timer" data-live="egg" data-act="toggle" role="button" aria-label="Start oder Pause">${eggSvg()}</div><div class="time" data-live="time" data-act="settings" role="button" title="Zeit ändern"></div></div>${ctrl(w, running)}<p class="w-state" data-live="state"></p>${ep}`, 'timer egg' + (running ? ' running' : ''));
    // seit 2.31.0: Mochi wird Biss für Biss gegessen, die Maus frisst ihren Käse
    if (w.style === 'mochi') return frame(w, `<div class="art-timer" data-live="mochi" data-act="toggle" role="button" aria-label="Start oder Pause">${mochiSvg(w.id, w.vseed ?? w.id.length)}</div><div class="time" data-live="time" data-act="settings" role="button" title="Zeit ändern"></div>${ctrl(w, running)}<p class="w-state" data-live="state"></p>${ep}`, 'timer mochi' + (running ? ' running' : ''));
    if (w.style === 'mouse') return frame(w, `<div class="art-timer" data-live="mouse" data-act="toggle" role="button" aria-label="Start oder Pause">${mouseSvg(w.id)}</div><div class="time" data-live="time" data-act="settings" role="button" title="Zeit ändern"></div>${ctrl(w, running)}<p class="w-state" data-live="state"></p>${ep}`, 'timer mouse' + (running ? ' running' : ''));
    return frame(w, `<div class="time big" data-live="time" data-act="settings" role="button" title="Zeit ändern"></div><div class="bar" data-act="toggle" role="button" aria-label="Start oder Pause"><span data-live="bar"></span></div>${ctrl(w, running)}<p class="w-state" data-live="state"></p>${ep}`, 'timer digital' + (running ? ' running' : ''));
  }
  if (w.type === 'qr') {
    let svg = '';
    try { svg = w.content ? qrSvg(w.content) : ''; } catch (e) { svg = `<p class="muted">${esc(e.message)}</p>`; }
    return frame(w, w.content ? `<div class="qr-box">${svg}</div><p class="qr-text" title="${esc(w.content)}">${esc(w.content)}</p>`
      : `<form class="qr-form" data-qr="${esc(w.id)}"><textarea class="input" name="content" rows="3" placeholder="Link oder Text"></textarea><button class="btn primary sm">QR-Code erstellen</button></form>`, 'qr');
  }
  if (w.type === 'stopwatch') {
    const running = w.startedAt !== null;
    if (w.mode === 'people') return frame(w, `<div class="time mid" data-live="sw"></div>
      ${ctrl(w, running)}
      <form class="sw-record" data-record="${esc(w.id)}"><input class="input sm" name="name" placeholder="Vorname oder Startnummer (optional)" maxlength="40"><button class="btn primary sm" ${running ? '' : 'disabled'}>Zeit speichern</button></form>
      <ol class="results">${w.results.map((r, i) => `<li><span class="rank">${i + 1}.</span><button class="link" data-act="rename-result" data-rid="${esc(r.id)}">${esc(r.name)}</button><span class="rt">${swText(r.elapsedMs)}</span><button class="icon-btn xs" data-act="del-result" data-rid="${esc(r.id)}" aria-label="Messung entfernen">${icon('x', 13)}</button></li>`).join('')}</ol>
      ${w.results.length ? `<p class="sw-links"><button class="link small-text" data-act="csv-results">${icon('download', 13)} Als Tabelle (CSV)</button><button class="link small-text" data-act="clear-results">Liste leeren</button></p>` : ''}`, 'stopwatch people');
    return frame(w, `<div class="time big" data-live="sw"></div>${ctrl(w, running)}`, 'stopwatch');
  }
  if (w.type === 'interval') {
    const running = w.startedAt !== null;
    return frame(w, `<p class="phase" data-live="phase"></p><div class="time big" data-live="iv"></div><p class="iv-meta" data-live="meta"></p><div class="bar"><span data-live="ivbar"></span></div>${ctrl(w, running)}<p class="w-state" data-live="ivtotal"></p>`, 'interval');
  }
  if (w.type === 'dcam') return frame(w, delaycam.widgetInner(), 'dcam-w');
  if (w.type === 'slide') return frame(w, slides.html(w), 'slide-w');
  if (w.type === 'quizw') return frame(w, quiz.widgetHtml(), 'quiz-w');
  if (w.type === 'jeow') return frame(w, jeopardy.widgetHtml(), 'quiz-w jeo-w');   // seit 2.52.0
  if (w.type === 'lgw') return frame(w, lgw.html(w), 'lgw-w');   // seit 2.52.0
  if (w.type === 'hall') {
    const p = w.planId ? hall.planById(w.planId) : null;
    return frame(w, p ? `<div class="hall-mini">${hall.boardSvg(p, { crop: true })}</div>`
      : `<div class="hall-pick"><p class="muted small-text">${w.planId ? 'Dieser Hallenplan wurde gelöscht.' : 'Welcher Hallenplan soll hier stehen?'}</p><button class="btn primary sm" data-act="settings">${icon('hall', 15)} Hallenplan wählen</button><p class="muted small-text">Hallenpläne zeichnest du im Bereich Hallenpläne.</p></div>`, 'hall');
  }
  if (extra.TYPES.includes(w.type)) { const [inner, cls] = extra.html(w, { ctrl }); return frame(w, inner, cls); }
  return '';
}

// Zifferblatt des Kreis-Timers (seit 2.19.0, neu gestaltet 2.41.0): Ring mit ablaufendem Sektor wie bei der Zeitdauer-Uhr
// in PowerPoint, innen eine weiße Scheibe mit der Restzeit (nichts verdeckt mehr den Sektor), 12 Punkte auf dem Rand
// (oben größer), ein Knopf an der Kante des Sektors zeigt, wo die Zeit gerade steht
// seit 2.67.0 schlicht (Lehrkraft 11.12.2026: „minimalistischer, aber schön“): nur ein ruhiger Ring mit runden Enden und die große
// Zeit in der Mitte; die Restzeit läuft im Uhrzeigersinn ab (seit 2.66.0)
// Farbe des Timers nach verbleibender Zeit (seit 2.19.0): Grün, dann Gelb, zuletzt Orange-Rot
const T_STOPS = [[0, [229, 72, 77]], [0.12, [240, 138, 44]], [0.3, [242, 178, 51]], [0.55, [88, 176, 74]], [1, [47, 158, 115]]];
const timeColor = frac => {
  const f = clamp(frac, 0, 1), i = Math.max(1, T_STOPS.findIndex(([p]) => p >= f)), [p0, c0] = T_STOPS[i - 1], [p1, c1] = T_STOPS[i], t = (f - p0) / (p1 - p0 || 1);
  return `rgb(${c0.map((c, k) => Math.round(c + (c1[k] - c) * t)).join(' ')})`;
};

// Ei-Timer, Risse (seit 2.29.0): feine, unregelmäßige Risse, die zur Spitze hin dünner werden und Stück für Stück
// weiterlaufen. Sie beginnen an der Pickstelle: erst springt sie sternförmig, dann läuft ein Riss als Ring um das Ei (leicht
// gewölbt, wie um ein rundes Ei herum) nach links und rechts, von ihm zweigen Haarrisse ab; zum Schluss platzen am Ring
// kleine Schalensplitter ab. Jeder Riss hat darunter eine helle
// Bruchkante. Alles wird einmal mit festem Startwert erzeugt (auf allen Geräten gleich). Beim Schlüpfen bricht die Schale
// genau entlang des Rings: Unterschale und Deckel haben denselben Rand.
const EGG = (() => {
  let seed = 20261203;
  const r = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const f = v => +v.toFixed(2);
  const ring = x => { const u = Math.min(1, Math.abs(x - 60) / 34); return 66 + 6.5 * Math.sqrt(1 - u * u); };
  const inside = (x, y) => { const hw = y >= 66 ? Math.sqrt(Math.max(0, 34 * 34 - (y - 66) ** 2)) : 34 * Math.sqrt(Math.max(0, 1 - ((66 - y) / 54) ** 2)); return Math.abs(x - 60) < hw - 2.5; };
  const PX = 61, pip = [PX, f(ring(PX) - 1)];
  // Ring vom Pickpunkt zu einer Seite: kleine, unregelmäßige Schritte, Ausschlag zum Rand hin kleiner
  const half = dir => { const pts = [pip]; let x = PX, n = -1;
    for (;;) { x += dir * (1.1 + r() * 2.1); const u = Math.min(1, Math.abs(x - 60) / 34);
      if (u >= 0.985) { pts.push([dir > 0 ? 94 : 26, 66]); break; }
      n = Math.max(-2.4, Math.min(2.4, n * 0.55 + (r() - 0.5) * 3.4)); pts.push([f(x), f(ring(x) + n * Math.sqrt(1 - u * u))]); }
    return pts; };
  const right = half(1), left = half(-1);
  // Haarriss: Zufallsweg von einem Punkt aus, bricht am Rand des Eis ab
  const walk = (x, y, ang, len) => { const pts = [[f(x), f(y)]]; let d = 0;
    while (d < len) { ang += (r() - 0.5) * 0.9; const st = 0.9 + r() * 1.3; x += Math.cos(ang) * st; y += Math.sin(ang) * st; d += st; if (!inside(x, y)) break; pts.push([f(x), f(y)]); }
    return pts; };
  const cracks = [];   // { pts, w0, w1, a, b }
  const add = (pts, w0, w1, a, b) => { if (pts.length > 1) cracks.push({ pts, w0, w1, a, b }); };
  // Pickstelle: sternförmig
  for (let i = 0; i < 5; i++) { const ang = (i / 5) * Math.PI * 2 + 0.6 + r() * 0.4; add(walk(pip[0], pip[1], ang, 5 + r() * 4), 0.6, 0.08, 0.02 + i * 0.03, 0.22 + i * 0.03); }
  add(right, 1.15, 0.5, 0.12, 0.72); add(left, 1.15, 0.5, 0.17, 0.78);
  // Haarrisse vom Ring (nach oben und unten), manche mit kleinem Seitenast
  const fromRing = (pts, t0, t1) => { for (let i = 2; i < pts.length - 2; i += 2 + Math.floor(r() * 3)) {
    const [x, y] = pts[i], at = t0 + (t1 - t0) * i / pts.length, up = r() < 0.62, ang = (up ? -1 : 1) * Math.PI / 2 + (r() - 0.5) * 1.1;
    const br = walk(x, y, ang, 5 + r() * 13), a = at + 0.04, b = Math.min(0.96, a + 0.08 + br.length * 0.012); add(br, 0.8, 0.1, a, b);
    if (br.length > 5 && r() < 0.55) { const k = 2 + Math.floor(r() * (br.length - 4)); add(walk(br[k][0], br[k][1], ang + (r() < 0.5 ? -1 : 1) * (0.7 + r() * 0.5), 2 + r() * 4), 0.5, 0.08, b - 0.03, Math.min(0.98, b + 0.08)); }
  } };
  fromRing(right, 0.12, 0.72); fromRing(left, 0.17, 0.78);
  // Riss als Folge kurzer, sich verjüngender Stücke (je mit heller Kante); jedes Stück erscheint in seinem Zeitabschnitt
  const quad = (p, q, wa, wb, dx = 0, dy = 0) => { const vx = q[0] - p[0], vy = q[1] - p[1], L = Math.hypot(vx, vy) || 1, nx = -vy / L, ny = vx / L, ex = vx / L * 0.25, ey = vy / L * 0.25;
    const P = [p[0] - ex + dx, p[1] - ey + dy], Q = [q[0] + ex + dx, q[1] + ey + dy];
    return `M${f(P[0] + nx * wa / 2)} ${f(P[1] + ny * wa / 2)}L${f(Q[0] + nx * wb / 2)} ${f(Q[1] + ny * wb / 2)}L${f(Q[0] - nx * wb / 2)} ${f(Q[1] - ny * wb / 2)}L${f(P[0] - nx * wa / 2)} ${f(P[1] - ny * wa / 2)}z`; };
  let hi = '', dk = '';
  for (const c of cracks) { const n = c.pts.length - 1;
    for (let i = 0; i < n; i++) { const wa = c.w0 + (c.w1 - c.w0) * i / n, wb = c.w0 + (c.w1 - c.w0) * (i + 1) / n, fa = f(c.a + (c.b - c.a) * i / n), fb = f(c.a + (c.b - c.a) * (i + 1) / n);
      hi += `<path class="crack-hi" data-fade="${fa},${fb},.8" d="${quad(c.pts[i], c.pts[i + 1], wa * 0.85, wb * 0.85, 0.35, 0.65)}"/>`;
      dk += `<path class="crack" data-fade="${fa},${fb},1" d="${quad(c.pts[i], c.pts[i + 1], wa, wb)}"/>`; } }
  // kleine Schalensplitter am Ring, kurz vor dem Schlüpfen
  const chip = (pts, i, a) => { const [x, y] = pts[i]; return `<path class="egg-chip" data-fade="${a},${a + 0.05},1" d="M${f(x - 1)} ${f(y)}L${f(x + 0.2)} ${f(y - 1.3)}L${f(x + 1.3)} ${f(y + 0.2)}L${f(x)} ${f(y + 1)}z"/>`; };
  const chips = chip(right, Math.floor(right.length * 0.45), 0.88) + chip(left, Math.floor(left.length * 0.55), 0.91) + chip(right, Math.floor(right.length * 0.75), 0.94);
  const line = [...left].reverse().concat(right.slice(1));
  return { svg: hi + dk + chips, line: line.map(([x, y]) => `${x} ${y}`).join('L'), lineRev: [...line].reverse().map(([x, y]) => `${x} ${y}`).join('L') };
})();

// ---------- Am Ende ziehen (seit 2.31.0) ----------
// Ist die Zeit um, zeigt der Timer ein gezogenes Kind bzw. eine Gruppe der gewählten Lerngruppe (ohne „fehlt heute“).
// Gezogen wird mit einem Zufallswert aus Timer und Endzeit – auf allen Geräten dasselbe Ergebnis, ohne zu speichern.
const endPickHtml = w => (w.endPick === 'person' || w.endPick === 'group' ? '<div class="t-endpick" data-live="endpick" hidden></div>' : '');
function seeded(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
function endPickResult(w) {
  const g = groups.byId(w.pickSrc) || groups.active(); if (!g) return null;
  const off = groups.absent(g.id), r = seeded(w.id + ':' + w.endsAt);
  if (w.endPick === 'group') {
    const k = groups.sportView(g), names = new Map(g.students.map(p => [p.id, p.name])), word = groups.isSport(g) ? 'Team' : 'Gruppe';
    const list = k.teams.length >= 2 ? k.teams.map((t, i) => ({ name: word === 'Gruppe' ? String(t.name || '').replace(/^Team (\d+)$/, 'Gruppe $1') || `Gruppe ${i + 1}` : t.name || `Team ${i + 1}`, sub: t.members.filter(id => !off.has(id)).map(id => names.get(id)).filter(Boolean).join(' · '), i })).filter(t => t.sub)
      : Array.from({ length: clamp(Number(k.teamCount) || 4, 2, 20) }, (_, i) => ({ name: `${word} ${i + 1}`, sub: '', i }));
    return list.length ? { ...list[Math.floor(r() * list.length)], kind: 'group' } : null;
  }
  const kids = g.students.filter(p => !off.has(p.id)); if (!kids.length) return null;
  return { name: kids[Math.floor(r() * kids.length)].name, kind: 'person' };
}
function endPickLive(w, el, box, done, now) {
  if (!box) return;
  if (!done) { if (!box.hidden) { box.hidden = true; box.dataset.k = ''; } return; }
  const key = String(w.endsAt); if (box.dataset.k === key) return; box.dataset.k = key;
  const res = endPickResult(w); if (!res) { box.hidden = true; return; }
  box.innerHTML = `<small>${res.kind === 'group' ? 'Gelost' : 'Gezogen'}:</small><b ${res.kind === 'group' ? `style="${palStyle(res.i)}" class="grp"` : ''}>${esc(res.name)}</b>${res.sub ? `<span>${esc(res.sub)}</span>` : ''}`;
  box.hidden = false; box.classList.toggle('pop', now - w.endsAt < 3000);
}

// ---------- Tier-Sammelalbum (seit 2.30.0) ----------
// Schlüpft ein Tier, kommt es ins Album der gewählten Lerngruppe (screen.album[Kennung]). Gezählt wird nur kurz nach dem
// Ende (nicht beim späteren Öffnen); laufen mehrere Geräte, tragen alle dasselbe Tier ein (gleicher Stand).
const hatchSeen = new Set();
const albumGroup = () => groups.active();
const albumOf = (gid, s = scr()) => (s.album && Array.isArray(s.album[gid]) ? s.album[gid] : []);
function albumBtn() {
  const g = albumGroup(); if (!g) return '';
  return `<button class="link egg-album no-present" data-act="album" title="Welche Tiere sind in ${esc(g.name)} schon geschlüpft?">${icon('star', 13)} Album ${albumOf(g.id).length}/${petCount()}</button>`;
}
function albumRecord(w, pet, now) {
  const key = w.id + ':' + w.endsAt; if (hatchSeen.has(key)) return; hatchSeen.add(key);
  const g = albumGroup(); if (!g || now - w.endsAt > 60000 || albumOf(g.id).includes(pet)) return;
  store.update(s => { s.screen.album ||= {}; s.screen.album[g.id] = [...new Set([...(s.screen.album[g.id] || []), pet])]; });
  toast(`Neu im Album von ${g.name}: ${petName(pet)}!`);
}
function albumDialog() {
  const list = groups.list(); if (!list.length) return toast('Lege zuerst eine Lerngruppe an.');
  let gid = albumGroup()?.id || list[0].id;
  const grid = () => { const have = new Set(albumOf(gid)); return `<p class="album-count"><b>${have.size}</b> von ${petCount()} Tieren gefunden</p><div class="album-grid">${Array.from({ length: petCount() }, (_, i) => have.has(i)
    ? `<figure class="album-tile got">${petCard(i)}<figcaption>${esc(petName(i))}</figcaption></figure>`
    : `<figure class="album-tile">${petCard(i)}<figcaption>?</figcaption></figure>`).join('')}</div>`; };
  dialog({ title: 'Tier-Sammelalbum', wide: true, submit: null, cancel: 'Schließen', body: `<label class="field">Lerngruppe<select class="select" name="ag">${list.map(g => `<option value="${esc(g.id)}" ${g.id === gid ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select></label>
    <div data-album>${grid()}</div><p class="muted small-text">Jedes Mal, wenn beim Ei-Timer ein Tier schlüpft, kommt es ins Album der gerade gewählten Lerngruppe. Schafft die Klasse alle ${petCount()}? <button type="button" class="link danger-link" data-album-reset>Album dieser Lerngruppe leeren</button></p>`,
    onOpen: el => {
      const box = el.querySelector('[data-album]');
      el.querySelector('[name=ag]').onchange = e => { gid = e.target.value; box.innerHTML = grid(); };
      el.querySelector('[data-album-reset]').onclick = async () => {
        if (!albumOf(gid).length) return;
        if (!await confirmDialog('Album leeren', `Alle gefundenen Tiere von „${list.find(g => g.id === gid)?.name}“ aus dem Album entfernen?`)) return;
        store.update(s => { if (s.screen.album) delete s.screen.album[gid]; }); box.innerHTML = grid();
      };
    } });
}

const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function eggSvg() {
  // eigenes, schlichtes Motiv: Ei bekommt mit der Zeit immer mehr Risse und bricht am Ende auf;
  // heraus schaut jedes Mal ein anderes Tier (js/hatch.js)
  // seit 2.19.2: Schale mit sanftem Verlauf, Schalenrand mit Kante (hell) und Innenseite (dunkler) – Verläufe stehen außerhalb von egg-whole/egg-open, weil diese abwechselnd ausgeblendet sind
  // seit 2.28.0: Schlüpfen als kleine Szene – in den letzten Sekunden zittert das Ei immer stärker und die Risse glühen; beim
  // Aufbrechen Lichtblitz, fliegende Schalenstücke, der Deckel fliegt hoch und landet neben dem Ei, das Tier hüpft heraus;
  // danach Lichtstrahlen und funkelnde Sterne. Bodenschatten unter dem Ei. Nur das Aufbrechen selbst ist einmalig (.fresh).
  const star = (x, y, r, d) => `<path class="egg-star" style="--d:${d}s" d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z"/>`;
  const shards = [[40, 66, -26, -30, -220], [50, 62, -12, -40, 160], [70, 62, 14, -42, -150], [80, 66, 28, -28, 240], [34, 72, -34, -12, 120], [86, 72, 34, -14, -200], [56, 68, -6, -48, 300], [64, 68, 8, -50, -280]]
    .map(([x, y, dx, dy, r], i) => `<g transform="translate(${x} ${y})"><path class="egg-shard" style="--dx:${dx}px;--dy:${dy}px;--r:${r}deg" d="${i % 2 ? 'M-3.5 -2.5L3 -3L1.5 3z' : 'M-3 2L0 -3.5L3.5 2.5z'}" fill="#fbf1d9" stroke="#d9c393" stroke-width=".8" stroke-linejoin="round"/></g>`).join('');
  const rays = Array.from({ length: 12 }, (_, i) => { const a = i * 30 * Math.PI / 180, b = (i * 30 + 11) * Math.PI / 180, R = 54;
    return `<path d="M0 0L${(R * Math.sin(a)).toFixed(1)} ${(-R * Math.cos(a)).toFixed(1)}L${(R * Math.sin(b)).toFixed(1)} ${(-R * Math.cos(b)).toFixed(1)}z"/>`; }).join('');
  return `<svg viewBox="0 0 120 120" class="egg-svg">
    <defs><radialGradient id="egg-g" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#fffdf6"/><stop offset=".55" stop-color="#fbf1d9"/><stop offset="1" stop-color="#efdcb2"/></radialGradient>
      <linearGradient id="egg-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdf6e4"/><stop offset="1" stop-color="#ecd8ab"/></linearGradient>
      <radialGradient id="egg-fl"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#fff4c4" stop-opacity=".95"/><stop offset=".7" stop-color="#ffd66b" stop-opacity=".45"/><stop offset="1" stop-color="#ffc940" stop-opacity="0"/></radialGradient>
      <radialGradient id="egg-ray"><stop offset=".25" stop-color="#ffd66b" stop-opacity=".9"/><stop offset="1" stop-color="#ffd66b" stop-opacity="0"/></radialGradient></defs>
    <ellipse class="egg-shadow" cx="60" cy="101.5" rx="31" ry="4.2"/>
    <circle class="egg-glow" cx="60" cy="62" r="44" fill="url(#egg-fl)"/>
    <g class="egg-whole"><path d="M60 12c20 0 34 32 34 54a34 34 0 0 1-68 0c0-22 14-54 34-54z" fill="url(#egg-g)" stroke="#e2cfa3" stroke-width="2"/>
      <path d="M44 30c-5 7-8 15-9 22" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/>
      <g class="cracks" data-live="cracks">${EGG.svg}</g></g>
    <g class="egg-open">
      <g class="egg-rays-in" transform="translate(60 54)"><g class="egg-rays" fill="url(#egg-ray)">${rays}</g></g>
      <circle class="egg-flash" cx="60" cy="60" r="46" fill="url(#egg-fl)"/>
      <g class="eh" transform="translate(0 -4)"><g class="egg-chick" data-live="pet"></g></g>
      <path class="egg-bottom eh" d="M${EGG.line}A34 34 0 0 1 26 66z" fill="url(#egg-b)" stroke="#e2cfa3" stroke-width="2" stroke-linejoin="round"/>
      <path class="egg-rim eh" d="M${EGG.line}" transform="translate(0 1.5)" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round"/>
      <g class="egg-shards">${shards}</g>
      <path class="egg-cap" d="M26 66C26 44 40 12 60 12S94 44 94 66L${EGG.lineRev}z" fill="url(#egg-g)" stroke="#e2cfa3" stroke-width="2" stroke-linejoin="round"/>
      <g class="egg-sparks">${star(20, 30, 5, 0)}${star(99, 22, 6, .5)}${star(104, 54, 4, 1.1)}${star(14, 60, 3.5, .8)}${star(30, 12, 3, 1.5)}</g></g></svg>`;
}

// Risse: jeder Riss wächst in seinem Abschnitt der Laufzeit (0 = Start, 1 = Ende) von 0 bis zur vollen Länge
function setCracks(g, p) {
  // Risse, Delle, Schalenstücke, Loch und Splitter blenden in ihrem Zeitabschnitt ein (dritte Zahl: höchste Deckkraft)
  p = Math.round(p * 500) / 500; if (g._p === p) return; g._p = p;
  for (const c of g.querySelectorAll('[data-fade]')) {
    const [a, b, m] = c.dataset.fade.split(',').map(Number), v = String(+(clamp((p - a) / (b - a), 0, 1) * m).toFixed(3));
    if (c._v !== v) { c._v = v; c.style.opacity = v; }
  }
}

// Endtöne: für jeden laufenden Timer mit Ton im Voraus einplanen, bei Pause, Zurücksetzen, Ton aus oder Entfernen sofort stoppen.
// Dazu der Vorwarnton (leise, einstellbar) – ebenfalls im Voraus, damit er auch im Hintergrund erklingt.
const toneOf = w => ({ tone: endToneId(w.tone), volume: (w.volume ?? 90) / 100, repeats: w.repeats ?? 2 });
function syncAlarms(now) {
  const want = new Map();
  for (const w of scr().widgets) {
    if (!isTimer(w) || w.endsAt === null || !w.sound || muted) continue;
    const opt = toneOf(w), warnMs = (Number(w.warn) || 0) * 1000;
    if (now - w.endsAt <= endToneSeconds(opt.tone, opt.repeats) * 1000) want.set(w.id + ':' + w.endsAt + ':' + opt.tone + opt.volume + opt.repeats, { at: w.endsAt, opt }); // sonst längst abgelaufen (z. B. nach dem Neuladen)
    if (warnMs && w.durationMs > warnMs + 5000 && w.endsAt - warnMs > now - 800) want.set(w.id + ':' + w.endsAt + ':warn' + warnMs, { at: w.endsAt - warnMs, opt: { tone: 'warn', volume: opt.volume * 0.7, repeats: 1 } });
  }
  for (const [key, a] of alarms) if (!want.has(key)) { a?.stop(); alarms.delete(key); }
  for (const [key, { at, opt }] of want) {
    if (alarms.has(key)) continue;
    const a = scheduleEnd((at - now) / 1000, opt);
    if (a) alarms.set(key, a); // sonst (Ton noch gesperrt) beim nächsten Bild erneut versuchen
  }
}

// ---------- Zeitlogik ----------
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export function timerRemaining(w, now) { return w.endsAt !== null ? Math.max(0, w.endsAt - now) : w.remainingMs; }
function mmss(ms, ceil = true) {
  const t = ceil ? Math.ceil(ms / 1000) : Math.floor(ms / 1000), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(s).padStart(2, '0');
}
const swElapsed = (w, now) => w.elapsedMs + (w.startedAt === null ? 0 : Math.max(0, now - w.startedAt));
function swText(ms) {
  const hs = Math.max(0, Math.floor(ms / 10)), s = Math.floor(hs / 100), h = Math.floor(s / 3600);
  return (h ? h + ':' : '') + String(h ? Math.floor(s / 60) % 60 : Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0') + ',' + String(hs % 100).padStart(2, '0');
}
export const ivTotal = w => w.rounds * (w.sets * w.trainMs + (w.sets - 1) * w.pauseMs) + (w.rounds - 1) * w.roundPauseMs;
export function ivState(w, now) {
  const total = ivTotal(w), el = swElapsed(w, now);
  if (el >= total) return { stage: 'finished', round: w.rounds, set: w.sets, remaining: 0, totalRemaining: 0, phase: 'done', el, total };
  const roundDur = w.sets * w.trainMs + (w.sets - 1) * w.pauseMs, block = roundDur + w.roundPauseMs;
  const ri = Math.min(w.rounds - 1, Math.floor(el / block)), inR = el - ri * block;
  if (inR >= roundDur) return { stage: 'round-pause', round: ri + 1, set: w.sets, remaining: block - inR, totalRemaining: total - el, phase: `r${ri}`, el, total };
  const si = Math.min(w.sets - 1, Math.floor(inR / (w.trainMs + w.pauseMs))), inS = inR - si * (w.trainMs + w.pauseMs), pause = inS >= w.trainMs;
  return { stage: pause ? 'pause' : 'train', round: ri + 1, set: si + 1, remaining: (pause ? w.trainMs + w.pauseMs : w.trainMs) - inS, totalRemaining: total - el, phase: `${ri}-${si}-${pause ? 'p' : 't'}`, el, total };
}

function tick() {
  const now = clockNow();
  updateLive(now, true);
  syncAlarms(now);
  keepAwake(anyRunning(now));
  raf = requestAnimationFrame(tick);
}

// ---------- Bildschirm anlassen, solange etwas läuft (Screen Wake Lock) ----------
let wakeLock = null, wakePending = false, wakeRetryAt = 0;
function anyRunning(now) {
  return scr().widgets.some(w => isTimer(w) ? w.endsAt !== null && w.endsAt > now
    : isPhased(w) ? w.startedAt !== null && ivState(w, now).stage !== 'finished'
    : w.type === 'stopwatch' ? w.startedAt !== null : extra.wantsFrame(w));
}
// Läuft gerade etwas? (für die automatische App-Sperre)
export const busy = () => anyRunning(clockNow()) || !!(root && scr().widgets.some(w => w.type === 'jeow') && jeopardy.widgetRunning());
function keepAwake(want) {
  if (!('wakeLock' in navigator)) return;
  const held = wakeLock && !wakeLock.released;
  if (want && !held && !wakePending && clockNow() >= wakeRetryAt && document.visibilityState === 'visible') {
    wakePending = true;
    navigator.wakeLock.request('screen').then(l => { wakeLock = l; }).catch(() => { wakeRetryAt = clockNow() + 15000; }).finally(() => { wakePending = false; });
  } else if (!want && held) { wakeLock.release().catch(() => {}); wakeLock = null; }
}

// host/ws seit 2.80.1: der Export (js/export.js) füllt so seine Seiten (Timer-Zeit, Schriftgröße der Auftragskarten usw.)
function updateLive(now, withSound, host = root, ws = scr().widgets) {
  if (!host) return;
  for (const w of ws) {
    const el = host.querySelector(`[data-wid="${CSS.escape(w.id)}"]`); if (!el) continue;
    const q = k => el.querySelector(`[data-live="${k}"]`);
    if (w.type === 'score') {
      if (!w.timed) continue;
      const rem = timerRemaining(w, now), done = w.endsAt !== null && rem <= 0;
      setText(q('time'), mmss(rem));
      el.classList.toggle('done', done); el.classList.toggle('low', !done && w.endsAt !== null && rem <= 10000);
      setText(q('state'), done ? 'Abpfiff' : w.endsAt !== null ? 'läuft' : rem === w.durationMs ? 'Bereit' : 'unterbrochen');
    } else if (w.type === 'timer') {
      const rem = timerRemaining(w, now), done = w.endsAt !== null && rem <= 0, frac = w.durationMs ? rem / w.durationMs : 0;
      setText(q('time'), mmss(rem));
      el.classList.toggle('done', done);
      el.classList.toggle('low', !done && w.endsAt !== null && rem <= 10000);
      el.classList.toggle('run', !done && w.endsAt !== null);
      const col = timeColor(frac); if (el.dataset.col !== col) { el.dataset.col = col; el.style.setProperty('--tcol', col); }
      const pet = done && w.style === 'egg' ? petIndex(w.id, w.endsAt) : -1;
      const doneText = w.style === 'mochi' ? 'Aufgegessen!' : w.style === 'mouse' ? 'Satt und zufrieden!' : 'Zeit abgelaufen';
      setText(q('state'), pet >= 0 ? petText(pet) : done ? doneText : w.endsAt !== null ? (w.style === 'mochi' ? 'Mampf …' : w.style === 'mouse' ? 'Knabber, knabber …' : 'läuft') : rem === w.durationMs ? 'Bereit' : 'pausiert');
      const eaten = rem === w.durationMs ? 0 : 1 - frac;
      const mo = q('mochi'); if (mo) { setMochi(mo, eaten, done); mo.classList.toggle('run', !done && w.endsAt !== null); }
      const ms = q('mouse'); if (ms) { setMouse(ms, eaten, done); ms.classList.toggle('run', !done && w.endsAt !== null); }
      endPickLive(w, el, q('endpick'), done, now);
      const petEl = q('pet'); if (petEl && pet >= 0 && petEl.dataset.pet !== String(pet)) { petEl.dataset.pet = pet; petEl.innerHTML = petSvg(pet); }
      if (pet >= 0) albumRecord(w, pet, now);
      const bar = q('bar'); if (bar) bar.style.width = clamp(frac * 100, 0, 100) + '%';
      const arc = q('arc'); if (arc) { const f = clamp(frac, 0, 1), d = (f * 100).toFixed(3), cap = 1.3; if (arc.dataset.f !== d) { arc.dataset.f = d; arc.style.strokeDasharray = `${Math.max(0, f * 100 - 2 * cap).toFixed(3)} 200`; arc.style.strokeDashoffset = (-(Math.min(1 - f + cap / 100, 1 - cap / 100)) * 100).toFixed(3); arc.style.opacity = f > 0.002 ? '' : '0'; } }
      setText(q('total'), w.durationMs ? 'von ' + mmss(w.durationMs) : '');
      const cracks = q('cracks'); if (cracks) setCracks(cracks, rem === w.durationMs ? 0 : 1 - frac);
      const egg = q('egg');
      if (egg) {
        // Aufbrechen nur einmal kurz nach dem Ende abspielen (--ht: schon vergangene Zeit, falls neu gezeichnet wird)
        const fresh = done && now - w.endsAt < 2600 && !reduceMotion();
        if (fresh && !egg.classList.contains('fresh')) egg.style.setProperty('--ht', `-${Math.max(0, now - w.endsAt)}ms`);
        egg.classList.toggle('fresh', fresh); egg.classList.toggle('hatched', done);
        const shaking = !done && w.endsAt !== null;
        egg.classList.toggle('wobble', shaking && rem <= 10000 && rem > 3000); egg.classList.toggle('urgent', shaking && rem <= 3000);
        el.classList.toggle('hatch-fresh', fresh);
      }
    } else if (w.type === 'stopwatch') {
      setText(q('sw'), swText(swElapsed(w, now)));
    } else if (isPhased(w)) {
      const st = ivState(w, now);
      setText(q('iv'), mmss(st.remaining));
      if (w.type === 'stations') extra.live(w, el, q, now, { withSound, muted, st });
      else {
        setText(q('phase'), { train: 'Training', pause: 'Satzpause', 'round-pause': 'Rundenpause', finished: 'Geschafft!' }[st.stage]);
        setText(q('meta'), st.stage === 'finished' ? `${w.rounds} Runden · ${w.sets} Sätze` : `Runde ${st.round}/${w.rounds} · Satz ${st.set}/${w.sets}`);
      }
      setText(q('ivtotal'), `Gesamt noch ${mmss(st.totalRemaining)} von ${mmss(st.total)}`);
      const len = st.stage === 'train' ? w.trainMs : st.stage === 'pause' ? w.pauseMs : st.stage === 'round-pause' ? w.roundPauseMs : 1;
      const bar = q('ivbar'); if (bar) bar.style.width = clamp((st.remaining / len) * 100, 0, 100) + '%';
      el.dataset.stage = st.stage;
      if (w.startedAt !== null && withSound) {
        const tones = { ...DEFAULT_INTERVAL_TONES, ...(w.tones || {}) }, vol = (w.volume ?? 70) / 100;
        const prev = lastPhase.get(w.id);
        if (prev !== undefined && prev !== st.phase && !muted) {
          play(st.stage === 'train' ? tones.start : st.stage === 'pause' ? tones.pause : st.stage === 'round-pause' ? tones.roundPause : tones.finish, vol);
        }
        lastPhase.set(w.id, st.phase);
        const sec = Math.ceil(st.remaining / 1000), cdKey = st.phase + ':' + sec;
        if (sec <= 3 && sec >= 1 && len >= 5000 && st.stage !== 'finished' && lastCount.get(w.id) !== cdKey) { lastCount.set(w.id, cdKey); if (!muted) play(tones.countdown, vol); }
        if (st.stage === 'finished') { patch(w.id, x => { x.elapsedMs = ivTotal(x); x.startedAt = null; }); }
      } else lastPhase.set(w.id, st.phase);
    } else if (w.type === 'lgw') lgw.live(el);
    else if (extra.TYPES.includes(w.type)) extra.live(w, el, q, now, { withSound, muted });
  }
}
function setText(el, t) { if (el && el.textContent !== t) el.textContent = t; }

// ---------- Aktionen ----------
function freeSpot(wd, ht) {
  const ws = scr().widgets, hit = (x, y) => ws.some(o => x < o.x + o.width + 12 && x + wd + 12 > o.x && y < o.y + o.height + 12 && y + ht + 12 > o.y);
  for (let y = 30; y + ht <= SCREEN_H - 10; y += 30) for (let x = 30; x + wd <= W() - 10; x += 30) if (!hit(x, y)) return { x, y };
  const n = ws.length % 10; return { x: 40 + n * 24, y: 40 + n * 20 };
}
function addWidget(kind) {
  if (scr().widgets.length >= MAX_WIDGETS) return toast(`Höchstens ${MAX_WIDGETS} Objekte pro Bildschirm.`);
  countUse(kind);
  const base = { id: uid(), label: allAdd.find(a => a.kind === kind).label };
  let w;
  if (['digital', 'circle', 'egg', 'mochi', 'mouse'].includes(kind)) w = { ...base, type: 'timer', style: kind, durationMs: kind === 'egg' ? 180000 : 300000, remainingMs: kind === 'egg' ? 180000 : 300000, endsAt: null, sound: true, width: kind === 'digital' ? 340 : kind === 'mouse' ? 340 : 280, height: kind === 'digital' ? 230 : 360 };
  else if (kind === 'qr') w = { ...base, type: 'qr', content: '', width: 280, height: 360 };
  else if (kind === 'quizw') w = { ...base, type: 'quizw', width: 760, height: 520 };
  else if (kind === 'jeow') w = { ...base, type: 'jeow', width: 900, height: 600 };
  else if (kind === 'lgw') w = { ...base, ...lgw.create() };
  else if (kind === 'stopwatch') w = { ...base, type: 'stopwatch', mode: 'single', elapsedMs: 0, startedAt: null, results: [], width: 340, height: 230 };
  else if (kind === 'people') w = { ...base, type: 'stopwatch', mode: 'people', elapsedMs: 0, startedAt: null, results: [], width: 340, height: 460 };
  else if (extra.TYPES.includes(kind)) w = { ...base, ...extra.create(kind) };
  else if (kind === 'dcam') w = { ...base, ...delaycam.create() };
  else if (kind === 'hall') { const list = hall.planList(), p = list.find(x => x.id === store.get().sport.activeHall) || list[0]; w = { ...base, type: 'hall', planId: p?.id ?? null, label: p?.title || 'Hallenplan', width: 500, height: 350 }; }
  else w = { ...base, type: 'interval', trainMs: 30000, pauseMs: 25000, sets: 12, rounds: 2, roundPauseMs: 120000, volume: 70, tones: { ...DEFAULT_INTERVAL_TONES }, elapsedMs: 0, startedAt: null, width: 340, height: 400 };
  Object.assign(w, freeSpot(w.width, w.height));
  selected = w.id;
  store.update(s => { s.screen.widgets.push(w); });
  // Handy: neues Objekt sichtbar machen, weil es in der Liste irgendwo einsortiert wird
  if (isStack()) requestAnimationFrame(() => root?.querySelector(`[data-wid="${CSS.escape(w.id)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
}

// Vorlagen einer Stunde durchblättern (seit 2.44.1): Vorlagen mit Datum und Nummer im Namen
// („7ab Technik 10.12. 1 Ablauf“, „… 2 Arbeitsphase“) bilden eine Folge – Weiter/Zurück lädt die nächste bzw. vorige
// (Timer laufen gleich los, wie bei einer Timerfolie). Gilt, solange keine Stunde aus dem Bereich Stunden läuft.
const TPL_KEY = 'klassenkompass.screenTpl', TPL_RE = /^(.*?\d{1,2}\.\d{1,2}\.)\s*(\d+)\b/;
let curTpl = (() => { try { return sessionStorage.getItem(TPL_KEY) || ''; } catch { return ''; } })();
function setTpl(name) { curTpl = TPL_RE.test(name || '') ? name : ''; try { sessionStorage.setItem(TPL_KEY, curTpl); } catch {} }
function tplSeq() {
  if (!curTpl || scr().lesson) return null;
  const m = TPL_RE.exec(curTpl); if (!m) return null;
  const list = (scr().layouts || []).map(l => ({ l, m: TPL_RE.exec(l.name) })).filter(x => x.m && x.m[1].trim().toLowerCase() === m[1].trim().toLowerCase()).sort((a, b) => Number(a.m[2]) - Number(b.m[2])).map(x => x.l);
  const idx = list.findIndex(l => l.name === curTpl);
  return list.length > 1 && idx >= 0 ? { list, idx } : null;
}
function tplGo(i) {
  const q = tplSeq(); if (!q || !q.list[i]) return;
  const l = q.list[i], now = clockNow(); setTpl(l.name);
  store.update(s => { s.screen.background = l.background; s.screen.widgets = l.widgets.map(freshCopy); s.screen.widgets.forEach(w => { if (w.type === 'timer') w.endsAt = now + w.remainingMs; }); });
}
function tplStep(d) {
  const q = tplSeq(); if (!q) return false;
  const i = Math.max(0, Math.min(q.list.length - 1, q.idx + d));
  if (i === q.idx) { if (d > 0) toast('Das war die letzte Vorlage dieser Stunde.'); return true; }
  tplGo(i); return true;
}
const navActive = () => !area && (!!scr().lesson || !!tplSeq());
const stepAny = d => (scr().lesson ? lessons.step(d) : tplStep(d));
function tplNavHtml() {
  const q = tplSeq(); if (!q) return '';
  const short = n => n.replace(/^.*?\d{1,2}\.\d{1,2}\.\s*/, '');
  return `<div class="ls-nav no-print" data-tplnav><button type="button" class="icon-btn sm" data-tpl="prev" ${q.idx ? '' : 'disabled'} aria-label="Vorige Vorlage">${icon('back', 16)}</button>
    <button type="button" class="ls-pos" data-tpl="menu" title="Alle Vorlagen dieser Stunde"><b>${q.idx + 1}/${q.list.length}</b> ${esc(short(q.list[q.idx].name))}</button>
    <div class="ls-menu" hidden role="menu">${q.list.map((l, i) => `<button type="button" role="menuitem" class="fam-allg ${i === q.idx ? 'on' : ''}" data-tpl="go" data-i="${i}"><span>${i + 1}</span>${esc(short(l.name))}<small></small></button>`).join('')}</div>
    <button type="button" class="icon-btn sm" data-tpl="next" ${q.idx < q.list.length - 1 ? '' : 'disabled'} aria-label="Nächste Vorlage">${icon('forward', 16)}</button>
    <button type="button" class="icon-btn xs" data-tpl="end" aria-label="Blättern beenden" title="Blättern beenden (Bildschirm bleibt)">${icon('x', 13)}</button></div>`;
}
function tplNavClick(b) {
  const a = b.dataset.tpl;
  if (a === 'menu') { const m = b.parentElement.querySelector('.ls-menu'); if (m) m.hidden = !m.hidden; return; }
  if (a === 'go') return tplGo(Number(b.dataset.i));
  if (a === 'prev') tplStep(-1); else if (a === 'next') tplStep(1);
  else if (a === 'end') { setTpl(''); shellKey = ''; draw(); }
}
// Stunde wie in PowerPoint (seit 2.43.0): In der großen Ansicht blättert ein Klick auf die Bühne weiter – außer auf
// Knöpfe, Eingaben, Tafel, Glücksrad und Kamera und direkt nach dem Verschieben eines Objekts. Rechtsklick = zurück.
const NO_ADVANCE = 'button,input,textarea,select,a,label,form,summary,details,.jw,.bd-svg,.bd-bar,.wh-svg,.wh-box,.dcam,.dcw,.results,.w-resize,.qr-form';
let lastDrag = 0;
function clickAdvances(e) {
  if (!navActive() || !document.body.classList.contains('presenting') || remoteView) return false;
  if (!e.target.closest('#stage-wrap') || e.target.closest(NO_ADVANCE) || Date.now() - lastDrag < 400 || e.button > 0) return false;
  return !getSelection()?.toString();
}
function onContext(e) {
  if (!navActive() || !document.body.classList.contains('presenting') || !e.target.closest('#stage-wrap') || e.target.closest('input,textarea,.bd-svg')) return;
  e.preventDefault(); stepAny(-1);
}
// Tasten wie in PowerPoint: weiter mit → ↓ Bild ab, Leertaste, Eingabe, N; zurück mit ← ↑ Bild auf, Rücktaste, P;
// Pos1/Ende = erste/letzte Phase. Gilt im ganzen Fenster (nicht nur, wenn die Bühne den Fokus hat).
const NEXT_KEYS = ['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter', 'n', 'N'], PREV_KEYS = ['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace', 'p', 'P'];
function onDocKey(e) {
  const cur = store.get().screen.lesson, qz = scr().widgets.some(w => w.type === 'quizw') && quiz.widgetRunning();
  if (!(navActive() || qz) || !root || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.target.closest?.('input,textarea,select,[contenteditable],dialog') || document.querySelector('dialog[open]')) return;
  const presenting = document.body.classList.contains('presenting'), k = e.key;
  const onBtn = e.target.closest?.('button,a,summary');
  if ((k === ' ' || k === 'Enter') && (onBtn || (!presenting && !qz))) return;   // Leertaste/Eingabe bedienen sonst den Knopf mit Fokus
  if ((k === 'ArrowUp' || k === 'ArrowDown' || k === 'Backspace' || k === 'n' || k === 'N' || k === 'p' || k === 'P') && !presenting && !qz) return;
  // seit 2.51.0 blättern ← → auch in der normalen Ansicht (nicht nur im Vollbild) – auch wenn ein Objekt gewählt ist;
  // verschieben mit Alt + Pfeil, Größe mit Umschalt + Pfeil
  if (!presenting && e.shiftKey && k.startsWith('Arrow')) return;
  // seit 2.50.0: Läuft im Quiz-Objekt eine Runde, blättern die Tasten zuerst durch die Fragen (Enter/L löst auf);
  // nach der letzten Frage geht es mit → zur nächsten Phase
  if (qz) {
    const sol = k === 'Enter' || k === 'l' || k === 'L', dir = NEXT_KEYS.includes(k) ? 1 : PREV_KEYS.includes(k) ? -1 : 0;
    if ((sol || dir) && quiz.widgetKey(sol ? 0 : dir, sol)) { e.preventDefault(); return; }
    if (!navActive()) return;
  }
  // Presenter (seit 2.78.1, Lehrkraft 16.12.2026, z. B. Logitech R400): Bild ab/auf blättern (siehe oben). Die Taste
  // „Bildschirmpräsentation“ sendet F5 (bzw. Umschalt + F5) und beim zweiten Druck Esc – F5 lädt die Seite deshalb nicht
  // neu, sondern startet das Vollbild; Esc beendet es (ui.js). Die Taste „Bildschirm schwarz“ sendet „.“ bzw. „B“:
  // schwarzer Bildschirm wie in PowerPoint; jede Taste oder ein Klick holt die Folie zurück, ohne weiterzublättern.
  if (document.body.classList.contains('kk-black')) { e.preventDefault(); document.body.classList.remove('kk-black'); return; }
  if (k === 'F5') { e.preventDefault(); if (!presenting) { toggleFullscreen(); draw(); } return; }
  if ((k === '.' || k === 'b' || k === 'B') && presenting) { e.preventDefault(); document.body.classList.add('kk-black'); return; }
  if (NEXT_KEYS.includes(k)) { e.preventDefault(); stepAny(1); }
  else if (PREV_KEYS.includes(k)) { e.preventDefault(); stepAny(-1); }
  else if (k === 'Home' && presenting) { e.preventDefault(); if (cur) lessons.go(0); else tplGo(0); }
  else if (k === 'End' && presenting) { e.preventDefault(); if (cur) { const l = lessons.byId(cur.id); if (l) lessons.go(l.phases.length - 1); } else { const q = tplSeq(); if (q) tplGo(q.list.length - 1); } }
}
async function onClick(e) {
  if (document.body.classList.contains('kk-black')) { document.body.classList.remove('kk-black'); return; }
  const ls = e.target.closest('[data-ls]'); if (ls) return lessons.navClick(ls);
  const tn = e.target.closest('[data-tpl]'); if (tn) return tplNavClick(tn);   // Phasen einer Stunde (seit 2.42.0)
  // Ändert sich das Objekt zwischen Drücken und Loslassen (z. B. Auswahl), landet der Klick auf dem Rahmen – dann zählt, was unter dem Finger liegt (seit 2.56.0)
  const b = e.target.closest('[data-act]') || (e.target.matches?.('.widget') && e.clientX ? document.elementFromPoint(e.clientX, e.clientY)?.closest('.widget [data-act]') : null);
  const wEl = e.target.closest('[data-wid]');
  if (wEl && selected !== wEl.dataset.wid) { selected = wEl.dataset.wid; root.querySelectorAll('.widget.selected').forEach(x => x.classList.remove('selected')); wEl.classList.add('selected'); }
  if (!b) { if (clickAdvances(e)) stepAny(1); return; }
  const act = b.dataset.act, id = wEl?.dataset.wid, w = id ? wid(id) : null, now = clockNow();
  if (act?.startsWith('pr-')) return presenterAct(act, b);
  if (extra.click(act, w, b) || delaycam.click(act, w, b) || slides.click(act, w, patch, b)) return;
  if (act?.startsWith('qw-')) return quiz.widgetAct(act, b);
  if (act?.startsWith('jw-')) return jeopardy.widgetAct(act, b);
  if (lgw.click(act, w, b, patch)) return;
  switch (act) {
    case 'layouts': layoutsDialog(); break;
    case 'album': albumDialog(); break;
    case 'csv-results': {
      const rows = [['Platz', 'Name', 'Zeit', 'Sekunden'], ...w.results.map((r, i) => [i + 1, r.name, swText(r.elapsedMs), (r.elapsedMs / 1000).toFixed(2).replace('.', ',')])];
      downloadFile(`Zeiten-${w.label || 'Stoppuhr'}-${todayISO()}.csv`.replace(/[\\/:*?"<>|]/g, '_'), '\ufeff' + rows.map(l => l.map(v => (/[;"\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v)).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
      break;
    }
    case 'add': addWidget(b.dataset.kind); break;
    case 'add-all': showAll = !showAll; try { localStorage.setItem(ALL_KEY, showAll ? '1' : '0'); } catch {} draw(); break;
    case 'add-fav': addFav(b.dataset.fav); break;
    case 'fav': if (w) saveFav(w); break;
    case 'fav-del': { const f = (scr().favs || []).find(x => x.id === b.dataset.fav); if (f && await confirmDialog('Favorit entfernen', `„${f.name}“ aus den Favoriten entfernen? Objekte auf dem Bildschirm bleiben.`)) store.update(s => { s.screen.favs = (s.screen.favs || []).filter(x => x.id !== f.id); }); break; }
    case 'bg': store.update(s => { s.screen.background = b.dataset.bg; }); break;
    case 'present': toggleFullscreen(); draw(); break;
    case 'mute': muted = !muted; draw(); break;
    case 'remote': remoteView = !remoteView; try { localStorage.setItem(REMOTE_KEY, remoteView ? '1' : '0'); } catch {} draw(); break;
    case 'help': helpDialog(); break;
    case 'settings': settingsDialog(w); break;
    case 'remove': {
      const backup = structuredClone(w), idx = scr().widgets.indexOf(w);
      store.update(s => { s.screen.widgets = s.screen.widgets.filter(x => x.id !== id); });
      toast(`„${backup.label || 'Objekt'}“ entfernt.`, { action: 'Rückgängig', onAction: () => store.update(s => { s.screen.widgets.splice(idx, 0, backup); }) });
      break;
    }
    // seit 2.56.0: Klick auf Ei, Kreis oder Bild startet bzw. pausiert (Lehrkraft 10.12.2026)
    case 'toggle': if (isTimer(w)) patch(id, x => { if (x.endsAt !== null) { x.remainingMs = timerRemaining(x, now); x.endsAt = null; if (x.remainingMs <= 0) x.remainingMs = x.durationMs; } else { const rem = x.remainingMs > 0 ? x.remainingMs : x.durationMs; if (rem >= x.durationMs && x.style === 'mochi') x.vseed = Math.floor(Math.random() * 1e9); x.remainingMs = rem; x.endsAt = now + rem; } }); break;
    case 'start':
      if (isTimer(w)) patch(id, x => { const rem = x.remainingMs > 0 ? x.remainingMs : x.durationMs; if (rem >= x.durationMs && x.style === 'mochi') x.vseed = Math.floor(Math.random() * 1e9); x.remainingMs = rem; x.endsAt = now + rem; });   // Mochi: jeder neue Durchlauf eine neue Variante
      else if (isPhased(w)) patch(id, x => { if (swElapsed(x, now) >= ivTotal(x)) x.elapsedMs = 0; x.startedAt = now; lastPhase.delete(id); if (!muted) play({ ...DEFAULT_INTERVAL_TONES, ...(x.tones || {}) }.start, (x.volume ?? 70) / 100); });
      else patch(id, x => { if (x.startedAt === null) x.startedAt = now; });
      break;
    case 'pause':
      if (isTimer(w)) patch(id, x => { x.remainingMs = timerRemaining(x, now); x.endsAt = null; if (x.remainingMs <= 0) x.remainingMs = x.durationMs; });
      else patch(id, x => { x.elapsedMs = swElapsed(x, now); x.startedAt = null; });
      break;
    case 'reset':
      if (isTimer(w)) patch(id, x => { x.remainingMs = x.durationMs; x.endsAt = null; if (x.style === 'mochi') x.vseed = Math.floor(Math.random() * 1e9); });
      else patch(id, x => { x.elapsedMs = 0; x.startedAt = null; });
      break;
    case 'sound': patch(id, x => { x.sound = !x.sound; }); break;
    case 'del-result': patch(id, x => { x.results = x.results.filter(r => r.id !== b.dataset.rid); }); break;
    case 'clear-results': if (await confirmDialog('Liste leeren', 'Alle gespeicherten Zeiten dieser Stoppuhr löschen?', 'Leeren')) patch(id, x => { x.results = []; }); break;
    case 'rename-result': {
      const r = w.results.find(x => x.id === b.dataset.rid);
      dialog({ title: 'Namen ändern', body: `<label class="field">Vorname oder Startnummer<input name="n" class="input" maxlength="40" value="${esc(r.name)}"></label>`,
        onSubmit: fd => patch(id, x => { const t = x.results.find(y => y.id === r.id); t.name = String(fd.get('n')).trim() || t.name; }) });
      break;
    }
  }
}

function onChange(e) {
  const wEl = e.target.closest?.('[data-wid]'); if (wEl && lgw.change(e, wid(wEl.dataset.wid), patch)) return;
  if (e.target.id === 'zoom') { zoom = ZOOMS.includes(e.target.value) ? e.target.value : 'auto'; try { localStorage.setItem(ZOOM_KEY, zoom); } catch {} fit(); }
}

document.addEventListener('submit', e => {
  const f = e.target;
  if (f.dataset?.qr) {
    e.preventDefault();
    const v = String(new FormData(f).get('content') || '').trim();
    if (!v) return;
    try { qrSvg(v); } catch (ex) { return toast(ex.message, { kind: 'warn' }); }
    patch(f.dataset.qr, x => { x.content = v.slice(0, 2000); });
  } else if (f.dataset?.record) {
    e.preventDefault();
    const id = f.dataset.record, w = wid(id), now = clockNow();
    if (!w || w.startedAt === null) return;
    if (w.results.length >= MAX_RESULTS) return toast(`Höchstens ${MAX_RESULTS} Messungen pro Stoppuhr.`);
    const name = String(new FormData(f).get('name') || '').trim().split(/\s+/)[0]?.slice(0, 40) || `Person ${w.results.length + 1}`;
    patch(id, x => { x.results.push({ id: uid(), name, elapsedMs: swElapsed(x, now), recordedAt: now }); });
    requestAnimationFrame(() => { const inp = root?.querySelector(`[data-record="${CSS.escape(id)}"] input`); inp?.focus(); const ol = root?.querySelector(`[data-wid="${CSS.escape(id)}"] .results`); if (ol) ol.scrollTop = ol.scrollHeight; });
  }
});

// Ziehen und Größe ändern
function onPointerDown(e) {
  const wEl = e.target.closest('[data-wid]'); if (!wEl || e.button > 0 || isStack()) return;
  const resize = e.target.closest('[data-resize]');
  const onFree = e.target.closest('[data-drag]') || (e.pointerType !== 'touch' && e.target.closest('.w-body') && !e.target.closest('button,input,textarea,select,a,form,.results,label,.bd-svg,.bd-bar,.wh-svg,.dcam,.dcw'));
  if (!resize && !onFree) return;
  if (e.target.closest('button')) return;
  e.preventDefault();
  const w = wid(wEl.dataset.wid), start = { x: e.clientX, y: e.clientY, wx: w.x, wy: w.y, ww: w.width, wh: w.height }, [minW, minH] = minFor(w);
  selected = w.id; wEl.classList.add('selected', 'dragging');
  wEl.setPointerCapture?.(e.pointerId);
  let nx = w.x, ny = w.y, nw = w.width, nh = w.height;
  const move = ev => {
    const dx = (ev.clientX - start.x) / scale, dy = (ev.clientY - start.y) / scale;
    if (resize) { nw = clamp(Math.round(start.ww + dx), minW, W() - w.x); nh = clamp(Math.round(start.wh + dy), minH, SCREEN_H - w.y); wEl.style.width = nw + 'px'; wEl.style.height = nh + 'px'; }
    else { nx = clamp(Math.round(start.wx + dx), 0, W() - w.width); ny = clamp(Math.round(start.wy + dy), 0, SCREEN_H - w.height); wEl.style.left = nx + 'px'; wEl.style.top = ny + 'px'; }
  };
  const up = () => {
    wEl.removeEventListener('pointermove', move); wEl.removeEventListener('pointerup', up); wEl.removeEventListener('pointercancel', up);
    wEl.classList.remove('dragging');
    if (nx !== w.x || ny !== w.y || nw !== w.width || nh !== w.height) lastDrag = Date.now();
    if (nx !== w.x || ny !== w.y || nw !== w.width || nh !== w.height) patch(w.id, x => { x.x = nx; x.y = ny; x.width = nw; x.height = nh; });
  };
  wEl.addEventListener('pointermove', move); wEl.addEventListener('pointerup', up); wEl.addEventListener('pointercancel', up);
}

function onKey(e) {
  // Phasen einer Stunde blättern: onDocKey (seit 2.43.0 im ganzen Fenster); in der großen Ansicht verschieben die Pfeiltasten keine Objekte
  if (navActive() && document.body.classList.contains('presenting')) return;
  if (navActive() && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.altKey && !e.shiftKey) return;   // blättert (onDocKey)
  if (scr().widgets.some(x => x.type === 'quizw') && quiz.widgetRunning()) return;   // Pfeile blättern im Quiz
  if (!selected || !e.key.startsWith('Arrow') || e.target.closest('input,textarea,select')) return;
  const w = wid(selected); if (!w) return;
  e.preventDefault();
  const step = e.altKey ? 1 : 10, d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key], [minW, minH] = minFor(w);
  patch(w.id, x => {
    if (e.shiftKey) { x.width = clamp(x.width + d[0], minW, W() - x.x); x.height = clamp(x.height + d[1], minH, SCREEN_H - x.y); }
    else { x.x = clamp(x.x + d[0], 0, W() - x.width); x.y = clamp(x.y + d[1], 0, SCREEN_H - x.height); }
  });
  requestAnimationFrame(() => root?.querySelector(`[data-wid="${CSS.escape(w.id)}"]`)?.focus());
}

// ---------- Einstellungen ----------
const msToMin = ms => Math.floor(ms / 60000), msToSec = ms => Math.round(ms / 1000) % 60;
const durField = (name, label, ms) => `<label class="field">${label}<span class="dur"><input class="input" type="number" min="0" max="1439" name="${name}m" value="${msToMin(ms)}" aria-label="${label} Minuten"> min <input class="input" type="number" min="0" max="59" name="${name}s" value="${msToSec(ms)}" aria-label="${label} Sekunden"> s</span></label>`;
const readDur = (fd, name) => (Math.max(0, Number(fd.get(name + 'm')) || 0) * 60 + clamp(Number(fd.get(name + 's')) || 0, 0, 59)) * 1000;

function settingsDialog(w) {
  const pos = `<details class="pos"><summary>Position und Größe</summary><div class="four">${['x', 'y', 'width', 'height'].map(k => `<label class="field">${{ x: 'Links', y: 'Oben', width: 'Breite', height: 'Höhe' }[k]}<input class="input" type="number" name="${k}" value="${w[k]}"></label>`).join('')}</div></details>`;
  let body = `<label class="field">Titel<input name="label" class="input" maxlength="60" value="${esc(w.label)}"></label>`;
  if (w.type === 'timer') body += `<div class="two">${durField('dur', 'Dauer', w.durationMs)}<label class="field">Darstellung<select name="style" class="select">${[['digital', 'Digital'], ['circle', 'Kreis'], ['egg', 'Ei'], ['mochi', 'Mochi wird gegessen'], ['mouse', 'Maus frisst Käse']].map(([v, l]) => `<option value="${v}" ${w.style === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <div class="two"><label class="field">Am Ende ziehen<select name="endPick" class="select"><option value="">nichts</option><option value="person" ${w.endPick === 'person' ? 'selected' : ''}>ein Kind</option><option value="group" ${w.endPick === 'group' ? 'selected' : ''}>eine Gruppe bzw. ein Team</option></select></label>
      <label class="field">aus<select name="pickSrc" class="select">${groups.list().map(g => `<option value="${esc(g.id)}" ${(w.pickSrc || groups.active()?.id) === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select></label></div>
    ${toneFields(w)}<p class="muted small-text">Eine geänderte Dauer setzt nur diesen Timer zurück. „Am Ende ziehen“ zeigt nach Ablauf groß ein Kind bzw. eine Gruppe – Kinder, die als „fehlt heute“ markiert sind, werden übersprungen.</p>`;
  if (w.type === 'qr') body += `<label class="field">Link oder Text<textarea name="content" class="input" rows="4" maxlength="2000">${esc(w.content)}</textarea></label><p class="muted small-text">Der QR-Code wird direkt auf diesem Gerät erzeugt; der Text wird an keinen Dienst gesendet.</p>`;
  if (w.type === 'hall') { const list = hall.planList(); body += list.length ? `<label class="field">Hallenplan<select name="plan" class="select">${list.map(p => `<option value="${esc(p.id)}" ${p.id === w.planId ? 'selected' : ''}>${esc(p.title)}</option>`).join('')}</select></label><p class="muted small-text">Bearbeiten im Bereich Hallenpläne; Änderungen erscheinen hier sofort.</p>` : '<p class="muted">Noch kein Hallenplan. Lege einen im Bereich Hallenpläne an.</p>'; }
  if (w.type === 'dcam') body += delaycam.settingsHtml();
  if (w.type === 'stopwatch') body += `<p class="muted small-text">${w.mode === 'people' ? 'Mehrpersonen-Stoppuhr: gemeinsame Uhr starten, für jede Person „Zeit speichern“ drücken.' : 'Einfache Stoppuhr mit Hundertstelsekunden.'}</p>`;
  if (w.type === 'interval') {
    const tones = { ...DEFAULT_INTERVAL_TONES, ...(w.tones || {}) };
    body += `<div class="two">${durField('train', 'Trainingszeit', w.trainMs)}${durField('pause', 'Pause zwischen Sätzen', w.pauseMs)}</div>
      <div class="three"><label class="field">Sätze je Runde<input class="input" type="number" min="1" max="99" name="sets" value="${w.sets}"></label><label class="field">Runden<input class="input" type="number" min="1" max="99" name="rounds" value="${w.rounds}"></label><label class="field">Lautstärke ${'<output>' + (w.volume ?? 70) + ' %</output>'}<input type="range" min="0" max="100" step="5" name="volume" value="${w.volume ?? 70}" oninput="this.previousElementSibling.value=this.value+' %'"></label></div>
      ${durField('rp', 'Rundenpause', w.roundPauseMs)}
      <details><summary>Töne auswählen und vorhören</summary><div class="tone-grid">${Object.entries(INTERVAL_TONE_LABELS).map(([k, l]) => `<label class="field">${l}<span class="tone-row"><select name="tone_${k}" class="select sm">${Object.entries(TONES).map(([id, t]) => `<option value="${id}" ${tones[k] === id ? 'selected' : ''}>${t.name}</option>`).join('')}</select><button type="button" class="icon-btn sm" data-preview="${k}" aria-label="Vorhören">${icon('play', 14)}</button></span></label>`).join('')}</div></details>
      <p class="muted small-text" data-total></p>`;
  }
  const ex = extra.TYPES.includes(w.type) ? extra.settings(w, { durField, readDur, toneFields, readTone }) : null;
  if (ex) body += ex.body;
  body += pos;
  const d = dialog({ title: 'Einstellungen', body, wide: w.type === 'interval' || !!ex?.wide,
    onOpen: el => {
      bindTone(el); ex?.onOpen?.(el);
      el.querySelectorAll('[data-preview]').forEach(btn => btn.onclick = () => play(el.querySelector(`[name="tone_${btn.dataset.preview}"]`).value, Number(el.querySelector('[name=volume]').value) / 100));
      const tot = el.querySelector('[data-total]');
      if (tot) { const upd = () => { const fd = new FormData(el.querySelector('form')); const x = { trainMs: readDur(fd, 'train'), pauseMs: readDur(fd, 'pause'), sets: Math.max(1, Number(fd.get('sets')) || 1), rounds: Math.max(1, Number(fd.get('rounds')) || 1), roundPauseMs: readDur(fd, 'rp') }; tot.textContent = 'Gesamtdauer: ' + mmss(ivTotal(x)) + ' Minuten'; }; el.addEventListener('input', upd); upd(); }
    },
    onSubmit: fd => {
      const [minW, minH] = minFor(w);
      patch(w.id, x => {
        x.label = String(fd.get('label')).trim().slice(0, 60);
        x.x = clamp(Number(fd.get('x')) || 0, 0, W() - 60); x.y = clamp(Number(fd.get('y')) || 0, 0, SCREEN_H - 60);
        if (x.type === 'timer') {
          const d = clamp(readDur(fd, 'dur'), 1000, 24 * 3600000);
          if (d !== x.durationMs) { x.durationMs = d; x.remainingMs = d; x.endsAt = null; }
          x.style = fd.get('style'); readTone(fd, x);
          x.endPick = ['person', 'group'].includes(fd.get('endPick')) ? String(fd.get('endPick')) : ''; x.pickSrc = String(fd.get('pickSrc') || '');
        }
        ex?.apply(fd, x);
        if (x.type === 'hall' && fd.get('plan')) { const prevTitle = hall.planById(x.planId)?.title; x.planId = String(fd.get('plan')); const t = hall.planById(x.planId)?.title; if (t && (!x.label || x.label === prevTitle || x.label === 'Hallenplan')) x.label = t.slice(0, 60); }
        if (x.type === 'dcam') delaycam.applySettings(fd);
        if (x.type === 'qr') { const v = String(fd.get('content')).trim(); if (v) qrSvg(v); x.content = v; }
        if (x.type === 'interval') {
          const next = { trainMs: Math.max(1000, readDur(fd, 'train')), pauseMs: readDur(fd, 'pause'), sets: clamp(Number(fd.get('sets')) || 1, 1, 99), rounds: clamp(Number(fd.get('rounds')) || 1, 1, 99), roundPauseMs: readDur(fd, 'rp') };
          if (['trainMs', 'pauseMs', 'sets', 'rounds', 'roundPauseMs'].some(k => next[k] !== x[k])) { Object.assign(x, next); x.elapsedMs = 0; x.startedAt = null; }
          x.volume = clamp(Number(fd.get('volume')), 0, 100);
          x.tones = Object.fromEntries(Object.keys(INTERVAL_TONE_LABELS).map(k => [k, String(fd.get('tone_' + k))]));
        }
        const [mw, mh] = minFor(x);
        x.width = clamp(Number(fd.get('width')) || x.width, Math.max(minW, mw), W() - x.x); x.height = clamp(Number(fd.get('height')) || x.height, Math.max(minH, mh), SCREEN_H - x.y);
      });
    } });
  d.el.addEventListener('close', stopPreview);
}

// Endton eines Timers: Auswahl mit Probehören, Lautstärke, Wiederholungen und Vorwarnton
const WARNS = [[0, 'Aus'], [30, '30 Sekunden vorher'], [60, '1 Minute vorher'], [120, '2 Minuten vorher'], [300, '5 Minuten vorher']];
function toneFields(w) {
  const cur = endToneId(w.tone), vol = w.volume ?? 90, rep = w.repeats ?? 2;
  return `<label class="check"><input type="checkbox" name="sound" ${w.sound ? 'checked' : ''}> Ton am Ende</label>
    <div class="two"><label class="field">Endton<span class="tone-row"><select name="tone" class="select">${Object.entries(END_TONES).filter(([, t]) => !t.hidden).map(([id, t]) => `<option value="${id}" ${cur === id ? 'selected' : ''}>${t.name} – ${t.hint}</option>`).join('')}</select><button type="button" class="icon-btn sm" data-end-test aria-label="Probehören" title="Probehören">${icon('play', 14)}</button></span></label>
    <label class="field">Lautstärke <output>${vol} %</output><input type="range" min="10" max="100" step="5" name="volume" value="${vol}" oninput="this.previousElementSibling.value=this.value+' %'"></label></div>
    <div class="two"><label class="field">Wie oft?<select name="repeats" class="select">${[1, 2, 3].map(n => `<option value="${n}" ${rep === n ? 'selected' : ''}>${n} Mal</option>`).join('')}</select></label>
    <label class="field">Vorwarnton <small class="muted">(leise)</small><select name="warn" class="select">${WARNS.map(([v, l]) => `<option value="${v}" ${(Number(w.warn) || 0) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>`;
}
function readTone(fd, x) {
  x.sound = fd.get('sound') === 'on'; x.tone = endToneId(String(fd.get('tone'))); x.volume = clamp(Number(fd.get('volume')) || 90, 10, 100);
  x.repeats = clamp(Number(fd.get('repeats')) || 1, 1, 3); x.warn = WARNS.some(([v]) => v === Number(fd.get('warn'))) ? Number(fd.get('warn')) : 0;
}
function bindTone(el) {
  const btn = el.querySelector('[data-end-test]'); if (!btn) return;
  btn.onclick = () => previewEnd({ tone: el.querySelector('[name=tone]').value, volume: Number(el.querySelector('[name=volume]').value) / 100 });
}

// ---------- Vorlagen: Anordnungen des Bildschirms speichern und wieder laden ----------
// Beim Laden beginnen Timer, Stoppuhren und Intervalle von vorn; Inhalte (Aufträge, Dienste, Punkte) bleiben wie gespeichert.
// ---------- Favoriten (seit 2.31.1) ----------
// Ein Objekt samt Einstellungen unter einem Namen merken (Stern am Objekt); Favoriten stehen ganz oben in der Leiste,
// ein Klick setzt eine frische Kopie auf den Bildschirm (Zeit zurückgesetzt, nichts gezogen). Mit dem Konto auf allen Geräten.
const MAX_FAVS = 24;
const kindOf = w => (w.type === 'timer' ? w.style : w.type === 'stopwatch' && w.mode === 'people' ? 'people' : w.type);
function favCopy(w) {
  const x = freshCopy(w);
  for (const k of ['roll', 'spin', 'assign']) if (k in x) x[k] = null;
  for (const k of ['current', 'drawn']) if (k in x) x[k] = [];
  return x;
}
function favRow(s) {
  const favs = s.favs || [];
  return `<div class="add-row fav-row" role="group" aria-label="Favoriten"><span class="add-cat">${icon('star', 13)} Favoriten</span>${favs.length ? favs.map(f => { const a = allAdd.find(x => x.kind === kindOf(f.w));
    return `<span class="fav-chip"><button class="add-btn" data-act="add-fav" data-fav="${esc(f.id)}" title="${esc(f.name)} hinzufügen">${icon(a?.ic || 'star', 18)}<span>${esc(f.name)}</span></button><button class="fav-x" data-act="fav-del" data-fav="${esc(f.id)}" title="Favorit „${esc(f.name)}“ entfernen" aria-label="Favorit entfernen">${icon('x', 12)}</button></span>`; }).join('')
    : `<span class="fav-empty muted small-text">Mit dem Stern ${icon('star', 13)} oben rechts an einem Objekt speicherst du es samt Einstellungen als Favorit – dann steht es hier.</span>`}</div>`;
}
async function saveFav(w) {
  const favs = scr().favs || [];
  if (favs.length >= MAX_FAVS) return toast(`Höchstens ${MAX_FAVS} Favoriten – entferne zuerst einen.`);
  const def = w.label || allAdd.find(a => a.kind === kindOf(w))?.label || 'Favorit';
  dialog({ title: 'Als Favorit speichern', submit: 'Speichern', body: `<label class="field">Name<input class="input" name="name" maxlength="40" value="${esc(def)}" required></label><p class="muted small-text">Der Favorit steht oben in der Leiste. Gespeichert werden alle Einstellungen dieses Objekts und seine Größe – z. B. „Mochi 5 Minuten mit Ziehung“.</p>`,
    onSubmit: fd => { const name = String(fd.get('name') || '').trim().slice(0, 40); if (!name) throw new Error('Bitte einen Namen eintragen.');
      const copy = favCopy(w); delete copy.x; delete copy.y;
      store.update(s => { s.screen.favs = [...(s.screen.favs || []), { id: uid(), name, w: copy }]; });
      toast(`„${name}“ steht jetzt oben bei den Favoriten.`); } });
}
function addFav(id) {
  const f = (scr().favs || []).find(x => x.id === id); if (!f) return;
  if (scr().widgets.length >= MAX_WIDGETS) return toast(`Höchstens ${MAX_WIDGETS} Objekte pro Bildschirm.`);
  const w = favCopy(f.w); w.label = w.label || f.name;
  Object.assign(w, freeSpot(w.width, w.height));
  selected = w.id; store.update(s => { s.screen.widgets.push(w); });
  if (isStack()) requestAnimationFrame(() => root?.querySelector(`[data-wid="${CSS.escape(w.id)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
}
function freshCopy(w) {
  const x = { ...structuredClone(w), id: uid() };
  if ('endsAt' in x) { x.endsAt = null; x.remainingMs = x.durationMs; }
  if ('startedAt' in x) { x.startedAt = null; x.elapsedMs = 0; }
  return x;
}
function layoutsDialog() {
  const list = () => scr().layouts || [];
  const rows = () => list().map(l => `<li><span class="name"><b>${esc(l.name)}</b> <small class="muted">${l.widgets.length} ${l.widgets.length === 1 ? 'Objekt' : 'Objekte'}</small></span>
    <button type="button" class="btn primary sm" data-l="load" data-id="${esc(l.id)}">Laden</button><button type="button" class="icon-btn sm" data-l="link" data-id="${esc(l.id)}" title="Direktlink kopieren (z. B. für PowerPoint): öffnet diese Vorlage in der Großen Ansicht" aria-label="Link kopieren">${icon('link', 15)}</button><button type="button" class="icon-btn sm" data-l="save" data-id="${esc(l.id)}" title="Mit der jetzigen Anordnung überschreiben" aria-label="Überschreiben">${icon('download', 15)}</button><button type="button" class="icon-btn sm" data-l="del" data-id="${esc(l.id)}" title="Löschen" aria-label="Löschen">${icon('trash', 15)}</button></li>`).join('') || '<li class="muted">Noch keine Vorlage gespeichert.</li>';
  const snap = () => ({ background: scr().background, widgets: scr().widgets.map(freshCopy) });
  dialog({ title: 'Vorlagen für den Bildschirm', submit: 'Speichern', cancel: 'Schließen', body: `
    ${(n => n ? `<p class="cl-hint">${n} ${n === 1 ? 'Vorlage gehört' : 'Vorlagen gehören'} zu vergangenen Tagen. <button type="button" class="link" data-l="clean">Aufräumen …</button></p>` : '')(cleanup.suggestions().tpls.length)}
    <ul class="manage-list" data-list>${rows()}</ul>
    <label class="field">Jetzige Anordnung speichern als<input name="name" class="input" maxlength="40" placeholder="z. B. Arbeitsphase Technik"></label>
    <p class="muted small-text">Eine Vorlage merkt sich alle Objekte mit Platz, Größe und Einstellungen. „Laden“ ersetzt den jetzigen Bildschirm; Timer beginnen dabei von vorn. Der Ketten-Knopf kopiert einen <b>Direktlink</b> – in PowerPoint eingefügt, öffnet ein Klick die Vorlage gleich in der Großen Ansicht (Zusatz <code>&amp;start=1</code>: Timer laufen sofort).</p>`,
    onOpen: (el, close) => el.addEventListener('click', async e => {
      const b = e.target.closest('[data-l]'); if (!b) return;
      if (b.dataset.l === 'clean') { close(); return cleanup.open(); }
      const l = list().find(x => x.id === b.dataset.id); if (!l) return;
      if (b.dataset.l === 'link') return links.copyLink('bildschirm', { vorlage: l.name, ansicht: 'gross' });
      if (b.dataset.l === 'load') {
        close();
        const before = { background: scr().background, widgets: scr().widgets };
        setTpl(l.name);
        store.update(s => { s.screen.background = l.background; s.screen.widgets = l.widgets.map(freshCopy); delete s.screen.lesson; });
        toast(`Vorlage „${l.name}“ geladen.`, { action: 'Rückgängig', onAction: () => store.update(s => { s.screen.background = before.background; s.screen.widgets = before.widgets; }) });
      } else if (b.dataset.l === 'save') { store.update(s => { Object.assign(s.screen.layouts.find(x => x.id === l.id), snap()); }); el.querySelector('[data-list]').innerHTML = rows(); toast(`„${l.name}“ überschrieben.`); }
      else { close(); if (await confirmDialog('Vorlage löschen', `Die Vorlage „${l.name}“ löschen? Der jetzige Bildschirm bleibt, wie er ist.`)) store.update(s => { s.screen.layouts = s.screen.layouts.filter(x => x.id !== l.id); }); }
    }),
    onSubmit: fd => {
      const name = String(fd.get('name')).trim().slice(0, 40); if (!name) throw new Error('Bitte einen Namen für die Vorlage eingeben.');
      if (!scr().widgets.length) throw new Error('Der Bildschirm ist leer – erst Objekte hinzufügen.');
      if (list().length >= MAX_LAYOUTS && !list().some(l => l.name === name)) throw new Error(`Höchstens ${MAX_LAYOUTS} Vorlagen. Bitte eine löschen oder überschreiben.`);
      store.update(s => { s.screen.layouts ||= []; const old = s.screen.layouts.find(l => l.name === name); if (old) Object.assign(old, snap()); else s.screen.layouts.push({ id: uid(), name, ...snap() }); });
      toast(`Vorlage „${name}“ gespeichert.`);
    } });
}

function helpDialog() {
  dialog({ title: 'Unterrichtsbildschirm – Hilfe', submit: null, cancel: 'Schließen', wide: true, body: `
    <ul class="help-list">
      <li><b>Hinzufügen:</b> Unten ein Objekt wählen (bis zu 30). Obere Reihe: Timer, Stoppuhren, QR-Code und Hallenplan; untere Reihe: Zufallsauswahl, Glücksrad, Arbeitsform, Lautstärke-Ampel, Auftragskarte, Stundenablauf, Ruhezeichen, Dienste, Hilfe-Warteliste, Anzeigetafel, Stationen und Tafel.</li>
      <li><b>Verschieben:</b> Objekt an einer freien Stelle oder an der Kopfzeile ziehen – mit Maus oder Stift; mit dem Finger an der Kopfzeile. Auf dem Handy stehen die Objekte untereinander; für die freie Anordnung unten „Ansicht: Alles anzeigen“ wählen. Am Tablett hochkant stehen die Objekte in der großen Ansicht ebenfalls groß untereinander. Pfeiltasten verschieben ein ausgewähltes Objekt, Umschalt + Pfeiltaste ändert die Größe.</li>
      <li><b>Größe:</b> Die Ecke unten rechts ziehen oder im Zahnrad Breite und Höhe eingeben.</li>
      <li><b>Timer:</b> Am Zahnrad Titel, Dauer, Darstellung (Digital, Kreis, Ei, Mochi, Maus mit Käse) und den Endton einstellen: Klangschale (Standard), Glockenspiel, Windspiel, Gong, Wecker oder Pfiff – mit Probehören, Lautstärke, Wiederholungen und leisem Vorwarnton. Beim Ei-Timer schlüpft am Ende jedes Mal ein anderes Tier – echte und erfundene. Laufende Timer behalten ihre Endzeit auch nach dem Neuladen. Beim <b>Mochi</b> wird Biss für Biss gegessen, bei der <b>Maus</b> verschwindet nach und nach der Käse. <b>Am Ende ziehen:</b> Nach Ablauf zeigt der Timer groß ein gezogenes Kind oder eine Gruppe der gewählten Lerngruppe – Fehlende werden übersprungen.</li>
      <li><b>Tier-Sammelalbum:</b> Beim Ei-Timer kommt jedes geschlüpfte Tier ins Album der gerade gewählten Lerngruppe – unter dem Ei steht „Album 5/30“; ein Klick zeigt alle gefundenen Tiere. Schafft die Klasse alle 30?</li>
      <li><b>Handy als Fernbedienung:</b> Auf Handy und Beamer-PC mit demselben Konto anmelden und auf beiden den Bildschirm öffnen. Was du am Handy tippst (Timer starten, ziehen, Arbeitsform, Glücksrad …), erscheint sofort am Beamer – meist in unter einer Sekunde – Ziehen und Drehen laufen dort mit Animation. „<b>Kompakt</b>“ zeigt am Handy jedes Objekt klein mit seinen Knöpfen; nötig ist das nicht, es ist nur übersichtlicher. Alle Geräte rechnen mit derselben Uhr, Timer zeigen also überall dieselbe Zeit.</li>
      <li><b>Mehrpersonen-Stoppuhr:</b> Uhr starten, optional Vorname oder Startnummer eintragen und „Zeit speichern“ drücken. Die Uhr läuft weiter. Die Zeiten gibt es auch als Tabelle (CSV).</li>
      <li><b>Glücksrad:</b> Ein Klick bzw. Tippen aufs Rad dreht es. Im Zahnrad wählst du, wofür das Rad gilt – Bewegung, Retrospektive, Meckerrunde, Honigdusche, Zahlen 1–8, deine Lerngruppe oder eigene Felder – und kannst die Felder ändern oder einfügen (eine Zeile je Feld). Auf Wunsch werden gezogene Felder herausgenommen, bis alle dran waren.</li>
      <li><b>Zufallsauswahl:</b> Oben wählen, was gezogen wird: <b>Person</b> (ein Kind einer Lerngruppe oder ein Tier des Kartenquiz), <b>Gruppe</b> (Gruppen bzw. Teams aus dem Bereich Gruppen, mit den Kindern darunter), <b>Rollen</b> (jede Gruppe bekommt per Los Zeitwächter, Schreiber, Sprecher, Materialchef – Rollen am Zahnrad frei einstellbar; niemand bekommt dieselbe Rolle wie beim letzten Mal) oder <b>Zahl</b> (von … bis). Vor dem Ergebnis wird kurz gemischt. <b>Faire Auswahl:</b> Wer über mehrere Stunden seltener dran war, kommt eher dran. Unter „Zuletzt“ stehen die letzten Ziehungen; das × legt jemanden zurück in den Topf. Kinder, die im Bereich Gruppen als „fehlt heute“ markiert sind, werden übersprungen.</li>
      <li><b>Arbeitsform:</b> Zeigt groß Stille, Flüstern, Partnerarbeit, Gruppenarbeit oder „Alle hören zu“. Am Zahnrad lässt sich eine Lautstärke-Ampel mit dem Mikrofon zuschalten – mit eigener Grenze je Arbeitsform, Ton nach Wahl und rotem Aufleuchten, wenn es zu laut ist; es wird nichts aufgenommen.</li>
      <li><b>Lautstärke-Ampel:</b> Große Ampel mit Grün, Gelb und Rot. Grenze, Wartezeit und Ton am Zahnrad. Mit „Handy als Mikrofon“ misst das Handy (gleiches Konto) und der PC zeigt die Ampel und spielt den Ton.</li>
      <li><b>Ruhe-Welt:</b> Ein Ozean oder das Weltall, das sich füllt, solange es leise ist: Nach und nach kommen Fische, Quallen, Schildkröten, ein Wal … bzw. Ufos, Aliens, Raketen und Astronauten. Wird es zu laut, schwimmen bzw. fliegen alle davon (oder die Hälfte), und ein Signalton erinnert daran, wieder leiser zu werden. Am Zahnrad: Welt, Mikrofon (auch das Handy – dort „Hier messen“ tippen), Grenze, wie schnell neue kommen, wie viele höchstens und der Signalton. Alle Geräte mit demselben Konto zeigen denselben Stand.</li>
      <li><b>Auftragskarte:</b> Pflicht, Zusatz, Material und Hilfe – bleibt die ganze Arbeitsphase sichtbar.</li>
      <li><b>Stundenablauf:</b> Phasen mit Minuten; die laufende Phase ist hervorgehoben („noch 12 min · dann: Aufräumen“). Je Phase kannst du am Zahnrad eine <b>Arbeitsform</b> und „<b>Timer</b>“ wählen: Beginnt die Phase, stellt sich die Arbeitsform auf dem Bildschirm um und der erste Timer (Digital oder Kreis, sonst das Ei) läuft. Am Tag der Stunde mit Anfangszeit richtet er sich nach der Restzeit, damit die Stunde pünktlich endet: Bist du hinterher, werden die übrigen Phasen anteilig kürzer (mindestens 3 Min.), Aufräumen, Abschluss und Pause behalten ihre Minuten.</li>
      <li><b>Ruhezeichen:</b> Ein Knopf, der sofort einen Ton spielt (Standard: Klangschale).</li>
      <li><b>Dienste:</b> Die Dienste gehören zur Lerngruppe und bleiben erhalten, auch wenn du das Objekt löschst. Am Zahnrad stellst du ein, wie sie wechseln: nur mit „Weiter“, jeden Schultag, jede Woche oder alle zwei Wochen (mit Wochentag), reihum oder gemischt. Fehlende springen nicht ein – die Nächsten übernehmen (mit ↺ markiert). Unten steht, wann der nächste Wechsel ist; „Weiter“ und „Zurück“ verschieben zusätzlich.</li>
      <li><b>Hilfe-Warteliste:</b> Du trägst ein, wer Hilfe braucht; der Haken entfernt das Kind, die nächsten rücken auf.</li>
      <li><b>Anzeigetafel:</b> Spielstand für zwei Teams, auf Wunsch mit Spielzeit und Schlusspfiff.</li>
      <li><b>Stationen:</b> Zeit je Station und Wechselzeit; die Tabelle zeigt, welche Gruppe an welcher Station ist und wohin sie wechselt – auf Wunsch mit Hallenplan daneben.</li>
      <li><b>Tafel:</b> Schreiben und Malen mit Stift, Finger oder Maus – fünf Farben, drei Strichstärken, Radierer (Striche antippen), „zurück“ und „wischen“. Hintergrund am Zahnrad: Weiß, Tafelgrün, liniert oder kariert. Verschieben an der Kopfzeile.</li>
      <li><b>Check-in:</b> Stimmungsbilder 1–5, Entweder–oder und offene Fragen; „Zufall“ zieht einen (ohne Wiederholung), oben stellst du den Typ um, im Zahnrad gibt es Fachfragen, eigene Check-ins und eine Liste zum gezielten Auswählen. Direktlink: …#/bildschirm?checkin=wechsel&amp;ansicht=gross.</li>
      <li><b>Vorlagen:</b> Unten „Vorlagen“ speichert die jetzige Anordnung unter einem Namen (z. B. Ankommen, Arbeitsphase, Aufräumen) und lädt sie wieder. Der Ketten-Knopf neben einer Vorlage kopiert einen <b>Direktlink</b> (…#/bildschirm?vorlage=Name&amp;ansicht=gross) – z. B. für eine PowerPoint-Folie; der Klick darauf öffnet die Vorlage gleich groß.</li>
      <li><b>Favoriten:</b> Der Stern oben rechts an einem Objekt speichert es samt Einstellungen und Größe unter einem Namen (z. B. „Mochi 5 Minuten mit Ziehung“). Favoriten stehen ganz oben in der Leiste; ein Klick setzt eine frische Kopie auf den Bildschirm, das × entfernt den Favoriten.</li>
      <li><b>Werkzeuge am Objekt:</b> Stern, Zahnrad und Papierkorb erscheinen oben rechts, wenn du mit der Maus über das Objekt fährst oder es antippst. Ist in der Großen Ansicht nur ein Objekt da, füllt es ohne Rahmen den ganzen Bildschirm.</li>
      <li><b>Hallenplan:</b> Zeigt einen Plan aus dem Bereich Hallenpläne, z. B. neben dem Intervalltimer. Am Zahnrad den Plan wählen.</li>
      <li><b>Intervalltimer:</b> Trainingszeit, Satzpause, Sätze, Runden, Rundenpause, Lautstärke und Töne einstellen. Die Phasen wechseln automatisch.</li>
      <li><b>Töne:</b> Der Browser spielt Töne nur, solange die Seite geöffnet und das Gerät nicht gesperrt ist. Mit „Töne an/aus“ schaltest du alle Signale stumm. Läuft auf dem Gerät Musik (Spotify, YouTube), kann die App sie bei Signalen leiser stellen oder kurz anhalten: Zahnrad oben rechts → „Musik bei Signalen“.</li>
      <li><b>Präsentieren:</b> „Große Ansicht“ blendet alles andere aus. Mit Esc oder „Ansicht verkleinern“ zurück.</li>
      <li><b>Ansicht und Format:</b> „Ansicht“ gilt nur für dieses Gerät (Standard: Automatisch). Das Format passt sich dem Bildschirm selbst an: 16:9, an Breitbildschirmen (z. B. 3440 × 1440) 21:9.</li>
    </ul>` });
}
