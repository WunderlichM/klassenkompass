// Konten mit Ende-zu-Ende-Verschlüsselung (Supabase als Speicher).
// Aus dem Passwort werden auf dem Gerät zwei Werte abgeleitet: ein Anmeldewert für Supabase
// und ein Schlüssel für die Verschlüsselung. Der Server sieht weder Passwort noch Klartext.
import * as store from './store.js';
import { merge3, keepCalm, DEVICE_PATHS } from './merge.js';
import { SUPABASE_URL, SUPABASE_KEY, ALLOWED_DOMAIN } from './config.js';
import { PROBE } from './probe.js';
export { ALLOWED_DOMAIN };
export const NOT_ALLOWED = 'E-Mail-Adresse nicht berechtigt.';
// Darf mit dieser Adresse ein neues Konto angelegt werden?
export const allowedEmail = email => !ALLOWED_DOMAIN || String(email).trim().toLowerCase().endsWith('@' + ALLOWED_DOMAIN.toLowerCase());

export const enabled = !!(SUPABASE_URL && SUPABASE_KEY) && !PROBE;   // Probelauf (2.61.0): ohne Konto
const SESSION_KEY = 'klassenkompass.account', DB = 'klassenkompass-account', OS = 'keys';
const ITER = 250000;

let session = null, encKey = null, state = 'off', lastError = '', dirty = false, applying = false, busy = false;
let timer = null, onConflict = null, onChange = () => {}, imgKey = null;
const syncedHooks = new Set();
let beforeDelete = null;
const meta = (() => { try { return JSON.parse(localStorage.getItem(SESSION_KEY)) || {}; } catch { return {}; } })();
const saveMeta = () => { try { localStorage.setItem(SESSION_KEY, JSON.stringify(meta)); } catch {} };
session = meta.session || null; dirty = !!meta.dirty;
// Fingerabdruck eines Stands (seit 2.30.0): Ein Konflikt entsteht nur noch, wenn sich der Inhalt wirklich unterscheidet.
// meta.base = Fingerabdruck des zuletzt abgeglichenen Stands. „Geändert“ heißt: Der jetzige Stand weicht davon ab –
// ein Speichern ohne inhaltliche Änderung (z. B. nur neu gezeichnet) zählt nicht mehr.
function fingerprint(data) {
  try {
    const n = store.normalize(structuredClone(data)); n.welcomed = true;
    const t = JSON.stringify(n); let h = 0x811c9dc5, k = 0x9e3779b9;
    for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); h = Math.imul(h ^ c, 0x01000193); k = Math.imul(k ^ c, 0x85ebca6b); }
    return (h >>> 0).toString(36) + (k >>> 0).toString(36) + ':' + t.length;
  } catch { return ''; }
}
const localPrint = () => fingerprint(store.get());

// ---------- Schlüssel im Gerät (nicht auslesbar) ----------
function idb(mode, fn) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(OS);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      let tx, req;
      try { tx = open.result.transaction(OS, mode); req = fn(tx.objectStore(OS)); } catch (e) { open.result.close(); return reject(e); }
      tx.oncomplete = () => { resolve(req?.result); open.result.close(); };
      tx.onerror = () => reject(tx.error);
    };
  });
}

// ---------- Kryptografie ----------
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const b64big = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };

async function deriveKeys(email, password) {
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('klassenkompass/v1/' + email.trim().toLowerCase()), iterations: ITER }, base, 512));
  const authPw = [...bits.slice(0, 32)].map(b => b.toString(16).padStart(2, '0')).join('');
  const key = await crypto.subtle.importKey('raw', bits.slice(32), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  return { authPw, key };
}
async function encrypt(obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, encKey, enc.encode(JSON.stringify(obj)));
  return { ciphertext: b64big(ct), iv: b64(iv) };
}
// ---------- Gepackter Stand im Konto (seit 2.79.0, weniger Datenverkehr) ----------
// Der Stand im Konto wird vor dem Verschlüsseln mit deflate-raw gepackt (etwa ein Fünftel der Größe). Klartext = Byte 0x01
// + gepackte Daten; ungepackt beginnt er mit „{“. Ältere Fassungen können den gepackten Stand nicht lesen und melden einen
// Entschlüsselungsfehler – sie ändern dann nichts (kein Überschreiben). Ohne CompressionStream wird ungepackt gespeichert.
const PACKED = 1;
const canPack = typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
async function encryptVault(obj) {
  if (!canPack) return encrypt(obj);
  const z = await pipe(enc.encode(JSON.stringify(obj)), new CompressionStream('deflate-raw'));
  const pt = new Uint8Array(z.length + 1); pt[0] = PACKED; pt.set(z, 1);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, encKey, pt);
  return { ciphertext: b64big(ct), iv: b64(iv) };
}
async function decryptVault(row) {
  let pt;
  try { pt = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(row.iv) }, encKey, unb64(row.ciphertext))); }
  catch { throw Object.assign(new Error('Die Daten im Konto lassen sich mit diesem Passwort nicht entschlüsseln.'), { decrypt: true }); }
  try { return JSON.parse(dec.decode(pt[0] === PACKED ? await pipe(pt.subarray(1), new DecompressionStream('deflate-raw')) : pt)); }
  catch { throw new Error('Der Stand im Konto lässt sich nicht lesen. Bitte die App neu laden („Neue Version“).'); }
}
async function decrypt(row) {
  try {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(row.iv) }, encKey, unb64(row.ciphertext));
    return JSON.parse(dec.decode(pt));
  } catch { throw Object.assign(new Error('Die Daten im Konto lassen sich mit diesem Passwort nicht entschlüsseln.'), { decrypt: true }); }
}

