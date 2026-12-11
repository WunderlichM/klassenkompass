// Check-in (seit 2.40.0): alle Check-ins aus den PowerPoint-Vorlagen und Stunden von KWS (Technik und Informatik) –
// Stimmungsbilder 1–5, Material-Check-ins, Entweder–oder und offene Fragen – plus eigene Zeilen. Die Zufallsauswahl
// zieht je nach Einstellung aus einem Typ, aus allen oder abwechselnd Stimmungsbild ↔ Frage (Regel der Lehrkraft:
// „Skala und Fragen-Check-in abwechseln“). Bilder: eigene Zeichnungen aus KWS (06 Bilder/00 Übergreifend/Check-in), als WebP in checkin/.
// js/widgets.js bindet das Objekt ein (Darstellung, Knöpfe, Einstellungen).

import * as store from './store.js';
export const KINDS = {
  skala: { name: 'Stimmungsbild', short: 'Stimmung', hint: 'Skala 1–5 mit Bild' },
  material: { name: 'Mit Material', short: 'Material', hint: 'Tierkarten, Klammerkarten' },
  eo: { name: 'Entweder – oder', short: 'Entweder–oder', hint: '1 Finger = A, 2 Finger = B' },
  frage: { name: 'Offene Frage', short: 'Frage', hint: 'reihum ein Satz' },
  gross: { name: 'Große Gruppe', short: 'Große Gruppe', hint: 'Daumen oder Finger, alle gleichzeitig' },
  eigen: { name: 'Eigene', short: 'Eigene', hint: 'aus den Einstellungen' },
  neun: { name: '9er-Skala (eigene Bilder)', short: '9er-Skala', hint: 'Bild mit Stufen, Zahl zeigen' },   // seit 2.59.0
};
// Auswahl in den Einstellungen bzw. über die Knöpfe am Objekt
export const MODES = {
  wechsel: 'Abwechselnd: Stimmungsbild und Frage',
  alle: 'Alle Typen gemischt',
  skala: 'Nur Stimmungsbilder',
  material: 'Nur mit Material',
  eo: 'Nur Entweder – oder',
  frage: 'Nur offene Fragen',
  fragen: 'Fragen (Entweder – oder und offen)',
  gross: 'Große Gruppe: Daumen, Finger, Entweder – oder',
  eigen: 'Nur eigene',
  neun: 'Nur 9er-Skalen (eigene Bilder)',
};
export const FACH = { alle: 'Technik- und Informatikfragen', technik: 'nur Technikfragen', informatik: 'nur Informatikfragen', keine: 'keine Fachfragen' };

