// Delay-Cam: Kamerabild mit einstellbarer Verzögerung zeigen (z. B. Sport: Bewegung ausführen, umdrehen, sich selbst sehen).
// Wiederholung in Zeitlupe, Einzelbilder, Spiegeln, Kamerawechsel. Nichts wird gespeichert oder übertragen:
// die Bilder liegen nur im Arbeitsspeicher und werden beim Beenden verworfen.
// Seit 2.41.0 ein Objekt auf dem Bildschirm (Typ `dcam`) statt eines eigenen Bereichs: Das Kamerabild läuft im Objekt,
// „Vollbild“ macht es bildschirmfüllend. Einstellungen gelten je Gerät (die Kamera gehört zum Gerät); im Bildschirm-Stand
// steht nur das Objekt selbst. Die alte Adresse #/delaycam setzt das Objekt auf den Bildschirm.
import { esc, icon, toast } from './ui.js';
import * as store from './store.js';
import { uid } from './engine.js';

const KEY = 'klassenkompass.delaycam';
const DELAYS = [2, 3, 5, 8, 10, 15, 20, 30];
const MIN_DELAY = 1, MAX_DELAY = 60;
const REPLAY_EXTRA = 10;            // Sekunden, die zusätzlich zur Verzögerung für die Wiederholung im Puffer bleiben
const MEM_CAP = 220 * 1024 * 1024;  // höchstens so viel Bilddaten im Arbeitsspeicher
const QUALITY = { hd: { label: 'Scharf (720p)', h: 720, q: 0.72 }, sd: { label: 'Sparsam (480p)', h: 480, q: 0.68 } };
const SPEEDS = [0.25, 0.5, 1];