// ---------- Supabase-Aufrufe ----------
async function call(path, { method = 'GET', body, auth = true, retry = true, prefer = '' } = {}) {
  if (auth) await ensureFresh();
  const res = await fetch(SUPABASE_URL + path, { method, headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json',
    ...(auth && session ? { Authorization: 'Bearer ' + session.access_token } : {}), ...(prefer ? { Prefer: prefer } : {}) }, body: body ? JSON.stringify(body) : undefined });
  if (res.status === 401 && auth && retry) { await refresh(); return call(path, { method, body, auth, retry: false, prefer }); }
  const text = await res.text(), data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const msg = data?.msg || data?.message || data?.error_description || data?.error || res.statusText;
    const err = new Error(msg); err.status = res.status; err.code = data?.code || data?.error_code; throw err;
  }
  return data;
}
function setSession(s) {
  session = { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at || Math.floor(Date.now() / 1000) + (s.expires_in || 3600), user: { id: s.user.id, email: s.user.email } };
  meta.session = session; saveMeta();
}
async function refresh() {
  if (!session?.refresh_token) throw Object.assign(new Error('Bitte erneut anmelden.'), { status: 401 });
  const res = await fetch(SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: session.refresh_token }) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { if (res.status === 400 || res.status === 401) { set('login', 'Die Anmeldung ist abgelaufen. Bitte erneut anmelden.'); } throw Object.assign(new Error('Bitte erneut anmelden.'), { status: 401 }); }
  setSession(data);
}
async function ensureFresh() { if (session && session.expires_at - 60 < Date.now() / 1000) await refresh(); }

const friendly = e => {
  const m = String(e?.message || e);
  if (/Invalid login credentials/i.test(m)) return 'E-Mail oder Passwort stimmt nicht.';
  if (/Database error saving new user|nicht berechtigt|not allowed|signups not allowed/i.test(m)) return NOT_ALLOWED;
  if (/already registered|already been registered|User already/i.test(m)) return 'Für diese E-Mail gibt es schon ein Konto. Bitte anmelden.';
  if (/Email not confirmed/i.test(m)) return 'Die E-Mail-Adresse ist noch nicht bestätigt (Bestätigung ist in Supabase eingeschaltet).';
  if (/rate limit|too many/i.test(m)) return 'Zu viele Versuche. Bitte kurz warten.';
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Keine Verbindung zum Server. Bist du online?';
  if (/invalid.*email|email.*invalid|unable to validate email/i.test(m)) return 'Bitte eine gültige E-Mail-Adresse eingeben.';
  return m;
};

// ---------- Status ----------
export function status() { return { state, email: session?.user?.email || '', lastSync: meta.lastSyncAt || null, error: lastError, dirty }; }
function set(s, err = '') { state = s; lastError = err; onChange(status()); }
export const loggedIn = () => !!(session && encKey);
// seit 2.50.0: Die App läuft nur mit Konto. Ein Gerät mit gespeicherter Anmeldung startet auch offline.
export const hasSession = () => !!session;

