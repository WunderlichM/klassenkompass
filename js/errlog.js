// Fehlerprotokoll (seit 2.64.0): Fehler der App (z. B. im Unterricht) gehen mit Version, Bereich und Gerätart an das
// Konto (public.error_log), damit sie sich ohne Beschreibung nachvollziehen lassen. Keine Inhalte: Text in
// Anführungszeichen wird ersetzt, Zahlenfolgen gekürzt, höchstens 300 Zeichen. Nur angemeldet, nicht im Probelauf,
// höchstens 20 Meldungen je Sitzung; ohne Netz warten bis zu 30 Meldungen auf dem Gerät.
import * as account from './account.js';
import { PROBE } from './probe.js';

const KEY = 'klassenkompass.errlog', MAX = 20;
let sent = 0, version = '';
const seen = new Set();
export function clean(s) {
  return String(s || '').replace(/[„“"«»‚‘'`][^„“"«»‚‘'`]{0,200}[„“"«»‚‘'`]/g, '…').replace(/\b[0-9a-f-]{16,}\b/gi, '#').replace(/\s+/g, ' ').trim().slice(0, 300);
}
const area = () => (location.hash.replace(/^#\/?/, '').split('?')[0] || 'heute').slice(0, 30) + (document.body.classList.contains('presenting') ? ' (Folie)' : '');
const device = () => `${matchMedia('(pointer: coarse)').matches ? 'Handy/Tablet' : 'PC'} ${innerWidth}×${innerHeight}`.slice(0, 40);
const queue = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const keep = q => { try { localStorage.setItem(KEY, JSON.stringify(q.slice(-30))); } catch {} };
async function flush() {
  if (!account.loggedIn() || !navigator.onLine) return;
  const q = queue(); if (!q.length) return;
  try { await account.rest('/rest/v1/error_log', { method: 'POST', body: q, prefer: 'return=minimal' }); keep([]); } catch { /* später erneut */ }
}
function report(msg, src = '') {
  if (PROBE || !account.enabled || sent >= MAX) return;
  const m = clean(msg); if (!m || /ResizeObserver loop|Script error\.?$/i.test(m)) return;
  const k = m + '|' + src; if (seen.has(k)) return; seen.add(k); sent++;
  keep([...queue(), { version, area: area(), device: device(), msg: m, src: clean(src).slice(0, 200), at: new Date().toISOString() }]);
  setTimeout(flush, 2000);
}
export function start(v) {
  version = String(v || '').slice(0, 20);
  addEventListener('error', e => report(e.message || e.error?.message, e.filename ? `${e.filename.split('/').pop()}:${e.lineno}` : ''));
  addEventListener('unhandledrejection', e => { const r = e.reason; if (r?.status || /Failed to fetch|NetworkError|Load failed|AbortError/i.test(r?.message || r)) return; report(r?.message || r, (r?.stack || '').split('\n')[1]?.match(/([\w-]+\.js):(\d+)/)?.slice(1).join(':') || ''); });
  addEventListener('kk-warn', e => report('Hinweis: ' + e.detail, 'toast'));   // gelbe Hinweise der App (z. B. „lässt sich nicht starten“)
  addEventListener('online', flush);
  setTimeout(flush, 10000);
}
