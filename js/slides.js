// Objekt „Folie“ (seit 2.43.0): die Bildfolien der KWS-PowerPoint-Vorlagen auf dem Bildschirm – entsteht aus einer
// Phase im Bereich Stunden (lessons.js), nicht über die Leiste des Bildschirms.
//   abcd     Wiederholung A–D: Frage, bis zu vier Bildkarten mit Buchstaben, Lösung per Klick
//   progress Werkstück heute: Bild des Werkstücks, Arbeitsfolge als Fortschrittslinie (erledigt gefüllt, aktuell Ring und fett, offen hell)
//   media    Erklärbild bzw. Tafelbild: ein oder zwei Bilder, daneben Text; „kariert“ zeigt Karopapier wie an der Tafel
//   two      Abschluss: zwei Karten nebeneinander, je Frage und Bild darunter
//   ci       Check-in (seit 2.49.0): Frage oben, darunter groß das Bild (Skala 1–5) bzw. bei „Entweder – oder“ zwei Bildkarten A und B
//   agenda   Heute im Angebot (seit 2.49.0): die Phasen der Stunde mit Symbol, Uhrzeit und Minuten wie in der POTM
// Farbfamilie wie in der POTM: info blau, allg grün, auftrag terrakotta. Bilder: <img data-img> (images.hydrate).
import { esc } from './ui.js';
import { imgTag } from './images.js';

const arr = v => (Array.isArray(v) ? v : []);
const LETTERS = 'ABCD';