export async function init({ conflict, changed }) {
  onConflict = conflict; onChange = changed || onChange;
  if (!enabled) return;
  store.subscribe(() => {
    if (applying || !loggedIn() || store.fromOtherTab() || store.isFollower()) return;   // seit 2.60.2: Stand aus einem anderen Tab nicht zurückschicken; seit 2.61.0 gleicht nur der steuernde Tab ab
    dirty = true; meta.dirty = true; saveMeta();
    if (watching) fastQueue();
    clearTimeout(timer); timer = setTimeout(syncNow, watching ? 80 : 1500);
    onChange(status());
  });
  addEventListener('focus', () => syncNow());
  addEventListener('online', () => syncNow());
  document.addEventListener('visibilitychange', () => syncNow());
  setInterval(() => { if (document.visibilityState === 'visible') syncNow(); }, 20000);
  if (!session) return;
  encKey = await idb('readonly', s => s.get('key')).catch(() => null);
  if (!encKey) { set('login', 'Bitte erneut anmelden.'); return; }
  await loadBase();
  set('ok'); syncNow();
}

// ---------- Erweiterungen (Quiz-Bilder im Konto, siehe cloudimages.js) ----------
export const userId = () => session?.user?.id || null;
// Weitere Tabellen des Kontos (seit 2.63.0, z. B. Eingang in js/inbox.js) – mit Anmeldung, wie alle Aufrufe hier
export const rest = (path, opts = {}) => call(path, opts);
export function onSynced(fn) { syncedHooks.add(fn); }
export function setBeforeDelete(fn) { beforeDelete = fn; }

// Supabase-Dateispeicher: Rohzugriff mit Anmeldung (Antwort wird nicht als JSON gelesen)
export async function storage(path, { method = 'GET', body, headers = {}, retry = true } = {}) {
  if (!loggedIn()) throw Object.assign(new Error('Nicht angemeldet.'), { status: 401 });
  await ensureFresh();
  const res = await fetch(SUPABASE_URL + '/storage/v1/' + path, { method, body, headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + session.access_token, ...headers } });
  if (res.status === 401 && retry) { await refresh(); return storage(path, { method, body, headers, retry: false }); }
  if (!res.ok) {
    const d = await res.json().catch(() => null);
    throw Object.assign(new Error(d?.message || d?.error || res.statusText || 'Speicherfehler'), { status: res.status, code: String(d?.statusCode || d?.error || '') });
  }
  return res;
}

// Schlüssel für die Quiz-Bilder: zufällig, einmal je Konto. Er liegt mit dem Passwort-Schlüssel verschlüsselt
// in der Tabelle image_keys. So müssen die Bilder beim Passwortwechsel nicht neu verschlüsselt werden.
const importImgKey = raw => crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, true, ['encrypt', 'decrypt']);
async function readImgKey() {
  const rows = await call(`/rest/v1/image_keys?select=ciphertext,iv&user_id=eq.${session.user.id}`);
  return rows?.[0] ? importImgKey(unb64((await decrypt(rows[0])).k)) : null;
}
async function wrappedImgKey(key) { return encrypt({ k: b64(await crypto.subtle.exportKey('raw', key)) }); }
export async function imageKey() {
  if (imgKey) return imgKey;
  if (!loggedIn()) throw Object.assign(new Error('Nicht angemeldet.'), { status: 401 });
  imgKey = await idb('readonly', s => s.get('imgkey')).catch(() => null);
  if (!imgKey) {
    let key = await readImgKey();
    if (!key) {
      key = await importImgKey(crypto.getRandomValues(new Uint8Array(32)));
      try { await call('/rest/v1/image_keys', { method: 'POST', body: { user_id: session.user.id, ...(await wrappedImgKey(key)) } }); }
      catch (e) { if (e.status === 409 || e.code === '23505') key = await readImgKey(); else throw e; } // anderes Gerät war schneller
    }
    imgKey = key;
    await idb('readwrite', s => s.put(key, 'imgkey')).catch(() => {});
  }
  return imgKey;
}
// Nach einem Passwortwechsel den Bilder-Schlüssel mit dem neuen Passwort-Schlüssel ablegen
async function rewrapImgKey() {
  if (!imgKey) return;
  await call(`/rest/v1/image_keys?user_id=eq.${session.user.id}`, { method: 'PATCH', body: { ...(await wrappedImgKey(imgKey)), updated_at: new Date().toISOString() } });
  delete meta.rewrap; saveMeta();
}

