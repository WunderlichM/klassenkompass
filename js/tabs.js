// Nur ein Tab steuert (seit 2.61.0). Anlass (Lehrkraft 11.12.2026): Zwei Tabs derselben App im selben Browser haben
// sich gegenseitig Stände zugeschickt – die Folie sprang vor und wieder zurück. Jetzt gilt: Der zuletzt geöffnete Tab
// (oder das zuletzt geöffnete App-Fenster) steuert. Alle anderen zeigen „In einem anderen Tab aktiv“, speichern nichts,
// gleichen nichts mit dem Konto ab und übernehmen nur still den Stand des steuernden Tabs. „Hier weiterarbeiten“
// holt die Steuerung in diesen Tab zurück. Andere Geräte (Handy als Fernbedienung) sind davon nicht betroffen.
// Technik: Web Locks (navigator.locks) – fehlen sie (sehr alte Browser), steuert einfach jeder Tab wie bisher.
import * as store from './store.js';
import { PROBE } from './probe.js';

const NAME = 'klassenkompass-steuerung';
let leader = true, onChange = () => {};
export const isLeader = () => leader;

function set(on) {
  if (leader === on) return;
  if (!on) store.saveNow();   // letzte Änderung dieses Tabs noch schreiben, damit der neue Tab sie bekommt
  leader = on; store.setFollower(!on);
  try { onChange(on); } catch {}
}
let wait = null;   // angestellte Anfrage (als Zuschauer), wird bei „Hier weiterarbeiten“ zurückgezogen
function take(steal) {
  wait?.abort(); wait = null;
  const ctl = steal ? null : (wait = new AbortController());
  // Der Rückgabewert der Funktion hält die Sperre, bis der Tab geschlossen wird oder ein anderer sie übernimmt (steal)
  navigator.locks.request(NAME, steal ? { steal: true } : { signal: ctl.signal }, () => { if (wait === ctl) wait = null; set(true); return new Promise(() => {}); })
    .catch(() => {
      if (ctl?.signal.aborted) return;          // selbst zurückgezogen
      set(false); take(false);                  // übernommen: als Zuschauer anstellen – wird der andere Tab geschlossen, steuert dieser wieder
    });
}
export function start(changed) {
  onChange = changed || onChange;
  if (PROBE || !navigator.locks?.request) return;   // Probelauf: eigener Speicher, stört keinen anderen Tab
  take(true);
}
// „Hier weiterarbeiten“
export function takeOver() { if (navigator.locks?.request && !PROBE) take(true); }