const NUM = 'Nenne deine Zahl von 1 bis 5.', FREE = 'Ein Satz dazu ist freiwillig.';
const S = (id, q, img) => ({ id: 's-' + id, kind: 'skala', q, img: id, how: NUM, note: FREE });
const SKALEN = [
  S('smiley', 'Wie geht es dir heute?'),
  S('grimassen', 'Wie geht es dir heute?'),
  S('werkstatt', 'Wie läuft deine Werkstatt heute?'),
  S('monster', 'Welches Monster bist du heute?'),
  S('lampe', 'Wie hell leuchtest du heute?'),
  S('ballon', 'Wie viel Luft hast du heute?'),
  S('rakete', 'Wie startklar bist du heute?'),
  S('segelboot', 'Wie ist dein Seegang heute?'),
  S('eis', 'Welches Eis bist du heute?'),
  S('pflanzen', 'Wie geht es deiner Pflanze heute?'),
  S('mochi', 'Welcher Mochi bist du heute?'),
  S('getraenke', 'Wie voll ist dein Glas heute?'),
  S('urlaubsziele', 'Welches Urlaubswetter hast du heute?'),
  S('dino', 'Welcher Dino bist du heute?'),
  S('kartoffel', 'Welche Kartoffel bist du heute?'),
  S('katzen', 'Welche Katze bist du heute?'),
  S('kino', 'Welcher Film bist du heute?'),
  S('ladebalken', 'Wie weit bist du geladen?'),
  S('pizza', 'Wie viel Pizza ist heute übrig?'),
  { id: 's-tierbild', kind: 'skala', q: 'Welches Tier bist du heute?', img: 'tierbild', how: 'Such dir eins im Bild aus.', note: 'Jeder sagt sein Tier. ' + FREE },
];
const MATERIAL = [
  { id: 'm-tierkarten', kind: 'material', q: 'Welches Tier bist du heute?', img: 'tierkarten', how: 'Nimm dir eine Karte.', note: 'Alle zeigen ihr Tier. ' + FREE, mat: 'Tierkarten (Druckvorlage im Check-in-Ordner)' },
  { id: 'm-wetter', kind: 'material', q: 'Wie ist dein Wetter heute?', img: 'wetter', how: 'Klemme die Klammer an deine Zahl.', note: 'Alle zeigen gleichzeitig. ' + FREE, mat: 'Wetter-Klammerkarten und Klammern' },
  { id: 'm-akku', kind: 'material', q: 'Wie voll ist dein Akku?', img: 'akku', how: 'Klemme die Klammer an deine Zahl.', note: 'Alle zeigen gleichzeitig. ' + FREE, mat: 'Akku-Klammerkarten und Klammern' },
];
// Große Gruppe (seit 2.57.3, Lehrkraft 11.12.2026: „bei so vielen Schülern … nur kurz mit Daumen hoch und runter oder mit Fingern zeigen“):
// alle antworten gleichzeitig ohne Worte, dauert unter einer Minute
const THUMB = 'Daumen hoch, zur Seite oder runter – alle gleichzeitig.', FING = 'Zeig 1 bis 5 Finger – alle gleichzeitig.', SILENT = 'Ohne Worte, kurz umschauen.';
const G = (id, q, how) => ({ id: 'g-' + id, kind: 'gross', q, how, note: SILENT, img: how === THUMB ? 'daumen' : 'finger' });   // seit 2.57.5 mit Bild statt Emoji (Lehrkraft 11.12.2026)
const GROSS = [
  G('daumen-heute', 'Wie geht es dir heute?', THUMB, '👍'), G('finger-fit', 'Wie fit bist du heute?', FING, '🖐️'), G('daumen-bereit', 'Bereit für heute?', THUMB, '🚦'),
  G('finger-schlaf', 'Wie gut hast du geschlafen?', FING, '😴'), G('finger-akku', 'Wie voll ist dein Akku?', FING, '🔋'), G('daumen-woche', 'Wie läuft deine Woche?', THUMB, '📅'),
  G('finger-vortrag', 'Wie bereit bist du für deinen Vortrag?', FING, '🎤'), G('daumen-wetter', 'Magst du das Wetter heute?', THUMB, '🌦️'), G('finger-hunger', 'Wie hungrig bist du gerade?', FING, '🍎'),
  G('daumen-pc', 'Läuft dein Computer?', THUMB, '💻'), G('finger-thema', 'Wie viel weißt du schon zum Thema?', FING, '📚'), G('daumen-ferien', 'Freust du dich auf die Ferien?', THUMB, '🎄'),
];
// Entweder – oder: [Frage, A, B, Bild A, Bild B] – Bild A ohne Bild B = ein Bild für beide
const EO = [
  ['Würdest du lieber …?', 'das Weltall erkunden', 'die Meere erkunden', 'frage-weltall', 'frage-meer'],
  ['Urlaub – wohin lieber?', 'in die Berge', 'an den Strand', 'frage-berge', 'frage-strand'],
  ['Welche Superkraft lieber?', 'fliegen', 'unsichtbar sein'],
  ['Würdest du lieber …?', 'mit Tieren sprechen', 'alle Sprachen sprechen'],
  ['Für immer …?', 'Sommer', 'Winter'],
  ['Zeitreise – wohin?', 'in die Vergangenheit', 'in die Zukunft'],
  ['Was würdest du lieber bauen?', 'einen Roboter', 'ein Baumhaus'],
  ['Was wärst du lieber?', 'Erfinder', 'Entdecker'],
  ['Was lieber?', 'Hund', 'Katze'],
  ['Was bist du eher?', 'Frühaufsteher', 'Langschläfer'],
  ['Auf dem Rummel lieber?', 'Achterbahn', 'Riesenrad'],
  ['Eine Nacht lieber …?', 'im Zelt', 'im Schloss'],
  ['Was lieber?', 'Pizza', 'Pommes'],
  ['Unterwegs lieber mit …?', 'Fahrrad', 'Skateboard'],
  ['Wohnen lieber …?', 'in einer Stadt unter Wasser', 'in einer Stadt auf dem Mond'],
  ['Als Haustier lieber?', 'Drache', 'Einhorn'],
  ['Draußen lieber …?', 'im Wald', 'am See'],
  ['Lieber selbst …?', 'ein Spiel erfinden', 'ein Spiel spielen'],
  ['Technik: Lieber bearbeiten?', 'Holz', 'Metall', 'frage-holz-metall'],
  ['Technik: Lieber …?', 'sägen', 'schleifen'],
  ['Informatik: Lieber …?', 'ein Spiel programmieren', 'einen Roboter steuern'],
  ['Informatik: Lieber …?', 'mit Blöcken programmieren', 'mit Text programmieren'],
  ['Würdest du lieber …?', 'einen Tag lang Riese sein', 'einen Tag lang winzig sein'],
  ['Würdest du lieber …?', '100 Jahre in die Zukunft reisen', 'zu den Dinosauriern reisen'],
  ['Was lieber?', 'Regen', 'Schnee'],
  ['Was lieber?', 'Berg hochwandern', 'Berg runterrodeln'],
  ['Was lieber?', 'Musik hören', 'Musik machen'],
  ['Lieber erkunden …?', 'eine Höhle', 'einen Dschungel'],
  ['Was lieber?', 'früher Schulschluss', 'später Schulbeginn'],
  ['Lieber reisen mit …?', 'Flugzeug', 'Zug'],
  ['Was lieber?', 'Hörspiel', 'Film'],
  ['Würdest du lieber …?', 'mit einem Delfin schwimmen', 'mit einem Adler fliegen'],
  ['Was wärst du lieber?', 'Astronaut', 'Tiefseeforscher'],
  ['Was lieber?', 'salzig', 'süß'],
  ['Würdest du lieber …?', 'Gedanken lesen', 'in die Zukunft sehen'],
  ['Lieber spielen …?', 'drinnen', 'draußen'],
  ['Würdest du lieber …?', 'auf einem Schiff wohnen', 'in einem Baumhaus wohnen'],
  ['Was lieber?', 'Sonnenaufgang', 'Sonnenuntergang'],
  ['Würdest du lieber …?', 'einen Tag ohne Schwerkraft', 'einen Tag mit Zeitlupe'],
  ['Was lieber?', 'alles selbst bauen', 'alles fertig kaufen'],
  ['Technik: Lieber …?', 'genau anzeichnen', 'schnell sägen'],
  ['Technik: Lieber mit …?', 'Akkuschrauber', 'Hammer'],
  ['Technik: Lieber bauen …?', 'etwas, das fährt', 'etwas, das fliegt'],
  ['Informatik: Lieber …?', 'am Computer arbeiten', 'am Tablet arbeiten'],
  ['Informatik: Lieber …?', 'ein Programm schreiben', 'einen Fehler im Programm suchen'],
];
// Offene Fragen: [Frage, Bild]
const OFFEN = [
  ['Welche Superkraft hättest du gern?', 'frage-superkraft'],
  ['Was würdest du erfinden, wenn du alles bauen könntest?', 'frage-erfinden'],
  ['Welches Tier wärst du gern für einen Tag?', 'frage-tier'],
  ['Wohin würdest du gern einmal reisen?'],
  ['Welchen Beruf würdest du gern einen Tag lang ausprobieren?'],
  ['Was soll ein Roboter für dich erledigen?'],
  ['Welches Essen könntest du jeden Tag essen?'],
  ['Was kannst du gut, das hier vielleicht keiner weiß?'],
  ['Was ist dein Lieblingsgeräusch?'],
  ['Was macht dir heute schon gute Laune?'],
  ['Welches Spiel spielst du gerade am liebsten?'],
  ['Was würdest du mit einem freien Tag machen?'],
  ['Technik: Welches Werkzeug wärst du – und warum?'],
  ['Technik: Was würdest du gern einmal selbst bauen?'],
  ['Informatik: Welche App würdest du gern selbst programmieren?'],
  ['Informatik: Was soll ein Computer in 20 Jahren können?'],
  ['Welches Tier würdest du gern als Haustier haben – auch ein ungewöhnliches?'],
  ['Wenn du ein Jahr lang nur ein Lied hören dürftest – welches?'],
  ['Was würdest du in deinem Traumhaus unbedingt einbauen?'],
  ['Welche Erfindung findest du am genialsten?'],
  ['Worauf freust du dich diese Woche?'],
  ['Welcher Ort auf der Welt ist der schönste, den du kennst?'],
  ['Was würdest du gern einmal lernen?'],
  ['Welches Fahrzeug würdest du gern einmal fahren oder steuern?'],
  ['Wenn du einen Feiertag erfinden dürftest – was würde gefeiert?'],
  ['Was war das Lustigste, das du diese Woche erlebt hast?'],
  ['Welches Wetter magst du am liebsten?'],
  ['Welchen Rekord würdest du gern aufstellen?'],
  ['Wenn du für einen Tag unsichtbar wärst – was würdest du tun?'],
  ['Welche Sportart würdest du gern ausprobieren?'],
  ['Was ist das Beste an der Jahreszeit gerade?'],
  ['Technik: Welche Maschine würdest du gern einmal bedienen?'],
  ['Technik: Was hast du schon einmal repariert oder gebaut?'],
  ['Informatik: Was sollte ein Roboter in der Schule übernehmen?'],
  ['Informatik: Welches Spiel würdest du gern einmal von innen verstehen?'],
];

