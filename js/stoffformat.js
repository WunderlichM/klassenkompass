// Stoffverteilungsplan (seit 2.69.0, Lehrkraft 12.12.2026) – Format ohne Browser (auch von tools/import-check.mjs genutzt).
// Ein Plan je Klasse und Fach (z. B. „Technik 6“, „Sport 8“, „Informatik 8b“) mit Zeilen wie in der Excel-Datei:
// Termin (d, ISO-Datum) bzw. Projektwoche (w, z. B. „Woche 3“), Stunde (n), Überthema (topic), Thema (theme), Hinweise (notes),
// Medien/Werkzeuge (media), Entfallgrund (off), Gruppierung (grp, Sport). Dazu Notizen unter der Tabelle (notes: [{ k, t }]).
// KlassenKompass ist führend (Lehrkraft 12.12.2026): Die Excel-Dateien wurden einmal mit tools/stoffplan.py übernommen, seitdem
// wird in der App bearbeitet. Ein Import mit gleichem Titel ersetzt den Plan; mit "update": true ändert er nur die genannten
// Termine (gleiches Datum und gleiche Stunde n) und ergänzt neue – so lassen sich Änderungen über den Eingang schicken,
// ohne Bearbeitungen in der App zu überschreiben. Jede Zeile hat eine Kennung (id), damit der Abgleich je Zeile zusammenführt.
import { uid } from './engine.js';

export const STOFF_MAX = 40, ROW_MAX = 400;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const one = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const ml = (v, n) => String(v ?? '').replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').trim().slice(0, n);
const put = (o, k, v) => { if (v) o[k] = v; return o; };

