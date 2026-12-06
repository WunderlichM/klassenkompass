// Timer-Bilder (seit 2.31.0): Mochi, das Biss für Biss gegessen wird, und eine Maus, die nach und nach ihren Käse
// frisst. Eigene, schlichte Zeichnungen. Jede Zeichnung bekommt eine eigene Kennung (Masken dürfen sich bei mehreren
// Timern nicht überschneiden). set…(el, p, state) stellt den Fortschritt ein: p = 0 (nichts gegessen) bis 1 (alles weg).
const safe = id => String(id).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'x';

// ---------- Mochi ----------
// Bisse in fester Reihenfolge: erst am Rand rundherum, dann nach innen – der letzte Biss nimmt den Rest
const BITES = [[94, 50, 15], [70, 30, 15], [44, 32, 15], [24, 56, 15], [26, 84, 15], [52, 96, 15], [82, 96, 15], [98, 78, 15],
  [76, 56, 15], [50, 58, 15], [42, 78, 15], [70, 80, 15], [60, 66, 30]];
export function mochiSvg(id) {
  const k = safe(id);
  return `<svg viewBox="0 0 120 120" class="mochi-svg" aria-hidden="true">
    <defs><radialGradient id="mo-g-${k}" cx=".4" cy=".3" r=".75"><stop offset="0" stop-color="#fffefc"/><stop offset=".6" stop-color="#fdeef2"/><stop offset="1" stop-color="#f6d3de"/></radialGradient>
      <mask id="mo-m-${k}" maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="120"><rect width="120" height="120" fill="#fff"/>
        <g data-live="bites">${BITES.map(([x, y, r], i) => `<g data-b="${i}" style="display:none"><circle cx="${x}" cy="${y}" r="${r}"/>${r < 20 ? `<circle cx="${x - r * .75}" cy="${y - r * .55}" r="${r * .42}"/><circle cx="${x + r * .1}" cy="${y - r * .9}" r="${r * .42}"/><circle cx="${x + r * .85}" cy="${y - r * .35}" r="${r * .42}"/>` : ''}</g>`).join('')}</g></mask></defs>
    <ellipse cx="60" cy="104" rx="50" ry="9" fill="#e7d3b8"/><ellipse cx="60" cy="102" rx="44" ry="6.5" fill="#f4e6d2"/>
    <g class="mo-crumbs" data-live="crumbs" fill="#fbe3ea"><circle cx="30" cy="101" r="1.6"/><circle cx="88" cy="100" r="1.3"/><circle cx="70" cy="104" r="1.1"/><circle cx="46" cy="103" r="1.2"/></g>
    <g class="mo-body" mask="url(#mo-m-${k})">
      <path d="M18 88C16 58 36 30 60 30S104 58 102 88C101 98 88 101 60 101S19 98 18 88z" fill="url(#mo-g-${k})" stroke="#efc3d2" stroke-width="2"/>
      <path d="M36 50q8-12 22-14" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".9"/>
      <g fill="#fff" opacity=".9"><circle cx="40" cy="70" r="1.2"/><circle cx="82" cy="62" r="1"/><circle cx="74" cy="88" r="1.2"/><circle cx="30" cy="86" r=".9"/></g>
      <g class="mo-face"><path class="mo-eye" d="M44 70q4-4 8 0M68 70q4-4 8 0" stroke="#5c3b46" stroke-width="2.6" fill="none" stroke-linecap="round"/>
        <ellipse cx="40" cy="78" rx="5" ry="3" fill="#ffb3c6" opacity=".7"/><ellipse cx="80" cy="78" rx="5" ry="3" fill="#ffb3c6" opacity=".7"/><path d="M56 78q4 4 8 0" stroke="#5c3b46" stroke-width="2.2" fill="none" stroke-linecap="round"/></g></g>
    <g class="mo-done" opacity="0"><path d="M50 74q10 8 20 0" stroke="#c4a4ad" stroke-width="2.4" fill="none" stroke-linecap="round"/><text x="60" y="58" text-anchor="middle" font-size="12" font-weight="800" fill="#d6336c">Lecker!</text></g></svg>`;
}
export function setMochi(el, p, done) {
  const n = done ? BITES.length : Math.min(BITES.length - 1, Math.floor(p * BITES.length + 0.0001));
  const g = el.querySelector('[data-live="bites"]'); if (!g) return;
  if (g.dataset.n === String(n)) return;
  const before = Number(g.dataset.n || 0); g.dataset.n = n;
  g.querySelectorAll('[data-b]').forEach((b, i) => { b.style.display = i < n ? '' : 'none'; });
  el.querySelector('.mo-done')?.setAttribute('opacity', done ? '1' : '0');
  if (n > before && g.dataset.ready) { const svg = el.querySelector('.mochi-svg'); svg?.classList.remove('chomp'); void svg?.getBoundingClientRect(); svg?.classList.add('chomp'); }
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