// Bild für jeden Check-in (seit 2.50.0): Wo keine Zeichnung da ist, steht ein großes Symbol (Emoji) – so hat jeder Check-in ein Bild
const EMO = {
  'fliegen': '🦅', 'unsichtbar sein': '👻', 'mit Tieren sprechen': '🐾', 'alle Sprachen sprechen': '🌍', 'Sommer': '☀️', 'Winter': '❄️',
  'in die Vergangenheit': '🏰', 'in die Zukunft': '🚀', 'einen Roboter': '🤖', 'ein Baumhaus': '🌳', 'Erfinder': '💡', 'Entdecker': '🧭',
  'Hund': '🐶', 'Katze': '🐱', 'Frühaufsteher': '🌅', 'Langschläfer': '😴', 'Achterbahn': '🎢', 'Riesenrad': '🎡', 'im Zelt': '⛺', 'im Schloss': '🏰',
  'Pizza': '🍕', 'Pommes': '🍟', 'Fahrrad': '🚲', 'Skateboard': '🛹', 'in einer Stadt unter Wasser': '🐠', 'in einer Stadt auf dem Mond': '🌙',
  'Drache': '🐉', 'Einhorn': '🦄', 'im Wald': '🌲', 'am See': '🏞️', 'ein Spiel erfinden': '✏️', 'ein Spiel spielen': '🎲', 'sägen': '🪚', 'schleifen': '🧽',
  'ein Spiel programmieren': '🎮', 'einen Roboter steuern': '🤖', 'mit Blöcken programmieren': '🧩', 'mit Text programmieren': '⌨️',
  'einen Tag lang Riese sein': '🦒', 'einen Tag lang winzig sein': '🐜', '100 Jahre in die Zukunft reisen': '🛸', 'zu den Dinosauriern reisen': '🦖',
  'Regen': '🌧️', 'Schnee': '☃️', 'Berg hochwandern': '🥾', 'Berg runterrodeln': '🛷', 'Musik hören': '🎧', 'Musik machen': '🥁', 'eine Höhle': '🦇', 'einen Dschungel': '🦜',
  'früher Schulschluss': '🏃', 'später Schulbeginn': '🛌', 'Flugzeug': '✈️', 'Zug': '🚆', 'Hörspiel': '📻', 'Film': '🎬', 'mit einem Delfin schwimmen': '🐬', 'mit einem Adler fliegen': '🦅',
  'Astronaut': '👩‍🚀', 'Tiefseeforscher': '🤿', 'salzig': '🥨', 'süß': '🍭', 'Gedanken lesen': '🧠', 'in die Zukunft sehen': '🔮', 'drinnen': '🏠', 'draußen': '🌳',
  'auf einem Schiff wohnen': '🚢', 'in einem Baumhaus wohnen': '🌳', 'Sonnenaufgang': '🌅', 'Sonnenuntergang': '🌇', 'einen Tag ohne Schwerkraft': '🪐', 'einen Tag mit Zeitlupe': '🐌',
  'alles selbst bauen': '🔨', 'alles fertig kaufen': '🛒', 'genau anzeichnen': '📏', 'schnell sägen': '🪚', 'Akkuschrauber': '🪛', 'Hammer': '🔨',
  'etwas, das fährt': '🚗', 'etwas, das fliegt': '🛩️', 'am Computer arbeiten': '🖥️', 'am Tablet arbeiten': '📱', 'ein Programm schreiben': '👩‍💻', 'einen Fehler im Programm suchen': '🐞',
  'Holz': '🪵', 'Metall': '🔩',
};
// offene Fragen: Stichwort in der Frage → Symbol (erstes passendes)
const EMO_Q = [[/Superkraft/, '🦸'], [/erfinden|Erfindung/, '💡'], [/Tier|Haustier/, '🐾'], [/reisen|Ort auf der Welt/, '🗺️'], [/Beruf/, '👷'], [/Roboter/, '🤖'], [/Essen/, '🍝'],
  [/kannst du gut/, '⭐'], [/geräusch/i, '👂'], [/gute Laune|Lustigste/, '😄'], [/Spiel/, '🎮'], [/freien Tag/, '🏖️'], [/Werkzeug/, '🧰'], [/bauen|gebaut|repariert/, '🔧'], [/App|programmieren/, '📱'],
  [/Computer/, '💻'], [/Lied/, '🎵'], [/Traumhaus/, '🏡'], [/freust/, '🎉'], [/lernen/, '📚'], [/Fahrzeug/, '🏎️'], [/Feiertag/, '🎈'], [/Wetter/, '🌦️'], [/Rekord/, '🏆'],
  [/unsichtbar/, '👻'], [/Sportart/, '⚽'], [/Jahreszeit/, '🍂'], [/Maschine/, '⚙️'], [/Wochenende/, '🌞']];
