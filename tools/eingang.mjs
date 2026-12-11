#!/usr/bin/env node
// Legt Stunden und Fragensätze verschlüsselt in den Eingang eines Kontos (seit 2.63.0, siehe js/inbox.js).
// Ablauf (z. B. für Claude mit Zugriff auf die Supabase-Datenbank):
//   1. Öffentlichen Schlüssel holen:  select pub from public.inbox_keys;   → in eine Datei schreiben (key.json)
//   2. node tools/eingang.mjs --key key.json --titel "Technik 6ab, 14.01." Stunde.kk.json [Quiz.json] > eingang.sql
//   3. eingang.sql in der Datenbank ausführen (SQL Editor oder execute_sql). Die App zeigt den Eintrag unter „Heute“.
// Das Skript prüft die Dateien vorher wie tools/import-check.mjs (Fehler = Abbruch). Der Server sieht nur Verschlüsseltes;
// zugeordnet wird über den öffentlichen Schlüssel (nur das Konto mit dem passenden privaten Schlüssel kann es öffnen).
// Grenze: etwa 1,4 MB je Eintrag nach dem Packen (Stunden mit sehr vielen Fotos lieber als Datei importieren).
import { readFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import path from 'node:path';
import { webcrypto as crypto } from 'node:crypto';
import { checkLessons } from '../js/lessonformat.js';
import { readImport, looseJson } from '../js/importformat.js';

const argv = process.argv.slice(2), opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv.splice(i, 2)[1] : null; };
const keyArg = opt('--key'), title = opt('--titel') || opt('--title');
const files = argv.filter(a => !a.startsWith('--'));
if (!keyArg || !files.length) { console.error('Aufruf: node tools/eingang.mjs --key key.json [--titel "…"] <Datei.json> [weitere] > eingang.sql'); process.exit(2); }
const pubText = (() => { try { return readFileSync(keyArg, 'utf8').trim(); } catch { return keyArg; } })();
let jwk; try { jwk = JSON.parse(pubText); if (jwk.pub) jwk = JSON.parse(jwk.pub); } catch { console.error('Schlüssel nicht lesbar (JWK aus inbox_keys.pub erwartet).'); process.exit(2); }

const isLessons = r => Array.isArray(r?.lessons) || Array.isArray(r?.phases) || (Array.isArray(r) && r.some(x => Array.isArray(x?.phases)));
const out = [];
for (const f of files) {
  const text = readFileSync(f, 'utf8'); let raw; try { raw = looseJson(text); } catch (e) { console.error(`✗ ${f}: ${e.message}`); process.exit(1); }
  if (isLessons(raw)) { const r = checkLessons(raw); if (r.errors.length) { console.error(`✗ ${f}: ${r.errors[0]}`); process.exit(1); } r.warnings.forEach(w => console.error(`! ${f}: ${w}`)); }
  else { try { readImport(text); } catch (e) { console.error(`✗ ${f}: ${e.message}`); process.exit(1); } }
  out.push({ name: path.basename(f), text });
}
const autoTitle = (() => { for (const f of out) { try { const r = JSON.parse(f.text), l = (r.lessons || [])[0]; if (l) return `${l.group || ''} ${l.date || ''}: ${l.title || ''}`.trim(); } catch {} } return out.map(f => f.name).join(', '); })();
const plain = deflateRawSync(Buffer.from(JSON.stringify({ v: 1, title: title || autoTitle, files: out }), 'utf8'), { level: 9 });
const pub = await crypto.subtle.importKey('jwk', jwk, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
const aesRaw = crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12));
const aes = await crypto.subtle.importKey('raw', aesRaw, 'AES-GCM', false, ['encrypt']);
const ct = Buffer.from(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, plain)).toString('base64');
const ek = Buffer.from(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, aesRaw)).toString('base64');
if (ct.length > 2000000) { console.error(`✗ Zu groß (${Math.round(ct.length / 1e5) / 10} MB verschlüsselt, höchstens 2 MB). Als Datei importieren.`); process.exit(1); }
const q = s => `'${s.replace(/'/g, "''")}'`;
process.stdout.write(`insert into public.inbox (user_id, ek, iv, ciphertext) select user_id, ${q(ek)}, ${q(Buffer.from(iv).toString('base64'))}, ${q(ct)} from public.inbox_keys where pub = ${q(pubText.startsWith('{"pub"') ? JSON.parse(pubText).pub : pubText)} returning id, created_at;\n`);
console.error(`✓ ${out.length} Datei(en) · „${title || autoTitle}“ · ${Math.round(ct.length / 1024)} KB verschlüsselt`);