// ---------- Live-Quiz: kurzlebige, ebenfalls verschlüsselte Daten zwischen zwei Geräten desselben Kontos ----------
// part = 'control' (Gerät, das das Quiz zeigt) oder 'scans' (Gerät, das scannt). Jede Seite schreibt nur ihren Teil.
export async function liveGet(part) {
  if (!loggedIn() || !navigator.onLine) return null;
  const rows = await call(`/rest/v1/live_quiz?select=${part},${part}_iv,updated_at&user_id=eq.${session.user.id}`);
  const row = rows?.[0];
  if (!row || !row[part]) return null;
  return decrypt({ ciphertext: row[part], iv: row[part + '_iv'] });
}
export async function livePut(part, obj) {
  if (!loggedIn()) return;
  const payload = obj ? await encrypt(obj) : { ciphertext: null, iv: null };
  await call('/rest/v1/rpc/set_live_quiz', { method: 'POST', body: { p_part: part, p_ciphertext: payload.ciphertext, p_iv: payload.iv } });
}
export async function liveClear() { if (loggedIn()) await call('/rest/v1/rpc/clear_live_quiz', { method: 'POST', body: {} }); }
// Handy als Mikrofon (seit 2.25.0): nur der Pegel (Zahl 0–100) mit Zeitstempel, verschlüsselt, eine Zeile je Konto
export async function micGet() {
  if (!loggedIn() || !navigator.onLine) return null;
  const rows = await call(`/rest/v1/live_mic?select=data,iv&user_id=eq.${session.user.id}`);
  const row = rows?.[0];
  return row?.data ? decrypt({ ciphertext: row.data, iv: row.iv }) : null;
}
export async function micPut(obj) {
  if (!loggedIn()) return;
  const p = await encrypt(obj);
  await call('/rest/v1/rpc/set_live_mic', { method: 'POST', body: { p_ciphertext: p.ciphertext, p_iv: p.iv } });
}

// ---------- Schneller Abgleich am Bildschirm (seit 2.30.0, „Handy als Fernbedienung“) ----------
// Solange der Bildschirm offen ist, sendet das Gerät Änderungen nach 0,3 s (statt 1,5 s) und fragt alle 2 s nur die
// Versionsnummer im Konto ab (winzige Anfrage). Hat ein anderes Gerät – z. B. das Handy – etwas geändert, wird der neue
// Stand sofort geholt. So steuert das Handy den Bildschirm am Beamer mit etwa 1–3 s Verzögerung (seit 2.32.0 mit Sofort-Meldung meist unter 1 s).
let watchTimer = null, watching = false;
export function watchRemote(on) {
  watching = !!on; clearTimeout(watchTimer); watchTimer = null;
  if (!on || !enabled) { rtClose(); return; }
  rtOpen();
  // Rückfall: Versionsnummer abfragen – alle 2 s ohne Funkkanal, alle 15 s mit (falls einmal eine Meldung verloren geht)
  const loop = async () => {
    if (!watching) return;
    if (!rt) rtOpen();   // Anmeldung beim Öffnen evtl. noch nicht fertig: Funkkanal hier nachholen
    if (document.visibilityState === 'visible' && loggedIn() && !busy && state !== 'conflict' && state !== 'login' && navigator.onLine) {
      try { const rows = await call(`/rest/v1/vaults?select=version&user_id=eq.${session.user.id}`); const v = rows?.[0]?.version; if (v != null && v !== meta.version) syncNow(); } catch {}
    }
    if (watching) watchTimer = setTimeout(loop, rt?.joined ? 15000 : 2000);
  };
  watchTimer = setTimeout(loop, 1000);
}

