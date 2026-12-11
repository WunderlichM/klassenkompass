// Zusammenführen zweier Stände (seit 2.34.0, js/account.js): Grundlage ist der zuletzt gemeinsame Stand (base).
// Was nur eine Seite seit base geändert hat, wird übernommen – je Feld, Listen mit Kennung (id) je Eintrag.
// Ein echter Konflikt ist nur dasselbe Feld, auf beiden Seiten unterschiedlich geändert. Ausnahmen ohne Rückfrage:
// – Auswahl je Gerät (aktive Lerngruppe, Hallenplan, Quiz-Klasse …): es gilt die Auswahl dieses Geräts.
// – Bildschirm: es gilt die Fassung dieses Geräts (zuletzt getippt); die Ruhe-Welt-Zähler nach Zeitstempel (keepCalm).
// Rein (ohne Browser), damit tools/merge-test.mjs es prüfen kann.

export const DEVICE_PATHS = ['schema', 'welcomed', 'active', 'technik.activeId', 'sport.activeId', 'sport.activeHall', 'quiz.activeClassId', 'quiz.activeSetId'];
// „Heute nicht da“ (absent, seit 2.61.0): auf beiden Geräten gleichzeitig anders gesetzt – ohne Rückfrage, dieses Gerät gilt
const LOCAL_WINS = p => DEVICE_PATHS.includes(p) || p === 'screen' || p.startsWith('screen.') || p.startsWith('screen[') || p === 'absent' || p.startsWith('absent.') || p === 'inboxKey' || p.startsWith('inboxKey.');

const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const hasId = x => isObj(x) && (typeof x.id === 'string' || typeof x.id === 'number');
const isIdList = a => Array.isArray(a) && a.every(hasId) && new Set(a.map(x => x.id)).size === a.length;

export function merge3(base, local, remote) {
  const conflicts = [];
  const data = m(base, local, remote, '', conflicts);
  return { data, conflicts: conflicts.filter(p => !LOCAL_WINS(p)) };
}

function m(b, l, r, path, out) {
  if (same(l, r)) return l;
  if (same(l, b)) return r;
  if (same(r, b)) return l;
  if (DEVICE_PATHS.includes(path)) return l;
  if (isObj(l) && isObj(r)) return mObj(isObj(b) ? b : {}, l, r, path, out);
  if (isIdList(l) && isIdList(r) && (b === undefined || isIdList(b))) return mList(b || [], l, r, path, out);
  out.push(path || '(alles)');
  return l;   // vorläufig: eigene Fassung
}

function mObj(b, l, r, path, out) {
  const res = {};
  for (const k of new Set([...Object.keys(r), ...Object.keys(l)])) {
    const p = path ? path + '.' + k : k, inL = k in l, inR = k in r, inB = k in b;
    if (inL && inR) res[k] = m(b[k], l[k], r[k], p, out);
    else if (inR) { if (!(inB && same(r[k], b[k]))) res[k] = r[k]; }       // hier entfernt → bleibt weg, außer drüben geändert
    else if (!(inB && same(l[k], b[k]))) res[k] = l[k];
  }
  return res;
}

function mList(b, l, r, path, out) {
  const bm = new Map(b.map(x => [x.id, x])), lm = new Map(l.map(x => [x.id, x])), rm = new Map(r.map(x => [x.id, x]));
  const ids = a => a.map(x => x.id);
  // Reihenfolge: hat nur diese Seite umsortiert, gilt ihre – sonst die aus dem Konto
  const [first, second] = same(ids(r), ids(b)) ? [l, r] : [r, l];
  const res = [], done = new Set();
  for (const x of [...first, ...second]) {
    const id = x.id; if (done.has(id)) continue; done.add(id);
    const lx = lm.get(id), rx = rm.get(id), bx = bm.get(id);
    if (lx && rx) res.push(m(bx, lx, rx, `${path}[${id}]`, out));
    else { const one = lx || rx; if (bx === undefined || !same(one, bx)) res.push(one); }   // neu, oder drüben gelöscht, hier geändert
  }
  return res;
}

// Ruhe-Welt: Anzahl (cn) und letzte Flucht (cfled) gelten nach Zeitstempel (cat) – der neueste Stand gewinnt.
// Ändert target (Bildschirm) direkt; sources sind weitere Bildschirm-Stände.
export function keepCalm(target, ...sources) {
  if (!target?.widgets) return target;
  for (const w of target.widgets) {
    if (w.type !== 'calm') continue;
    for (const s of sources) {
      const o = s?.widgets?.find(x => x.id === w.id && x.type === 'calm');
      if (o && (Number(o.cat) || 0) > (Number(w.cat) || 0)) { w.cn = o.cn; w.cfled = o.cfled; w.cat = o.cat; }
    }
  }
  return target;
}
