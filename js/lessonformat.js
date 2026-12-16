// Format der Stunden (lessons) – ohne Browser lesbar (seit 2.61.0). Die App (js/lessons.js) liest damit den Import,
// tools/import-check.mjs prüft damit eine Stunde.kk.json vorab mit denselben Regeln und nennt Fehler und Hinweise.
// Beschreibung der Felder: docs/IMPORT.md (Abschnitt „Stunden“).
import { looseJson } from './importformat.js';

// Phasenarten: Name, Folienart (Farbe wie in der POTM: info blau, allg grün, auftrag terrakotta), Felder, Standardminuten, Timer
export const KINDS = {
  ankommen: { label: 'Ankommen', fam: 'allg', fields: { must: 'Schritte' }, block: 'ankommen', min: 3, timer: 'none', imgs: 2, slide: true },
  angebot: { label: 'Heute im Angebot', fam: 'allg', fields: {}, min: 2, timer: 'none', slide: true },
  checkin: { label: 'Check-in', fam: 'allg', fields: { must: 'Frage (leer = Check-in zufällig; Entweder – oder: Zeilen „A …“ und „B …“)', extra: 'Hinweis, z. B. „Reihum ein Satz“' }, min: 3, timer: 'none', imgs: 2 },
  text: { label: 'Impuls / Erklärung', fam: 'info', fields: { must: 'Text (eine Zeile je Punkt)' }, min: 5, timer: 'none', imgs: 2, slide: true },
  vorarbeit: { label: 'Vor der praktischen Arbeit', fam: 'allg', fields: { must: 'Schritte' }, block: 'vorarbeit', min: 3, timer: 'none', imgs: 3, slide: true },
  arbeit: { label: 'Arbeitsphase', fam: 'auftrag', fields: { must: 'Pflicht', extra: 'Zusatz', material: 'Material und Werkzeug', help: 'Hilfe' }, min: 30, timer: 'egg' },
  kurztest: { label: 'Kurztest', fam: 'auftrag', fields: { must: 'Auftrag' }, min: 15, timer: 'circle' },
  vortrag: { label: 'Vortrag', fam: 'auftrag', fields: { must: 'Auftrag', extra: 'Zufallszahl für die Reihenfolge, z. B. „1–12“ (optional)' }, min: 5, timer: 'circle' },
  aufraeumen: { label: 'Aufräumen + Dienste', fam: 'allg', fields: { must: 'Aufräumen', extra: 'Dienste' }, block: 'aufraeumen', min: 15, timer: 'circle' },
  gruppen: { label: 'Gruppen einteilen', fam: 'allg', fields: {}, min: 3, timer: 'none' },   // seit 2.52.0: Objekt Lerngruppe (Tische bzw. Teams, fehlt heute)
  quiz: { label: 'Kartenquiz / Jeopardy', fam: 'allg', fields: {}, min: 8, timer: 'none', slide: true },
  abschluss: { label: 'Abschluss', fam: 'allg', fields: { must: 'Eigene Reflexionsfragen, optional (eine Zeile je Karte) – am Beamer zuerst immer „Arbeitsübersicht eintragen“, die Fragen mit dem Pfeil', extra: 'Antwortform, z. B. „Erst still denken – dann Finger zeigen.“' }, min: 5, timer: 'none', imgs: 2, slide: true },
  pause: { label: 'Pause', fam: 'info', fields: { must: 'Hinweis (optional, kurz)' }, min: 15, timer: 'circle', imgs: 1 },
  // Bildfolien der POTM (seit 2.43.0) – ganze Bühne wie die Folie, ohne Timer und Ablauf
  wiederholung: { label: 'Wiederholung A–D', fam: 'allg', fields: { must: 'Frage', extra: 'Antworten A–D (eine Zeile je Karte)' }, min: 5, timer: 'none', imgs: 4, slide: true },
  werkstueck: { label: 'Werkstück heute', fam: 'info', fields: { must: 'Arbeitsfolge (eine Zeile je Schritt)', extra: 'Maße und Hinweise (unter dem Bild)' }, min: 3, timer: 'none', imgs: 1, slide: true },
  heft: { label: 'Hilfeheft-Seite', fam: 'info', fields: { must: 'Schritte aus dem Hilfeheft, z. B. „3“, „3–5“ oder „0“ für die Titelseite (leer = alle Schritte)' }, min: 3, timer: 'none', slide: true },   // seit 2.80.0
  bild: { label: 'Erklärbild / Tafelbild / Bildfolge', fam: 'info', fields: { must: 'Text (optional; je Bild eine Zeile = Bildfolge)' }, min: 5, timer: 'none', imgs: 4, slide: true },
  // seit 2.45.0: Frage mit Lösung per Klick (POTM 17 Wiederholung, 19 Abschluss – Methode)
  // seit 2.58.0 für Sport: Spiel oder Station mit Hallenplan und Regeln als Folie (Lehrkraft 11.12.2026)
  spiel: { label: 'Spiel / Station (Hallenplan)', fam: 'auftrag', fields: { must: 'Ablauf und Regeln in Stichpunkten (leer = Regeln des Hallenplans)', extra: 'Variation oder Hinweis (optional)' }, min: 10, timer: 'circle' },
  frage: { label: 'Frage mit Lösung', fam: 'allg', fields: { must: 'Fragen (Lösung in eigener Zeile mit → davor)', extra: 'Antwortform, z. B. „Erst still denken – dann Finger zeigen.“' }, min: 5, timer: 'none', imgs: 4, slide: true },
};