// ---------- Sofort-Benachrichtigung (seit 2.32.0) ----------
// Über den Funkkanal von Supabase (Realtime „Broadcast“, WebSocket) meldet ein Gerät nach jedem Speichern nur die neue
// Versionsnummer an die anderen Geräte desselben Kontos; die holen den Stand sofort (statt bis zu 2 s auf die nächste
// Abfrage zu warten). Keine Inhalte im Kanal – die Daten laufen weiter verschlüsselt über das Konto. Kanalname aus der
// Kontokennung; ohne Funkkanal (z. B. gesperrtes Netz) bleibt es bei der Abfrage alle 2 s.
const deviceId = Math.random().toString(36).slice(2);
let rt = null, rtBackoff = 1000;
function rtOpen() {
  if (rt || !loggedIn() || !enabled || typeof WebSocket === 'undefined') return;
  let ws; try { ws = new WebSocket(SUPABASE_URL.replace(/^http/, 'ws') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(SUPABASE_KEY) + '&vsn=1.0.0'); } catch { return; }
  const me = rt = { ws, joined: false, ref: 1, hb: 0, topic: 'realtime:kk-' + session.user.id };
  me.send = (event, payload, topic = me.topic) => { if (ws.readyState !== 1) return; try { ws.send(JSON.stringify({ topic, event, payload, ref: String(++me.ref), join_ref: topic === 'phoenix' ? null : '1' })); } catch {} };
  ws.onopen = () => {
    ws.send(JSON.stringify({ topic: me.topic, event: 'phx_join', payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } }, ref: '1', join_ref: '1' }));
    me.hb = setInterval(() => me.send('heartbeat', {}, 'phoenix'), 25000);
  };
  ws.onmessage = m => {
    let d; try { d = JSON.parse(m.data); } catch { return; }
    if (d.event === 'phx_reply' && d.ref === '1') { me.joined = d.payload?.status === 'ok'; if (me.joined) rtBackoff = 1000; return; }
    if (d.event !== 'broadcast') return;
    const ev = d.payload?.event, p = d.payload?.payload || {};
    if (p.from === deviceId) return;
    if (ev === 'v') { if (p.v !== meta.version) { clearTimeout(timer); syncNow(); } return; }
    if (ev === 's') { fastReceive(p); return; }
    const fns = rtHandlers.get(ev);
    if (fns?.size && p.iv) decrypt(p).then(obj => fns.forEach(fn => { try { fn(obj); } catch {} })).catch(() => {});
  };
  ws.onerror = () => {};
  ws.onclose = () => { clearInterval(me.hb); if (rt === me) rt = null; if (watching) setTimeout(rtOpen, rtBackoff = Math.min(30000, rtBackoff * 2)); };
}
function rtClose() { const r = rt; rt = null; if (!r) return; clearInterval(r.hb); try { r.ws.close(); } catch {} }
const rtPing = v => { if (rt?.joined) rt.send('broadcast', { type: 'broadcast', event: 'v', payload: { v, from: deviceId } }); };
export const liveLink = () => (rt?.joined ? 'sofort' : watching ? 'abfrage' : 'aus');
// Kurzlebige, verschlüsselte Nachrichten über den Funkkanal (seit 2.33.0, z. B. der Pegel vom Handy). false = kein Kanal.
const rtHandlers = new Map();
export const rtReady = () => !!(rt?.joined && loggedIn());
export function rtOn(event, fn) { if (!rtHandlers.has(event)) rtHandlers.set(event, new Set()); rtHandlers.get(event).add(fn); return () => rtHandlers.get(event).delete(fn); }
export async function rtSend(event, obj) {
  if (!rtReady()) return false;
  const p = await encrypt(obj); if (!rt?.joined) return false;
  rt.send('broadcast', { type: 'broadcast', event, payload: { ...p, from: deviceId } }); return true;
}

// Änderung nur auf diesem Gerät, ohne „geändert“ zu melden (seit 2.34.0, z. B. Ruhe-Welt-Zähler über den Funkkanal):
// Sie geht nicht sofort ins Konto, sondern erst mit der nächsten echten Änderung.
export function quiet(fn) { applying = true; try { store.update(fn); } finally { applying = false; } }

