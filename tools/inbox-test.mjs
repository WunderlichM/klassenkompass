#!/usr/bin/env node
// Prüft den Eingang ohne Netz (seit 2.63.0): Schlüsselpaar wie in der App, Eintrag mit tools/eingang.mjs verschlüsseln,
// mit js/inbox.js wieder öffnen – kommt derselbe Inhalt heraus? Aufruf: node tools/inbox-test.mjs
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.addEventListener = () => {}; globalThis.document = { visibilityState: 'hidden', addEventListener() {} };
const { openEntry } = await import('../js/inbox.js');
const RSA = { name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };
const kp = await crypto.subtle.generateKey(RSA, true, ['encrypt', 'decrypt']);
const pub = JSON.stringify(await crypto.subtle.exportKey('jwk', kp.publicKey)), priv = await crypto.subtle.exportKey('jwk', kp.privateKey);
const dir = mkdtempSync(path.join(tmpdir(), 'kk-eingang-')), keyFile = path.join(dir, 'key.json'); writeFileSync(keyFile, pub);
const files = ['docs/beispiele/Beispielstunde.kk.json', 'docs/beispiele/Beispiel-Quiz.json'];
const r = spawnSync(process.execPath, ['tools/eingang.mjs', '--key', keyFile, '--titel', 'Test', ...files], { cwd: root, encoding: 'utf8' });
if (r.status !== 0) { console.error('✗ eingang.mjs:', r.stderr); process.exit(1); }
const m = r.stdout.match(/select user_id, '([^']+)', '([^']+)', '([^']+)' from public\.inbox_keys where pub = '(.*)' returning/);
if (!m) { console.error('✗ SQL nicht erkannt'); process.exit(1); }
const e = await openEntry({ id: 'x', created_at: new Date().toISOString(), ek: m[1], iv: m[2], ciphertext: m[3] }, { pub, priv });
const same = e.title === 'Test' && e.files.length === 2 && files.every((f, i) => e.files[i].text === readFileSync(path.join(root, f), 'utf8')) && m[4].replace(/''/g, "'") === pub;
console.log(same ? '✓ Eingang: verschlüsselt und wieder geöffnet, Inhalt gleich' : '✗ Eingang: Inhalt weicht ab');
process.exit(same ? 0 : 1);
