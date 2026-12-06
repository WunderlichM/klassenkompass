// Timer-Bilder (seit 2.31.0): Mochi, das Biss für Biss gegessen wird, und eine Maus, die nach und nach ihren Käse
// frisst. Eigene, schlichte Zeichnungen. Jede Zeichnung bekommt eine eigene Kennung (Masken dürfen sich bei mehreren
// Timern nicht überschneiden). set…(el, p, state) stellt den Fortschritt ein: p = 0 (nichts gegessen) bis 1 (alles weg).
const safe = id => String(id).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'x';

// ---------- Mochi ----------
// seit 2.31.3: Gegessen wird von einer Seite her (rechts oben nach links unten), Biss für Biss mit gezackter Bisskante –
// so bleibt immer ein zusammenhängendes Stück übrig, nichts schwebt in der Luft. Jeder neue Durchlauf zeigt eine
// zufällige Variante (Farbe, Gesicht, Verzierung), gewählt aus dem Zufallswert `seed` des Timers.
const MOCHI_COLORS = [
  { name: 'Sakura', a: '#fffafc', b: '#fde4ec', c: '#f5bfd0', line: '#eaa9bf', dust: '#fff' },
  { name: 'Matcha', a: '#f6fbef', b: '#d8ecc0', c: '#a9d18a', line: '#8fbf6c', dust: '#f4faec' },
  { name: 'Klassisch', a: '#ffffff', b: '#f7f4ee', c: '#e6e0d4', line: '#d6cebf', dust: '#fff' },
  { name: 'Mango', a: '#fffbea', b: '#ffe8a3', c: '#ffcf5c', line: '#f2b83a', dust: '#fff8e0' },
  { name: 'Ube', a: '#faf5ff', b: '#e3d3fb', c: '#c3a5f2', line: '#a989e3', dust: '#f6f0ff' },
  { name: 'Schoko', a: '#f6ece4', b: '#d9b99c', c: '#b08561', line: '#946a49', dust: '#efe2d6' },
  { name: 'Pfirsich', a: '#fff8f3', b: '#ffdcc7', c: '#ffb48f', line: '#f59a70', dust: '#fff3ec' },
  { name: 'Himmel', a: '#f5fbff', b: '#d3ebfb', c: '#a4d2f2', line: '#83bde6', dust: '#f0f8ff' },
];
const INK = '#4a2f38';
const FACES = [
  () => `<path d="M44 70q4-4 8 0M68 70q4-4 8 0" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M56 78q4 4 8 0" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,                      // fröhlich
  () => `<circle cx="48" cy="69" r="4" fill="${INK}"/><circle cx="72" cy="69" r="4" fill="${INK}"/><circle cx="46.8" cy="67.6" r="1.4" fill="#fff"/><circle cx="70.8" cy="67.6" r="1.4" fill="#fff"/><path d="M56 77q4 3.5 8 0" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,   // große Augen
  () => `<path d="M44 70h8M68 70h8" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M57 79q3-2 6 0" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/><text x="80" y="58" font-size="9" font-weight="800" fill="${INK}" opacity=".55">z</text>`,   // müde
  () => `<circle cx="48" cy="69" r="3.6" fill="${INK}"/><circle cx="72" cy="69" r="3.6" fill="${INK}"/><ellipse cx="60" cy="79" rx="3" ry="3.6" fill="${INK}"/>`,                                                                                           // staunend
  () => `<path d="M44 70q4-4 8 0" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="72" cy="69" r="3.8" fill="${INK}"/><circle cx="70.8" cy="67.7" r="1.3" fill="#fff"/><path d="M55 77q5 5 10 0z" fill="${INK}"/><path d="M58 79.5q2 2.5 4 0" fill="#ff8fa3"/>`,  // zwinkernd
  () => `<circle cx="48" cy="69" r="3.4" fill="${INK}"/><circle cx="72" cy="69" r="3.4" fill="${INK}"/><path d="M54 76q3 3 6 0q3 3 6 0" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`,                                         // Katzenmund
  () => `<path d="M44 71q4-5 8 0M68 71q4-5 8 0" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M55 76q5 6 10 0z" fill="${INK}"/><path d="M57.5 78q2.5 4 5 0" fill="#ff8fa3"/>`,                                          // lacht
  () => `<path d="M48 64l1.4 3 3.2.4-2.4 2.2.7 3.2-2.9-1.6-2.9 1.6.7-3.2-2.4-2.2 3.2-.4zM72 64l1.4 3 3.2.4-2.4 2.2.7 3.2-2.9-1.6-2.9 1.6.7-3.2-2.4-2.2 3.2-.4z" fill="#f2b705" stroke="${INK}" stroke-width=".8"/><path d="M56 78q4 4 8 0" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`, // Sternenaugen
];
const TOPS = [
  () => '',
  () => `<path d="M62 33q10-14 22-8q-8 12-22 8z" fill="#7cc46a" stroke="#5aa448" stroke-width="1.2"/><path d="M63 32.5q9-5 19-6" stroke="#5aa448" stroke-width="1" fill="none"/>`,                                     // Blatt
  () => `<path d="M60 22q-11 3-9 13q3 7 9 7t9-7q2-10-9-13z" fill="#ff4d5e"/><g fill="#ffe08a"><circle cx="56" cy="31" r=".9"/><circle cx="62" cy="29" r=".9"/><circle cx="64" cy="35" r=".9"/><circle cx="58" cy="37" r=".9"/></g><path d="M54 22q6-6 12 0q-6 3-12 0z" fill="#5aa448"/>`, // Erdbeere
  () => `<g fill="#3b2a20" opacity=".75"><ellipse cx="50" cy="44" rx="1.6" ry=".9" transform="rotate(-20 50 44)"/><ellipse cx="62" cy="40" rx="1.6" ry=".9"/><ellipse cx="72" cy="47" rx="1.6" ry=".9" transform="rotate(25 72 47)"/><ellipse cx="56" cy="50" rx="1.6" ry=".9" transform="rotate(10 56 50)"/></g>`, // Sesam
  () => `<g fill="#ffd6e7" stroke="#f4a3c4" stroke-width=".8"><circle cx="60" cy="27" r="3.4"/><circle cx="55.5" cy="30.5" r="3.4"/><circle cx="64.5" cy="30.5" r="3.4"/><circle cx="57.5" cy="35" r="3.4"/><circle cx="62.5" cy="35" r="3.4"/></g><circle cx="60" cy="31.5" r="2" fill="#ffd43b"/>`, // Blüte
];
const pickV = seed => { let h = Math.imul((Number(seed) || 7) ^ 0x9e3779b9, 2654435761) >>> 0; const r = () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  return { col: MOCHI_COLORS[Math.floor(r() * MOCHI_COLORS.length)], face: FACES[Math.floor(r() * FACES.length)], top: TOPS[Math.floor(r() * TOPS.length)] }; };
// Bisskante: Kette von Kreisen entlang einer Linie; die Linie wandert von rechts oben nach links unten über das Mochi
const BITE_N = 7;
export function mochiSvg(id, seed) {
  const k = safe(id), v = pickV(seed), c = v.col;
  return `<svg viewBox="0 0 120 120" class="mochi-svg" aria-hidden="true">
    <defs><radialGradient id="mo-g-${k}" cx=".4" cy=".3" r=".75"><stop offset="0" stop-color="${c.a}"/><stop offset=".6" stop-color="${c.b}"/><stop offset="1" stop-color="${c.c}"/></radialGradient>
      <mask id="mo-m-${k}" maskUnits="userSpaceOnUse" x="-20" y="-20" width="160" height="160"><rect x="-20" y="-20" width="160" height="160" fill="#fff"/>
        <g transform="rotate(-24 60 66)"><g data-live="bite"><rect x="200" y="-60" width="200" height="240"/>${Array.from({ length: BITE_N }, (_, i) => `<circle cx="200" cy="${18 + i * 16}" r="${i % 2 ? 7.5 : 9.5}"/>`).join('')}</g></g></mask></defs>
    <ellipse cx="60" cy="104" rx="50" ry="9" fill="#e7d3b8"/><ellipse cx="60" cy="102" rx="44" ry="6.5" fill="#f4e6d2"/>
    <g class="mo-crumbs" data-live="crumbs" fill="${c.b}" stroke="${c.line}" stroke-width=".4"><circle cx="0" cy="100" r="1.8"/><circle cx="6" cy="102.5" r="1.3"/><circle cx="-5" cy="103" r="1.1"/><circle cx="3" cy="98" r="1"/></g>
    <g class="mo-body" mask="url(#mo-m-${k})">
      <path d="M18 88C16 58 36 30 60 30S104 58 102 88C101 98 88 101 60 101S19 98 18 88z" fill="url(#mo-g-${k})" stroke="${c.line}" stroke-width="2"/>
      <path d="M36 50q8-12 22-14" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85"/>
      <g fill="${c.dust}" opacity=".9"><circle cx="40" cy="62" r="1.2"/><circle cx="84" cy="64" r="1"/><circle cx="76" cy="90" r="1.2"/><circle cx="30" cy="86" r=".9"/></g>
      ${v.top()}
      <g class="mo-face">${v.face()}<ellipse cx="40" cy="78" rx="5" ry="3" fill="#ff9fb8" opacity=".55"/><ellipse cx="80" cy="78" rx="5" ry="3" fill="#ff9fb8" opacity=".55"/></g></g>
    <g class="mo-done" opacity="0"><text x="60" y="80" text-anchor="middle" font-size="13" font-weight="800" fill="#d6336c">Lecker!</text></g></svg>`;
}
// Fortschritt in 12 Bissen: die Kante springt jeweils um einen Biss weiter (mit kleiner Wackel-Bewegung)
const BITES = 12, FRONT0 = 110, FRONT1 = 16;
export function setMochi(el, p, done) {
  const n = done ? BITES : Math.min(BITES, Math.floor(Math.max(0, p) * BITES + 0.0001));
  const g = el.querySelector('[data-live="bite"]'); if (!g) return;
  if (g.dataset.n === String(n)) return;
  const before = Number(g.dataset.n ?? -1); g.dataset.n = n;
  const x = n === 0 ? 200 : n >= BITES ? -60 : FRONT0 - (FRONT0 - FRONT1) * n / BITES;
  g.querySelector('rect').setAttribute('x', x.toFixed(1));
  // Bisskante leicht unregelmäßig: jeder Biss setzt die Kreise etwas anders
  g.querySelectorAll('circle').forEach((ci, i) => ci.setAttribute('cx', (x + ((i * 7 + n * 3) % 5) - 2).toFixed(1)));
  // Krümel an der Kante (in Mochi-Koordinaten ungefähr: Kante läuft schräg, unten weiter links)
  el.querySelector('[data-live="crumbs"]')?.setAttribute('transform', `translate(${Math.max(14, Math.min(106, x - 8)).toFixed(1)} 0)`);
  el.querySelector('.mo-done')?.setAttribute('opacity', done || n >= BITES ? '1' : '0');
  if (n > before && before >= 0 && g.dataset.ready) { const svg = el.querySelector('.mochi-svg'); svg?.classList.remove('chomp'); void svg?.getBoundingClientRect(); svg?.classList.add('chomp'); }
  g.dataset.ready = '1';
}

