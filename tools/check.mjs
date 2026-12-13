#!/usr/bin/env node
// Alle Prüfungen vor einem Update (seit 2.62.0) – läuft auch bei jedem Push auf GitHub (.github/workflows/checks.yml).
// Aufruf: node tools/check.mjs [--schnell]      (--schnell: ohne die Abgleich-Tests, die etwas länger dauern)
// Prüft: Syntax aller Dateien, gleiche Versionsnummer (js/app.js, sw.js, CHANGELOG.md), vollständige Offline-Liste in sw.js,
// Bilderliste img/potm = images.js, Phasenarten lessonformat.js = store.js, erzeugte Doku aktuell, Beispielstunde,
// Konto-Abgleich (sync-test) und Handy-Mikrofon (micsync-test).
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url)), quick = process.argv.includes('--schnell');
const rd = f => readFileSync(path.join(root, f), 'utf8'), ls = d => readdirSync(path.join(root, d));
let bad = 0;
const ok = (cond, msg, detail = '') => { if (cond) console.log(`✓ ${msg}`); else { bad++; console.error(`✗ ${msg}${detail ? '\n   ' + detail : ''}`); } };
const run = (args, label) => { const r = spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8', timeout: 600000 }); ok(r.status === 0, label, (r.stderr || r.stdout || '').trim().split('\n').slice(-6).join('\n   ')); };

// 1. Syntax
const code = [...ls('js').filter(f => f.endsWith('.js')).map(f => 'js/' + f), ...ls('tools').filter(f => f.endsWith('.mjs')).map(f => 'tools/' + f), 'sw.js'];
// Seit 2.76.3 über stdin mit fester Art: `node --check datei.js` meldete bei Dateien mit import (ES-Module ohne package.json)
// Syntaxfehler nicht (Exit 0) – ein kaputtes js/today.js ging so durch. js/*.js sind Module, sw.js ist ein normales Skript.
const syn = code.map(f => [f, spawnSync(process.execPath, ['--input-type=' + (f === 'sw.js' ? 'commonjs' : 'module'), '--check'], { cwd: root, encoding: 'utf8', input: readFileSync(path.join(root, f), 'utf8') })]).filter(([, r]) => r.status !== 0);
ok(!syn.length, `Syntax von ${code.length} Dateien`, syn.map(([f, r]) => `${f}: ${r.stderr.split('\n').find(l => /Error/.test(l)) || ''}`).join('\n   '));

// 2. Versionsnummer überall gleich
const vApp = rd('js/app.js').match(/export const VERSION = '([\d.]+)'/)?.[1], vSw = rd('sw.js').match(/const VERSION = 'kk-([\d.]+)'/)?.[1];
const vLog = rd('CHANGELOG.md').match(/^## Neu in ([\d.]+)/m)?.[1];
ok(vApp && vApp === vSw && vApp === vLog, `Version ${vApp} in js/app.js, sw.js und CHANGELOG.md`, `app.js ${vApp}, sw.js ${vSw}, CHANGELOG ${vLog}`);

// 3. Offline-Liste in sw.js: jede Datei der App drin, jede genannte Datei vorhanden
const sw = rd('sw.js'), listed = [...sw.matchAll(/'([^']+\.(?:js|css|html|webp|png|svg|webmanifest))'/g)].map(m => m[1]);
const need = [...ls('js').filter(f => f.endsWith('.js')).map(f => 'js/' + f), ...ls('img/potm').map(f => 'img/potm/' + f), ...ls('checkin').map(f => 'checkin/' + f), 'index.html', 'styles.css'];
const missing = need.filter(f => !listed.includes(f)), gone = listed.filter(f => !existsSync(path.join(root, f)));
ok(!missing.length && !gone.length, `Offline-Liste in sw.js (${listed.length} Dateien)`, [missing.length ? 'fehlt in sw.js: ' + missing.join(', ') : '', gone.length ? 'gibt es nicht: ' + gone.join(', ') : ''].filter(Boolean).join('\n   '));

// 4. Bilder der PowerPoint-Vorlage: Ordner = Liste in js/images.js
const names = new Set(rd('js/images.js').match(/POTM_NAMES = new Set\('([^']*)'/)?.[1].split(/\s+/).filter(Boolean)), files = ls('img/potm').filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5));
const nf = files.filter(f => !names.has(f)), nn = [...names].filter(n => !files.includes(n));
ok(!nf.length && !nn.length, `Bilder img/potm = POTM_NAMES (${files.length})`, [nf.length ? 'nicht in images.js: ' + nf.join(', ') : '', nn.length ? 'Datei fehlt: ' + nn.join(', ') : ''].filter(Boolean).join('\n   '));

// 5. Phasenarten: lessonformat.js (KINDS) = store.js (LESSON_KINDS)
const { KINDS } = await import('../js/lessonformat.js');
const lk = rd('js/store.js').match(/LESSON_KINDS = \[([^\]]*)\]/)?.[1].match(/'([a-z]+)'/g).map(x => x.slice(1, -1)) || [];
const k1 = Object.keys(KINDS).sort().join(), k2 = [...lk].sort().join();
ok(k1 === k2, `Phasenarten gleich in lessonformat.js und store.js (${lk.length})`, `lessonformat: ${k1}\n   store: ${k2}`);

// 6. Erzeugte Doku aktuell, Beispielstunde fehlerfrei
run(['tools/docs-gen.mjs', '--check'], 'docs/DATEIEN.md und docs/PHASEN.md aktuell');
run(['tools/inbox-test.mjs'], 'Eingang: verschlüsseln und öffnen (inbox-test)');
run(['tools/import-check.mjs', 'docs/beispiele/Beispielstunde.kk.json', 'docs/beispiele/Beispiel-Quiz.json', '--streng'], 'Beispielstunde ohne Fehler und Hinweise');

// 7. Abgleich-Tests
if (!quick) { run(['tools/sync-test.mjs'], 'Konto-Abgleich mit zwei Geräten (sync-test)'); run(['tools/micsync-test.mjs'], 'Handy als Mikrofon (micsync-test)'); }

console.log(bad ? `\n${bad} Prüfung(en) fehlgeschlagen.` : '\nAlles in Ordnung.');
process.exit(bad ? 1 : 0);
