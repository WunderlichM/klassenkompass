// Format des Arbeitsstands (seit 2.77.0, js/arbeitsstand.js): je Lerngruppe und Werkstück eine Liste der Arbeitsschritte
// (wie in Hilfeheft und Arbeitsübersicht) und je Kind, welche Schritte erledigt sind (mit Datum des Eintrags).
// Gespeichert in state.work = { list: [ { id, gid, title, steps: [ { id, t, nr } ], done: { <Kind-ID>: { <Schritt-ID>: 'JJJJ-MM-TT' } }, at } ] }.
// Ohne Browser nutzbar (Import-Prüfung, tools/import-check.mjs).
import { uid } from './engine.js';

export const WORK_MAX = 60, STEP_MAX = 30;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const one = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

export function normWork(x) {
  const list = (Array.isArray(x?.list) ? x.list : []).filter(b => b && typeof b === 'object').slice(0, WORK_MAX).map(b => {
    const steps = (Array.isArray(b.steps) ? b.steps : []).filter(s => s && typeof s === 'object').slice(0, STEP_MAX)
      .map(s => { const nr = one(s.nr, 6); return { id: one(s.id, 40) || uid(), t: one(s.t, 80), ...(nr ? { nr } : {}) }; }).filter(s => s.t);
    const ids = new Set(steps.map(s => s.id)), done = {};
    if (b.done && typeof b.done === 'object' && !Array.isArray(b.done)) for (const [kid, m] of Object.entries(b.done)) {
      if (!m || typeof m !== 'object' || Array.isArray(m)) continue;
      const row = {}; for (const [sid, d] of Object.entries(m)) if (ids.has(sid) && ISO.test(d)) row[sid] = d;
      if (Object.keys(row).length) done[one(kid, 40)] = row;
    }
    return { id: one(b.id, 40) || uid(), gid: one(b.gid, 40), title: one(b.title, 60) || 'Werkstück', steps, done, at: ISO.test(b.at) ? b.at : '' };
  });
  return { list };
}

// Import „arbeitsstand“: [ { "title": "Katamaran", "group": "6ab · Technik", "steps": ["Bug anzeichnen", "Bug aussägen", …] } ]
// Ein Schritt darf auch { "nr": "3", "t": "Bug anzeichnen" } sein (Nummer wie im Hilfeheft bzw. auf der Arbeitsübersicht,
// seit 2.77.1; sonst zählt die App 1, 2, 3 …). Liefert geprüfte Einträge ohne id ({ t, nr }); Fehler nennen die Stelle.
export function readWork(list) {
  if (!Array.isArray(list) || !list.length) throw new Error('Es wurde kein Arbeitsstand gefunden.');
  if (list.length > WORK_MAX) throw new Error(`Höchstens ${WORK_MAX} Arbeitsstände auf einmal.`);
  return list.map((b, k) => {
    const where = `Arbeitsstand ${k + 1}${b?.title ? ` („${one(b.title, 60)}“)` : ''}`;
    const steps = (Array.isArray(b?.steps) ? b.steps : []).map(s => typeof s === 'string' ? { t: one(s, 80), nr: '' } : { t: one(s?.t, 80), nr: one(s?.nr, 6) }).filter(s => s.t);
    if (!one(b?.title, 60)) throw new Error(`${where}: Es fehlt der Titel („title“), z. B. „Katamaran“.`);
    if (!steps.length) throw new Error(`${where}: Es fehlen die Arbeitsschritte („steps“).`);
    if (steps.length > STEP_MAX) throw new Error(`${where}: Höchstens ${STEP_MAX} Arbeitsschritte.`);
    return { title: one(b.title, 60), group: one(b.group, 60), steps };
  });
}
export const workSummary = list => `${list.length} Arbeitsst${list.length === 1 ? 'and' : 'ände'}: ` + list.map(b => `${b.title}${b.group ? ` (${b.group})` : ''}, ${b.steps.length} Schritte`).join('; ');

// Neue Schrittliste ([{ t, nr }]) übernehmen: Schritte mit gleichem Text behalten ihre Kennung (und damit die Haken), neue bekommen eine neue
export function mergeSteps(old, list) {
  const pool = new Map(); old.forEach(s => { const k = s.t.toLowerCase(); if (!pool.has(k)) pool.set(k, s.id); });
  const used = new Set(), out = s => ({ t: s.t, ...(s.nr ? { nr: s.nr } : {}) });
  return list.map(s => { const k = s.t.toLowerCase(), id = pool.get(k); if (id && !used.has(id)) { used.add(id); return { id, ...out(s) }; } return { id: uid(), ...out(s) }; });
}
// Zeilen aus dem Eingabefeld: „3 Bug anzeichnen“ oder „3. Bug anzeichnen“ → Nummer 3; Striche und Punkte am Anfang fallen weg
export function stepsFromText(text) {
  return String(text || '').split('\n').map(l => {
    const m = l.trim().match(/^(\d{1,3}[a-z]?)[.):]?\s+(.+)$/i), rest = (m ? m[2] : l).replace(/^\s*[-–•*]\s*/, '').replace(/\s+/g, ' ').trim().slice(0, 80);
    return { t: rest, nr: m ? m[1] : '' };
  }).filter(s => s.t);
}
// Spaltenkopf: eigene Nummer, sonst laufende Nummer
export const stepNr = (s, i) => s.nr || String(i + 1);
