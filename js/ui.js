// Kleine Hilfen für Oberfläche und Dialoge
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const ICONS = {
  link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2"/>',
  technik: '<rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="7" height="6" rx="1.5"/><rect x="14" y="14" width="7" height="6" rx="1.5"/>',
  sport: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  hall: '<path d="M7.5 5H21l-4.5 14H3z"/><path d="M12 12h.01"/><path d="M14.2 5 9.8 19"/>',
  screen: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  sick: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/><path d="M3 3l18 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
  print: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
  expand: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
  shrink: '<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  dots: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
  pause: '<path d="M7 4h4v16H7zM13 4h4v16h-4z"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  volume: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>',
  mute: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/>',
  upload: '<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7M12 17h.01"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>',
  egg: '<path d="M12 3c4 0 7 6.5 7 11a7 7 0 0 1-14 0c0-4.5 3-11 7-11z"/>',
  qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 20h2M20 14v2"/>',
  stopwatch: '<circle cx="12" cy="14" r="7"/><path d="M12 10v4M10 2h4M18 6l1.5-1.5"/>',
  repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  install: '<path d="M12 3v12M7 10l5 5 5-5"/><rect x="3" y="17" width="18" height="4" rx="1"/>',
  check: '<path d="M5 12l5 5L20 7"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  up: '<path d="M5 15l7-7 7 7"/>',
  down: '<path d="M5 9l7 7 7-7"/>',
  forward: '<path d="M9 5l7 7-7 7"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  cards: '<rect x="3" y="6" width="12" height="15" rx="2"/><path d="M8 3h11a2 2 0 0 1 2 2v13"/><path d="M7 10h4v4H7z"/>',
  wheel: '<circle cx="12" cy="13" r="8.5"/><path d="M12 13V4.5M12 13l7.4 4.2M12 13l-7.4 4.2M12 13l7.4-4.2M12 13l-7.4-4.2M12 13v8.5"/><path d="M10 1.5h4L12 4.5z" fill="currentColor"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01"/>',
  light: '<rect x="7" y="2" width="10" height="20" rx="3"/><circle cx="12" cy="7" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="17" r="1.6"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/>',
  clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
  chat: '<path d="M4 5h16v11H9l-4 4v-4H4z"/><path d="M8 9.5h8M8 12.5h5"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
  broom: '<path d="M20 3l-8.5 8.5"/><path d="M9.5 9.5l5 5L11 21H4l-1-5z"/><path d="M7 21l1-3M11 21l.5-2"/>',
  hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7c-2.6 0-4.3-1.4-5.6-3.8l-2-3.7a1.5 1.5 0 0 1 2.6-1.5L8 14.5"/>',
  score: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 5v14M7.5 10v4M15.5 10h2v2h-2v2h2"/>',
  route: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
  fish: '<path d="M3 12c3-4.5 7-6 11-6 3.5 0 6 2.5 7 6-1 3.5-3.5 6-7 6-4 0-8-1.5-11-6z"/><path d="M3 12L1 8M3 12l-2 4"/><circle cx="16.5" cy="11" r=".8"/>',
  rocket: '<path d="M12 3c3 2 5 6 5 10l-2 3H9l-2-3c0-4 2-8 5-10z"/><circle cx="12" cy="10" r="1.8"/><path d="M9 16l-2 4 3-1M15 16l2 4-3-1"/>',
  cheese: '<path d="M3 17V11l13-6 5 6v6z"/><path d="M3 11h18"/><circle cx="8" cy="14" r="1.2"/><circle cx="15" cy="14.5" r="1.5"/>',
  mochi: '<path d="M4 15c0-5 3.6-9 8-9s8 4 8 9c0 2-1.5 3-3 3H7c-1.5 0-3-1-3-3z"/><circle cx="9.5" cy="12" r=".7"/><circle cx="14.5" cy="12" r=".7"/>',
  star: '<path d="M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.3 6.4 20.3l1.2-6.3L3 9.6l6.3-.8z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 12h.01"/>',
};
// Logo: Kompass (Ring, Nadel mit goldener Nordspitze); Hintergrund kommt aus der Bereichsfarbe
// Logo (seit 2.19.2): weiße Kompassnadel mit dunkelroter Nordspitze; den Sonnenaufgangs-Hintergrund gibt das umgebende Element (.kk-sun in styles.css)
export const logo = (size = 24) => `<svg class="kk-logo" width="${size}" height="${size}" viewBox="5 5 54 54" aria-hidden="true"><circle cx="32" cy="32" r="23" fill="none" stroke="#fff" stroke-width="5"/><path d="M32 13 40.5 32 32 51 23.5 32z" fill="#fff"/><path d="M32 13 40.5 32h-17z" fill="#8e1a1a"/><circle cx="32" cy="32" r="3.2" fill="#fff"/></svg>`;
export const icon = (name, size = 18) => `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;

// Haken, die app.js füllt (vermeidet gegenseitige Importe): hooks.importDialog öffnet den gemeinsamen Import
export const hooks = {};

let toastTimer;
// sticky (seit 2.30.0): bleibt stehen, bis der Knopf gedrückt wird (z. B. „Neue Version“)
export function toast(message, { action, onAction, kind = '', sticky = false } = {}) {
  if (kind === 'warn') { try { dispatchEvent(new CustomEvent('kk-warn', { detail: String(message) })); } catch {} }   // seit 2.64.0: Fehlerprotokoll (js/errlog.js)
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.append(el); }
  el.className = 'toast show ' + kind;
  el.innerHTML = `<span>${esc(message)}</span>${action ? `<button type="button">${esc(action)}</button>` : ''}`;
  if (action) el.querySelector('button').onclick = () => { el.classList.remove('show'); onAction?.(); };
  clearTimeout(toastTimer);
  if (!sticky) toastTimer = setTimeout(() => el.classList.remove('show'), action ? 7000 : 3200);
}

// Modaler Dialog; body ist HTML, onSubmit erhält FormData, Rückgabe false hält den Dialog offen
export function dialog({ title, body, submit = 'Speichern', cancel = 'Abbrechen', danger = false, wide = false, onSubmit, onOpen }) {
  const d = document.createElement('dialog');
  d.className = 'modal' + (wide ? ' wide' : '');
  d.innerHTML = `<form method="dialog" novalidate>
    <header><h2>${esc(title)}</h2><button type="button" class="icon-btn" data-close aria-label="Schließen">${icon('x')}</button></header>
    <div class="modal-body">${body}</div>
    <p class="form-error" hidden></p>
    <footer>${cancel ? `<button type="button" class="btn ghost" data-close>${esc(cancel)}</button>` : ''}${submit ? `<button type="submit" class="btn ${danger ? 'danger' : 'primary'}">${esc(submit)}</button>` : ''}</footer>
  </form>`;
  document.body.append(d);
  const form = d.querySelector('form'), err = d.querySelector('.form-error');
  const close = () => { d.close(); d.remove(); };
  d.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
  d.addEventListener('cancel', e => { e.preventDefault(); close(); });
  form.onsubmit = async e => {
    e.preventDefault();
    try {
      const res = await onSubmit?.(new FormData(form), form);
      if (res === false) return;
      close();
    } catch (ex) { err.textContent = ex.message; err.hidden = false; }
  };
  d.showModal();
  onOpen?.(d, close);
  const first = d.querySelector('input:not([type=hidden]),textarea,select');
  if (first) first.focus();
  return { close, el: d };
}

// Trennungsregeln nur in einem Fenster zeigen, damit die Namen nicht dauerhaft (z. B. am Beamer) sichtbar sind.
export function rulesDialog({ title, people, getRules, onAdd, onDelete, note = '' }) {
  const label = id => people.find(p => p.id === id)?.label ?? '?';
  const opts = [...people].sort((a, b) => a.label.localeCompare(b.label, 'de')).map(p => `<option value="${esc(p.id)}">${esc(p.label)}</option>`).join('');
  return dialog({ title, submit: null, cancel: 'Fertig',
    body: `<p class="muted small-text">Diese Personen kommen nie in dieselbe Gruppe. Die Liste ist nur hier sichtbar – am besten bearbeiten, wenn der Beamer aus ist.</p>
      <ul class="rules" data-list></ul>
      <div class="two"><label class="field">Person 1<select class="select" data-a>${opts}</select></label><label class="field">Person 2<select class="select" data-b>${opts}</select></label></div>
      ${note ? `<p class="muted small-text">${esc(note)}</p>` : ''}
      <button type="button" class="btn ghost full" data-add ${people.length < 2 ? 'disabled' : ''}>${icon('plus', 16)} Regel hinzufügen</button>`,
    onOpen: el => {
      const list = el.querySelector('[data-list]'), err = el.querySelector('.form-error');
      const showError = m => { err.textContent = m; err.hidden = !m; };
      const draw = () => {
        const rules = getRules();
        list.innerHTML = rules.length ? rules.map(([a, b], i) => `<li><span>${esc(label(a))}</span><span class="muted">↔</span><span>${esc(label(b))}</span><button type="button" class="icon-btn xs" data-del="${i}" aria-label="Regel entfernen">${icon('x', 14)}</button></li>`).join('')
          : '<li class="muted small-text">Noch keine Regeln.</li>';
        list.querySelectorAll('[data-del]').forEach(btn => btn.onclick = () => { onDelete(Number(btn.dataset.del)); showError(''); draw(); });
      };
      el.querySelector('[data-add]').onclick = () => {
        const a = el.querySelector('[data-a]').value, b = el.querySelector('[data-b]').value;
        if (a === b) return showError('Bitte zwei verschiedene Personen wählen.');
        if (getRules().some(r => r.includes(a) && r.includes(b))) return showError('Diese Regel gibt es schon.');
        onAdd([a, b]); showError(''); draw();
      };
      draw();
    } });
}

export function confirmDialog(title, text, submit = 'Löschen') {
  return new Promise(resolve => {
    let done = false;
    const dlg = dialog({ title, body: `<p>${esc(text)}</p>`, submit, danger: true, onSubmit: () => { done = true; resolve(true); } });
    dlg.el.addEventListener('close', () => { if (!done) resolve(false); });
  });
}

export function namesFromText(text) {
  // gleiche Vornamen sind erlaubt (verschiedene Personen)
  return text.split(/[\n,;]+/).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean).map(s => s.slice(0, 40));
}

export function downloadFile(name, text, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function initials(name) { return (name || '?').trim().charAt(0).toLocaleUpperCase('de'); }

export const PALETTE = [
  { bg: '#eee7fa', border: '#c9b3eb', ink: '#5e428c', dot: '#9a78c8' },
  { bg: '#e3efe6', border: '#a8cbb1', ink: '#3e6748', dot: '#78a584' },
  { bg: '#faebdd', border: '#e3bea0', ink: '#85512d', dot: '#d2a078' },
  { bg: '#e3edf7', border: '#a7c4de', ink: '#3b607e', dot: '#7fa8cb' },
  { bg: '#f5e4e9', border: '#ddaab9', ink: '#854656', dot: '#c68499' },
  { bg: '#f3efd6', border: '#d8cd8b', ink: '#766524', dot: '#bdaf63' },
  { bg: '#dff1f0', border: '#9fd0cc', ink: '#2f6a66', dot: '#5fb0aa' },
  { bg: '#f8e1df', border: '#e4a9a3', ink: '#8f3a32', dot: '#d4746b' },
  { bg: '#e5e6f8', border: '#b0b4e6', ink: '#3f4590', dot: '#7d84d0' },
  { bg: '#ebf3d9', border: '#c2d896', ink: '#55692a', dot: '#98b75a' },
  { bg: '#efe6dc', border: '#cdb8a0', ink: '#6b5038', dot: '#a88a6a' },
  { bg: '#e8eaed', border: '#bcc2ca', ink: '#444c57', dot: '#8a939f' },
];
export const pal = i => PALETTE[i % PALETTE.length];
export const palStyle = i => { const p = pal(i); return `--g-bg:${p.bg};--g-border:${p.border};--g-ink:${p.ink};--g-dot:${p.dot}`; };

export function todayISO() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  return ['year', 'month', 'day'].map(t => parts.find(p => p.type === t).value).join('-');
}
export function displayDate(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v || '')) return v || '';
  return new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(v + 'T12:00:00Z'));
}

// Große Ansicht und echter Vollbildmodus (seit 2.47.1) – z. B. bei „Stunde starten“ oder einem Quiz aus der Stunde.
// Der Browser erlaubt Vollbild nur kurz nach einem Klick oder Tastendruck; sonst bleibt es bei der großen Ansicht im Fenster.
export function enterPresenting() {
  document.body.classList.add('presenting');
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
}
export function toggleFullscreen(el, cls = 'presenting') {
  const on = !document.body.classList.contains(cls);
  document.body.classList.toggle(cls, on);
  if (on) document.documentElement.requestFullscreen?.().catch(() => {});
  else if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  return on;
}
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) document.body.classList.remove('presenting');
  window.dispatchEvent(new Event('resize'));
});

// Bildschirmgröße beobachten (seit 2.18.0): Fenstergröße, Drehen des Geräts, ein- und ausfahrende Browserleiste
// (visualViewport) und Vollbild. Handys melden die neue Größe nach dem Drehen oft erst verzögert – deshalb wird
// sofort, im nächsten Bild und noch zweimal kurz danach neu eingepasst. Rückgabe: Funktion zum Abmelden.
export function onViewportChange(fn) {
  let raf = 0; const timers = [];
  const run = () => {
    cancelAnimationFrame(raf); timers.splice(0).forEach(clearTimeout);
    fn(); raf = requestAnimationFrame(() => fn());
    timers.push(setTimeout(fn, 200), setTimeout(fn, 600));
  };
  const vv = window.visualViewport, so = screen.orientation;
  addEventListener('resize', run); addEventListener('orientationchange', run);
  vv?.addEventListener('resize', run); so?.addEventListener?.('change', run);
  return () => {
    cancelAnimationFrame(raf); timers.splice(0).forEach(clearTimeout);
    removeEventListener('resize', run); removeEventListener('orientationchange', run);
    vv?.removeEventListener('resize', run); so?.removeEventListener?.('change', run);
  };
}

// In der großen Ansicht einpassen (seit 2.18.0): größter Zoom, bei dem el ohne Scrollen ins Fenster passt –
// vergrößert also auch, wenn Platz frei ist (vorher wurde nur verkleinert). Weil sich Raster bei anderem Zoom neu
// umbrechen (z. B. weniger Team-Spalten, dafür größer), wird schrittweise gesucht. box: Element, das nicht seitlich
// scrollen darf (z. B. der Raumrahmen); ok: zusätzliche Bedingung (z. B. Namen nicht abgeschnitten); own: nur el selbst
// muss auf den Bildschirm passen (darunter darf die Seite weitergehen, z. B. die Kinderliste im Quiz). Rückgabe: Zoom.
export function fitZoom(el, { min = 0.25, max = 3, box = null, ok = null, own = false } = {}) {
  const doc = document.documentElement, vh = () => window.visualViewport?.height || innerHeight;
  const fits = () => (own ? el.getBoundingClientRect().bottom <= vh() + 1 : doc.scrollHeight <= Math.ceil(vh()) + 1) && doc.scrollWidth <= innerWidth + 1
    && (!box || box.scrollWidth <= box.clientWidth + 1) && (!ok || ok());
  const at = z => { el.style.zoom = String(z); return fits(); };
  let lo, hi;
  if (at(1)) { lo = 1; hi = max; if (at(hi)) return hi; } else { lo = min; hi = 1; if (!at(lo)) return 0; }
  for (let i = 0; i < 10 && hi - lo > 0.005; i++) { const m = (lo + hi) / 2; if (at(m)) lo = m; else hi = m; }
  at(lo);
  return lo;
}
// Zeilen, auf die sich der Text eines Elements verteilt (für „Überschrift bleibt einzeilig“)
export function textLines(el) {
  const r = document.createRange(); r.selectNodeContents(el);
  const tops = [...r.getClientRects()].filter(x => x.width > 1 && x.height > 1).map(x => x.top + x.height / 2).sort((a, b) => a - b);
  const gap = parseFloat(getComputedStyle(el).fontSize) * 0.8 * (parseFloat(el.style.zoom || getComputedStyle(el).zoom) || 1);
  return tops.reduce((n, t, i) => n + (i && t - tops[i - 1] > gap ? 1 : 0), tops.length ? 1 : 0);
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && document.body.classList.contains('presenting') && !document.querySelector('dialog[open]')) {
    document.body.classList.remove('presenting');
    window.dispatchEvent(new Event('resize'));
  }
});

// Zuklappbare Erklärkarte (seit 2.17.0): offen, bis sie einmal zugeklappt wird; der Zustand gilt je Gerät
const HELP_KEY = 'klassenkompass.helpClosed';
const helpClosed = () => { try { return new Set(JSON.parse(localStorage.getItem(HELP_KEY) || '[]')); } catch { return new Set(); } };
export function helpCard(id, title, body, cls = '') {
  return `<details class="card help-card ${cls}" data-help="${esc(id)}" ${helpClosed().has(id) ? '' : 'open'}><summary><h3>${title}</h3><span class="help-toggle muted small-text" aria-hidden="true"></span></summary><div class="help-body">${body}</div></details>`;
}
document.addEventListener('toggle', e => {
  const d = e.target; if (!d?.dataset?.help) return;
  const s = helpClosed(); d.open ? s.delete(d.dataset.help) : s.add(d.dataset.help);
  try { localStorage.setItem(HELP_KEY, JSON.stringify([...s])); } catch { /* privater Modus: Zustand gilt nur bis zum Neuladen */ }
}, true);