// Felder, die der Import kennt. Alles andere wird still übergangen – der Check nennt es (meist ein Tippfehler).
export const LESSON_FIELDS = ['date', 'group', 'gruppe', 'title', 'start', 'follow', 'size', 'folder', 'phases'];
export const PHASE_FIELDS = ['kind', 'title', 'min', 'must', 'extra', 'material', 'help', 'timer', 'set', 'part', 'note', 'url', 'imgs', 'img', 'cur', 'build', 'sol', 'grid', 'view', 'hall'];
// Felder, die nur bei bestimmten Phasenarten etwas bewirken
const ONLY = { set: ['quiz', 'heft'], part: ['quiz'], cur: ['werkstueck', 'bild', 'text'], build: ['bild', 'text'], sol: ['wiederholung'], grid: ['bild'], view: ['gruppen'], hall: ['spiel'] };
const FOLDER_RE = /^https:\/\/\S{4,400}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/, HM_RE = /^\d{1,2}:\d{2}$/;
const DATA_RE = /^data:image\/(png|jpe?g|webp|gif);base64,/, POTM_RE = /^potm:[a-z0-9_]{1,40}$/, IMGID_RE = /^img_[0-9a-f]{20}$/;
const LIMITS = { title: 60, must: 1600, extra: 1600, material: 800, help: 800, note: 800 };
const norm = s => String(s || '').toLocaleLowerCase('de').trim();
const join = v => (Array.isArray(v) ? v.join('\n') : v);
const hm = s => String(s || '').replace(/^(\d):/, '0$1:');

