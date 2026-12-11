#!/usr/bin/env node
// Erzeugt die Übersichten in docs/ aus dem Code (seit 2.62.0), damit sie nie veralten:
//   docs/DATEIEN.md – welche Datei was macht (erster Kommentar jeder Datei in js/ und tools/)
//   docs/PHASEN.md  – Phasenarten der Stunden mit Feldern, Bildern, Minuten und Timer (aus js/lessonformat.js)
// Aufruf: node tools/docs-gen.mjs          (schreibt)    node tools/docs-gen.mjs --check   (prüft nur, Rückgabe 1 = veraltet)
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { KINDS } from '../js/lessonformat.js';

const root = fileURLToPath(new URL('..', import.meta.url)), check = process.argv.includes('--check');
const head = f => {
  const lines = readFileSync(path.join(root, f), 'utf8').split('\n').filter(l => !l.startsWith('#!'));
  const c = []; for (const l of lines) { const m = l.match(/^\s*(?:\/\/|#|""")\s?(.*)$/); if (!m) break; if (m[1].trim()) c.push(m[1].trim()); if (c.length >= 3) break; }
  const t = c.join(' ').replace(/\s+/g, ' ');
  const cut = t.search(/[.:;](\s|$)/); return (cut > 30 ? t.slice(0, cut + 1) : t).slice(0, 220).replace(/\|/g, '/');
};
const list = dir => readdirSync(path.join(root, dir)).filter(f => /\.(m?js|py)$/.test(f)).sort().map(f => `${dir}/${f}`);
const files = `# Dateien von KlassenKompass

Erzeugt mit \`node tools/docs-gen.mjs\` aus dem ersten Kommentar jeder Datei – nicht von Hand ändern.

## App (\`js/\`)

| Datei | Aufgabe |
|---|---|
${list('js').map(f => `| \`${f}\` | ${head(f)} |`).join('\n')}

Außerdem: \`index.html\` (Seite), \`styles.css\` (Gestaltung), \`sw.js\` (Offline-Speicher, Dateiliste und VERSION), \`manifest.webmanifest\` (Installation), \`img/potm/\` (Bilder der PowerPoint-Vorlage), \`checkin/\` (Check-in-Bilder), \`supabase/setup.sql\` (Datenbank).

## Werkzeuge (\`tools/\`, gehören nicht zur App)

| Datei | Aufgabe |
|---|---|
${list('tools').map(f => `| \`${f}\` | ${head(f)} |`).join('\n')}
`;
const cell = v => String(v ?? '').replace(/\|/g, '/');
const phases = `# Phasenarten der Stunden

Erzeugt mit \`node tools/docs-gen.mjs\` aus \`js/lessonformat.js\` – nicht von Hand ändern. Format der Datei: [IMPORT.md](IMPORT.md), Abschnitt „Stunden“.

| \`kind\` | Name | Felder (was die App dort zeigt) | Bilder | Minuten | Timer |
|---|---|---|---|---|---|
${Object.entries(KINDS).map(([k, v]) => `| \`${k}\` | ${cell(v.label)} | ${Object.entries(v.fields).map(([f, d]) => `\`${f}\`: ${cell(d)}`).join('<br>') || '–'} | ${v.imgs || 0} | ${v.min} | ${v.timer} |`).join('\n')}

Zusätzlich je Phase: \`title\` (bis 60 Zeichen), \`min\`, \`timer\` (\`egg\`, \`circle\`, \`none\`), \`url\` (https-Link), \`note\` (Notiz für die Lehrkraft), \`imgs\` (data:-URL oder \`potm:name\`).
Nur bei einzelnen Arten: \`set\` und \`part\` (quiz), \`cur\` (werkstueck: Schritt ab 1), \`build: true\` (bild, text: Stück für Stück), \`sol\` (wiederholung: A–D), \`grid\` (bild), \`view\` (gruppen: tische, teams, plan), \`hall\` (spiel).
`;
let stale = 0;
for (const [f, t] of [['docs/DATEIEN.md', files], ['docs/PHASEN.md', phases]]) {
  const p = path.join(root, f), old = existsSync(p) ? readFileSync(p, 'utf8') : '';
  if (old === t) continue;
  if (check) { stale++; console.error(`✗ ${f} ist veraltet – node tools/docs-gen.mjs ausführen.`); } else { writeFileSync(p, t); console.log(`geschrieben: ${f}`); }
}
process.exit(stale ? 1 : 0);
