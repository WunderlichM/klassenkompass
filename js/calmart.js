// Ruhe-Welten (seit 2.31.0): eigene, schlichte Zeichnungen für Ozean und Weltall. Jede Figur schaut nach links;
// schwimmt sie nach rechts, wird sie gespiegelt. art(kind, i) liefert das SVG, KINDS die Reihenfolge, in der die
// Bewohner nach und nach erscheinen (erst kleine, dann besondere). move: swim = quer durchs Bild, float = langsam
// treiben, bottom = am Boden entlang.

const eye = (x, y, r = 3.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x - r * 0.25}" cy="${y}" r="${r * 0.55}" fill="#1d2433"/><circle cx="${x - r * 0.45}" cy="${y - r * 0.35}" r="${r * 0.2}" fill="#fff"/>`;
const FISH_COLORS = [['#ff9f43', '#e8772e'], ['#4dabf7', '#2f86d6'], ['#f783ac', '#d9578a'], ['#69db7c', '#3fb35a'], ['#ffd43b', '#e8b10f'], ['#b197fc', '#8c6cf0']];

const OCEAN = {
  fish: (i) => { const [c, d] = FISH_COLORS[i % FISH_COLORS.length];
    return `<svg viewBox="0 0 100 60"><path d="M70 30L96 11Q92 30 96 49z" fill="${d}"/><path d="M38 13Q52 2 62 14z" fill="${d}"/><ellipse cx="44" cy="30" rx="30" ry="18" fill="${c}"/>
      <path d="M52 14Q58 30 52 46" stroke="#fff" stroke-opacity=".55" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M40 40Q46 46 52 40" fill="${d}"/>${eye(26, 26)}<path d="M15 34q3 2 6 0" stroke="#7a3d12" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`; },
  jelly: () => `<svg viewBox="0 0 60 84"><g fill="none" stroke="#e599f7" stroke-width="2.6" stroke-linecap="round" opacity=".85"><path d="M16 36q-4 10 2 18t-1 20"/><path d="M26 38q4 10-1 18t2 22"/><path d="M36 38q-4 10 1 18t-2 20"/><path d="M45 36q4 10-2 18t2 16"/></g>
      <path d="M6 38Q6 6 30 6T54 38Q48 34 42 38T30 38T18 38T6 38z" fill="#f3c4fb" stroke="#e599f7" stroke-width="2"/><path d="M14 24q4-10 12-12" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>${eye(23, 26, 2.8)}${eye(37, 26, 2.8)}<path d="M27 31q3 2 6 0" stroke="#a5479c" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg>`,
  turtle: () => `<svg viewBox="0 0 110 64"><path d="M30 46l-12 12 14-4z M74 46l14 12-14-4z M34 18L22 6l14 6z M72 18l14-12-12 10z" fill="#63b36b"/><ellipse cx="18" cy="32" rx="13" ry="10" fill="#7ccf83"/>${eye(13, 29, 3)}
      <ellipse cx="54" cy="32" rx="34" ry="21" fill="#a0784a"/><ellipse cx="54" cy="30" rx="30" ry="17" fill="#c49a5f"/><path d="M54 14v32M30 24l48 14M30 38l48-14" stroke="#8a6334" stroke-width="2.2" opacity=".6"/><path d="M98 32l10-3-10-3z" fill="#63b36b"/></svg>`,
  octo: () => `<svg viewBox="0 0 84 84"><g fill="#ff8787" stroke="#e05f5f" stroke-width="1.5"><path d="M18 44q-10 18 0 28q4-12 10-22z"/><path d="M28 48q-6 20 4 30q2-14 4-28z"/><path d="M40 48q0 22 10 30q-2-16-2-30z"/><path d="M52 48q8 18 18 22q-8-12-10-24z"/><path d="M60 42q14 10 20 8q-10-8-14-16z"/></g>
      <path d="M12 44Q8 8 42 8T72 44Q42 56 12 44z" fill="#ffa8a8" stroke="#e05f5f" stroke-width="2"/><g fill="#fff" opacity=".6"><circle cx="26" cy="22" r="3"/><circle cx="58" cy="20" r="2.4"/></g>${eye(32, 34, 4)}${eye(52, 34, 4)}<path d="M38 42q4 3 8 0" stroke="#b03a3a" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>`,
  crab: () => `<svg viewBox="0 0 90 56"><g stroke="#d9480f" stroke-width="3" stroke-linecap="round" fill="none"><path d="M26 38l-12 10M30 42l-8 12M60 38l12 10M56 42l8 12"/><path d="M28 26L14 16M62 26l14-10"/><path d="M38 20v-9M52 20v-9"/></g>
      <path d="M4 12q6-12 16-4l-6 6 8 2q-6 10-18-4z M86 12q-6-12-16-4l6 6-8 2q6 10 18-4z" fill="#ff6b3d"/><ellipse cx="45" cy="32" rx="22" ry="14" fill="#ff6b3d"/><ellipse cx="45" cy="28" rx="16" ry="7" fill="#ff8a5c"/>${eye(38, 10, 3.6)}${eye(52, 10, 3.6)}<path d="M40 36q5 4 10 0" stroke="#8f2a0a" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>`,
  seahorse: () => `<svg viewBox="0 0 56 90"><path d="M30 8q14 2 14 16q0 8-8 12q10 6 10 20q0 18-14 22q-8 2-8 8q0 6 6 6q-10 2-12-6q-2-10 10-14q8-4 6-16q-2-8-10-10l-4 4q-6-2-10-2l-6-6q6 0 10-2q-2-10 6-16q4-4 10-2z" fill="#ffc94d" stroke="#e8a317" stroke-width="2"/>
      <path d="M44 44l8 4-8 6z" fill="#ffa94d"/><g stroke="#e8a317" stroke-width="2" opacity=".7"><path d="M30 46h10M30 54h12M30 62h10"/></g>${eye(28, 18, 3.2)}</svg>`,
  whale: () => `<svg viewBox="0 0 150 76"><path d="M118 34q14-16 30-18q-8 14-2 22q-14 0-28 4z" fill="#3b6fb6"/><path d="M8 40Q8 10 54 10q50 0 66 26q-8 26-64 30Q8 68 8 40z" fill="#4c86d4"/><path d="M12 48q20 18 60 14q30-4 44-18q-30 12-104 4z" fill="#d9ecff"/>
      <g stroke="#a9c9ef" stroke-width="2"><path d="M30 54h50M34 59h40"/></g>${eye(30, 34, 4)}<path d="M18 46q6 4 12 2" stroke="#1d3d6b" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M60 50q8 10 20 6q-8-2-10-10z" fill="#3b6fb6"/><g fill="#a5d8ff" class="cw-spout"><circle cx="48" cy="4" r="3"/><circle cx="42" cy="1" r="2"/><circle cx="54" cy="1" r="2"/></g></svg>`,
  puffer: () => `<svg viewBox="0 0 80 64"><g fill="#e8b10f">${Array.from({ length: 12 }, (_, k) => { const a = k / 12 * Math.PI * 2, x = 36 + Math.cos(a) * 26, y = 32 + Math.sin(a) * 24, x2 = 36 + Math.cos(a) * 33, y2 = 32 + Math.sin(a) * 30; return `<path d="M${(x - Math.sin(a) * 3).toFixed(1)} ${(y + Math.cos(a) * 3).toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}L${(x + Math.sin(a) * 3).toFixed(1)} ${(y - Math.cos(a) * 3).toFixed(1)}z"/>`; }).join('')}</g>
      <path d="M60 32l16-10v20z" fill="#e8b10f"/><circle cx="36" cy="32" r="26" fill="#ffd43b"/><path d="M14 40q22 16 44 0" fill="#fff3bf"/>${eye(26, 26, 5)}<circle cx="15" cy="36" r="3" fill="#f59f00"/><path d="M40 16q6-6 12 0" stroke="#e8b10f" stroke-width="3" fill="none"/></svg>`,
  star: () => `<svg viewBox="0 0 64 60"><path d="M32 4l7 17 18 2-14 12 5 18-16-10-16 10 5-18L7 23l18-2z" fill="#ff922b" stroke="#e8590c" stroke-width="2" stroke-linejoin="round"/><g fill="#ffd8a8"><circle cx="32" cy="16" r="1.6"/><circle cx="22" cy="28" r="1.6"/><circle cx="42" cy="28" r="1.6"/><circle cx="27" cy="40" r="1.6"/><circle cx="37" cy="40" r="1.6"/></g>${eye(27, 30, 2.6)}${eye(37, 30, 2.6)}</svg>`,
};

