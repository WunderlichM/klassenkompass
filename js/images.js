// Bilder für das Kartenquiz: liegen auf jedem Gerät in IndexedDB. Mit Konto werden sie zusätzlich verschlüsselt
// im Supabase-Dateispeicher abgelegt und fehlende Bilder von dort geholt (siehe cloudimages.js).
// Fragen speichern nur die Bildkennung („img_…“). Gleiche Bilder bekommen dieselbe Kennung (Inhalts-Prüfsumme),
// deshalb lassen sie sich über Export/Import gefahrlos zusammenführen.
const DB = 'klassenkompass.images', STORE = 'img';
const MAX_SIDE = 1280, QUALITY = 0.82;
export const ID_RE = /^img_[0-9a-f]{20}$/;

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

const urls = new Map();     // id → Objekt-URL (für <img>)
const missing = new Set();  // auf diesem Gerät nicht vorhanden
let remote = null;          // async id → Blob | null (Bild aus dem Konto holen)
const pending = new Map(), triedAt = new Map();
export function setRemote(fn) { remote = fn; }
export const missingIds = () => [...missing];
export function retry(ids) { ids.forEach(id => triedAt.delete(id)); }
// Aus dem Konto holen und auf diesem Gerät ablegen; je Bild höchstens ein Versuch pro Minute
async function fromRemote(id) {
  if (!remote) return null;
  if (pending.has(id)) return pending.get(id);
  if (Date.now() - (triedAt.get(id) || 0) < 60000) return null;
  triedAt.set(id, Date.now());
  const p = (async () => {
    const blob = await remote(id).catch(() => null);
    if (!blob) return null;
    const rec = { id, blob, w: 0, h: 0, at: Date.now() };
    await tx('readwrite', s => s.put(rec)).catch(() => {});
    triedAt.delete(id);
    return rec;
  })();
  pending.set(id, p);
  try { return await p; } finally { pending.delete(id); }
}

// Vorab aufs Gerät holen (seit 2.41.0, für den Offline-Betrieb): true, wenn das Bild danach auf dem Gerät liegt
export async function ensureLocal(id) {
  if (!ID_RE.test(id)) return false;
  if (await getRecord(id).catch(() => null)) return true;
  triedAt.delete(id);
  return !!(await fromRemote(id));
}
export async function getRecord(id) { return ID_RE.test(id) ? tx('readonly', s => s.get(id)) : undefined; }
export async function url(id) {
  if (urls.has(id)) return urls.get(id);
  const rec = (await getRecord(id).catch(() => null)) || (ID_RE.test(id) ? await fromRemote(id) : null);
  if (!rec) { missing.add(id); return null; }
  missing.delete(id);
  const u = URL.createObjectURL(rec.blob); urls.set(id, u); return u;
}

// Bild aus Datei, Kamera oder Zwischenablage verkleinern und speichern → Kennung
export async function add(file) {
  if (!file || !/^image\//.test(file.type)) throw new Error('Das ist keine Bilddatei.');
  if (file.size > 40 * 1024 * 1024) throw new Error('Das Bild ist zu groß (über 40 MB).');
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { throw new Error('Das Bild lässt sich nicht öffnen (Format nicht unterstützt?).'); }
  const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.drawImage(bmp, 0, 0, w, h); bmp.close?.();
  let blob = await new Promise(r => cv.toBlob(r, 'image/webp', QUALITY));
  if (!blob || blob.type !== 'image/webp') blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', QUALITY));
  return put(blob, w, h);
}
// Hallenplan-Bilder (freigestellte Grafiken): Transparenz erhalten. Kleine PNG/WebP bleiben unverändert,
// größere werden verkleinert (WebP mit Transparenz, sonst PNG).
export async function addKeep(file, maxSide = 1000) {
  if (!file || !/^image\//.test(file.type)) throw new Error('Das ist keine Bilddatei.');
  if (file.size > 40 * 1024 * 1024) throw new Error('Das Bild ist zu groß (über 40 MB).');
  let bmp;
  try { bmp = await createImageBitmap(file); } catch { throw new Error('Das Bild lässt sich nicht öffnen (Format nicht unterstützt?).'); }
  const W0 = bmp.width, H0 = bmp.height;
  if (/^image\/(png|webp)$/.test(file.type) && file.size <= 600 * 1024 && Math.max(W0, H0) <= 2000) { bmp.close?.(); return { id: await put(file, W0, H0), w: W0, h: H0 }; }
  const k = Math.min(1, maxSide / Math.max(W0, H0)), w = Math.max(1, Math.round(W0 * k)), h = Math.max(1, Math.round(H0 * k));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  cv.getContext('2d').drawImage(bmp, 0, 0, w, h); bmp.close?.();
  let blob = await new Promise(r => cv.toBlob(r, 'image/webp', 0.9));
  if (!blob || blob.type !== 'image/webp') blob = await new Promise(r => cv.toBlob(r, 'image/png'));
  return { id: await put(blob, w, h), w, h };
}
async function put(blob, w, h) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()));
  const id = 'img_' + [...hash.slice(0, 10)].map(b => b.toString(16).padStart(2, '0')).join('');
  await tx('readwrite', s => s.put({ id, blob, w, h, at: Date.now() }));
  missing.delete(id);
  return id;
}