export function html(w) {
  const items = arr(w.items).slice(0, w.layout === 'abcd' || w.layout === 'two' ? 4 : 16), fam = ['info', 'allg', 'auftrag'].includes(w.fam) ? w.fam : 'info';
  const head = String(w.head || '').trim();
  const pic = (id, cls = '') => (id ? `<span class="sl-imgbox ${cls}">${imgTag(id, 'sl-img')}</span>` : '');
  let body = '';
  if (w.layout === 'abcd') {
    const sol = Number.isInteger(w.sol) ? w.sol : -1, shown = !!w.shown && sol >= 0;
    body = `<div class="sl-abcd n${Math.max(2, items.length)} ${items.some(i => i.img) ? 'with-img' : 'no-img'}">${items.map((it, i) => `<figure class="sl-card ${shown ? (i === sol ? 'right' : 'dim') : ''}"><span class="sl-letter">${LETTERS[i]}</span>${pic(it.img)}${it.t ? `<figcaption>${esc(it.t)}</figcaption>` : ''}</figure>`).join('')}</div>
      ${sol >= 0 ? `<button type="button" class="btn ${shown ? 'ghost' : 'primary'} sm sl-solbtn" data-act="sl-sol">${shown ? 'Lösung ausblenden' : 'Lösung zeigen'}</button>` : ''}`;
  } else if (w.layout === 'progress') {
    const cur = Number.isInteger(w.cur) ? w.cur : -1, img = items.find(i => i.img)?.img, steps = items.filter(i => i.t), notes = arr(w.notes).filter(Boolean);
    body = `<div class="sl-prog ${img || notes.length ? 'with-img' : ''}">${img || notes.length ? `<div class="sl-workcol">${img ? pic(img, 'sl-work') : ''}${notes.length ? `<ul class="sl-notes">${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}</div>` : ''}<ol class="sl-steps n${Math.min(12, steps.length)}">${steps.map((it, i) => `<li class="${cur < 0 ? 'open' : i < cur ? 'done' : i === cur ? 'cur' : 'open'}"><span class="sl-dot"></span><span class="sl-tx">${esc(it.t)}</span></li>`).join('')}</ol></div>`;
  } else if (w.layout === 'steps') {
    // Ankommen, Vor der praktischen Arbeit (POTM 20/16): nummerierte Schritte, rechts die Bilder
    const imgs = arr(w.imgs).filter(Boolean), steps = items.filter(i => i.t);
    body = `<div class="sl-stepsl ${imgs.length ? 'with-img' : ''}"><ol class="sl-num n${Math.min(10, steps.length)}">${steps.map((it, i) => `<li><span class="sl-no">${i + 1}</span><span>${esc(it.t)}</span></li>`).join('')}</ol>${imgs.length ? `<div class="sl-side imgs${imgs.length}">${imgs.map(id => pic(id)).join('')}</div>` : ''}</div>`;
  } else if (w.layout === 'qa') {
    // Frage mit Lösung (POTM 17 Wiederholung, 19 Abschluss – Methode, 22 Check-in – Frage): Zeilen mit „→“ davor sind
    // Lösungen und erscheinen erst per Klick (wie in PowerPoint); unten die Antwortform als Hinweis
    const imgs = arr(w.imgs).filter(Boolean), shown = !!w.shown, rows = items.filter(i => i.t), hasSol = rows.some(i => i.sol);
    body = `<div class="sl-qa ${imgs.length ? 'with-img' : ''}"><div class="sl-qrows">${rows.map(it => it.sol ? `<p class="sl-sol ${shown ? 'on' : ''}">${esc(it.t)}</p>` : `<p class="sl-qrow ${/^\d+[.)]/.test(it.t) ? 'num' : ''}">${esc(it.t)}</p>`).join('')}</div>${imgs.length ? `<div class="sl-side imgs${imgs.length}">${imgs.map(id => pic(id)).join('')}</div>` : ''}</div>
      ${w.hint ? `<p class="sl-hint">${esc(w.hint)}</p>` : ''}${hasSol ? `<button type="button" class="btn ${shown ? 'ghost' : 'primary'} sm sl-solbtn" data-act="sl-sol">${shown ? 'Lösung ausblenden' : 'Lösung zeigen'}</button>` : ''}`;
  } else if (w.layout === 'ci') {
    const imgs = arr(w.imgs).filter(Boolean), rows = items.filter(i => i.t), ab = imgs.length === 2 && rows.length >= 3 && /^A\b/.test(rows[1].t) && /^B\b/.test(rows[2].t);
    if (ab) body = `<p class="sl-ciq">${esc(rows[0].t)}</p><div class="sl-ciab">${[1, 2].map(k => `<figure class="sl-card"><span class="sl-letter">${'AB'[k - 1]}</span>${pic(imgs[k - 1])}<figcaption>${esc(rows[k].t.replace(/^[AB]\b\s*/, ''))}</figcaption></figure>`).join('')}</div>${rows.slice(3).map(r => `<p class="sl-qrow">${esc(r.t)}</p>`).join('')}`;
    else body = `<div class="sl-ciq">${rows.map((r, i) => `<p class="${i ? 'sl-qrow' : ''}">${esc(r.t)}</p>`).join('')}</div>${imgs.length ? `<div class="sl-cipics imgs${imgs.length}">${imgs.map(id => pic(id)).join('')}</div>` : ''}`;
    body += w.hint ? `<p class="sl-hint">${esc(w.hint)}</p>` : '';
  } else if (w.layout === 'agenda') {
    const rows = items.filter(i => i.t);
    body = `${w.sub ? `<p class="sl-agsub">${esc(w.sub)}</p>` : ''}<ol class="sl-agenda ${rows.length > 6 ? 'cols2' : ''}">${rows.map(it => `<li>${it.img ? pic(it.img, 'sl-agic') : '<span class="sl-agic"></span>'}<span class="sl-agt">${esc(it.t)}</span>${it.at || it.min ? `<span class="sl-agtime">${it.at ? `<b>${esc(it.at)}</b>` : ''}${it.min ? `<small>${it.min} Min.</small>` : ''}</span>` : ''}</li>`).join('')}</ol>`;
  } else if (w.layout === 'two') {
    body = `<div class="sl-two">${items.slice(0, 2).map((it, i) => `<figure class="sl-card"><span class="sl-no">${i + 1}</span>${it.t ? `<figcaption>${esc(it.t)}</figcaption>` : ''}${pic(it.img)}</figure>`).join('')}</div>`;
  } else {
    const imgs = items.filter(i => i.img), text = items.filter(i => i.t);
    // Bildfolge (POTM 08): gleich viele Bilder und Zeilen (2–4) → nummerierte Bilder mit Unterschrift
    if (imgs.length >= 2 && imgs.length === text.length && !w.grid) {
      body = `<div class="sl-seq n${imgs.length}">${imgs.map((it, i) => `<figure class="sl-card"><span class="sl-no">${i + 1}</span>${pic(it.img)}<figcaption>${esc(text[i].t)}</figcaption></figure>`).join('')}</div>`;
      return `<div class="sl sl-l-seq fam-${fam}">${head ? `<h3 class="sl-head">${esc(head)}</h3>` : ''}${body}</div>`;
    }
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
  const w = arr(widgets).find(x => x.type === 'slide' && !x.shown && ((x.layout === 'abcd' && Number.isInteger(x.sol) && x.sol >= 0) || (x.layout === 'qa' && arr(x.items).some(i => i.sol))));
  if (!w) return false;
  patch(w.id, x => { x.shown = true; });
  return true;
}