const SPACE = {
  ufo: (i) => { const c = ['#9be15d', '#ff8cc6', '#74c0fc'][i % 3];
    return `<svg viewBox="0 0 100 64"><path d="M30 30Q30 8 50 8T70 30z" fill="#bfe8ff" fill-opacity=".75" stroke="#8ccfee" stroke-width="2"/><circle cx="50" cy="24" r="8" fill="${c}"/>${eye(47, 23, 2.6)}${eye(54, 23, 2.6)}<path d="M50 16v-6" stroke="${c}" stroke-width="2"/><circle cx="50" cy="9" r="2.4" fill="${c}"/>
      <ellipse cx="50" cy="36" rx="44" ry="12" fill="#adb5bd"/><ellipse cx="50" cy="32" rx="40" ry="7" fill="#dee2e6"/><g class="cw-blink"><circle cx="20" cy="38" r="3" fill="#ffd43b"/><circle cx="36" cy="42" r="3" fill="#ff6b6b"/><circle cx="50" cy="43" r="3" fill="#ffd43b"/><circle cx="64" cy="42" r="3" fill="#ff6b6b"/><circle cx="80" cy="38" r="3" fill="#ffd43b"/></g>
      <path d="M40 48l-6 14h32l-6-14z" fill="#fff59d" opacity=".25"/></svg>`; },
  rocket: () => `<svg viewBox="0 0 110 50"><g class="cw-flame"><path d="M84 25l24-10q-6 10 0 20z" fill="#ff922b"/><path d="M84 25l14-5q-3 5 0 10z" fill="#ffe066"/></g><path d="M66 12l18-8v16zM66 38l18 8V30z" fill="#e03131"/><path d="M8 25Q22 8 48 8h24v34H48Q22 42 8 25z" fill="#f1f3f5" stroke="#ced4da" stroke-width="2"/>
      <path d="M8 25Q14 17 22 13v24Q14 33 8 25z" fill="#e03131"/><circle cx="44" cy="25" r="8" fill="#74c0fc" stroke="#adb5bd" stroke-width="3"/><circle cx="41" cy="22" r="2.4" fill="#fff" opacity=".8"/><path d="M58 16h12M58 34h12" stroke="#ced4da" stroke-width="3"/></svg>`,
  alien: (i) => { const c = ['#8ce99a', '#b197fc', '#66d9e8'][i % 3];
    return `<svg viewBox="0 0 64 80"><path d="M20 14l-6-10M44 14l6-10" stroke="${c}" stroke-width="3" stroke-linecap="round"/><circle cx="13" cy="4" r="3.5" fill="#ffd43b"/><circle cx="51" cy="4" r="3.5" fill="#ffd43b"/><path d="M14 58q-10 4-8 14M50 58q10 4 8 14" stroke="${c}" stroke-width="5" stroke-linecap="round" fill="none"/>
      <ellipse cx="32" cy="60" rx="14" ry="12" fill="${c}"/><ellipse cx="32" cy="32" rx="24" ry="22" fill="${c}"/>${eye(23, 30, 6)}${eye(41, 30, 6)}${eye(32, 18, 4)}<path d="M26 44q6 5 12 0" stroke="#1d2433" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`; },
  astronaut: () => `<svg viewBox="0 0 64 80"><rect x="40" y="30" width="12" height="22" rx="4" fill="#ced4da"/><path d="M14 40q-10 6-8 16M50 40q10 0 12 10" stroke="#f1f3f5" stroke-width="9" stroke-linecap="round" fill="none"/><rect x="18" y="34" width="28" height="30" rx="10" fill="#f1f3f5" stroke="#dee2e6" stroke-width="2"/>
      <path d="M22 62v14M42 62v14" stroke="#f1f3f5" stroke-width="9" stroke-linecap="round"/><rect x="26" y="42" width="12" height="8" rx="2" fill="#4dabf7"/><circle cx="32" cy="22" r="18" fill="#f1f3f5" stroke="#dee2e6" stroke-width="2"/><ellipse cx="32" cy="23" rx="13" ry="10" fill="#364fc7"/><path d="M24 18q4-5 10-5" stroke="#a5d8ff" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
  satellite: () => `<svg viewBox="0 0 110 50"><g fill="#4263eb" stroke="#748ffc" stroke-width="1.5"><rect x="2" y="14" width="32" height="22" rx="2"/><rect x="76" y="14" width="32" height="22" rx="2"/></g><path d="M12 14v22M23 14v22M86 14v22M97 14v22M2 25h32M76 25h32" stroke="#91a7ff" stroke-width="1"/>
      <path d="M34 25h8M68 25h8" stroke="#adb5bd" stroke-width="3"/><rect x="42" y="12" width="26" height="26" rx="5" fill="#ffd43b" stroke="#fab005" stroke-width="2"/><path d="M55 12V4" stroke="#adb5bd" stroke-width="2.5"/><circle cx="55" cy="4" r="3" fill="#ff6b6b" class="cw-blink"/></svg>`,
  comet: () => `<svg viewBox="0 0 120 40"><defs><linearGradient id="cw-tail" x1="0" x2="1"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#99e9f2" stop-opacity=".8"/><stop offset="1" stop-color="#99e9f2" stop-opacity="0"/></linearGradient></defs><path d="M14 20L118 4 104 20 118 36z" fill="url(#cw-tail)"/><circle cx="16" cy="20" r="12" fill="#e3fafc"/><circle cx="16" cy="20" r="7" fill="#fff"/></svg>`,
  blob: () => `<svg viewBox="0 0 70 60"><path d="M8 44Q2 20 22 12Q34 2 48 12Q68 18 62 42Q60 56 36 56Q12 58 8 44z" fill="#e599f7" stroke="#cc5de8" stroke-width="2"/><g fill="#f3d9fa"><circle cx="22" cy="20" r="3"/><circle cx="50" cy="44" r="2.5"/></g>${eye(28, 32, 5)}${eye(44, 30, 4)}<path d="M30 44q6 4 12-1" stroke="#862e9c" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`,
  planet: () => `<svg viewBox="0 0 90 60"><ellipse cx="45" cy="32" rx="42" ry="10" fill="none" stroke="#ffd8a8" stroke-width="4" opacity=".9"/><circle cx="45" cy="30" r="20" fill="#ff922b"/><path d="M27 24q18 6 36 0M26 34q18 6 38 0" stroke="#ffa94d" stroke-width="4" fill="none"/><path d="M3 32q42 16 84 0" fill="none" stroke="#ffd8a8" stroke-width="4"/>${eye(39, 28, 3)}${eye(51, 28, 3)}</svg>`,
};