const defaults = () => ({ delay: 5, facing: 'environment', mirror: false, quality: 'hd', fps: 30, live: false });
let prefs = load();
function load() { try { return { ...defaults(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return defaults(); } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch {} }
const clampDelay = v => Math.max(MIN_DELAY, Math.min(MAX_DELAY, Math.round(Number(v) * 2) / 2 || 5));
const fmt = s => (Math.round(s * 10) / 10).toLocaleString('de-DE', { maximumFractionDigits: 1 });

// laufende Kameras je Objekt (höchstens eine gleichzeitig)
const cams = new Map();

// Läuft gerade eine Delay-Cam? (App-Sperre wartet dann)
export const busy = () => cams.size > 0;

// ---------- Alte Adresse #/delaycam: Objekt auf den Bildschirm setzen ----------
export function mount(el) {
  el.innerHTML = '';
  const s = store.get().screen;
  if (!s.widgets.some(w => w.type === 'dcam')) {
    if (s.widgets.length >= 30) toast('Der Bildschirm ist voll (30 Objekte). Bitte ein Objekt entfernen und die Delay-Cam unten unter „Anzeige“ hinzufügen.', { kind: 'warn' });
    else store.update(st => { st.screen.widgets.push({ id: uid(), label: 'Delay-Cam', ...create(), x: 40, y: 30 }); });
  }
  queueMicrotask(() => { location.hash = '#/bildschirm'; });
  return () => {};
}

// ---------- Objekt ----------
export const MIN = [320, 260];
export const create = () => ({ type: 'dcam', width: 720, height: 460 });
export function widgetInner() {
  const ok = !!navigator.mediaDevices?.getUserMedia;
  return `<div class="dcw" data-dcam-host><div class="dcw-idle">
    <div class="dcw-head">${icon('camera', 22)}<b>Delay-Cam</b><span class="muted">Bewegung ausführen, umdrehen, sich selbst sehen</span></div>
    <div class="dcw-delay"><button type="button" class="round-btn" data-act="dcam-less" aria-label="Verzögerung kürzer">−</button><span><b data-dcv>${fmt(prefs.delay)}</b> s Verzögerung</span><button type="button" class="round-btn" data-act="dcam-more" aria-label="Verzögerung länger">+</button></div>
    <div class="dcw-chips">${DELAYS.map(d => `<button type="button" class="chip${d === prefs.delay ? ' on' : ''}" data-act="dcam-delay" data-d="${d}">${d} s</button>`).join('')}</div>
    <div class="seg dcw-seg" role="group" aria-label="Kamera">${[['environment', 'Rückkamera'], ['user', 'Frontkamera']].map(([v, l]) => `<button type="button" data-act="dcam-facing" data-f="${v}" class="${prefs.facing === v ? 'on' : ''}" aria-pressed="${prefs.facing === v}">${l}</button>`).join('')}</div>
    ${ok ? `<button type="button" class="btn primary dcw-go" data-act="dcam-start">${icon('play', 16)} Kamera starten</button>`
    : '<p class="notice small-text">Dieser Browser kann nicht auf die Kamera zugreifen (aktuellen Browser und https nutzen).</p>'}
    <p class="dcw-note">${icon('lock', 12)} Nichts wird aufgenommen, gespeichert oder übertragen – das Bild bleibt auf diesem Gerät.</p></div></div>`;
}
function setDelayIn(root, v) {
  prefs.delay = clampDelay(v); save();
  root?.querySelectorAll('[data-dcv]').forEach(b => { b.textContent = fmt(prefs.delay); });
  root?.querySelectorAll('[data-act=dcam-delay]').forEach(c => c.classList.toggle('on', Number(c.dataset.d) === prefs.delay));
}
// Klicks im Objekt (aus screen.js); true = erledigt
export function click(act, w, b) {
  if (!act?.startsWith('dcam') || !w) return false;
  const box = b.closest('.widget');
  if (act === 'dcam-delay') setDelayIn(box, b.dataset.d);
  else if (act === 'dcam-less') setDelayIn(box, [...DELAYS].reverse().find(x => x < prefs.delay) ?? prefs.delay - 1);
  else if (act === 'dcam-more') setDelayIn(box, DELAYS.find(x => x > prefs.delay) ?? prefs.delay + 5);
  else if (act === 'dcam-facing') { prefs.facing = b.dataset.f === 'user' ? 'user' : 'environment'; prefs.mirror = prefs.facing === 'user'; save(); box.querySelectorAll('[data-act=dcam-facing]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); }
  else if (act === 'dcam-start') startIn(w.id, box.querySelector('[data-dcam-host]'));
  return true;
}
function startIn(id, host) {
  if (!host || cams.has(id)) return;
  for (const [, c] of cams) c.close();   // nur eine Kamera gleichzeitig
  host.classList.add('running');
  const c = openCam({ host, onClose: () => { cams.delete(id); c.el.parentNode?.classList?.remove('running'); } });
  cams.set(id, c);
}
// Nach dem Neuzeichnen des Bildschirms: laufende Kamera in ihr (neues) Objekt zurückhängen; ist das Objekt weg, beenden
export function adopt(root, widgets) {
  for (const [id, c] of cams) {
    if (!widgets.some(w => w.id === id && w.type === 'dcam')) { c.close(); continue; }
    const host = root?.querySelector(`[data-wid="${CSS.escape(id)}"] [data-dcam-host]`); if (!host) continue;
    host.classList.add('running');
    if (c.el.parentNode !== host) { host.append(c.el); c.resume(); }
  }
}
export function closeAll() { for (const [, c] of cams) c.close(); }
// Einstellungen am Zahnrad (je Gerät)
export function settingsHtml() {
  return `<div class="two"><label class="field">Bildqualität<select class="select" name="dc_quality">${Object.entries(QUALITY).map(([k, q]) => `<option value="${k}" ${prefs.quality === k ? 'selected' : ''}>${esc(q.label)}</option>`).join('')}</select></label>
    <label class="field">Bilder pro Sekunde<select class="select" name="dc_fps">${[30, 15].map(f => `<option value="${f}" ${prefs.fps === f ? 'selected' : ''}>${f}${f === 30 ? ' (flüssig)' : ' (ältere Geräte)'}</option>`).join('')}</select></label></div>
    <label class="check"><input type="checkbox" name="dc_mirror" ${prefs.mirror ? 'checked' : ''}> Bild spiegeln (wie ein Spiegel – bei der Frontkamera üblich)</label>
    <label class="check"><input type="checkbox" name="dc_live" ${prefs.live ? 'checked' : ''}> Live-Bild klein in der Ecke zeigen</label>
    <p class="muted small-text">Diese Einstellungen und die Verzögerung gelten nur für dieses Gerät. Tablet oder Handy aufs Stativ, Kamera zur Übungsstelle; Verzögerung so wählen, dass Übung und Rückweg hineinpassen (Rolle, Wurf etwa 5–8 s, Anlauf mit Sprung 10–15 s). Pause hält das Bild an: Regler, Einzelbilder, Zeitlupe. Tasten (Objekt angeklickt): Leertaste Pause/Weiter · ← → Einzelbild · + − Verzögerung · F Vollbild.</p>`;
}
export function applySettings(fd) {
  prefs.quality = QUALITY[fd.get('dc_quality')] ? String(fd.get('dc_quality')) : 'hd';
  prefs.fps = Number(fd.get('dc_fps')) === 15 ? 15 : 30;
  prefs.mirror = fd.get('dc_mirror') === 'on'; prefs.live = fd.get('dc_live') === 'on'; save();
}

// ---------- Laufende Delay-Cam (im Objekt; „Vollbild“ macht sie bildschirmfüllend) ----------
function openCam({ onClose, host }) {
  const el = document.createElement('div');
  el.className = 'dcam inwidget';
  el.tabIndex = -1;
  el.innerHTML = `
    <canvas class="dcam-view"></canvas>
    <video class="dcam-live" playsinline muted autoplay></video>
    <div class="dcam-top">
      <div class="dcam-badge" data-s="badge"><span class="dcam-dot"></span><b data-s="state">Kamera wird gestartet …</b><small data-s="info"></small></div>
      <div class="dcam-top-btns">
        <button type="button" class="dcam-btn" data-c="switch" title="Kamera wechseln" aria-label="Kamera wechseln">${icon('repeat', 20)}</button>
        <button type="button" class="dcam-btn" data-c="mirror" title="Spiegeln" aria-label="Bild spiegeln"><svg class="ic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18"/><path d="M8 7 3 12l5 5z"/><path d="M16 7l5 5-5 5z"/></svg></button>
        <button type="button" class="dcam-btn" data-c="pip" title="Live-Bild in der Ecke" aria-label="Live-Bild in der Ecke ein/aus">${icon('screen', 20)}</button>
        <button type="button" class="dcam-btn" data-c="full" title="Vollbild (F)" aria-label="Vollbild">${icon('expand', 20)}</button>
        <button type="button" class="dcam-btn done" data-c="close" title="Beenden (Esc)">${icon('x', 20)}<span>Beenden</span></button>
      </div>
    </div>
    <div class="dcam-fill" data-s="fill" hidden><div class="dcam-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="bg"/><circle cx="60" cy="60" r="52" class="fg" data-s="ring"/></svg><b data-s="count"></b></div><p>Verzögerung startet gleich – jetzt Kamera ausrichten</p></div>
    <div class="dcam-msg" data-s="msg"></div>
    <div class="dcam-bottom">
      <div class="dcam-replay" data-s="replay" hidden>
        <input type="range" class="dcam-scrub" data-s="scrub" min="0" max="1000" value="1000" step="1" aria-label="Position in der Wiederholung">
        <div class="dcam-replay-row">
          <span class="dcam-time" data-s="time"></span>
          <div class="dcam-speeds" role="group" aria-label="Geschwindigkeit">${SPEEDS.map(s => `<button type="button" class="dcam-chip${s === 1 ? ' on' : ''}" data-speed="${s}">${s === 1 ? '1×' : String(s).replace('.', ',') + '×'}</button>`).join('')}</div>
        </div>
      </div>
      <div class="dcam-btns">
        <div class="dcam-stepper" data-s="stepper">
          <button type="button" class="dcam-btn" data-c="less" aria-label="Verzögerung kürzer">−</button>
          <span><b data-s="delay"></b><small>Verzögerung</small></span>
          <button type="button" class="dcam-btn" data-c="more" aria-label="Verzögerung länger">+</button>
        </div>
        <button type="button" class="dcam-btn" data-c="prev" aria-label="Einzelbild zurück" hidden>${icon('back', 22)}</button>
        <button type="button" class="dcam-btn wide main" data-c="pause">${icon('pause', 20)}<span>Pause</span></button>
        <button type="button" class="dcam-btn" data-c="next" aria-label="Einzelbild vor" hidden>${icon('forward', 22)}</button>
      </div>
    </div>`;
  host.append(el);
  el.focus({ preventScroll: true });

  const $ = k => el.querySelector(`[data-s=${k}]`);
  const view = el.querySelector('.dcam-view'), vctx = view.getContext('2d');
  const video = el.querySelector('.dcam-live');
  const grab = document.createElement('canvas'), gctx = grab.getContext('2d');

  let running = true, stream = null, wake = null, raf = 0, hideT = 0;
  let frames = [], bytes = 0, inflight = 0, lastGrab = 0, startedAt = 0;
  let paused = false, replayT = 0, replayPlay = false, speed = 1, lastTick = 0;
  let shown = null, shownBmp = null, decoding = false, devices = [], deviceId = '', facing = prefs.facing;
  let memWarned = false, reqId = 0;

  // --- Puffer ---
  const clear = () => { frames = []; bytes = 0; shown = null; startedAt = performance.now(); };
  const keepMs = () => (prefs.delay + REPLAY_EXTRA) * 1000;
  function trim(now) {
    if (paused) return;   // während der Pause nichts verwerfen (es wird auch nichts aufgenommen)
    const limit = now - keepMs() - 500;
    while (frames.length > 2 && (frames[0].t < limit || bytes > MEM_CAP)) {
      if (bytes > MEM_CAP && frames[0].t >= limit && !memWarned) { memWarned = true; toast('Speicher knapp: Die Verzögerung ist kürzer als eingestellt. Bildqualität „Sparsam“ oder 15 Bilder/s wählen.', { kind: 'warn' }); }
      bytes -= frames.shift().blob.size;
    }
  }
  // letztes Bild mit Zeit ≤ t (binäre Suche); -1 = keins
  function indexAt(t) {
    let lo = 0, hi = frames.length - 1, r = -1;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (frames[m].t <= t) { r = m; lo = m + 1; } else hi = m - 1; }
    return r;
  }
  function capture(now) {
    if (paused || video.readyState < 2 || !video.videoWidth) return;
    if (now - lastGrab < 1000 / prefs.fps - 4 || inflight > 2) return;
    lastGrab = now;
    const q = QUALITY[prefs.quality] || QUALITY.hd, vw = video.videoWidth, vh = video.videoHeight;
    const sc = Math.min(1, q.h / Math.min(vw, vh));
    const w = Math.round(vw * sc), h = Math.round(vh * sc);
    if (grab.width !== w || grab.height !== h) { grab.width = w; grab.height = h; }
    gctx.drawImage(video, 0, 0, w, h);
    inflight++;
    const id = reqId;
    grab.toBlob(blob => {
      inflight--;
      if (!running || !blob || id !== reqId || paused) return;
      frames.push({ t: now, blob }); bytes += blob.size;
      trim(performance.now());
    }, 'image/jpeg', q.q);
  }

  // --- Anzeige ---
  function fitCanvas() {
    const dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(el.clientWidth * dpr), h = Math.round(el.clientHeight * dpr);
    if (view.width !== w || view.height !== h) { view.width = w; view.height = h; if (shownBmp) paint(shownBmp); }
  }
  function paint(bmp) {
    const W = view.width, H = view.height, s = Math.min(W / bmp.width, H / bmp.height), w = bmp.width * s, h = bmp.height * s;
    vctx.fillStyle = '#000'; vctx.fillRect(0, 0, W, H);
    vctx.save();
    if (prefs.mirror) { vctx.translate(W, 0); vctx.scale(-1, 1); }
    vctx.drawImage(bmp, (W - w) / 2, (H - h) / 2, w, h);
    vctx.restore();
  }
  function show(f) {
    if (!f || f === shown || decoding) return;
    decoding = true;
    const fr = f;
    createImageBitmap(fr.blob).then(bmp => {
      decoding = false;
      if (!running) { bmp.close?.(); return; }
      shownBmp?.close?.(); shownBmp = bmp; shown = fr; paint(bmp);
    }).catch(() => { decoding = false; });
  }

  function tick(now) {
    if (!running) return;
    raf = requestAnimationFrame(tick);
    const dt = lastTick ? Math.min(100, now - lastTick) : 0; lastTick = now;
    fitCanvas();
    capture(now);
    if (!paused) {
      trim(now);
      const target = now - prefs.delay * 1000, i = indexAt(target);
      const filling = i < 0 || now - startedAt < prefs.delay * 1000;
      el.classList.toggle('filling', filling);
      $('fill').hidden = !filling || !stream;
      if (filling && stream) {
        const left = Math.max(0, prefs.delay - (now - startedAt) / 1000), p = 1 - left / prefs.delay;
        $('count').textContent = Math.ceil(left);
        $('ring').style.strokeDashoffset = String(326.7 * (1 - Math.min(1, p)));
      } else show(frames[i]);
      setState(filling ? 'Puffer füllt sich' : `−${fmt(prefs.delay)} s`, filling ? 'Live-Bild zum Ausrichten' : 'verzögert');
    } else if (frames.length) {
      const t0 = frames[0].t, t1 = frames[frames.length - 1].t;
      if (replayPlay) {
        replayT += dt * speed;
        if (replayT >= t1) { replayT = t1; replayPlay = false; syncPlay(); }
      }
      replayT = Math.max(t0, Math.min(t1, replayT));
      show(frames[Math.max(0, indexAt(replayT))]);
      const scrub = $('scrub');
      if (document.activeElement !== scrub) scrub.value = String(Math.round(t1 > t0 ? (replayT - t0) / (t1 - t0) * 1000 : 1000));
      $('time').textContent = `${fmt((replayT - t1) / 1000)} s · Bild ${indexAt(replayT) + 1}/${frames.length}`;
    }
  }
  let lastState = '';
  function setState(s, info) {
    const k = s + '|' + info; if (k === lastState) return; lastState = k;
    $('state').textContent = s; $('info').textContent = info;
  }

  // --- Bedienung ---
  function syncDelay() { $('delay').textContent = fmt(prefs.delay) + ' s'; }
  function syncPlay() {
    const b = el.querySelector('[data-c=pause]');
    if (!paused) b.innerHTML = `${icon('pause', 20)}<span>Pause</span>`;
    else b.innerHTML = replayPlay ? `${icon('pause', 20)}<span>Anhalten</span>` : `${icon('play', 20)}<span>Abspielen</span>`;
  }
  function setPaused(on) {
    if (on === paused) return;
    if (on && !frames.length) return;
    paused = on; replayPlay = false;
    el.classList.toggle('paused', on);
    $('replay').hidden = !on; $('stepper').hidden = on;
    el.querySelector('[data-c=prev]').hidden = el.querySelector('[data-c=next]').hidden = !on;
    let resume = el.querySelector('[data-c=resume]');
    if (on) {
      // Wiederholung beginnt beim zuletzt gezeigten (verzögerten) Bild
      replayT = shown ? shown.t : frames[frames.length - 1].t;
      setState('Pause', 'Wiederholung – nichts wird aufgenommen');
      if (!resume) {
        resume = document.createElement('button'); resume.type = 'button'; resume.className = 'dcam-btn resume'; resume.dataset.c = 'resume';
        resume.innerHTML = `${icon('reset', 18)}<span>Weiter mit Verzögerung</span>`;
        el.querySelector('.dcam-btns').append(resume);
      }
    } else {
      resume?.remove();
      reqId++; clear();   // Verzögerung neu aufbauen: sonst kämen alte Bilder von vor der Pause
    }
    syncPlay(); poke();
  }
  function step(d) {
    if (!paused || !frames.length) return;
    replayPlay = false; syncPlay();
    const i = Math.max(0, Math.min(frames.length - 1, indexAt(replayT) + d));
    replayT = frames[i].t;
  }
  function changeDelay(d) {
    if (paused) return;
    const v = d > 0 ? DELAYS.find(x => x > prefs.delay) ?? prefs.delay + 5
      : [...DELAYS].reverse().find(x => x < prefs.delay) ?? prefs.delay - 1;
    prefs.delay = clampDelay(v); save(); syncDelay();
    // Länger als der Puffer reicht: Live-Bild mit Countdown, bis genug Bilder da sind
    if (frames.length) startedAt = frames[0].t;
    poke();
  }
  function setPip(on) {
    prefs.live = on; save();
    el.classList.toggle('pip', on);
    el.querySelector('[data-c=pip]').classList.toggle('on', on);
  }
  function setMirror(on) {
    prefs.mirror = on; save();
    el.classList.toggle('mirror', on);
    el.querySelector('[data-c=mirror]').classList.toggle('on', on);
    if (shownBmp) paint(shownBmp);
  }

  // Bedienleisten nach einigen Sekunden ohne Berührung ausblenden (Bild frei für die Klasse)
  function poke() {
    el.classList.remove('idle');
    clearTimeout(hideT);
    hideT = setTimeout(() => { if (running && !paused && !el.querySelector(':focus-visible.dcam-scrub')) el.classList.add('idle'); }, 4000);
  }
  el.addEventListener('pointermove', poke);
  el.addEventListener('pointerdown', poke);

  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.speed) {
      speed = Number(b.dataset.speed);
      el.querySelectorAll('[data-speed]').forEach(x => x.classList.toggle('on', x === b));
      if (paused && !replayPlay) { replayPlay = true; if (frames.length && replayT >= frames[frames.length - 1].t) replayT = frames[0].t; syncPlay(); }
      return;
    }
    const c = b.dataset.c;
    if (c === 'close') close();
    else if (c === 'pause') {
      if (!paused) setPaused(true);
      else { replayPlay = !replayPlay; if (replayPlay && frames.length && replayT >= frames[frames.length - 1].t) replayT = frames[0].t; syncPlay(); }
    }
    else if (c === 'resume') setPaused(false);
    else if (c === 'prev') step(-1);
    else if (c === 'next') step(1);
    else if (c === 'less') changeDelay(-1);
    else if (c === 'more') changeDelay(1);
    else if (c === 'pip') setPip(!prefs.live);
    else if (c === 'mirror') setMirror(!prefs.mirror);
    else if (c === 'switch') switchCam();
    else if (c === 'full') fullscreen();
  });
  $('scrub').addEventListener('input', e => {
    if (!paused || !frames.length) return;
    replayPlay = false; syncPlay();
    const t0 = frames[0].t, t1 = frames[frames.length - 1].t;
    replayT = t0 + (t1 - t0) * Number(e.target.value) / 1000;
  });
  const onKey = e => {
    if (e.target.closest?.('input, select, textarea')) return;
    const k = e.key;
    if (k === 'Escape') return;   // Esc verlässt nur das Vollbild (Browser); Beenden über den Knopf
    else if (k === ' ' || k === 'k') { e.preventDefault(); el.querySelector('[data-c=pause]').click(); }
    else if (k === 'ArrowLeft') { e.preventDefault(); if (!paused) setPaused(true); step(-1); }
    else if (k === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (k === '+' || k === 'ArrowUp') { e.preventDefault(); changeDelay(1); }
    else if (k === '-' || k === 'ArrowDown') { e.preventDefault(); changeDelay(-1); }
    else if (k === 'Enter' && paused) { e.preventDefault(); setPaused(false); }
    else if (k === 'f' || k === 'F') { e.preventDefault(); fullscreen(); }
    else return;
    e.stopPropagation();   // nicht zusätzlich das Objekt auf dem Bildschirm verschieben
    poke();
  };
  el.addEventListener('keydown', onKey);

  function fullscreen() {
    if (document.fullscreenElement === el) document.exitFullscreen?.().catch(() => {});
    else el.requestFullscreen?.()?.catch?.(() => {});
  }

  // --- Kamera ---
  async function openStream() {
    const q = QUALITY[prefs.quality] || QUALITY.hd;
    const video = { width: { ideal: q.h === 720 ? 1280 : 854 }, height: { ideal: q.h }, frameRate: { ideal: prefs.fps } };
    if (deviceId) video.deviceId = { exact: deviceId }; else video.facingMode = { ideal: facing };
    return navigator.mediaDevices.getUserMedia({ audio: false, video });
  }
  async function startStream() {
    $('msg').textContent = 'Kamera wird gestartet …';
    stream?.getTracks().forEach(t => t.stop()); stream = null;
    let s;
    try { s = await openStream(); }
    catch (e) {
      if (deviceId) { deviceId = ''; try { s = await openStream(); } catch (e2) { e = e2; } }
      if (!s) {
        $('msg').innerHTML = `Kein Zugriff auf die Kamera. ${e?.name === 'NotAllowedError' ? 'Bitte die Kamera für diese Seite erlauben (Schloss-Symbol in der Adressleiste) und erneut starten.' : 'Ist eine Kamera vorhanden und nicht von einer anderen App belegt?'}`;
        setState('Keine Kamera', '');
        return;
      }
    }
    if (!running) { s.getTracks().forEach(t => t.stop()); return; }
    stream = s;
    video.srcObject = s;
    await video.play().catch(() => {});
    $('msg').textContent = '';
    reqId++; clear();
    const set = s.getVideoTracks()[0]?.getSettings?.() || {};
    if (set.deviceId) deviceId = set.deviceId;
    if (set.facingMode) facing = set.facingMode;
    try { devices = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput'); } catch { devices = []; }
    el.querySelector('[data-c=switch]').hidden = devices.length < 2;
  }
  async function switchCam() {
    if (devices.length < 2) return;
    const i = devices.findIndex(d => d.deviceId === deviceId);
    deviceId = devices[(i + 1) % devices.length].deviceId;
    if (paused) setPaused(false);
    await startStream();
    // Frontkamera meist gespiegelt gewünscht
    const f = stream?.getVideoTracks()[0]?.getSettings?.().facingMode;
    if (f) { prefs.facing = f === 'user' ? 'user' : 'environment'; setMirror(f === 'user'); }
  }
  async function keepAwake() {
    try { if (document.visibilityState === 'visible' && (!wake || wake.released)) wake = await navigator.wakeLock?.request('screen'); } catch {}
  }
  const onVis = () => {
    if (document.visibilityState === 'visible') {
      keepAwake();
      if (!paused) { reqId++; clear(); }   // im Hintergrund liefert die Kamera keine Bilder – Verzögerung neu aufbauen
    }
  };
  document.addEventListener('visibilitychange', onVis);
  addEventListener('resize', fitCanvas);

  function close() {
    if (!running) return;
    running = false;
    cancelAnimationFrame(raf); clearTimeout(hideT);
    stream?.getTracks().forEach(t => t.stop());
    wake?.release?.().catch(() => {});
    el.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onVis);
    removeEventListener('resize', fitCanvas);
    if (document.fullscreenElement === el) document.exitFullscreen?.().catch(() => {});
    shownBmp?.close?.(); shownBmp = null; frames = []; bytes = 0;
    onClose?.();
    el.remove();
  }

  syncDelay(); setPip(prefs.live); setMirror(prefs.mirror); syncPlay(); poke();
  fitCanvas();
  raf = requestAnimationFrame(tick);
  startStream().then(keepAwake);
  // nach dem Umhängen in ein neu gezeichnetes Objekt: Video läuft weiter (Browser hält es beim Entfernen an)
  const resume = () => { video.play().catch(() => {}); fitCanvas(); };
  return { close, el, resume };
}