// ---------- Änderungen am Bildschirm sofort mitschicken (seit 2.33.0) ----------
// Statt nur „es gibt Neues“ zu melden, schickt das Gerät den neuen Bildschirm (verschlüsselt) gleich über den Funkkanal.
// Die anderen Geräte zeigen ihn sofort (etwa 0,1 s); gespeichert wird wie bisher im Konto, das bleibt die Grundlage.
// Damit sich dabei nichts in die Quere kommt, werden Änderungen am Bildschirm je Objekt zusammengeführt (merge unten).
let fastT = 0, fastSent = '', fastSeq = 0, fastBase = null;
const fastLast = new Map();
function fastQueue() { if (!rt?.joined) return; clearTimeout(fastT); fastT = setTimeout(fastSend, 10); }
async function fastSend() {
  if (!rtReady()) return;
  const sc = store.get().screen, j = JSON.stringify(sc);
  if (j === fastSent || j.length > 150000) return;
  fastSent = j;
  const p = await encryptVault({ screen: sc, base: meta.version || 0, seq: ++fastSeq });   // seit 2.79.2 gepackt (etwa ein Viertel)
  if (rt?.joined) rt.send('broadcast', { type: 'broadcast', event: 's', payload: { ...p, from: deviceId } });
}
async function fastReceive(p) {
  if (!p.iv || !loggedIn() || store.isFollower()) return;
  let d; try { d = await decryptVault(p); } catch { return; }   // gepackt oder (ältere Fassung) ungepackt
  if (!d?.screen || (d.base || 0) < (meta.version || 0)) return;          // veraltet
  const last = fastLast.get(p.from) || 0; if (d.seq <= last) return; fastLast.set(p.from, d.seq);
  if (dirty || state === 'conflict' || state === 'login') return;   // eigener Stand noch nicht gespeichert – der normale Abgleich übernimmt
  keepCalm(d.screen, store.get().screen);   // Ruhe-Welt-Zähler: der neueste gilt
  applying = true;
  try { store.replaceState({ ...store.get(), screen: d.screen }); } finally { applying = false; }
  fastSent = JSON.stringify(store.get().screen);
  if (baseState) { baseState.screen = structuredClone(store.get().screen); saveBaseSoon(); }
  fastBase = Math.max(fastBase ?? 0, d.base || 0);   // Stände aus dem Konto bis zu dieser Version sind älter als dieser Bildschirm
}
// ---------- Gemeinsamer Stand (seit 2.34.0) ----------
// baseState = der zuletzt mit dem Konto abgeglichene Stand. Er bleibt (verschlüsselt mit dem Kontoschlüssel, in IndexedDB)
// auch über ein Neuladen erhalten – vorher lag er nur im Arbeitsspeicher, nach dem Neuladen kam deshalb der Konflikt-Dialog.
let baseState = null, baseV = 0, baseT = 0;
function setBase(data) {
  try { baseState = store.normalize(structuredClone(data)); baseV = meta.version || 0; } catch { baseState = null; }
  saveBaseSoon();
}
function saveBaseSoon() { clearTimeout(baseT); baseT = setTimeout(saveBase, 1000); }
async function saveBase() {
  if (!baseState || !encKey) return;
  try { const p = await encrypt(baseState); await idb('readwrite', s => s.put({ v: baseV, ...p }, 'base')); } catch {}
}
async function loadBase() {
  try { const row = await idb('readonly', s => s.get('base')); if (row?.iv && row.v === (meta.version || 0)) { baseState = await decrypt(row); baseV = row.v; } } catch { baseState = null; }
}
// Ohne Auswahl je Gerät und ohne Bildschirm – für den Vergleich, wenn (noch) kein gemeinsamer Stand bekannt ist
function core(data) {
  const n = store.normalize(structuredClone(data));
  for (const p of DEVICE_PATHS) { const k = p.split('.'); let o = n; for (const x of k.slice(0, -1)) o = o?.[x]; if (o) delete o[k[k.length - 1]]; }
  delete n.screen;
  return JSON.stringify(n);
}
// Stand aus dem Konto mit dem eigenen zusammenführen. null = echter Konflikt (dasselbe auf beiden Seiten anders geändert).
function mergeRemote(remoteData, version) {
  try {
    const local = structuredClone(store.get());
    const rn = store.normalize(structuredClone(remoteData));
    // Stand aus dem Konto älter als der zuletzt über den Funkkanal erhaltene Bildschirm: dessen Bildschirm zählt nicht
    if (fastBase !== null && version <= fastBase && baseState) rn.screen = structuredClone(baseState.screen);
    let data;
    if (baseState) {
      const r = merge3(baseState, local, rn);
      if (r.conflicts.length) return null;
      data = r.data;
    } else {
      // Kein gemeinsamer Stand bekannt (z. B. erster Abgleich nach dem Update): nur zusammenführen, wenn sich die
      // Stände höchstens im Bildschirm und in der Auswahl unterscheiden – dann gilt dieses Gerät
      if (core(local) !== core(rn)) return null;
      data = local;
    }
    keepCalm(data.screen, local.screen, rn.screen);
    return { data, remote: rn };
  } catch { return null; }
}

// ---------- Abgleich ----------
// Seit 2.79.0 erst nur die Versionsnummer (wenige Bytes). Den ganzen Stand (rund 1 MB) gibt es nur, wenn er sich geändert
// hat – vorher wurde er bei jedem Abgleich (alle 20 s, bei jedem Fokus) vollständig geladen und füllte das Datenvolumen.
async function pull(full = false) {
  if (!full) {
    const head = await call(`/rest/v1/vaults?select=version&user_id=eq.${session.user.id}`);
    if (!head?.[0]) return null;
    if (head[0].version === meta.version) return { version: head[0].version };
  }
  const rows = await call(`/rest/v1/vaults?select=ciphertext,iv,version,updated_at&user_id=eq.${session.user.id}`);
  return rows?.[0] || null;
}
async function push() {
  if (store.outdated()) throw new Error('Diese App-Fassung ist veraltet. Bitte neu laden („Neue Version“).');
  const snap = structuredClone(store.get());   // genau dieser Stand geht ins Konto
  const payload = await encryptVault(snap);
  const v = await call('/rest/v1/rpc/save_vault', { method: 'POST', body: { p_ciphertext: payload.ciphertext, p_iv: payload.iv, p_expected: meta.version || 0 } });
  meta.version = v; meta.base = fingerprint(snap); meta.lastSyncAt = new Date().toISOString(); setBase(snap);
  // Während des Sendens weiter getippt? Dann bleibt der Stand „geändert“ und geht beim nächsten Abgleich mit
  dirty = localPrint() !== meta.base; meta.dirty = dirty; saveMeta();
  rtPing(v);
}
function apply(data, version) {
  if (store.checkNewer(data)) throw new Error('Im Konto liegt ein Stand einer neueren App-Fassung. Bitte die App neu laden („Neue Version“).');
  // Schon ein neuerer Bildschirm über den Funkkanal da? Dann den Bildschirm behalten, den Rest übernehmen
  const keep = fastBase !== null && version <= fastBase;
  if (!keep) fastBase = null;
  const cur = structuredClone(store.get().screen);
  const screen = keep ? cur : data?.screen ? keepCalm(structuredClone(data.screen), cur) : data?.screen;   // Ruhe-Welt-Zähler: der neueste gilt
  applying = true;
  try { store.replaceState({ ...data, welcomed: true, screen }); } finally { applying = false; }
  if (!keep) fastSent = JSON.stringify(store.get().screen);
  meta.version = version; meta.base = fingerprint(data); meta.lastSyncAt = new Date().toISOString(); meta.dirty = false; dirty = false; saveMeta();
  setBase(keep ? { ...data, screen: cur } : data);
}

