// Objekt „Folie“ (seit 2.43.0): die Bildfolien der KWS-PowerPoint-Vorlagen auf dem Bildschirm – entsteht aus einer
// Phase im Bereich Stunden (lessons.js), nicht über die Leiste des Bildschirms.
//   abcd     Wiederholung A–D: Frage, bis zu vier Bildkarten mit Buchstaben, Lösung per Klick
//   progress Werkstück heute: Bild des Werkstücks, Arbeitsfolge als Fortschrittslinie (erledigt gefüllt, aktuell Ring und fett, offen hell)
//   media    Erklärbild bzw. Tafelbild: ein oder zwei Bilder, daneben Text; „kariert“ zeigt Karopapier wie an der Tafel
//   two      Abschluss: zwei Karten nebeneinander, je Frage und Bild darunter
// Farbfamilie wie in der POTM: info blau, allg grün, auftrag terrakotta. Bilder: <img data-img> (images.hydrate).
import { esc } from './ui.js';
import { imgTag } from './images.js';

const arr = v => (Array.isArray(v) ? v : []);
const LETTERS = 'ABCD';

export function html(w) {
  const items = arr(w.items).slice(0, w.layout === 'progress' || w.layout === 'media' ? 16 : 4), fam = ['info', 'allg', 'auftrag'].includes(w.fam) ? w.fam : 'info';
  const head = String(w.head || '').trim();
  const pic = (id, cls = '') => (id ? `<span class="sl-imgbox ${cls}">${imgTag(id, 'sl-img')}</span>` : '');
  let body = '';
  if (w.layout === 'abcd') {
    const sol = Number.isInteger(w.sol) ? w.sol : -1, shown = !!w.shown && sol >= 0;
    body = `<div class="sl-abcd n${Math.max(2, items.length)} ${items.some(i => i.img) ? 'with-img' : 'no-img'}">${items.map((it, i) => `<figure class="sl-card ${shown ? (i === sol ? 'right' : 'dim') : ''}"><span class="sl-letter">${LETTERS[i]}</span>${pic(it.img)}${it.t ? `<figcaption>${esc(it.t)}</figcaption>` : ''}</figure>`).join('')}</div>
      ${sol >= 0 ? `<button type="button" class="btn ${shown ? 'ghost' : 'primary'} sm sl-solbtn" data-act="sl-sol">${shown ? 'Lösung ausblenden' : 'Lösung zeigen'}</button>` : ''}`;
  } else if (w.layout === 'progress') {
    const cur = Number.isInteger(w.cur) ? w.cur : -1, img = items.find(i => i.img)?.img, steps = items.filter(i => i.t);
    body = `<div class="sl-prog ${img ? 'with-img' : ''}">${img ? pic(img, 'sl-work') : ''}<ol class="sl-steps n${Math.min(12, steps.length)}">${steps.map((it, i) => `<li class="${cur < 0 ? 'open' : i < cur ? 'done' : i === cur ? 'cur' : 'open'}"><span class="sl-dot"></span><span class="sl-tx">${esc(it.t)}</span></li>`).join('')}</ol></div>`;
  } else if (w.layout === 'two') {
    body = `<div class="sl-two">${items.slice(0, 2).map((it, i) => `<figure class="sl-card"><span class="sl-no">${i + 1}</span>${it.t ? `<figcaption>${esc(it.t)}</figcaption>` : ''}${pic(it.img)}</figure>`).join('')}</div>`;
  } else {
    const imgs = items.filter(i => i.img), text = items.filter(i => i.t);
    body = `<div class="sl-media ${imgs.length ? 'with-img' : 'no-img'} ${text.length ? 'with-text' : 'no-text'} imgs${imgs.length}">${imgs.length ? `<div class="sl-pics">${imgs.map(i => pic(i.img)).join('')}</div>` : ''}${text.length ? `<ul class="sl-text">${text.map(i => `<li>${esc(i.t)}</li>`).join('')}</ul>` : ''}</div>`;
  }
  return `<div class="sl sl-l-${esc(w.layout || 'media')} fam-${fam} ${w.grid ? 'grid' : ''}">${head ? `<h3 class="sl-head">${esc(head)}</h3>` : ''}${w.q ? `<p class="sl-q">${esc(w.q)}</p>` : ''}${body}</div>`;
}
// Klick auf „Lösung zeigen“; true = erledigt
export function click(act, w, patch) {
  if (act !== 'sl-sol' || !w) return false;
  patch(w.id, x => { x.shown = !x.shown; });
  return true;
}
// Weiterklicken wie in PowerPoint: zuerst die Lösung aufdecken, dann die nächste Phase. true = aufgedeckt
export function reveal(widgets, patch) {
  const w = arr(widgets).find(x => x.type === 'slide' && x.layout === 'abcd' && Number.isInteger(x.sol) && x.sol >= 0 && !x.shown);
  if (!w) return false;
  patch(w.id, x => { x.shown = true; });
  return true;
}
