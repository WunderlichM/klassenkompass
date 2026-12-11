#!/usr/bin/env node
// Prüft Import-Dateien für KlassenKompass mit denselben Regeln wie die App und nennt, was beim Import entstehen würde:
// Fragensätze, Hallenpläne, Lerngruppen, Jeopardy-Spielbretter – und seit 2.61.0 auch Stunden (Stunde.kk.json, „lessons“).
// Aufruf:  node tools/import-check.mjs <datei.json> [weitere Dateien] [--streng]     (Node ab 18)
//   Mehrere Dateien zusammen: Fragensätze, Spielbretter, Hallenpläne und Lerngruppen aus allen Dateien gelten als bekannt,
//   z. B. node tools/import-check.mjs Stunde.kk.json Quiz.json → prüft, ob der Fragensatz der Quiz-Phase dabei ist.
//   --streng: Hinweise zählen wie Fehler (Rückgabewert 1).
// Formate: docs/IMPORT.md. Der Ordner tools gehört nicht zur App.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readImport, summary, looseJson } from '../js/importformat.js';
import { checkLessons, lessonSummary } from '../js/lessonformat.js';

const args = process.argv.slice(2), strict = args.includes('--streng') || args.includes('--strict');
const files = args.filter(a => !a.startsWith('--'));
if (!files.length) { console.error('Aufruf: node tools/import-check.mjs <datei.json> [weitere Dateien] [--streng]'); process.exit(2); }

const potm = new Set(readdirSync(fileURLToPath(new URL('../img/potm/', import.meta.url))).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)));
const knownImg = id => !id.startsWith('potm:') || potm.has(id.slice(5));
const isLessons = raw => Array.isArray(raw?.lessons) || (Array.isArray(raw) && raw.some(x => Array.isArray(x?.phases))) || Array.isArray(raw?.phases);

// 1. Alles lesen; was nicht Stunde ist, liefert bekannte Titel für die Stunden
const read = files.map(f => { try { const text = readFileSync(f, 'utf8'); let raw = null; try { raw = looseJson(text); } catch {} return { f, text, raw }; } catch (e) { return { f, err: e.message }; } });
const ctx = { sets: [], boards: [], halls: [], knownImg };
for (const r of read) {
  if (r.err || isLessons(r.raw)) continue;
  try { const c = readImport(r.text); r.c = c; ctx.sets.push(...c.sets.map(t => t.title)); ctx.boards.push(...(c.boards || []).map(b => b.title)); ctx.halls.push(...c.plans.map(p => p.title)); } catch (e) { r.err = e.message; }
}
const anyOther = read.some(r => r.c);
if (!anyOther) { delete ctx.sets; delete ctx.boards; delete ctx.halls; }   // ohne Quiz-Datei: Fragensätze nicht prüfen (liegen in der App)

// 2. Ausgeben
let bad = 0, warn = 0;
for (const r of read) {
  if (r.err) { bad++; console.error(`✗ ${r.f}: ${r.err}`); continue; }
  if (isLessons(r.raw)) {
    const res = checkLessons(r.raw, ctx);
    const head = res.errors.length ? '✗' : res.warnings.length ? '!' : '✓';
    (res.errors.length ? console.error : console.log)(`${head} ${r.f}`);
    res.lessons.forEach(l => console.log('   Stunde: ' + lessonSummary(l)));
    res.errors.forEach(m => console.error('   Fehler: ' + m));
    res.warnings.forEach(m => console.log('   Hinweis: ' + m));
    if (!anyOther && res.lessons.some(l => l.phases.some(p => p.kind === 'quiz' && p.set))) console.log('   (Fragensätze nicht geprüft – Quiz-Datei mit angeben, um sie mitzuprüfen.)');
    if (res.errors.length) bad++;
    warn += res.warnings.length;
    continue;
  }
  if (r.c.backup) console.log(`✓ ${r.f}: Sicherung der ganzen App (wird in der App geprüft)`);
  else { console.log(`✓ ${r.f}`); summary(r.c).forEach(l => console.log('   ' + l)); }
}
process.exit(bad || (strict && warn) ? 1 : 0);