// ---------- Maus und Käse ----------
// Käse von x 8 bis 96; die Maus frisst von rechts nach links und rückt mit der Fresskante nach
const C0 = 8, C1 = 96;
export function mouseSvg(id) {
  const k = safe(id);
  const holes = [[30, 78, 5], [52, 70, 3.5], [70, 84, 6], [90, 72, 4], [104, 86, 3], [42, 90, 3], [60, 56, 2.6], [84, 58, 2.4]].map(([x, y, r]) => [+(C0 + (x - 16) * 0.88).toFixed(1), y, r]);
  return `<svg viewBox="0 0 170 120" class="mouse-svg" aria-hidden="true">
    <defs><mask id="ms-m-${k}" maskUnits="userSpaceOnUse" x="0" y="0" width="170" height="120"><rect width="170" height="120" fill="#fff"/>
      <g data-live="cut"><rect x="${C1}" y="0" width="200" height="120"/>${[46, 56, 66, 76, 86, 96].map((y, i) => `<circle cx="${C1}" cy="${y}" r="${i % 2 ? 6 : 7.5}"/>`).join('')}</g></mask></defs>
    <ellipse cx="85" cy="104" rx="78" ry="7" fill="#000" opacity=".08"/>
    <g mask="url(#ms-m-${k})">
      <path d="M${C0} 98V66L76 40 ${C1} 62V98z" fill="#ffd43b" stroke="#f2b705" stroke-width="2" stroke-linejoin="round"/>
      <path d="M${C0} 66L76 40 ${C1} 62z" fill="#ffe066" stroke="#f2b705" stroke-width="2" stroke-linejoin="round"/>
      <g fill="#f2b705">${holes.map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .8}"/>`).join('')}</g></g>
    <g class="ms-crumbs" data-live="mcrumbs" fill="#ffd43b"><circle cx="0" cy="98" r="1.6"/><circle cx="6" cy="100" r="1.2"/><circle cx="-5" cy="101" r="1"/></g>
    <g class="ms-mouse" data-live="mouse">
      <path d="M44 92q20 4 22-10q2-12 12-8" stroke="#e599b0" stroke-width="2.6" fill="none" stroke-linecap="round" class="ms-tail"/>
      <ellipse class="ms-belly" cx="28" cy="84" rx="20" ry="14" fill="#adb5bd"/><ellipse cx="26" cy="88" rx="12" ry="7" fill="#dee2e6"/>
      <g class="ms-head"><circle cx="12" cy="66" r="8.5" fill="#adb5bd"/><circle cx="12" cy="66" r="5" fill="#ffc9d6"/><circle cx="24" cy="64" r="8.5" fill="#adb5bd"/><circle cx="24" cy="64" r="5" fill="#ffc9d6"/>
        <path d="M2 80q-4-10 6-14q10-2 16 4q4 6-2 12q-10 6-20-2z" fill="#ced4da"/><circle cx="0.5" cy="78" r="2.6" fill="#ff8fab"/>
        <g class="ms-eye-open"><circle cx="11" cy="74" r="2.4" fill="#1d2433"/><circle cx="10.2" cy="73.2" r=".8" fill="#fff"/></g><path class="ms-eye-shut" d="M8.5 74q2.5 2 5 0" stroke="#1d2433" stroke-width="1.6" fill="none" stroke-linecap="round" opacity="0"/>
        <g stroke="#868e96" stroke-width=".8" stroke-linecap="round"><path d="M2 78l-9-3M2 79h-9M2 80l-8 3"/></g></g>
      <path d="M16 96h6M30 97h6" stroke="#868e96" stroke-width="3" stroke-linecap="round"/>
      <text class="ms-zzz" x="34" y="56" font-size="11" font-weight="800" fill="#748ffc" opacity="0">z<tspan dy="-6" font-size="13">Z</tspan><tspan dy="-6" font-size="15">Z</tspan></text></g></svg>`;
}
export function setMouse(el, p, done) {
  const cut = done ? C0 - 4 : C1 - (C1 - C0) * Math.min(1, Math.max(0, p));
  const g = el.querySelector('[data-live="cut"]'); if (!g) return;
  const key = cut.toFixed(1) + (done ? 'd' : ''); if (g.dataset.k === key) return; g.dataset.k = key;
  g.querySelector('rect').setAttribute('x', cut.toFixed(1));
  g.querySelectorAll('circle').forEach(c => c.setAttribute('cx', cut.toFixed(1)));
  el.querySelector('[data-live="mouse"]')?.setAttribute('transform', `translate(${(cut + 4).toFixed(1)} 0)`);
  el.querySelector('[data-live="mcrumbs"]')?.setAttribute('transform', `translate(${(cut - 2).toFixed(1)} 0)`);
  const svg = el.querySelector('.mouse-svg'); svg?.classList.toggle('full', !!done);
}