// Reihenfolge des Erscheinens und Bewegung (Größe relativ, 1 = normal)
export const KINDS = {
  ocean: [['fish', 'swim', 1], ['fish', 'swim', .9], ['jelly', 'float', 1], ['fish', 'swim', .8], ['crab', 'bottom', 1], ['turtle', 'swim', 1.3], ['fish', 'swim', 1], ['seahorse', 'float', .9],
    ['puffer', 'swim', .9], ['octo', 'float', 1.1], ['star', 'bottom', .8], ['fish', 'swim', .9], ['jelly', 'float', .8], ['whale', 'swim', 2.1], ['fish', 'swim', .8], ['fish', 'swim', 1], ['turtle', 'swim', 1.1], ['fish', 'swim', .9], ['crab', 'bottom', .9], ['puffer', 'swim', .8]],
  space: [['ufo', 'swim', 1], ['alien', 'float', 1], ['rocket', 'swim', 1.1], ['comet', 'swim', 1.1], ['astronaut', 'float', 1], ['ufo', 'swim', .9], ['satellite', 'swim', 1], ['blob', 'float', .9],
    ['alien', 'float', .9], ['planet', 'float', 1.3], ['rocket', 'swim', .9], ['ufo', 'swim', 1.1], ['alien', 'float', .8], ['comet', 'swim', .9], ['astronaut', 'float', .9], ['ufo', 'swim', .8], ['satellite', 'swim', .9], ['blob', 'float', .8], ['rocket', 'swim', 1], ['alien', 'float', 1]],
};
export const art = (scene, kind, i) => (scene === 'space' ? SPACE : OCEAN)[kind](i);
export const NAMES = { ocean: ['Meeresbewohner', 'Meeresbewohner'], space: ['Besucher aus dem All', 'Besucher aus dem All'] };

