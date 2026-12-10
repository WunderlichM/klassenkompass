// Werkzeugbilder für die Auftragskarte (seit 2.39.0): Zu jeder Zeile unter „Material“ sucht die App anhand des
// Wortlauts ein passendes Bild (z. B. „Halbrundfeile“ → Feile). Eigene Zeichnungen im Stil der Hilfehefte Technik
// (flach, Holz in Beige, Stahl in Grau, Kanten in Dunkelblau). Fachliche Details:
//   Feinsäge  – Rücken oben, Zähne unten, auf Stoß: die Zahnspitzen zeigen vom Griff weg.
//   Laubsäge  – Zähne zeigen zum Griff und vom Bügel weg (Fehler vom 12.11.2026 nicht wiederholen).
//   Raspel    – einzeln gehauene Zähne (Punkte); Feile – gekreuzte Hiebe (feine Linien).
// match(text) → Schlüssel oder ''; svg(key) → <svg>; ohne Treffer zeigt die Karte das Kistensymbol.

const NAVY = '#1b365d', STEEL = '#a7b1bc', STEEL_D = '#6b7683', STEEL_L = '#d5dbe2', WOOD = '#e7ce9f', WOOD_D = '#c99a5b', HANDLE = '#b4733a', HANDLE_D = '#8a5426', RED = '#c62828', AMBER = '#f2a900';
const S = `stroke="${NAVY}" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"`;

// Heft (Holzgriff) mit Zwinge, links der Werkzeugspitze; x0 = Beginn der Zwinge
const heft = (x0, y = 40) => `<path d="M${x0} ${y - 5}h-5v10h5z" fill="${STEEL_L}" ${S}/><path d="M${x0 - 5} ${y - 7}c-8 -2 -18 -3 -26 -2c-3 1 -5 4 -5 9s2 8 5 9c8 1 18 0 26 -2z" fill="${HANDLE}" ${S}/><path d="M${x0 - 30} ${y - 3}h20" stroke="${HANDLE_D}" stroke-width="1" opacity=".6"/>`;