const emoQ = q => EMO_Q.find(([re]) => re.test(q))?.[1] || '💬';
const EO_HOW = '1 Finger = A, 2 Finger = B.', OPEN_HOW = 'Reihum ein Wort oder ein Satz.', OPEN_NOTE = '„Weiter“ sagen ist erlaubt.';
// „Technik: …“ → Fach technik, Text ohne Vorsatz
const fachOf = q => { const m = /^(Technik|Informatik):\s*/.exec(q); return m ? [m[1].toLowerCase(), q.slice(m[0].length)] : ['', q]; };
const slug = t => t.toLocaleLowerCase('de').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

export const ALL = [
  ...SKALEN, ...MATERIAL, ...GROSS,
  ...EO.map(([q0, a, b, ia, ib]) => { const [fach, q] = fachOf(q0); return { id: 'e-' + slug(a + ' ' + b), kind: 'eo', q, a, b, imgA: ib ? ia : '', imgB: ib || '', img: ia && !ib ? ia : '', emoA: ib ? '' : EMO[a] || '🅰️', emoB: ib ? '' : EMO[b] || '🅱️', fach, how: EO_HOW, note: FREE }; }),
  ...OFFEN.map(([q0, img]) => { const [fach, q] = fachOf(q0); return { id: 'f-' + slug(q), kind: 'frage', q, img: img || '', emo: img ? '' : emoQ(q), fach, how: OPEN_HOW, note: OPEN_NOTE }; }),
];
export const imgUrl = name => `checkin/${name}.webp`;
export const isOwnImg = name => /^img_[0-9a-f]{20}$/.test(name || '');   // Bild im Konto (9er-Skalen, seit 2.59.0)
export const IMAGES = [...new Set(ALL.flatMap(c => [c.img, c.imgA, c.imgB]).filter(Boolean))].map(imgUrl);

