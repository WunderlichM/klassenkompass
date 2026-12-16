// Eingang (seit 2.63.0): Stunden und Fragensätze, die jemand für dieses Konto vorbereitet hat (z. B. Claude über
// tools/eingang.mjs), landen verschlüsselt in Supabase (public.inbox) und erscheinen unter „Heute“ mit Vorschau.
// „Übernehmen“ übernimmt seit 2.71.0 mit einem Klick (js/today.js), „Ansehen“ zeigt erst den Import-Dialog; danach wird der Eintrag gelöscht.
// Verschlüsselung: Die App erzeugt einmal ein Schlüsselpaar (RSA-OAEP 2048). Der öffentliche Teil liegt in
// public.inbox_keys, der private nur im verschlüsselten Stand (store.inboxKey) – also auf allen Geräten des Kontos.
// Je Eintrag: AES-256-GCM mit zufälligem Schlüssel (ek = mit RSA verpackt), Inhalt vorher mit deflate-raw gepackt.
// Inhalt: { v: 1, title, files: [{ name, text }] }.
import * as store from './store.js';
import * as account from './account.js';

const RSA = { name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };
const b64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
let items = [], checking = false, lastCheck = 0, keyChecked = false;
export const list = () => items;

// Schlüssel: im Stand vorhanden → öffentlichen Teil im Konto ablegen (falls dort fehlt oder anders).
// Kein Schlüssel im Stand und keiner im Konto → neu erzeugen. Im Konto ja, im Stand nein → warten (ein anderes Gerät
// hat ihn erzeugt; er kommt mit dem nächsten Abgleich).
async function ensureKey() {
  const uid = account.userId(); if (!uid) return null;
  const rows = await account.rest(`/rest/v1/inbox_keys?select=pub&user_id=eq.${uid}`);
  const remote = rows?.[0]?.pub || '', mine = store.get().inboxKey;
  if (mine) {
    if (remote !== mine.pub) await account.rest('/rest/v1/inbox_keys?on_conflict=user_id', { method: 'POST', body: { user_id: uid, pub: mine.pub, updated_at: new Date().toISOString() }, prefer: 'resolution=merge-duplicates' });
    return mine;
  }
  if (remote) return null;
  const kp = await crypto.subtle.generateKey(RSA, true, ['encrypt', 'decrypt']);
  const pub = JSON.stringify(await crypto.subtle.exportKey('jwk', kp.publicKey)), priv = await crypto.subtle.exportKey('jwk', kp.privateKey);
  store.update(s => { s.inboxKey = { pub, priv, at: Date.now() }; });
  await account.rest('/rest/v1/inbox_keys?on_conflict=user_id', { method: 'POST', body: { user_id: uid, pub }, prefer: 'resolution=merge-duplicates' });
  return store.get().inboxKey;
}
export async function openEntry(row, key) {
  const priv = await crypto.subtle.importKey('jwk', key.priv, RSA, false, ['decrypt']);
  const raw = await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, priv, unb64(row.ek));
  const aes = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  const packed = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(row.iv) }, aes, unb64(row.ciphertext));
  const text = await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  const d = JSON.parse(text);
  return { id: row.id, at: row.created_at, title: String(d.title || 'Neue Unterlagen').slice(0, 120), files: (Array.isArray(d.files) ? d.files : []).filter(f => typeof f?.text === 'string').map(f => ({ name: String(f.name || ''), text: f.text })) };
}
// Eingang abfragen (höchstens alle 30 s, außer force). Meldet Änderungen mit dem Ereignis „kk-inbox“.
export async function check(force = false) {
  if (!account.enabled || !account.loggedIn() || store.isFollower() || checking || (!force && Date.now() - lastCheck < 30000)) return;
  checking = true; lastCheck = Date.now();
  try {
    const key = keyChecked && store.get().inboxKey ? store.get().inboxKey : await ensureKey(); keyChecked = !!key;
    if (!key) return;
    // Seit 2.79.0 erst nur die Kennungen; den Inhalt nur für Einträge, die dieses Gerät noch nicht kennt (weniger Datenverkehr)
    const heads = await account.rest(`/rest/v1/inbox?select=id,created_at&user_id=eq.${account.userId()}&order=created_at`) || [];
    const fresh = heads.filter(h => !items.some(x => x.id === h.id)).map(h => h.id);
    const full = new Map();
    if (fresh.length) {
      const rows = await account.rest(`/rest/v1/inbox?select=id,ek,iv,ciphertext,created_at&user_id=eq.${account.userId()}&id=in.(${fresh.map(encodeURIComponent).join(',')})`) || [];
      for (const r of rows) full.set(r.id, r);
    }
    const next = [];
    for (const h of heads) {
      const old = items.find(x => x.id === h.id); if (old) { next.push(old); continue; }
      const r = full.get(h.id); if (!r) continue;   // inzwischen gelöscht
      try { next.push(await openEntry(r, key)); } catch { next.push({ id: r.id, at: r.created_at, title: 'Eintrag lässt sich nicht öffnen (anderer Schlüssel)', files: [], broken: true }); }
    }
    const changed = next.map(x => x.id).join() !== items.map(x => x.id).join();
    items = next;
    if (changed) dispatchEvent(new Event('kk-inbox'));
  } catch { /* offline o. ä. – beim nächsten Mal */ } finally { checking = false; }
}
export async function remove(id) {
  if (account.enabled) await account.rest(`/rest/v1/inbox?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
  items = items.filter(x => x.id !== id); dispatchEvent(new Event('kk-inbox'));
}
// Art einer Datei im Eintrag: Stunden oder alles andere (Fragensätze, Spielbretter, Hallenpläne, Lerngruppen)
export const isLessons = t => { try { const r = JSON.parse(t); return Array.isArray(r?.lessons) || Array.isArray(r?.phases) || (Array.isArray(r) && r.some(x => Array.isArray(x?.phases))); } catch { return /"lessons"\s*:/.test(t); } };
export function start() {
  if (!account.enabled) return;
  account.onSynced(() => check());
  addEventListener('focus', () => check());
  setInterval(() => { if (document.visibilityState === 'visible') check(); }, 60000);
  setTimeout(() => check(true), 3000);
}