// Alle Bildkennungen, die der Quiz-Bereich verwendet
export function idsIn(quiz) {
  const ids = new Set(), take = q => { if (q?.img) ids.add(q.img); (q?.optImgs || []).forEach(x => x && ids.add(x)); };
  (quiz?.sets || []).forEach(t => t.questions.forEach(take));
  (quiz?.sessions || []).forEach(s => s.questions.forEach(take));
  (quiz?.boards || []).forEach(b => b.categories.forEach(c => c.questions.forEach(take)));   // Jeopardy (seit 2.21.0)
  return [...ids].filter(x => ID_RE.test(x));
}

// Alle Bildkennungen der Hallenpläne (Bildbibliothek und verwendete Bilder)
export function hallIdsIn(sport) {
  const ids = new Set((sport?.hallLib || []).map(e => e.id));
  (sport?.halls || []).forEach(p => p.items.forEach(i => { if (i.img) ids.add(i.img); }));
  (sport?.gyms || []).forEach(g => g.items.forEach(i => { if (i.img) ids.add(i.img); }));   // feste Geräte eigener Hallen (seit 2.10.0)
  return [...ids].filter(x => ID_RE.test(x));
}
// Bilder der Stunden (seit 2.43.0): Bildphasen und Folien auf dem Bildschirm bzw. in Bildschirm-Vorlagen
export function lessonIdsIn(state) {
  const ids = new Set(), take = v => (Array.isArray(v) ? v : []).forEach(x => x && ids.add(x));
  (state?.lessons?.list || []).forEach(l => (l.phases || []).forEach(p => take(p.imgs)));
  (state?.lessons?.patterns || []).forEach(x => take(x.phase?.imgs));   // Phasen-Vorlagen (seit 2.45.0)
  const ws = [...(state?.screen?.widgets || []), ...(state?.screen?.layouts || []).flatMap(l => l.widgets || [])];
  ws.forEach(w => { if (w?.type === 'slide') (w.items || []).forEach(i => i?.img && ids.add(i.img)); });
  return [...ids].filter(x => ID_RE.test(x));
}
// Alles, was die App an Bildern braucht (Quiz, Hallenpläne, Stunden) – für Sicherung, Konto-Abgleich und Aufräumen
export const usedIds = state => [...new Set([...idsIn(state?.quiz), ...hallIdsIn(state?.sport), ...lessonIdsIn(state), ...(state?.ci9 || []).map(x => x.img).filter(x => ID_RE.test(x))])];   // ci9 seit 2.59.0

// Import/Export mit Bildern (seit 2.21.0): Bild als data:-URL in der Datei ↔ Kennung auf dem Gerät.
// Beim Import wird wie beim Hochladen verkleinert (längste Seite 1280 px); gleiche Bilder ergeben dieselbe Kennung.
export const DATA_RE = /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=\s]+$/;
export async function fromDataUrl(data) {
  if (typeof data !== 'string' || !DATA_RE.test(data)) throw new Error('Das Bild in der Datei ist keine gültige data:-URL.');
  const blob = await (await fetch(data.replace(/\s+/g, ''))).blob();
  // seit 2.51.0 bleiben PNG und WebP beim Import transparent (Ebenen für den stillen Impuls, freigestellte Zeichnungen)
  if (/^image\/(png|webp)$/.test(blob.type)) return (await addKeep(blob, 1280)).id;
  return add(blob);
}
export async function toDataUrl(id) {
  const rec = await getRecord(id).catch(() => null) || (ID_RE.test(id) ? await fromRemote(id) : null);
  if (!rec) return '';
  return new Promise(res => { const fr = new FileReader(); fr.onload = () => res(String(fr.result || '')); fr.onerror = () => res(''); fr.readAsDataURL(rec.blob); });
}