// Eigene Check-ins aus den Einstellungen: je Zeile einer; „Frage | A | B“ oder „A oder B?“ ergibt Entweder – oder
export function ownList(text) {
  const out = [];
  for (const raw of String(text ?? '').split(/\n/).map(l => l.trim()).filter(Boolean).slice(0, 60)) {
    const l = raw.slice(0, 160), parts = l.split('|').map(x => x.trim()).filter(Boolean);
    const id = 'o-' + slug(l);
    if (parts.length >= 3) out.push({ id, kind: 'eigen', eo: true, q: parts[0], a: parts[1], b: parts[2], emoA: EMO[parts[1]] || '🅰️', emoB: EMO[parts[2]] || '🅱️', how: EO_HOW, note: FREE });
    else if (parts.length === 2) out.push({ id, kind: 'eigen', eo: true, q: 'Was lieber?', a: parts[0], b: parts[1], emoA: EMO[parts[0]] || '🅰️', emoB: EMO[parts[1]] || '🅱️', how: EO_HOW, note: FREE });
    else out.push({ id, kind: 'eigen', q: l, emo: emoQ(l), how: OPEN_HOW, note: OPEN_NOTE });
  }
  return out;
}

const modeOf = w => (MODES[w.mode] ? w.mode : 'wechsel');
const fachOk = (w, c) => !c.fach || (w.fach || 'alle') === 'alle' || w.fach === c.fach;
// Alle Check-ins, die zur Einstellung passen (ohne Wechsel-Logik)
// Eigene Bilder-Skalen aus dem Konto (seit 2.59.0, Lehrkraft 11.12.2026): Bild mit 9 (bzw. n) Stufen
export const neunList = () => (store.get().ci9 || []).map(x => ({ id: 'n-' + x.id, kind: 'neun', q: x.q || 'Wie fühlst du dich heute?', img: x.img, how: `Zeig deine Zahl von 1 bis ${x.n || 9} – alle gleichzeitig.`, note: FREE }));
export function pool(w, kinds) {
  const m = modeOf(w), own = [...ownList(w.own), ...neunList()];
  const want = kinds || (m === 'alle' || m === 'wechsel' ? ['skala', 'neun', 'material', 'gross', 'eo', 'frage', 'eigen'] : m === 'fragen' ? ['eo', 'frage', 'eigen'] : m === 'gross' ? ['gross', 'eo'] : [m]);
  const noMat = m === 'wechsel' && !kinds;   // Material nur, wenn ausdrücklich gewählt (Karten müssen bereitliegen)
  return [...ALL, ...own].filter(c => want.includes(c.kind) && fachOk(w, c) && !(noMat && c.kind === 'material'));
}
export const byId = (w, id) => ALL.find(c => c.id === id) || ownList(w.own).find(c => c.id === id) || neunList().find(c => c.id === id) || null;
const sideOf = c => (c.kind === 'skala' || c.kind === 'material' || c.kind === 'gross' || c.kind === 'neun' ? 'stimmung' : 'frage');

