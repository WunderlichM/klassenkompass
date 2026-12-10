// Offline bereit? (seit 2.41.0) – damit der Unterricht auch ohne Internet läuft:
// – App-Dateien: der Service Worker (sw.js) speichert alle Dateien der App beim Installieren bzw. Aktualisieren.
// – Daten: liegen ohnehin auf dem Gerät (localStorage); mit Konto werden Änderungen nachgereicht, sobald wieder Netz da ist.
// – Bilder (Quiz, Hallenpläne): liegen in IndexedDB; mit Konto holt cloudimages.js alle verwendeten Bilder vorab aufs Gerät.
// Hier wird nur geprüft und angezeigt (Leiste „Jetzt“ und Datenmenü).
import * as store from './store.js';
import * as images from './images.js';

let last = null, checking = false;
export const info = () => last;
export async function check() {
  if (checking) return last; checking = true;
  try {
    let app = false;
    try {
      const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
      const keys = 'caches' in self ? await caches.keys() : [];
      app = !!(reg?.active && keys.some(k => k.startsWith('kk-')));
    } catch {}
    const used = images.usedIds(store.get());
    let have = 0;
    for (const id of used) if (await images.getRecord(id).catch(() => null)) have++;
    const ok = app && have === used.length;
    const parts = [app ? 'App-Dateien gespeichert' : 'App-Dateien noch nicht gespeichert (einmal mit Internet öffnen)', used.length ? `Bilder ${have} von ${used.length} auf dem Gerät` : 'keine Bilder nötig', 'Daten liegen auf dem Gerät'];
    last = { ok, app, have, total: used.length, text: (ok ? 'Offline bereit: ' : 'Noch nicht ganz offline bereit: ') + parts.join(' · '), short: !app ? 'App lädt …' : `Bilder ${have}/${used.length}` };
  } finally { checking = false; }
  return last;
}