// Für die Sicherung: { id: dataURL }
export async function pack(ids) {
  const out = {};
  for (const id of ids) {
    const rec = await getRecord(id).catch(() => null); if (!rec) continue;
    out[id] = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => res(null); fr.readAsDataURL(rec.blob); });
    if (!out[id]) delete out[id];
  }
  return out;
}
// Fehlende Bilder aus einer Sicherung übernehmen; vorhandene bleiben unverändert
export async function unpack(map) {
  let n = 0;
  if (!map || typeof map !== 'object') return n;
  for (const [id, data] of Object.entries(map)) {
    if (!ID_RE.test(id) || typeof data !== 'string' || !data.startsWith('data:image/')) continue;
    if (await getRecord(id).catch(() => null)) continue;
    try { const blob = await (await fetch(data)).blob(); await tx('readwrite', s => s.put({ id, blob, w: 0, h: 0, at: Date.now() })); missing.delete(id); urls.delete(id); n++; } catch {}
  }
  return n;
}

// Weitere Schritte nach dem Füllen (seit 2.80.0): z. B. Hilfeheft-Seiten auf Folien (Drive-Bilder, Schriftgröße)
const after = [];
export const onHydrate = fn => { after.push(fn); };
// Nach dem Zeichnen: alle <img data-img="…"> im Bereich mit dem gespeicherten Bild füllen
export function hydrate(root) {
  if (root) after.forEach(fn => { try { fn(root); } catch {} });
  root?.querySelectorAll('img[data-img]:not([src])').forEach(async el => {
    const id = el.dataset.img;
    if (POTM_RE.test(id)) { el.src = potmSrc(id); return; }
    if (urls.has(id)) { el.src = urls.get(id); return; }
    const u = await url(id);
    if (u) el.src = u;
    else { el.classList.add('img-missing'); el.alt = 'Bild fehlt auf diesem Gerät'; el.replaceWith(Object.assign(document.createElement('span'), { className: el.className + ' img-missing', textContent: 'Bild fehlt auf diesem Gerät' })); }
  });
}
// Bilder aus der PowerPoint-Vorlage (seit 2.49.0): „potm:name“ – feste Dateien der App (img/potm/name.webp), nicht auf
// dem Gerät und nicht im Konto gespeichert, offline mit der App da
export const POTM_RE = /^potm:[a-z0-9_]{1,40}$/;
export const potmSrc = id => `./img/potm/${id.slice(5)}.webp`;
// Alle Bilder in img/potm (bei neuen Dateien hier ergänzen) – ein unbekannter Name zeigt sonst einen leeren Platz (seit 2.51.0)
export const POTM_NAMES = new Set('abschluss_halbkreis arbeitsuebersicht roboter bohren daumen finger agenda_abschluss agenda_arbeitsphasewerkstatt agenda_aufraeumen agenda_einstieg agenda_fragen agenda_vortrag agenda_wiederholung akku akku_gesicht anschlagwinkel_holz anschlagwinkel_metall box bug_feilen_zeichnung checkin_ballon checkin_eis checkin_lampe checkin_pizza checkin_rakete checkin_segelboot duebel_offen_verdeckt feinsaege fragen_berge fragen_erfinden fragen_meer fragen_strand fragen_superkraft fragen_weltall gesicht_werkzeug hand katamaran katamaran_zeichnung laubsaege_1 laubsaege_2 laubsaege_3 laubsaege_4 lineal maeppchen monster namensschild ordner pause quizkarte rundstaebe_katamaran schleifen_foto schleifen_maserung schleifklotz schleifpapier_foto schraubendreher scratch_fehlerdetektiv smiley tiere tuer werk_flaschenoeffner werk_katamaran werk_namensschild werk_padel werk_spardose wetter windeisen ziel_berg'.split(' '));
export const knownImg = id => !!id && (!POTM_RE.test(id) || POTM_NAMES.has(id.slice(5)));
export const imgTag = (id, cls = '') => id && POTM_RE.test(id) ? `<img src="${potmSrc(id)}" data-img="${id}" class="${cls}" alt="">` : id && ID_RE.test(id) ? `<img data-img="${id}" class="${cls}" alt="">` : '';