function normRow(r) {
  const o = { id: String(r?.id || uid()).slice(0, 40) };
  put(o, 'd', ISO.test(r?.d) ? r.d : '');
  put(o, 'w', one(r?.w, 40));
  const n = Math.round(Number(r?.n)); if (n >= 1 && n <= 12) o.n = n;
  put(o, 'topic', one(r?.topic, 80));
  put(o, 'theme', one(r?.theme, 300));
  put(o, 'notes', ml(r?.notes, 4000));
  put(o, 'media', ml(r?.media, 1200));
  put(o, 'off', one(r?.off, 200));
  put(o, 'grp', one(r?.grp, 80));
  if (r?.st === 'ok') o.st = 'ok';   // gehalten (Rückmeldung der Lehrkraft); entfallen = off gesetzt
  return o;
}
// Gespeicherter Stand (js/store.js): unbekanntes fällt weg, nichts wirft
export function normStoff(x) {
  const list = (Array.isArray(x?.list) ? x.list : []).filter(p => p && typeof p === 'object').slice(0, STOFF_MAX).map(p => ({
    id: String(p.id || uid()), title: one(p.title, 60) || 'Stoffverteilungsplan', subject: one(p.subject, 30), gid: one(p.gid, 40),
    sheet: one(p.sheet, 80), src: one(p.src, 200), at: ISO.test(p.at) ? p.at : '',
    rows: (Array.isArray(p.rows) ? p.rows : []).filter(r => r && typeof r === 'object').slice(0, ROW_MAX).map(normRow).filter(r => Object.keys(r).length > 1),
    notes: (Array.isArray(p.notes) ? p.notes : []).filter(n => n && typeof n === 'object').slice(0, 30).map(n => ({ k: one(n.k, 60), t: ml(n.t, 12000) })).filter(n => n.t) }));
  return { list };
}
// Import: Fehler mit Stelle; liefert Pläne ohne id/gid
export function readStoff(list) {
  if (!Array.isArray(list) || !list.length) throw new Error('Es wurde kein Stoffverteilungsplan gefunden.');
  if (list.length > STOFF_MAX) throw new Error(`Höchstens ${STOFF_MAX} Stoffverteilungspläne auf einmal.`);
  return list.map((p, k) => {
    const title = one(p?.title ?? p?.name, 60), at = `Stoffverteilungsplan ${k + 1}${title ? ` („${title}“)` : ''}`;
    if (!title) throw new Error(`${at}: Der Titel („title“) fehlt, z. B. „Technik 6“.`);
    if (!Array.isArray(p?.rows) || !p.rows.length) throw new Error(`${at}: Die Liste „rows“ fehlt oder ist leer.`);
    if (p.rows.length > ROW_MAX) throw new Error(`${at}: Höchstens ${ROW_MAX} Zeilen.`);
    p.rows.forEach((r, i) => { if (r?.d && !ISO.test(r.d)) throw new Error(`${at}, Zeile ${i + 1}: „d“ muss ein Datum JJJJ-MM-TT sein.`); });
    const n = normStoff({ list: [{ ...p, id: 'x', gid: '' }] }).list[0];
    return { title: n.title, subject: n.subject || one(title.split(/\s/)[0], 30), group: one(p?.group, 60), sheet: n.sheet, src: n.src, at: n.at, rows: n.rows, notes: n.notes,
      update: p?.update === true, fields: p?.update === true ? p.rows.map(r => Object.keys(r || {})) : null };
  });
}
export const stoffSummary = list => `${list.length} Stoffverteilungspl${list.length === 1 ? 'an' : 'äne'}: ` + list.map(p => p.update ? `${p.title} (Änderung an ${p.rows.length} Zeile${p.rows.length === 1 ? '' : 'n'})` : `${p.title} (${p.rows.filter(r => r.d).length} Termine)`).join(', ');
// Felder, die eine Änderung („update“) setzen darf
export const ROW_FIELDS = ['d', 'w', 'n', 'topic', 'theme', 'notes', 'media', 'off', 'grp', 'st'];
// Zeilen sortieren: mit Datum nach Datum und Stunde, danach die ohne Datum in bisheriger Reihenfolge
export function sortRows(rows) {
  const dated = rows.filter(r => r.d).sort((a, b) => a.d.localeCompare(b.d) || (a.n || 0) - (b.n || 0));
  return [...dated, ...rows.filter(r => !r.d)];
}
// Ausfall (AGENTS.md: die Planung rückt auf den nächsten Termin, alle folgenden verschieben sich): Zeile i entfällt mit Grund,
// ihre Inhalte und die aller folgenden nicht entfallenden Termine rücken je einen Termin weiter; was hinten überläuft,
// kommt als „Datum offen“ ans Ende. Ferien und andere entfallende Termine bleiben, wie sie sind. Liefert neue Zeilen.
const CONTENT = ['topic', 'theme', 'notes', 'media', 'grp'];
export function cancelAndShift(rows, i, reason, count = 1) {
  const out = rows.map(r => ({ ...r }));
  if (!out[i]?.d) throw new Error('Nur Termine mit Datum lassen sich verschieben.');
  const slots = out.map((r, k) => k).filter(k => k >= i && out[k].d && !out[k].off);
  const contents = slots.map(k => Object.fromEntries(CONTENT.map(f => [f, out[k][f]])));
  for (const k of slots) { CONTENT.forEach(f => delete out[k][f]); delete out[k].st; }
  slots.slice(0, count).forEach((k, j) => { out[k].off = reason || 'Ausfall'; if (contents[j]?.theme) out[k].theme = contents[j].theme; });   // was ausfiel, bleibt lesbar
  const free = slots.slice(count);
  contents.forEach((c, j) => {
    const clean = Object.fromEntries(Object.entries(c).filter(([, v]) => v));
    if (free[j] !== undefined) Object.assign(out[free[j]], clean);
    else if (clean.theme || clean.topic) out.push({ id: uid(), ...clean, notes: [clean.notes, 'Durch Ausfall verschoben, neuer Termin offen.'].filter(Boolean).join('\n') });
  });
  return out;
}
// Änderung einspielen: gleiche Zeile = gleiches Datum und gleiche Stunde (bzw. gleiche Projektwoche); nur die genannten Felder
export function applyUpdate(rows, incoming, fields) {
  const out = rows.map(r => ({ ...r }));
  let changed = 0, added = 0;
  incoming.forEach((r, k) => {
    const keys = (fields?.[k] || []).filter(f => ROW_FIELDS.includes(f) && f !== 'd' && f !== 'w' && f !== 'n');
    const hit = out.find(x => (r.d ? x.d === r.d : r.w ? x.w === r.w : false) && (x.n || 0) === (r.n || 0));
    if (hit) { keys.forEach(f => { if (r[f]) hit[f] = r[f]; else delete hit[f]; }); changed++; }
    else { out.push({ ...r }); added++; }
  });
  return { rows: sortRows(out), changed, added };
}

// Zeilen eines Plans an einem Tag (ISO)
export const rowsOn = (p, iso) => (p?.rows || []).filter(r => r.d === iso);
// Kurztext für einen Tag: Themen der Stunden, sonst der Entfallgrund
export function dayText(rows) {
  const th = [...new Set(rows.filter(r => !r.off && r.theme).map(r => r.theme))];
  if (th.length) return th.join(' · ');
  const off = [...new Set(rows.map(r => r.off).filter(Boolean))];
  return off.length ? 'Entfällt: ' + off.join(' · ') : '';
}
// Überthema eines Tages: in der Excel-Datei verbundene Zellen, daher gilt das letzte genannte Überthema weiter
export function topicsByRow(p) {
  let cur = ''; return (p?.rows || []).map(r => { if (r.topic) cur = r.topic; return cur; });
}