function dots(x0, x1, y0, y1, step = 4) {
  let d = '';
  for (let y = y0, r = 0; y <= y1; y += 3.2, r++) for (let x = x0 + (r % 2) * step / 2; x <= x1; x += step) d += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r=".75"/>`;
  return `<g fill="${STEEL_D}">${d}</g>`;
}
function hatch(x0, x1, y0, y1, step = 2.6) {
  let d = '';
  for (let x = x0; x <= x1; x += step) { d += `M${x.toFixed(1)} ${y0}l3 ${y1 - y0}`; d += `M${(x + 3).toFixed(1)} ${y0}l-3 ${y1 - y0}`; }
  return `<path d="${d}" stroke="${STEEL_D}" stroke-width=".45" opacity=".8"/>`;
}

const ART = {
  raspel: () => `${heft(44)}<path d="M44 33h58c6 0 12 3 14 7c-2 4 -8 7 -14 7h-58z" fill="${STEEL}" ${S}/>${dots(48, 108, 36, 44)}`,
  feile: () => `${heft(44)}<path d="M44 34h60c5 0 10 3 12 6c-2 3 -7 6 -12 6h-60z" fill="${STEEL_L}" ${S}/>${hatch(47, 106, 35, 45)}`,
  feinsaege: () => {
    // Blatt mit Rücken, Griff rechts; Zähne unten mit der Spitze nach links (vom Griff weg, Schnitt auf Stoß)
    let t = 'M10 56';
    for (let x = 10; x < 86; x += 4) t += `l1 4l3 -4`;
    return `<path d="M10 28h76v28h-76z" fill="${STEEL_L}" ${S}/><path d="${t}" fill="${STEEL_L}" ${S}/><path d="M8 24h82v7h-82z" fill="${NAVY}"/>
      <path d="M86 26c6 -2 14 -2 20 2c5 4 7 12 5 20c-2 7 -7 12 -13 13l-12 -2z" fill="${HANDLE}" ${S}/><path d="M94 34c4 0 7 3 7 7s-3 7 -7 7c-3 0 -4 -3 -4 -7s1 -7 4 -7z" fill="#fff" ${S}/>`;
  },
  laubsaege: () => {
    // Bügel oben, Blatt unten, Griff rechts in Verlängerung des Blatts; Zähne unten (vom Bügel weg), Spitzen zum Griff
    let t = '';
    for (let x = 16; x < 88; x += 3) t += `M${x} 58l2.4 2.6l.6 -2.6`;
    return `<path d="M14 58v-38c0 -4 2 -6 6 -6h64c4 0 6 2 6 6v38" fill="none" stroke="${STEEL_D}" stroke-width="4" stroke-linecap="round"/>
      <path d="M14 58h76" stroke="${NAVY}" stroke-width="1.2"/><path d="${t}" fill="none" stroke="${NAVY}" stroke-width=".6"/>
      <path d="M90 54h4c8 -1 18 -1 22 1c2 1 2 5 0 6c-4 2 -14 2 -22 1h-4z" fill="${HANDLE}" ${S}/><circle cx="14" cy="58" r="2.4" fill="${STEEL}" ${S}/><circle cx="90" cy="58" r="2.4" fill="${STEEL}" ${S}/>`;
  },
  schraubstock: () => `<path d="M20 64h80v8h-80z" fill="${STEEL_D}" ${S}/><path d="M26 34h30v30h-30z" fill="#3e6fa0" ${S}/><path d="M64 34h30v30h-30z" fill="#3e6fa0" ${S}/>
    <path d="M26 26h30v8h-30zM64 26h30v8h-30z" fill="${WOOD}" ${S}/><path d="M56 48h8" stroke="${STEEL_D}" stroke-width="4"/>
    <path d="M94 50h18" stroke="${STEEL_D}" stroke-width="3" stroke-linecap="round"/><path d="M112 38v24" stroke="${NAVY}" stroke-width="3" stroke-linecap="round"/><circle cx="112" cy="38" r="3" fill="${RED}" ${S}/><circle cx="112" cy="62" r="3" fill="${RED}" ${S}/>`,
  zwinge: () => `<path d="M30 10h6v62h-6z" fill="${STEEL}" ${S}/><path d="M36 10h40v8h-40z" fill="${STEEL}" ${S}/><path d="M66 18h10v6h-10z" fill="${STEEL_D}" ${S}/>
    <path d="M36 44h40v8h-40z" fill="${STEEL}" ${S}/><path d="M71 30v14" stroke="${STEEL_D}" stroke-width="2.4"/><path d="M66 26h10v4h-10z" fill="${STEEL_D}" ${S}/>
    <path d="M65 52h12l2 22c0 3 -3 5 -8 5s-8 -2 -8 -5z" fill="${HANDLE}" ${S}/>`,
  winkel: () => `<path d="M18 16h16v52h-16z" fill="${HANDLE}" ${S}/><path d="M34 54h76v10h-76z" fill="${STEEL_L}" ${S}/>
    <path d="M42 54v4M50 54v6M58 54v4M66 54v6M74 54v4M82 54v6M90 54v4M98 54v6" stroke="${NAVY}" stroke-width=".9"/><circle cx="26" cy="26" r="1.8" fill="${STEEL}" ${S}/><circle cx="26" cy="58" r="1.8" fill="${STEEL}" ${S}/>`,
  massstab: () => {
    let t = '';
    for (let i = 0; i <= 50; i++) { const x = 8 + i * 2.08, l = i % 10 === 0 ? 9 : i % 5 === 0 ? 6 : 3.5; t += `M${x.toFixed(1)} 32v${l}`; }
    return `<path d="M6 32h108v16h-108z" fill="${STEEL_L}" ${S}/><path d="${t}" stroke="${NAVY}" stroke-width=".7"/><text x="12" y="46" font-size="5.5" fill="${NAVY}" font-family="system-ui,sans-serif">0</text><text x="51" y="46" font-size="5.5" fill="${NAVY}" font-family="system-ui,sans-serif">5</text><text x="91" y="46" font-size="5.5" fill="${NAVY}" font-family="system-ui,sans-serif">10</text>`;
  },
  zollstock: () => `<path d="M8 50l50 -30l5 8l-50 30z" fill="${AMBER}" ${S}/><path d="M58 20h52v10h-52z" fill="${AMBER}" ${S}/>
    <path d="M66 20v4M74 20v6M82 20v4M90 20v6M98 20v4M106 20v6M20 47l2 3M30 41l3 4M40 35l2 3M50 29l3 4" stroke="${NAVY}" stroke-width=".9"/><circle cx="60" cy="24" r="2" fill="${STEEL}" ${S}/>`,
  bleistift: () => `<path d="M14 34h78v12h-78z" fill="${AMBER}" ${S}/><path d="M14 38h78" stroke="#d48f00" stroke-width="1"/><path d="M92 34l18 6l-18 6z" fill="${WOOD}" ${S}/><path d="M104 38l6 2l-6 2z" fill="#333"/>
    <path d="M6 34h8v12h-8c-2 0 -3 -3 -3 -6s1 -6 3 -6z" fill="#e8a0a8" ${S}/>`,
  schablone: () => `<path d="M12 18h96v44h-96z" fill="#fbf7ee" ${S}/><path d="M24 30h52c12 0 22 5 26 10c-4 5 -14 10 -26 10h-52z" fill="none" stroke="${RED}" stroke-width="1.6" stroke-dasharray="4 3"/>
    <path d="M24 30v20" stroke="${NAVY}" stroke-width="1"/>`,
  schleifpapier: () => `<path d="M12 22h56v40h-56z" fill="#e2a96b" ${S}/>${dots(15, 65, 25, 59, 3.2).replace(STEEL_D, '#a46a33')}
    <path d="M70 40h42v20h-42z" fill="#c8915a" ${S}/><path d="M66 36h50v6h-50z" fill="#e2a96b" ${S}/>`,
  tischbohrmaschine: () => `<path d="M22 72h60v6h-60z" fill="${STEEL_D}" ${S}/><path d="M30 10h8v62h-8z" fill="${STEEL}" ${S}/><path d="M26 12h50v16h-50z" fill="#3e6fa0" ${S}/>
    <path d="M60 28h8v10h-8z" fill="${STEEL}" ${S}/><path d="M62 38h4l-1 14h-2z" fill="${STEEL_D}"/><path d="M38 52h44v5h-44z" fill="${STEEL_L}" ${S}/>
    <path d="M76 22l18 -10" stroke="${NAVY}" stroke-width="2.2" stroke-linecap="round"/><circle cx="95" cy="11" r="3" fill="${RED}" ${S}/>`,
  akkuschrauber: () => `<path d="M30 22h50c6 0 10 4 10 10s-4 10 -10 10h-50z" fill="#2e7d4f" ${S}/><path d="M90 28h10v8h-10z" fill="${STEEL_D}" ${S}/><path d="M100 31h14" stroke="${STEEL_D}" stroke-width="2.4"/>
    <path d="M44 42h18l-4 24h-14z" fill="#2e7d4f" ${S}/><path d="M36 66h32v10h-32z" fill="#333" ${S}/><path d="M60 44h4" stroke="${NAVY}" stroke-width="3"/>`,
  bohrer: () => `<path d="M12 36h40v8h-40z" fill="${STEEL}" ${S}/><path d="M52 36h50l8 4l-8 4h-50z" fill="${STEEL_L}" ${S}/>
    <path d="M56 36l6 8M64 36l6 8M72 36l6 8M80 36l6 8M88 36l6 8M96 36l5 7" stroke="${STEEL_D}" stroke-width="1.2"/>`,
  hammer: () => `<path d="M58 22h8v54h-8z" fill="${HANDLE}" ${S}/><path d="M36 12h44v14h-44z" fill="${STEEL}" ${S}/><path d="M80 14h6v10h-6z" fill="${STEEL_D}" ${S}/><path d="M36 12l-8 4v6l8 4z" fill="${STEEL_D}" ${S}/>`,
  leim: () => `<path d="M42 30h36v44h-36z" fill="#fff" ${S}/><path d="M48 20h24v10h-24z" fill="#ef7d22" ${S}/><path d="M56 8h8l-2 12h-4z" fill="#ef7d22" ${S}/>
    <path d="M42 46h36v14h-36z" fill="#d7e6f3"/><text x="60" y="56" text-anchor="middle" font-size="7" font-weight="700" fill="${NAVY}" font-family="system-ui,sans-serif">LEIM</text>`,
  pinsel: () => `<path d="M10 37h50l4 2v2l-4 2h-50c-3 0 -4 -1 -4 -3s1 -3 4 -3z" fill="${HANDLE}" ${S}/><path d="M64 35h16v10h-16z" fill="${STEEL}" ${S}/><path d="M80 34c12 0 24 2 30 6c-6 4 -18 6 -30 6z" fill="#7a5a3a" ${S}/>`,
  schutzbrille: () => `<path d="M14 30c0 -6 6 -8 46 -8s46 2 46 8v14c0 8 -8 12 -18 12c-10 0 -16 -8 -28 -8s-18 8 -28 8c-10 0 -18 -4 -18 -12z" fill="#cfe6f5" ${S}/>
    <path d="M14 34c-6 0 -8 2 -8 4M106 34c6 0 8 2 8 4" stroke="${NAVY}" stroke-width="2.4" stroke-linecap="round"/><path d="M24 30c8 -2 14 -2 20 0" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`,
  vorstecher: () => `<path d="M8 33c10 -2 26 -2 34 0c3 1 4 4 4 7s-1 6 -4 7c-8 2 -24 2 -34 0c-3 -1 -4 -4 -4 -7s1 -6 4 -7z" fill="#e0b400" ${S}/><path d="M46 38h4v4h-4z" fill="${STEEL_D}"/><path d="M50 38.5h52l12 1.5l-12 1.5h-52z" fill="${STEEL}" ${S}/>`,
  rundstab: () => `<path d="M14 34h88v12h-88z" fill="${WOOD}" ${S}/><path d="M18 38h80" stroke="${WOOD_D}" stroke-width=".8" opacity=".7"/><ellipse cx="102" cy="40" rx="3.5" ry="6" fill="${WOOD_D}" ${S}/>`,
  brett: () => `<path d="M10 30l20 -12h80l-20 12z" fill="#f1dcb5" ${S}/><path d="M10 30h80v26h-80z" fill="${WOOD}" ${S}/><path d="M90 30l20 -12v26l-20 12z" fill="${WOOD_D}" ${S}/>
    <path d="M16 38c20 -3 40 3 68 -1M16 47c24 3 40 -3 68 1" stroke="${WOOD_D}" stroke-width=".9" fill="none"/>`,
  schraubendreher: () => `<path d="M8 33c10 -2 26 -2 34 0c3 1 4 4 4 7s-1 6 -4 7c-8 2 -24 2 -34 0c-3 -1 -4 -4 -4 -7s1 -6 4 -7z" fill="${RED}" ${S}/><path d="M46 38h56v4h-56z" fill="${STEEL}" ${S}/><path d="M102 37h8v6h-8z" fill="${STEEL_D}" ${S}/>`,
  zange: () => `<path d="M60 42l-46 -16c-4 -1 -6 2 -4 5l48 15z" fill="${RED}" ${S}/><path d="M60 42l-46 16c-4 1 -6 -2 -4 -5l48 -15z" fill="${RED}" ${S}/>
    <path d="M58 38l50 -2c4 0 4 4 0 4l-46 6zM58 46l50 2c4 0 4 -4 0 -4l-46 -6z" fill="${STEEL}" ${S}/><circle cx="62" cy="42" r="3" fill="${STEEL_D}" ${S}/>`,
  schere: () => `<circle cx="22" cy="28" r="9" fill="none" stroke="${RED}" stroke-width="4"/><circle cx="22" cy="54" r="9" fill="none" stroke="${RED}" stroke-width="4"/>
    <path d="M30 32l80 14l-80 -2zM30 50l80 -14l-80 2z" fill="${STEEL}" ${S}/><circle cx="56" cy="41" r="2" fill="${STEEL_D}"/>`,
  cutter: () => `<path d="M14 34h62l6 12h-68z" fill="${AMBER}" ${S}/><path d="M76 34h20l14 6l-28 6z" fill="${STEEL_L}" ${S}/><path d="M30 34v-3h12v3" fill="${NAVY}"/>`,
  saegetischchen: () => `<path d="M10 36h100v14h-100z" fill="${WOOD}" ${S}/><path d="M60 36l-10 -0v0l10 14l10 -14z" fill="#fff" ${S}/><path d="M18 50h14v22h-14z" fill="${STEEL}" ${S}/><path d="M14 72h22" stroke="${NAVY}" stroke-width="3"/>`,
  laptop: () => `<path d="M24 14h72v44h-72z" fill="${NAVY}" ${S}/><path d="M28 18h64v36h-64z" fill="#cfe6f5"/><path d="M14 58h92l-6 10h-80z" fill="${STEEL_L}" ${S}/>`,
  tablet: () => `<path d="M34 8h52c3 0 5 2 5 5v54c0 3 -2 5 -5 5h-52c-3 0 -5 -2 -5 -5v-54c0 -3 2 -5 5 -5z" fill="${NAVY}" ${S}/><path d="M34 14h52v50h-52z" fill="#cfe6f5"/>`,
  blatt: () => `<path d="M30 8h46l14 14v52h-60z" fill="#fff" ${S}/><path d="M76 8v14h14" fill="#eef1f5" ${S}/><path d="M38 32h42M38 40h42M38 48h42M38 56h28" stroke="${STEEL}" stroke-width="2" stroke-linecap="round"/>`,
  stift: () => `<path d="M16 36h72v8h-72z" fill="#2f6fd0" ${S}/><path d="M88 36l16 4l-16 4z" fill="${STEEL_L}" ${S}/><path d="M24 36v-4h16v4" fill="${NAVY}"/>`,
  hilfeheft: () => `<path d="M60 18c-12 -6 -30 -6 -44 -2v50c14 -4 32 -4 44 2c12 -6 30 -6 44 -2v-50c-14 -4 -32 -4 -44 2z" fill="#fff" ${S}/><path d="M60 18v50" stroke="${NAVY}" stroke-width="1.4"/><rect x="24" y="24" width="10" height="10" rx="2" fill="${AMBER}"/><path d="M24 42h26M24 50h22M70 26h26M70 34h22M70 42h26" stroke="${STEEL}" stroke-width="2" stroke-linecap="round"/>`,
  kiste: () => `<path d="M18 30h84v40h-84z" fill="${WOOD}" ${S}/><path d="M18 30l10 -12h64l10 12z" fill="#f1dcb5" ${S}/><path d="M50 42h20" stroke="${NAVY}" stroke-width="3" stroke-linecap="round"/>`,
};

// Reihenfolge zählt: spezielle Wörter vor allgemeinen („Laubsäge“ vor „Säge“, „Tischbohrmaschine“ vor „Bohrer“)
const RULES = [
  [/laubs(ä|ae)ge(?!.*(tisch|brett))|laubs(ä|ae)geb(ü|ue)gel/, 'laubsaege'],
  [/s(ä|ae)ge(tisch|brett)|laubs(ä|ae)getisch/, 'saegetischchen'],
  [/feins(ä|ae)ge|s(ä|ae)ge/, 'feinsaege'],
  [/raspel/, 'raspel'],
  [/feile/, 'feile'],
  [/schraubstock|schutzbacken/, 'schraubstock'],
  [/zwinge/, 'zwinge'],
  [/winkel/, 'winkel'],
  [/zollstock|gliederma(ß|ss)stab/, 'zollstock'],
  [/ma(ß|ss)stab|lineal|ma(ß|ss)band/, 'massstab'],
  [/bleistift/, 'bleistift'],
  [/schablone/, 'schablone'],
  [/schleif/, 'schleifpapier'],
  [/(tisch|st(ä|ae)nder)bohr|bohrmaschine/, 'tischbohrmaschine'],
  [/akku|bohrschrauber/, 'akkuschrauber'],
  [/bohrer/, 'bohrer'],
  [/hammer/, 'hammer'],
  [/leim|kleber/, 'leim'],
  [/pinsel|lack|farbe/, 'pinsel'],
  [/schutzbrille|brille/, 'schutzbrille'],
  [/vorstech|ahle|k(ö|oe)rner|reißnadel|reissnadel/, 'vorstecher'],
  [/rundstab|rundst(ä|ae)be|d(ü|ue)bel/, 'rundstab'],
  [/schraubendreher|schraubenzieher/, 'schraubendreher'],
  [/zange/, 'zange'],
  [/schere/, 'schere'],
  [/cutter|teppichmesser|messer/, 'cutter'],
  [/laptop|computer|notebook|rechner|\bpc\b/, 'laptop'],
  [/tablet|ipad|handy/, 'tablet'],
  [/hilfeheft|heft/, 'hilfeheft'],
  [/arbeitsblatt|blatt|zeichnung|vorlage|plan\b|ausdruck/, 'blatt'],
  [/stift|f(ü|ue)ller|kuli/, 'stift'],
  [/brett|holz|leiste|werkst(ü|ue)ck|platte|sperrholz|pappel|kiefer|buche|rohling|teil/, 'brett'],
];

export const KEYS = Object.keys(ART);
export function match(text) {
  const t = String(text || '').toLocaleLowerCase('de');
  for (const [re, k] of RULES) if (re.test(t)) return k;
  return '';
}
export function svg(key) {
  const f = ART[key] || ART.kiste;
  return `<svg class="tool-art" viewBox="0 0 120 80" aria-hidden="true">${f()}</svg>`;
}