// Hintergrund: Ozean mit Lichtstrahlen, Seegras, Sand und Blasen; Weltall mit Sternen, Nebel und einem fernen Planeten
export function sceneSvg(scene) {
  if (scene === 'space') return `<svg class="cw-bg" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><radialGradient id="cw-neb" cx=".7" cy=".3" r=".6"><stop offset="0" stop-color="#7048e8" stop-opacity=".55"/><stop offset="1" stop-color="#7048e8" stop-opacity="0"/></radialGradient>
    <radialGradient id="cw-neb2" cx=".2" cy=".8" r=".5"><stop offset="0" stop-color="#e64980" stop-opacity=".35"/><stop offset="1" stop-color="#e64980" stop-opacity="0"/></radialGradient>
    <radialGradient id="cw-moon" cx=".35" cy=".35"><stop offset="0" stop-color="#d0bfff"/><stop offset="1" stop-color="#5f3dc4"/></radialGradient></defs>
    <rect width="400" height="240" fill="#0b1026"/><rect width="400" height="240" fill="url(#cw-neb)"/><rect width="400" height="240" fill="url(#cw-neb2)"/>
    <g fill="#fff">${Array.from({ length: 70 }, (_, k) => { const x = (k * 97.3) % 400, y = (k * 53.7 + (k % 7) * 13) % 240, r = (k % 5 === 0) ? 1.6 : (k % 3 ? .7 : 1.1); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" class="cw-tw" style="--d:${(k % 9) * .37}s"/>`; }).join('')}</g>
    <circle cx="350" cy="200" r="46" fill="url(#cw-moon)" opacity=".85"/><circle cx="335" cy="186" r="7" fill="#9775fa" opacity=".5"/><circle cx="362" cy="214" r="10" fill="#9775fa" opacity=".4"/></svg>`;
  return `<svg class="cw-bg" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="cw-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fc3f7"/><stop offset=".55" stop-color="#1e88c8"/><stop offset="1" stop-color="#0b4f8a"/></linearGradient>
    <linearGradient id="cw-ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    <rect width="400" height="240" fill="url(#cw-sea)"/>
    <g class="cw-rays" fill="url(#cw-ray)"><path d="M40 0h30l-50 240h-20z"/><path d="M150 0h20l-10 240h-40z"/><path d="M260 0h36l20 240h-30z"/><path d="M350 0h18l40 200v40h-20z"/></g>
    <path d="M0 214Q60 200 120 212T240 210T400 206V240H0z" fill="#e9c98a"/><path d="M0 222Q80 214 160 224T320 220T400 222V240H0z" fill="#d9b26c"/>
    <g fill="none" stroke-linecap="round"><path class="cw-weed" d="M30 222q-10-30 4-60t-4-60" stroke="#2f9e44" stroke-width="7"/><path class="cw-weed" style="--d:.8s" d="M48 224q10-26-2-52t4-44" stroke="#40c057" stroke-width="6"/>
      <path class="cw-weed" style="--d:.3s" d="M368 220q-10-34 6-66t-6-56" stroke="#2f9e44" stroke-width="7"/><path class="cw-weed" style="--d:1.2s" d="M384 222q8-22-4-44" stroke="#40c057" stroke-width="6"/><path class="cw-weed" style="--d:.5s" d="M208 222q-6-20 4-36" stroke="#37b24d" stroke-width="5"/></g>
    <g fill="#f8f0fc"><ellipse cx="120" cy="222" rx="9" ry="5"/><ellipse cx="300" cy="224" rx="7" ry="4" fill="#ffe3e3"/></g>
    <g fill="#e7f5ff" fill-opacity=".55" class="cw-bubbles">${Array.from({ length: 14 }, (_, k) => `<circle cx="${(k * 61 + 20) % 400}" cy="240" r="${2 + (k % 4)}" style="--d:${(k * .73) % 6}s;--x:${(k % 5) * 4 - 8}px"/>`).join('')}</g></svg>`;
}