// Kommt während eines Abgleichs eine Meldung oder Änderung, läuft danach gleich noch einer (seit 2.32.0) – nichts geht verloren
// Seit 2.79.0 wartet ein Aufruf während eines laufenden Abgleichs, bis auch der nachgeholte fertig ist (vorher kam er sofort
// zurück – wer auf das Ergebnis wartete, z. B. Abmelden oder Passwort ändern, las dann einen halben Stand)
let again = false;
const waitIdle = () => new Promise(r => { const end = Date.now() + 30000; const t = () => (busy && Date.now() < end ? setTimeout(t, 25) : r()); setTimeout(t, 0); });
export async function syncNow() {
  if (busy) { again = true; return waitIdle(); }
  if (!enabled || !loggedIn() || state === 'conflict' || state === 'login' || store.isFollower()) return;
  if (!navigator.onLine) { set('offline'); return; }
  busy = true;
  try {
    // Hat sich der Inhalt seit dem letzten Abgleich gar nicht geändert, gibt es nichts zu senden
    if (dirty && meta.base && localPrint() === meta.base) { dirty = false; meta.dirty = false; saveMeta(); }
    const row = await pull();
    if (!row) await push();
    else if (row.version !== meta.version) {
      const data = await decryptVault(row);
      if (dirty) {
        // Beide Seiten gleich (z. B. dieselbe Änderung schon im Konto): kein Konflikt, nur den Stand des Kontos merken
        const remote = fingerprint(data);
        if (remote && remote === localPrint()) { meta.version = row.version; meta.base = remote; meta.dirty = false; dirty = false; meta.lastSyncAt = new Date().toISOString(); saveMeta(); setBase(data); }
        else {
          const m = mergeRemote(data, row.version);
          if (!m) { busy = false; return resolveConflict(data, row.version); }
          // Zusammenführen (seit 2.34.0 je Feld und je Eintrag), übernehmen und den gemeinsamen Stand gleich speichern
          applying = true; try { store.replaceState({ ...m.data, welcomed: true }); } finally { applying = false; }
          meta.version = row.version; setBase(m.remote);
          if (localPrint() === remote) { meta.base = remote; dirty = false; meta.dirty = false; saveMeta(); }
          else {
            dirty = true; meta.dirty = true; saveMeta();
            try { await push(); } catch (e) { if (/version_conflict/.test(e.message)) { busy = false; dirty = true; return syncNow(); } throw e; }
          }
          fastQueue();
        }
      } else apply(data, row.version);
    } else if (dirty) {
      try { await push(); }
      catch (e) { if (/version_conflict/.test(e.message)) { busy = false; dirty = true; return syncNow(); } throw e; }
    }
    if (meta.rewrap) { await imageKey().catch(() => {}); await rewrapImgKey().catch(() => {}); }
    set('ok');
    if (!dirty) syncedHooks.forEach(fn => { try { fn(); } catch {} });
  } catch (e) {
    if (e.status === 401) set('login', 'Bitte erneut anmelden.');
    else if (e.decrypt) set('login', 'Das Passwort wurde auf einem anderen Gerät geändert. Bitte mit dem neuen Passwort anmelden.');
    else set(navigator.onLine ? 'error' : 'offline', friendly(e));
  }
  busy = false;
  if (again) { again = false; syncNow(); }
}
async function resolveConflict(data, version) {
  set('conflict');
  const choice = await onConflict?.(data);
  if (choice === 'remote') { apply(data, version); set('ok'); return; }
  if (choice === 'local') { meta.version = version; saveMeta(); state = 'ok'; dirty = true; busy = false; return syncNow(); }
  set('conflict');
}
export async function retryConflict() { if (state === 'conflict') { state = 'ok'; await syncNow(); } }