// Nächster Check-in: zufällig, bei „abwechselnd“ von der anderen Seite als zuletzt, ohne Wiederholung, bis alle dran waren
export function next(w) {
  const m = modeOf(w), cur = byId(w, w.cur);
  let list = pool(w);
  if (m === 'wechsel') {
    const want = cur ? (sideOf(cur) === 'stimmung' ? 'frage' : 'stimmung') : Math.random() < 0.5 ? 'stimmung' : 'frage';
    const side = list.filter(c => sideOf(c) === want);
    if (side.length) list = side;
  }
  if (!list.length) return { pick: null, reset: false };
  const used = new Set(Array.isArray(w.used) ? w.used : []);
  let fresh = w.noRepeat === false ? list : list.filter(c => !used.has(c.id) && c.id !== w.cur);
  let reset = false;
  if (!fresh.length) { fresh = list.filter(c => c.id !== w.cur); reset = w.noRepeat !== false; if (!fresh.length) fresh = list; }
  return { pick: fresh[Math.floor(Math.random() * fresh.length)], reset, ids: new Set(list.map(c => c.id)) };
}
// Noch nicht gezogene im Topf (für die Anzeige „noch 12 von 45“)
export function left(w) {
  const list = pool(w), used = new Set(Array.isArray(w.used) ? w.used : []);
  return { left: list.filter(c => !used.has(c.id)).length, total: list.length };
}