// Liest Stunden aus Text (JSON mit „lessons“, eine nackte Liste oder eine einzelne Stunde).
// ctx (alles optional): groups [{ id, name }], sets / boards / halls (Titel, die es gibt), knownImg(id) → bool.
// Ergebnis: { lessons, errors, warnings } – bei Fehlern wirft die Funktion (wie bisher der Import der App).
export function readLessons(text, ctx = {}) {
  const r = checkLessons(text, ctx);
  if (r.errors.length) throw new Error(r.errors[0]);
  return r;
}
export function checkLessons(text, ctx = {}) {
  const errors = [], warnings = [], lessons = [];
  let raw;
  try { raw = typeof text === 'string' ? looseJson(text) : text; } catch (e) { return { lessons, errors: [e.message || 'Kein gültiges JSON.'], warnings }; }
  const arr = Array.isArray(raw) ? raw : Array.isArray(raw?.lessons) ? raw.lessons : raw?.phases ? [raw] : null;
  if (!arr?.length) return { lessons, errors: ['Keine Stunden gefunden („lessons“: [ … ]).'], warnings };
  if (arr.length > 60) warnings.push(`${arr.length} Stunden – übernommen werden nur die ersten 60.`);
  const list = ctx.groups || [], has = (names, v) => !names || names.some(n => norm(n) === norm(v));
  arr.slice(0, 60).forEach((x, i) => {
    const at = `Stunde ${i + 1}${x?.title ? ` („${String(x.title).slice(0, 40)}“)` : ''}`;
    if (!x || typeof x !== 'object') { errors.push(`${at}: ist kein Objekt.`); return; }
    // seit 2.68.0: Eintrag ohne Phasen, aber mit „folder“ = nur den Ordnerlink einer vorhandenen Stunde nachtragen
    // (gleiche Lerngruppe und gleiches Datum); die Stunde selbst bleibt unverändert (Lehrkraft 12.12.2026).
    const noPhases = !Array.isArray(x.phases) || !x.phases.length;
    if (noPhases && x.folder) {
      Object.keys(x).filter(k => !LESSON_FIELDS.includes(k)).forEach(k => warnings.push(`${at}: unbekanntes Feld „${k}“ wird übergangen.`));
      const f = String(x.folder).trim(), gname = x.group ?? x.gruppe, gn = norm(gname);
      if (!DATE_RE.test(String(x.date || ''))) { errors.push(`${at}: Ordnerlink nachtragen braucht ein Datum (JJJJ-MM-TT).`); return; }
      if (!gn) { errors.push(`${at}: Ordnerlink nachtragen braucht die Lerngruppe („group“).`); return; }
      if (!FOLDER_RE.test(f)) { errors.push(`${at}: „folder“ ist kein https-Link.`); return; }
      const g = list.find(y => norm(y.name) === gn) || list.find(y => norm(y.name).includes(gn));
      if (ctx.groups && !g) warnings.push(`${at}: Lerngruppe „${gname}“ gibt es nicht – der Ordnerlink wird übergangen.`);
      lessons.push({ _folderOnly: true, date: String(x.date), _gid: g?.id || '', _group: gname || '', title: x.title, folder: f, phases: [], _min: 0 });
      return;
    }
    if (noPhases) { errors.push(`${at}: „phases“ fehlt.`); return; }
    Object.keys(x).filter(k => !LESSON_FIELDS.includes(k)).forEach(k => warnings.push(`${at}: unbekanntes Feld „${k}“ wird übergangen.`));
    if (!DATE_RE.test(String(x.date || ''))) (x.date ? errors : warnings).push(`${at}: Datum „${x.date ?? ''}“ ${x.date ? 'ist nicht im Format JJJJ-MM-TT' : 'fehlt – die Stunde steht dann ohne Datum in der Liste'}.`);
    if (x.start && !HM_RE.test(String(x.start))) errors.push(`${at}: Beginn „${x.start}“ ist nicht im Format HH:MM.`);
    if (!x.start) warnings.push(`${at}: kein Beginn („start“) – der Ablauf zeigt dann keine Uhrzeiten.`);
    const gname = x.group ?? x.gruppe, gn = norm(gname);
    const g = gn ? list.find(y => norm(y.name) === gn) || list.find(y => norm(y.name).includes(gn)) : null;
    if (!gn) warnings.push(`${at}: keine Lerngruppe („group“).`);
    else if (ctx.groups && !g) warnings.push(`${at}: Lerngruppe „${gname}“ gibt es nicht – die Stunde bleibt ohne Lerngruppe.`);
    if (x.folder && !FOLDER_RE.test(String(x.folder).trim())) warnings.push(`${at}: „folder“ ist kein https-Link und wird übergangen.`);
    const phases = [];
    x.phases.forEach((p, k) => {
      const pat = `${at}, Phase ${k + 1}`, K = KINDS[p?.kind];
      if (!K) { errors.push(`${pat}: unbekannte Art „${p?.kind}“ (erlaubt: ${Object.keys(KINDS).join(', ')}).`); return; }
      Object.keys(p).filter(f => !PHASE_FIELDS.includes(f) && f !== 'id').forEach(f => warnings.push(`${pat} (${p.kind}): unbekanntes Feld „${f}“ wird übergangen.`));
      Object.entries(ONLY).forEach(([f, kinds]) => { if (p[f] !== undefined && p[f] !== null && p[f] !== '' && !kinds.includes(p.kind)) warnings.push(`${pat} (${p.kind}): „${f}“ wirkt nur bei ${kinds.join(', ')}.`); });
      ['must', 'extra', 'material', 'help'].forEach(f => { if (p[f] && !(f in K.fields) && !(p.kind === 'arbeit')) warnings.push(`${pat} (${p.kind}): „${f}“ wird bei dieser Art nicht gezeigt.`); });
      Object.entries(LIMITS).forEach(([f, n]) => { const v = join(p[f]); if (typeof v === 'string' && v.length > n) warnings.push(`${pat}: „${f}“ hat ${v.length} Zeichen, gekürzt auf ${n}.`); });
      if (p.min !== undefined && !(Number(p.min) >= 0 && Number(p.min) <= 240)) warnings.push(`${pat}: „min“ = ${p.min} liegt nicht zwischen 0 und 240.`);
      if (p.timer && !['egg', 'circle', 'none'].includes(p.timer)) warnings.push(`${pat}: Timer „${p.timer}“ unbekannt (egg, circle, none).`);
      if (p.url && !/^https:\/\/\S+$/.test(String(p.url).trim())) warnings.push(`${pat}: „url“ ist kein https-Link und wird übergangen.`);
      // „cur“ zählt im Import ab 1 (wie die Schritte im Werkstück). Bei Bild/Impuls schaltet cur ≥ 1 (oder build: true)
      // „Stück für Stück“ ein – cur: 0 schaltet es AUS (bis 2.60 stand in docs/IMPORT.md fälschlich cur: 0).
      if (['bild', 'text'].includes(p.kind) && (p.cur === 0 || p.cur === '0') && p.build === undefined) warnings.push(`${pat} (${p.kind}): „cur: 0“ schaltet „Stück für Stück“ AUS. Zum Einschalten „build: true“ (oder cur: 1).`);
      if (p.kind === 'werkstueck' && (p.cur === 0 || p.cur === '0')) warnings.push(`${pat}: „cur“ zählt ab 1 (1 = erster Schritt) – 0 markiert keinen Schritt.`);
      if (p.kind === 'quiz') {
        if (!p.set) warnings.push(`${pat}: Quiz ohne „set“ – es startet kein Fragensatz.`);
        else if ((ctx.sets || ctx.boards) && !has([...(ctx.sets || []), ...(ctx.boards || [])], p.set)) warnings.push(`${pat}: Fragensatz oder Spielbrett „${p.set}“ ist nicht bekannt – vorher importieren.`);
      }
      if (p.kind === 'heft' && p.set && ctx.hefte && !has(ctx.hefte, p.set)) warnings.push(`${pat}: Hilfeheft „${p.set}“ ist nicht bekannt – vorher importieren.`);
      if (p.kind === 'spiel' && p.hall && ctx.halls && !has(ctx.halls, p.hall)) warnings.push(`${pat}: Hallenplan „${p.hall}“ ist nicht bekannt.`);
      const imgs = (Array.isArray(p.imgs) ? p.imgs : p.img ? [p.img] : []).map(v => String(v || ''));
      if (imgs.length > (K.imgs || 0)) warnings.push(`${pat} (${p.kind}): ${imgs.length} Bild(er), diese Art zeigt höchstens ${K.imgs || 0}.`);
      imgs.slice(0, K.imgs || 0).forEach((v, j) => {
        if (!v) return;
        if (POTM_RE.test(v)) { if (ctx.knownImg && !ctx.knownImg(v)) warnings.push(`${pat}: Bild „${v}“ gibt es in der App nicht (img/potm).`); }
        else if (DATA_RE.test(v)) { if (v.length > 2.8e6) warnings.push(`${pat}: Bild ${j + 1} ist sehr groß (${Math.round(v.length / 1e6 * 10) / 10} MB als Text).`); }
        else if (!IMGID_RE.test(v)) warnings.push(`${pat}: Bild ${j + 1} ist weder data:-URL noch potm:-Name und wird übergangen.`);
      });
      phases.push({ ...p, min: p.min ?? K.min, must: join(p.must), extra: join(p.extra), material: join(p.material), help: join(p.help),
        // Bilder als data:-URL oder Kennung; „sol“ als Buchstabe A–D, „cur“ als Nummer des Schritts (ab 1)
        imgs: imgs.slice(0, K.imgs || 0),
        sol: typeof p.sol === 'string' ? 'ABCD'.indexOf(p.sol.trim().toUpperCase()) : p.sol ?? -1,
        cur: p.build === true && ['bild', 'text'].includes(p.kind) ? 0 : p.build === false ? -1 : Number.isFinite(Number(p.cur)) && p.cur !== null && p.cur !== '' ? Number(p.cur) - 1 : -1 });
    });
    const total = phases.reduce((a, p) => a + (Number(p.min) || 0), 0);
    lessons.push({ date: String(x.date || ''), _gid: g?.id || '', _group: gname || '', title: x.title, start: hm(x.start), follow: x.follow !== false,
      ...(x.size ? { size: x.size } : {}), ...(x.folder ? { folder: String(x.folder).trim() } : {}), phases, _min: total });
  });
  return { lessons, errors, warnings };
}
// Zeilen für die Vorschau bzw. den Check: „2027-01-14 · 6ab · Technik · Schaufelrad … · 13 Phasen · 90 min · 07:50–09:20“
export function lessonSummary(l) {
  if (l._folderOnly) return [l.date, l._group || 'ohne Lerngruppe', 'nur Ordnerlink nachtragen'].join(' · ');
  let end = '';
  if (HM_RE.test(l.start)) { const [h, m] = l.start.split(':').map(Number), t = h * 60 + m + l._min; end = `–${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; }
  return [l.date || 'ohne Datum', l._group || 'ohne Lerngruppe', l.title || 'Stunde', `${l.phases.length} Phasen`, `${l._min} min`, l.start ? l.start + end : ''].filter(Boolean).join(' · ');
}