// ---------- Anmelden / Registrieren ----------
// decide(remoteData) → 'remote' | 'local' – nur wenn Konto schon Daten hat und das Gerät eigene Daten hat
export async function login(email, password, { register = false, decide } = {}) {
  email = email.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Bitte eine gültige E-Mail-Adresse eingeben.');
  if (register && !allowedEmail(email)) throw new Error(NOT_ALLOWED);
  if (password.length < 8) throw new Error('Das Passwort muss mindestens 8 Zeichen lang sein.');
  const { authPw, key } = await deriveKeys(email, password);
  let data;
  try {
    data = register
      ? await call('/auth/v1/signup', { method: 'POST', auth: false, body: { email, password: authPw } })
      : await call('/auth/v1/token?grant_type=password', { method: 'POST', auth: false, body: { email, password: authPw } });
  } catch (e) { throw new Error(friendly(e)); }
  if (!data?.access_token) throw new Error(register ? 'Konto angelegt, aber noch nicht aktiv: In Supabase ist „Confirm email“ eingeschaltet.' : 'Anmeldung fehlgeschlagen.');
  setSession(data); encKey = key; imgKey = null;
  await idb('readwrite', s => { s.delete('imgkey'); return s.put(key, 'key'); });
  meta.version = 0; meta.dirty = false; dirty = false; saveMeta();
  let row;
  try { row = await pull(true); } catch (e) { throw new Error(friendly(e)); }
  if (row) {
    const remote = await decryptVault(row);
    const s = store.get(), localHasOwn = s.technik.classes.some(c => !c.demo) || s.sport.groups.some(g => !g.demo) || s.quiz.classes.some(c => !c.demo) || s.quiz.sets.some(t => !t.demo) || (s.quiz.boards || []).length > 0;
    const choice = localHasOwn ? await decide(remote) : 'remote';
    if (choice === 'local') { meta.version = row.version; dirty = true; meta.dirty = true; saveMeta(); }
    else apply(remote, row.version);
  } else dirty = true;
  set('ok');
  await syncNow();
}

export async function logout({ wipe }) {
  clearTimeout(timer);
  if (dirty && loggedIn()) { try { await syncNow(); } catch {} }
  try { await call('/auth/v1/logout', { method: 'POST' }); } catch {}
  session = null; encKey = null; imgKey = null;
  await idb('readwrite', s => { s.delete('key'); s.delete('base'); return s.delete('imgkey'); }).catch(() => {});
  baseState = null; clearTimeout(baseT);
  for (const k of Object.keys(meta)) delete meta[k]; saveMeta(); dirty = false;
  if (wipe) { applying = true; try { store.replaceState(store.freshState()); } finally { applying = false; } }
  set('off');
}

export async function deleteAccount() {
  if (beforeDelete) await beforeDelete(); // zuerst die Quiz-Bilder im Dateispeicher löschen
  await call('/rest/v1/rpc/delete_my_account', { method: 'POST', body: {} });
  await logout({ wipe: false });
}

// Passwort ändern: neuer Schlüssel, Daten werden neu verschlüsselt
export async function changePassword(oldPw, newPw) {
  if (newPw.length < 8) throw new Error('Das neue Passwort muss mindestens 8 Zeichen lang sein.');
  const email = session.user.email;
  const oldK = await deriveKeys(email, oldPw);
  try { await call('/auth/v1/token?grant_type=password', { method: 'POST', auth: false, body: { email, password: oldK.authPw } }).then(setSession); }
  catch { throw new Error('Das bisherige Passwort stimmt nicht.'); }
  const newK = await deriveKeys(email, newPw);
  await syncNow();
  await imageKey().catch(() => null); // Bilder-Schlüssel noch mit dem alten Passwort holen
  await call('/auth/v1/user', { method: 'PUT', body: { password: newK.authPw } });
  encKey = newK.key; await idb('readwrite', s => s.put(newK.key, 'key'));
  dirty = true; await push();
  if (imgKey) { meta.rewrap = true; saveMeta(); await rewrapImgKey().catch(() => {}); }
  const fresh = await call('/auth/v1/token?grant_type=password', { method: 'POST', auth: false, body: { email, password: newK.authPw } });
  setSession(fresh); set('ok');
}
