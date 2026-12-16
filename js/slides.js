// Objekt „Folie“ (seit 2.43.0): die Bildfolien der KWS-PowerPoint-Vorlagen auf dem Bildschirm – entsteht aus einer
// Phase im Bereich Stunden (lessons.js), nicht über die Leiste des Bildschirms.
//   abcd     Wiederholung A–D: Frage, bis zu vier Bildkarten mit Buchstaben, Lösung per Klick
//   progress Werkstück heute: Bild des Werkstücks, Arbeitsfolge als Fortschrittslinie (erledigt gefüllt, aktuell Ring und fett, offen hell)
//   media    Erklärbild bzw. Tafelbild: ein oder zwei Bilder, daneben Text; „kariert“ zeigt Karopapier wie an der Tafel
//   two      Abschluss: zwei Karten nebeneinander, je Frage und Bild darunter
//   ci       Check-in (seit 2.49.0): Frage oben, darunter groß das Bild (Skala 1–5) bzw. bei „Entweder – oder“ zwei Bildkarten A und B
//   hall     Spiel / Station (seit 2.58.0, Sport): Hallenplan groß, daneben Ablauf und Regeln, unten die Variation
//   video    Video (seit 2.72.0): Google-Drive- oder YouTube-Video als eingebetteter Player über die ganze Folie
//   heft     Hilfeheft-Seite (seit 2.80.0): Seiten aus einem Hilfeheft (js/hilfehefte.js) groß, „Weiter“ blättert Seite für Seite
//   agenda   Heute im Angebot (seit 2.49.0): die Phasen der Stunde mit Symbol, Uhrzeit und Minuten wie in der POTM
// Farbfamilie wie in der POTM: info blau, allg grün, auftrag terrakotta. Bilder: <img data-img> (images.hydrate).
import { esc, icon } from './ui.js';
import { imgTag } from './images.js';
import { planById, boardSvg } from './hall.js';
import * as work from './arbeitsstand.js';
import * as hefte from './hilfehefte.js';

const arr = v => (Array.isArray(v) ? v : []);
const LETTERS = 'ABCD';

