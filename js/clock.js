// Gemeinsame Uhr (seit 2.30.1): Timer, Stundenablauf, Stationen, Glücksrad und Zufallsauswahl speichern feste Zeitpunkte
// (z. B. „endet um 10:42:13“). Jedes Gerät rechnet sie mit seiner eigenen Uhr um – geht ein PC 5 s vor, zeigt er 5 s
// weniger an als das Handy. Darum misst jedes Gerät beim Start die Abweichung seiner Uhr zur Uhr des Webservers (Kopfzeile
// „Date“ der Antwort; dieselbe Herkunft wie die App, also lesbar) und rechnet ab dann mit der korrigierten Zeit.
// Die „Date“-Angabe ist sekundengenau; mehrere Messungen engen die Abweichung auf etwa die Dauer einer Anfrage ein
// (je Messung: Serverzeit liegt zwischen Date und Date + 1 s, gemessen zwischen Absenden und Antwort).
// Ohne Netz bleibt die zuletzt gemessene Abweichung (höchstens 12 Stunden alt) bzw. 0.
const KEY = 'klassenkompass.clock';
let offset = 0, lo = -Infinity, hi = Infinity;
try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && Date.now() - v.at < 12 * 3600e3 && Math.abs(v.off) < 3600e3) offset = v.off; } catch {}

export const clockNow = () => Date.now() + offset;
export const clockOffset = () => offset;

async function sample() {
  const t0 = Date.now();
  // nur die Kopfzeilen einer vorhandenen Datei (HEAD läuft am Service Worker vorbei direkt zum Webserver)
  const res = await fetch(`./manifest.webmanifest?zeit=${Math.random().toString(36).slice(2)}`, { method: 'HEAD', cache: 'no-store' });
  const t1 = Date.now(), d = Date.parse(res.headers.get('date') || '');
  if (!Number.isFinite(d) || t1 - t0 > 3000) return;
  const a = d - t1, b = d + 1000 - t0;
  if (a > hi || b < lo) { lo = a; hi = b; } else { lo = Math.max(lo, a); hi = Math.min(hi, b); }   // Uhr verstellt: neu beginnen
  offset = Math.round((lo + hi) / 2);
  try { localStorage.setItem(KEY, JSON.stringify({ off: offset, at: Date.now() })); } catch {}
}
async function burst(n) {
  for (let i = 0; i < n; i++) {
    try { await sample(); } catch { return; }
    await new Promise(r => setTimeout(r, 350 + Math.random() * 450));
  }
}
let started = false;
export function startClock() {
  if (started || location.protocol === 'file:') return; started = true;
  burst(6);
  // alle 30 Minuten nachmessen (Uhren driften; Laptop aus dem Ruhezustand)
  setInterval(() => { lo = -Infinity; hi = Infinity; burst(4); }, 30 * 60e3);
}
