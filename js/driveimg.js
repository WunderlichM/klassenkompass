// Bilder aus Google Drive (seit 2.80.0, für die Hilfehefte): Verweis „drive:<Datei-ID>“, der Ordner ist per Link freigegeben.
// Die App holt jedes Bild einmal je Gerät über lh3.googleusercontent.com (erlaubt Abruf aus der App), verkleinert es
// (WebP, längste Seite 1600 px) und legt es in IndexedDB ab – danach offline und ohne erneuten Download. Nichts davon geht
// über Supabase (Lehrkraft 16.12.2026: Egress fast voll). „potm:name“ zeigt die Bilder der App (img/potm).
import { POTM_RE, potmSrc } from './images.js';

const DB = 'klassenkompass.drive', STORE = 'img', MAX_SIDE = 1600, QUALITY = 0.85;
export const DRIVE_RE = /^drive:[A-Za-z0-9_-]{10,100}$/;
export const driveUrl = (ref, w = MAX_SIDE) => `https://lh3.googleusercontent.com/d/${ref.slice(6)}=w${w}`;
export const driveLink = ref => `https://drive.google.com/file/d/${ref.slice(6)}/view`;

let dbp = null;
function db() {
  dbp ||= new Promise((res, rej) => {
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE, { keyPath: 'id' });
    open.onsuccess = () => res(open.result);
    open.onerror = () => rej(open.error);
  });
  return dbp;
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(STORE, mode), r = fn(t.objectStore(STORE));
    t.oncomplete = () => res(r?.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  });
}

const urls = new Map(), pending = new Map(), failedAt = new Map();
// Bilder, die in Drive nachträglich geändert wurden (gleiche Datei-ID): Geräte, die sie vorher geladen haben, holen sie einmal
// neu (seit 2.81.3). Wert = Zeitpunkt der Änderung. Passbildhalter-Fotos am 17.12.2026 richtig herum gedreht.
const CHANGED = {
  'drive:11i4kOHXA4TmBtI9vDH75UT7wUGI0xS3W': Date.UTC(2026, 11, 17, 13, 45),   // pb_foto_biegen_tisch.jpg
  'drive:1MSo4gKSNBea_rAkRqHTF35s5zzqada4f': Date.UTC(2026, 11, 17, 13, 45),   // pb_foto_feilen.jpg
  'drive:1vkd-jZi_QxjaK8DsPBX_XrXWaLuzLGbd': Date.UTC(2026, 11, 17, 13, 45),   // pb_foto_saegen.jpg
  'drive:1ai76IOyMDu0oq_xD_xgY409y3QbyI_nL': Date.UTC(2026, 11, 17, 13, 45),   // pb_foto_ziehklinge.jpg
};
const stale = (ref, rec) => !!rec && (rec.at || 0) < (CHANGED[ref] || 0);
// Aus Drive holen und verkleinern; je Bild höchstens ein Versuch pro Minute
// fresh: andere Breite anfragen, damit kein alter Stand aus einem Zwischenspeicher von Google kommt
async function fetchDrive(ref, fresh = false) {
  if (Date.now() - (failedAt.get(ref) || 0) < 60000) return null;
  try {
    const res = await fetch(driveUrl(ref, fresh ? MAX_SIDE - 1 - Math.floor(Math.random() * 40) : MAX_SIDE), { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!res.ok || !/^image\//.test(res.headers.get('content-type') || '')) throw new Error('kein Bild');
    let blob = await res.blob();
    try {
      const bmp = await createImageBitmap(blob), k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
      const w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      cv.getContext('2d').drawImage(bmp, 0, 0, w, h); bmp.close?.();
      const small = await new Promise(r => cv.toBlob(r, 'image/webp', QUALITY));
      if (small && small.type === 'image/webp' && small.size < blob.size) blob = small;
    } catch {}
    await tx('readwrite', s => s.put({ id: ref, blob, at: Date.now() })).catch(() => {});
    failedAt.delete(ref);
    return blob;
  } catch { failedAt.set(ref, Date.now()); return null; }
}
export const has = async ref => !!(await tx('readonly', s => s.get(ref)).catch(() => null));
// Objekt-URL für ein Bild (vom Gerät, sonst aus Drive); null, wenn es nicht erreichbar ist
export async function url(ref) {
  if (POTM_RE.test(ref)) return potmSrc(ref);
  if (!DRIVE_RE.test(ref)) return null;
  if (urls.has(ref)) return urls.get(ref);
  if (pending.has(ref)) return pending.get(ref);
  const p = (async () => {
    const rec = await tx('readonly', s => s.get(ref)).catch(() => null);
    const blob = stale(ref, rec) ? (await fetchDrive(ref, true) || rec.blob) : rec?.blob || await fetchDrive(ref);
    if (!blob) return null;
    const u = URL.createObjectURL(blob); urls.set(ref, u); return u;
  })();
  pending.set(ref, p);
  try { return await p; } finally { pending.delete(ref); }
}
// Nach dem Zeichnen: alle <img data-ref="…"> füllen; nicht erreichbar → Hinweis statt Bild
export function hydrate(root) {
  root?.querySelectorAll('img[data-ref]:not([src])').forEach(async el => {
    const u = await url(el.dataset.ref);
    if (u) { el.src = u; return; }
    if (!el.isConnected) return;
    const span = Object.assign(document.createElement('span'), { className: el.className + ' hh-missing', textContent: navigator.onLine === false ? 'Bild noch nicht auf diesem Gerät (offline)' : 'Bild nicht erreichbar' });
    span.dataset.ref = el.dataset.ref; el.replaceWith(span);
  });
}
// Vorab aufs Gerät holen (z. B. vor dem Druck oder für offline): gibt zurück, wie viele fehlen
export async function prefetch(refs, onStep) {
  let bad = 0, n = 0;
  for (const ref of refs) { if (DRIVE_RE.test(ref) && !(await url(ref))) bad++; onStep?.(++n, refs.length); }
  return bad;
}
export async function missing(refs) { const out = []; for (const r of refs) if (DRIVE_RE.test(r) && !urls.has(r) && !(await has(r))) out.push(r); return out; }
// Bilder neu aus Drive holen (Mehr → „Bilder neu aus Drive laden“, z. B. nach dem Drehen oder Ersetzen in Drive);
// gibt zurück, wie viele nicht erreichbar waren – dann bleibt das bisherige Bild auf dem Gerät
export async function reload(refs, onStep) {
  let bad = 0, n = 0;
  for (const ref of refs) {
    if (DRIVE_RE.test(ref)) {
      failedAt.delete(ref);
      const blob = await fetchDrive(ref, true);
      if (blob) { const old = urls.get(ref); urls.set(ref, URL.createObjectURL(blob)); if (old) URL.revokeObjectURL(old); } else bad++;
    }
    onStep?.(++n, refs.length);
  }
  return bad;
}
export const retry = refs => refs.forEach(r => failedAt.delete(r));