export function html(w) {
  const items = arr(w.items).slice(0, w.layout === 'abcd' || w.layout === 'two' ? 4 : 16), fam = ['info', 'allg', 'auftrag'].includes(w.fam) ? w.fam : 'info';
  const head = String(w.head || '').trim();
  // Platz rechts für den Timer darüber (seit 2.55.1)
  const ov = Number(w.ovr) > 0 ? Math.min(600, Number(w.ovr)) : 0, ovr = ov ? ' ovr' : '', ovs = ov ? ` style="--ovr:${ov}px"` : '';
  const pic = (id, cls = '') => (id ? `<span class="sl-imgbox ${cls}">${imgTag(id, 'sl-img')}</span>` : '');
  let body = '';
  if (w.layout === 'abcd') {
    const sol = Number.isInteger(w.sol) ? w.sol : -1, shown = !!w.shown && sol >= 0;
    body = `<div class="sl-abcd n${Math.max(2, items.length)} ${items.some(i => i.img) ? 'with-img' : 'no-img'}">${items.map((it, i) => `<figure class="sl-card ${shown ? (i === sol ? 'right' : 'dim') : ''}"><span class="sl-letter">${LETTERS[i]}</span>${pic(it.img)}${it.t ? `<figcaption>${esc(it.t)}</figcaption>` : ''}</figure>`).join('')}</div>
      ${sol >= 0 ? `<button type="button" class="btn ${shown ? 'ghost' : 'primary'} sm sl-solbtn" data-act="sl-sol">${shown ? 'Lösung ausblenden' : 'Lösung zeigen'}</button>` : ''}`;
  } else if (w.layout === 'progress') {
    // seit 2.50.0 wie eine Seite im Hilfeheft: links groß das Werkstück, rechts „Heute“, Hinweise als Karten und „Achtung“ rot,
    // unten die Arbeitsfolge als Leiste (erledigt mit Haken, heute hervorgehoben, offen hell)
    const cur = Number.isInteger(w.cur) ? w.cur : -1, img = items.find(i => i.img)?.img, steps = items.filter(i => i.t), notes = arr(w.notes).filter(Boolean);
    const warn = notes.filter(n => /^(!|achtung)/i.test(n)).map(n => n.replace(/^(!\s*|achtung:?\s*)/i, '')), info = notes.filter(n => !/^(!|achtung)/i.test(n));
    const now = cur >= 0 ? steps[cur] : null;
    body = `<div class="sl-werk ${img ? 'with-img' : 'no-img'}">${img ? `<div class="sl-wpic">${pic(img, 'sl-work')}</div>` : ''}<div class="sl-wcol">
      ${now ? `<div class="sl-wnow"><span class="sl-wno">${cur + 1}</span><div><small>Heute</small><b>${esc(now.t)}</b></div></div>` : ''}
      ${info.map(n => { const m = /^(.{2,60}?\?)\s+(.+)$/.exec(n); return `<div class="sl-wcard">${m ? `<b>${esc(m[1])}</b><span>${esc(m[2])}</span>` : `<span>${esc(n)}</span>`}</div>`; }).join('')}
      ${warn.length ? `<div class="sl-wcard warn"><b>⚠ Achtung</b>${warn.map(n => `<span>${esc(n)}</span>`).join('')}</div>` : ''}
      ${!now && !notes.length ? `<div class="sl-wcard"><span>Was ist heute dein nächster Schritt? Schau in die Arbeitsfolge und ins Hilfeheft.</span></div>` : ''}</div></div>
      <ol class="sl-wstrip n${Math.min(12, steps.length)}">${steps.map((it, i) => `<li class="${cur < 0 ? 'open' : i < cur ? 'done' : i === cur ? 'cur' : 'open'}"><span class="sl-wsn">${cur >= 0 && i < cur ? '✓' : i + 1}</span><span>${esc(it.t)}</span></li>`).join('')}</ol>`;
  } else if (w.layout === 'hall') {
    const p = w.planId ? planById(w.planId) : null, own = items.filter(i => i.t).map(i => i.t), rules = own.length ? own : arr(p?.rules?.items).slice(0, 8);
    body = `<div class="sl-hall ${p ? 'with-plan' : 'no-plan'}">${p ? `<div class="sl-hplan hall-mini">${boardSvg(p, { crop: true })}</div>` : ''}
      <div class="sl-hcol">${rules.length ? `<ol class="sl-num n${Math.min(10, rules.length)}">${rules.map((t, i) => `<li><span class="sl-no">${i + 1}</span><span>${esc(t)}</span></li>`).join('')}</ol>` : `<p class="muted">${p ? 'Noch keine Regeln – im Hallenplan oder hier in der Phase ergänzen.' : 'Kein Hallenplan gewählt.'}</p>`}
      ${w.hint ? `<p class="sl-hvar"><b>Variation</b><span>${esc(w.hint)}</span></p>` : ''}</div></div>`;
  } else if (w.layout === 'heft') {
    const pages = arr(w.pages), k = Math.max(0, Math.min(pages.length - 1, Number(w.step) || 0));
    body = `<div class="sl-heft">${pages.length ? hefte.slidePage(w.heft, pages[k]) : hefte.slidePage(w.heft, -1)}</div>${pages.length > 1 ? `<div class="w-ctrl sl-hnav"><button class="round-btn" data-act="sl-hprev" aria-label="Vorige Seite" ${k ? '' : 'disabled'}>${icon('back', 18)}</button><span>${k + 1} / ${pages.length}</span><button class="round-btn" data-act="sl-hnext" aria-label="Nächste Seite" ${k < pages.length - 1 ? '' : 'disabled'}>${icon('forward', 18)}</button></div>` : ''}`;
  } else if (w.layout === 'steps') {
    // Ankommen, Vor der praktischen Arbeit (POTM 20/16): nummerierte Schritte, rechts die Bilder
    const imgs = arr(w.imgs).filter(Boolean), steps = items.filter(i => i.t);
    body = `<div class="sl-stepsl ${imgs.length ? 'with-img' : ''}"><ol class="sl-num n${Math.min(10, steps.length)}">${steps.map((it, i) => `<li><span class="sl-no">${i + 1}</span><span>${esc(it.t)}</span></li>`).join('')}</ol>${imgs.length ? `<div class="sl-side imgs${imgs.length}">${imgs.map(id => pic(id)).join('')}</div>` : ''}</div>`;
  } else if (w.layout === 'qa') {
    // Frage mit Lösung (POTM 17 Wiederholung, 19 Abschluss – Methode, 22 Check-in – Frage): Zeilen mit „→“ davor sind
    // Lösungen und erscheinen erst per Klick (wie in PowerPoint); unten die Antwortform als Hinweis
    // seit 2.76.0 Schritt für Schritt (Lehrkraft 13.12.2026: „wird wieder alles auf einmal eingeblendet“): jeder Klick deckt die nächste Lösung auf
    const imgs = arr(w.imgs).filter(Boolean), rows = items.filter(i => i.t), hasSol = rows.some(i => i.sol), nSol = rows.filter(i => i.sol).length, upTo = qaShown(w, nSol), shown = upTo >= nSol;
    let sj = 0;
    const bul = !hasSol && rows.length > 1 && !rows.some(it => /^\d+[.)]/.test(it.t));   // seit 2.51.0 Stichpunkte mit Punkt davor
    body = `<div class="sl-qa ${imgs.length ? 'with-img' : ''}"><div class="sl-qrows ${bul ? 'bul' : ''}">${rows.map(it => it.sol ? `<p class="sl-sol ${sj++ < upTo ? 'on' : ''}">${esc(it.t)}</p>` : (m => (h => m ? `<p class="sl-qrow num${h}"><span class="sl-no">${m[1]}</span><span>${esc(m[2])}</span></p>` : `<p class="sl-qrow${h}">${esc(it.t)}</p>`)(sj > upTo ? ' sl-qwait' : ''))(it.t.match(/^(\d{1,2})[.)]\s*(.+)$/))).join('')}</div>${imgs.length ? `<div class="sl-side imgs${imgs.length}">${imgs.map(id => pic(id)).join('')}</div>` : ''}</div>
      ${w.hint ? `<p class="sl-hint">${esc(w.hint)}</p>` : ''}${hasSol ? `<button type="button" class="btn ${shown ? 'ghost' : 'primary'} sm sl-solbtn" data-act="sl-sol">${shown ? 'Lösung ausblenden' : upTo > 0 ? 'Nächste Lösung' : 'Lösung zeigen'}</button>` : ''}`;
  } else if (w.layout === 'ci') {
    const imgs = arr(w.imgs).filter(Boolean), rows = items.filter(i => i.t), ab = imgs.length === 2 && rows.length >= 3 && /^A\b/.test(rows[1].t) && /^B\b/.test(rows[2].t);
    if (ab) body = `<p class="sl-ciq">${esc(rows[0].t)}</p><div class="sl-ciab">${[1, 2].map(k => `<figure class="sl-card"><span class="sl-letter">${'AB'[k - 1]}</span>${pic(imgs[k - 1])}<figcaption>${esc(rows[k].t.replace(/^[AB]\b\s*/, ''))}</figcaption></figure>`).join('')}</div>${rows.slice(3).map(r => `<p class="sl-qrow">${esc(r.t)}</p>`).join('')}`;
    else body = `<div class="sl-ciq">${rows.map((r, i) => `<p class="${i ? 'sl-qrow' : ''}">${esc(r.t)}</p>`).join('')}</div>${imgs.length ? `<div class="sl-cipics imgs${imgs.length}">${imgs.map(id => pic(id)).join('')}</div>` : ''}`;
    body += w.hint ? `<p class="sl-hint">${esc(w.hint)}</p>` : '';
  } else if (w.layout === 'agenda') {
    // seit 2.51.0 wie die POTM-Folie: eine Spalte, nummeriert, kurzer Name, rechts ein Stichwort und die Uhrzeit
    const rows = items.filter(i => i.t).slice(0, 6);
    body = `${w.sub ? `<p class="sl-agsub">${esc(w.sub)}</p>` : ''}<ol class="sl-agenda n${rows.length}">${rows.map((it, i) => `<li><span class="sl-agno">${i + 1}</span>${it.img ? pic(it.img, 'sl-agic') : '<span class="sl-agic"></span>'}<span class="sl-agt">${esc(it.t)}</span>${it.key ? `<span class="sl-agkey">${esc(it.key)}</span>` : '<span></span>'}${it.at ? `<span class="sl-agtime"><b>${esc(it.at)}</b></span>` : '<span></span>'}</li>`).join('')}</ol>`;
  } else if (w.layout === 'build') {
    // Stiller Impuls (seit 2.51.0): Ebenen übereinander, w.step = sichtbare Bilder; danach erscheint der Text
    const imgs = arr(w.imgs).filter(Boolean), step = Math.max(0, Math.min(imgs.length + 1, stepOf(w))), rows = items.filter(i => i.t);
    body = `<div class="sl-build ${rows.length ? 'with-text' : ''}"><div class="sl-layers">${imgs.map((id, i) => `<span class="sl-layer ${i < step ? 'on' : ''}">${imgTag(id, 'sl-img')}</span>`).join('')}</div>${rows.length ? `<ul class="sl-btext ${step > imgs.length ? 'on' : ''}">${rows.map(r => `<li>${esc(r.t)}</li>`).join('')}</ul>` : ''}</div>`;
  } else if (w.layout === 'video') {
    // seit 2.72.0: Video in Google Drive oder YouTube direkt auf der Folie (Player mit Pause und Spulen); Stichpunkte als eine Zeile darunter
    const src = embedUrl(w.link), note = items.filter(i => i.t).map(i => i.t).join(' · ');
    // seit 2.74.0: eigener Knopf „Vollbild“ (nur das Video, die Präsentation bleibt danach im Vollbild); der Vollbild-Knopf des Players ist aus, „In neuem Tab öffnen“ entfällt (Lehrkraft 12.12.2026)
    body = `<div class="sl-video">${src ? `<iframe src="${esc(src)}" title="${esc(head || 'Video')}" allow="autoplay; encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin"></iframe><button type="button" class="sl-vfull" data-act="sl-vfull" aria-label="Video im Vollbild" title="Video im Vollbild (noch einmal klicken: zurück)">${FULL_SVG}<span class="sl-von">Vollbild</span><span class="sl-voff">Zurück</span></button>` : '<p class="sl-vnone">Kein einbettbarer Video-Link</p>'}</div>${note ? `<p class="sl-vnote">${esc(note)}</p>` : ''}`;
  } else if (w.layout === 'pause') {
    const imgs = arr(w.imgs).filter(Boolean), rows = items.filter(i => i.t);
    body = `<div class="sl-pause">${imgs.length ? `<div class="sl-ppic">${pic(imgs[0])}</div>` : ''}<div class="sl-ptext">${rows.map((r, i) => `<p class="${i === rows.length - 1 && /^Weiter um/.test(r.t) ? 'sl-pback' : ''}">${esc(r.t)}</p>`).join('')}</div></div>`;
  } else if (w.layout === 'two') {
    // seit 2.50.0 besser lesbar: Frage groß und dunkel oben, Bild darunter, Antwortform als Leiste
    // seit 2.56.0 wie der Check-in: andere Abschlussform wählen oder per Zufall (w.alts, w.alt; 0 = die der Stunde)
    const alts = arr(w.alts), ai = alts.length > 1 ? Math.max(0, Math.min(alts.length - 1, Number(w.alt) || 0)) : 0, A = ai ? alts[ai] : null;
    const its = A ? arr(A.items) : items, hint = A ? A.hint : w.hint;
    const bar = alts.length > 1 ? `<div class="w-ctrl sl-altbar"><button class="round-btn" data-act="sl-alt-back" aria-label="Vorherige Abschlussform" title="Vorherige Abschlussform" ${Number.isInteger(w.altPrev) ? '' : 'disabled'}>${icon('back', 18)}</button><span class="sl-altname">${esc(alts[ai].name || '')}</span><button class="round-btn" data-act="sl-alt-step" aria-label="Nächste Form" title="Nächste Form (der Reihe nach)">${icon('forward', 18)}</button><button class="btn primary ci-go" data-act="sl-alt-next">${icon('dice', 17)} Zufall</button></div>` : '';
    // seit 2.78.0: Form „Arbeitsstand“ – die Tabelle aus dem Bereich Arbeitsstand, direkt abhaken; auf den anderen Formen ein Knopf dorthin
    const wk = alts.findIndex(x => x && x.work), wkBtn = wk > 0 && wk !== ai ? `<button type="button" class="btn ghost sm sl-workbtn" data-act="sl-alt-work">${icon('check', 15)} Arbeitsstand</button>` : '';
    if (A && A.work) body = `${work.slideTable(A.work)}<div class="sl-hintrow"><p class="sl-hint">${esc(A.hint || '')}</p>${bar}</div>`;
    else body = `<div class="sl-two ${its.length === 1 ? 'one' : ''}">${its.slice(0, 2).map((it, i) => `<figure class="sl-card">${its.length > 1 ? `<span class="sl-no">${i + 1}</span>` : ''}${it.t ? `<figcaption>${esc(it.t)}</figcaption>` : ''}${pic(it.img)}</figure>`).join('')}</div>${hint || bar ? `<div class="sl-hintrow">${hint ? `<p class="sl-hint">${esc(hint)}</p>` : '<span></span>'}${wkBtn}${bar}</div>` : ''}`;
  } else {
    const imgs = items.filter(i => i.img), text = items.filter(i => i.t);
    // Bildfolge (POTM 08): gleich viele Bilder und Zeilen (2–4) → nummerierte Bilder mit Unterschrift
    if (imgs.length >= 2 && imgs.length === text.length && !w.grid) {
      body = `<div class="sl-seq n${imgs.length}">${imgs.map((it, i) => `<figure class="sl-card"><span class="sl-no">${i + 1}</span>${pic(it.img)}<figcaption>${esc(text[i].t)}</figcaption></figure>`).join('')}</div>`;
      return `<div class="sl sl-l-seq fam-${fam}${ovr}"${ovs}>${head ? `<h3 class="sl-head">${esc(head)}</h3>` : ''}${body}</div>`;
    }
    body = `<div class="sl-media ${imgs.length ? 'with-img' : 'no-img'} ${text.length ? 'with-text' : 'no-text'} imgs${imgs.length}">${imgs.length ? `<div class="sl-pics">${imgs.map(i => pic(i.img)).join('')}</div>` : ''}${text.length ? `<ul class="sl-text">${text.map(i => `<li>${esc(i.t)}</li>`).join('')}</ul>` : ''}</div>`;
  }
  // seit 2.52.1: Link der Phase (z. B. Video in Google Drive) als Knopf – öffnet in einem neuen Tab, nichts wird in die App geladen
  // seit 2.74.0 auf der Video-Folie kein Link-Knopf mehr
  const link = w.layout !== 'video' && /^https:\/\/\S+$/.test(String(w.link || '')) ? `<a class="btn primary sm sl-link" href="${esc(w.link)}" target="_blank" rel="noopener">${/video|youtu|\.mp4|drive\.google/i.test(w.link + ' ' + head) ? '▶ Video öffnen' : 'Öffnen'}</a>` : '';
  return `<div class="sl sl-l-${esc(w.layout || 'media')} fam-${fam} ${w.grid ? 'grid' : ''}${ovr}"${ovs}>${head ? `<h3 class="sl-head">${esc(head)}</h3>` : ''}${w.q ? `<p class="sl-q">${esc(w.q)}</p>` : ''}${body}${link}</div>`;
}
// seit 2.74.0: nur das Video in den Vollbildmodus; läuft die Präsentation schon im Vollbild, kehrt sie beim Zurück dorthin zurück
const FULL_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function videoFull(el) {
  if (!el) return;
  if (document.fullscreenElement === el) { document.exitFullscreen?.().catch(() => {}); return; }
  el.requestFullscreen?.({ navigationUI: 'hide' })?.catch?.(() => {});
}
// Klick auf „Lösung zeigen“; true = erledigt
export function click(act, w, patch, b) {
  if (act === 'sl-vfull') { videoFull(b?.closest('.sl-video')); return true; }
  if (w && act === 'sl-alt-next') { const n = arr(w.alts).length; if (n > 1) patch(w.id, x => { const cur = Number(x.alt) || 0; let k = cur; while (k === cur) k = Math.floor(Math.random() * n); x.altPrev = cur; x.alt = k; }); return true; }
  if (w && act === 'sl-alt-step') { const n = arr(w.alts).length; if (n > 1) patch(w.id, x => { const cur = Number(x.alt) || 0; x.altPrev = cur; x.alt = (cur + 1) % n; }); return true; }   // seit 2.57.0
  if (w && act === 'sl-alt-work') { const k = arr(w.alts).findIndex(x => x && x.work); if (k > 0) patch(w.id, x => { x.altPrev = Number(x.alt) || 0; x.alt = k; }); return true; }
  if (act === 'sl-work') { work.slideTick(b?.dataset.b, b?.dataset.k, Number(b?.dataset.i)); return true; }
  if (w && act === 'sl-alt-back') { if (Number.isInteger(w.altPrev)) patch(w.id, x => { const c = Number(x.alt) || 0; x.alt = x.altPrev; x.altPrev = c; }); return true; }
  if (w && (act === 'sl-hprev' || act === 'sl-hnext')) { const n = arr(w.pages).length; patch(w.id, x => { x.step = Math.max(0, Math.min(n - 1, (Number(x.step) || 0) + (act === 'sl-hnext' ? 1 : -1))); }); return true; }
  if (act !== 'sl-sol' || !w) return false;
  if (w.layout === 'qa') { const n = solCount(w); patch(w.id, x => { const k = qaShown(x, n); x.shown = k >= n ? 0 : k + 1; }); return true; }
  patch(w.id, x => { x.shown = !x.shown; });
  return true;
}
// Frage mit Lösung: shown = Zahl der aufgedeckten Lösungen (true aus älteren Ständen = alle)
const solCount = w => arr(w.items).filter(i => i.t && i.sol).length;
function qaShown(w, n) { return w.shown === true ? n : Math.max(0, Math.min(n, Number(w.shown) || 0)); }
// seit 2.56.0 beginnt der stille Impuls leer (step 0), jeder Klick blendet ein Bild ein (Lehrkraft 10.12.2026)
const stepOf = w => (Number.isFinite(Number(w.step)) && w.step !== '' && w.step !== null ? Math.max(0, Number(w.step)) : 1);
// Weiterklicken wie in PowerPoint: zuerst die Lösung aufdecken, dann die nächste Phase. true = aufgedeckt
export function reveal(widgets, patch) {
  const h = arr(widgets).find(x => x.type === 'slide' && x.layout === 'heft' && (Number(x.step) || 0) < arr(x.pages).length - 1);   // seit 2.80.0: Hilfeheft Seite für Seite
  if (h) { patch(h.id, x => { x.step = (Number(x.step) || 0) + 1; }); return true; }
  const b = arr(widgets).find(x => x.type === 'slide' && x.layout === 'build' && stepOf(x) < arr(x.imgs).filter(Boolean).length + (arr(x.items).some(i => i.t) ? 1 : 0));
  if (b) { patch(b.id, x => { x.step = stepOf(x) + 1; }); return true; }
  const q = arr(widgets).find(x => x.type === 'slide' && x.layout === 'qa' && qaShown(x, solCount(x)) < solCount(x));
  if (q) { const n = solCount(q); patch(q.id, x => { x.shown = qaShown(x, n) + 1; }); return true; }
  const w = arr(widgets).find(x => x.type === 'slide' && !x.shown && x.layout === 'abcd' && Number.isInteger(x.sol) && x.sol >= 0);
  if (!w) return false;
  patch(w.id, x => { x.shown = true; });
  return true;
}
// Einbett-Adresse für Videos (seit 2.72.0): Google-Drive-Datei → /preview, YouTube → youtube-nocookie (Startzeit t= bleibt).
// Drive spielt eingebettet nur zuverlässig ab, wenn die Datei „Jeder mit dem Link“ freigegeben ist (Brave sperrt die Anmeldung in fremden Seiten).
export function embedUrl(link) {
  const u = String(link || '').trim();
  if (!/^https:\/\//.test(u)) return '';
  let m = u.match(/^https:\/\/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{10,})/);
  if (m) return `https://drive.google.com/file/d/${m[1]}/preview`;
  m = u.match(/^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  if (m) { const t = (u.match(/[?&](?:t|start)=(\d+)/) || [])[1]; return `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0${t ? '&start=' + t : ''}`; }
  return '';
}
