// Folien einer Stunde herunterladen (seit 2.50.0) – für die Unterrichtsskizze:
//   PDF  alle Folien als Seiten 16:9 über den Druckdialog des Browsers („Als PDF speichern“), scharf und mit Text
//   JPG  jede Folie als Bild 1920 × 1080 (SVG mit foreignObject → Canvas), Dateiname mit Datum, Nummer und Phase
// Seit 2.80.1 (Lehrkraft 17.12.2026: „beim Exportieren sind die Präsentationen nicht identisch in den PDFs“) entstehen die
// Seiten wie in der großen Ansicht statt wie die kleine Vorschau im Editor: Folie randlos über die ganze Seite, Timer oben
// rechts im selben Maßstab (screen.presentLayout, dieselben Regeln wie beim Präsentieren), Bilder aus Drive und Hallenpläne
// gefüllt, Hilfeheft-Seiten mit angepasster Schrift. Eine Phase „Hilfeheft-Seite“ ergibt je Heftseite eine Seite (wie
// „Weiter“ blättert), ein stiller Impuls erscheint vollständig aufgedeckt. Knöpfe und Animationen fallen weg.
import { stageHtml, stageLive, presentLayout } from './screen.js';
import * as images from './images.js';
import * as hall from './hall.js';
import { toast } from './ui.js';

const W = 1280, H = 720;
const FIX = `*{animation:none!important;transition:none!important;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}.w-tools,.w-resize,.w-ctrl,.no-present,.sl-solbtn,.sl-vfull,.qw-ctl,.ci-modes,.ci-ctrl,.w-state,.sl-hnav{display:none!important}
html,body{margin:0;padding:0;background:#fff}.pg{width:${W}px;height:${H}px;overflow:hidden;position:relative;break-after:page;page-break-after:always}.pg:last-child{break-after:auto;page-break-after:auto}
.pg .screen{position:absolute;inset:0;margin:0;padding:0}.pg .stage-wrap{position:absolute!important;inset:0!important;margin:0!important;border:0!important;border-radius:0!important;height:${H}px!important;z-index:auto!important}
.pg .widget.selected{box-shadow:none}`;
// Farben und Schriften der App (CSS-Variablen von :root) mitnehmen
function vars() {
  const cs = getComputedStyle(document.documentElement), out = [];
  for (let i = 0; i < cs.length; i++) { const k = cs[i]; if (k.startsWith('--')) out.push(`${k}:${cs.getPropertyValue(k)}`); }
  return out.join(';').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}
const toData = blob => new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => res(''); r.readAsDataURL(blob); });
const tick = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
const safe = t => String(t || '').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
const baseName = l => `${l.date || 'ohne Datum'} ${safe(l.title || 'Stunde')}`;

// Seiten: je Phase eine, bei „Hilfeheft-Seite“ eine je Heftseite
function pageList(l, build, titleOf) {
  const out = [];
  l.phases.forEach((p, i) => {
    const ws = build(l, i), isHeft = w => w.type === 'slide' && w.layout === 'heft', h = ws.find(isHeft), n = h ? Math.max(1, (h.pages || []).length) : 1;
    ws.forEach(w => { if (w.type === 'slide' && w.layout === 'build') w.step = (w.imgs || []).filter(Boolean).length + 1; });
    for (let k = 0; k < n; k++) {
      const c = k ? structuredClone(ws) : ws;
      if (h) c.find(isHeft).step = k;
      out.push({ i, ws: c, name: `${String(i + 1).padStart(2, '0')}${n > 1 ? '-' + (k + 1) : ''} ${safe(titleOf(p))}` });
    }
  });
  return out;
}
// Warten, bis alle Bilder gefüllt sind (eigene Bilder, Drive-Bilder; höchstens 15 s)
async function settle(doc) {
  const end = Date.now() + 15000;
  while (Date.now() < end && doc.querySelector('img[data-img]:not([src]), img[data-ref]:not([src])')) await new Promise(r => setTimeout(r, 150));
  await Promise.all([...doc.images].map(i => (i.complete ? null : new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 8000); }))));
}

// Alle Seiten in einem unsichtbaren Rahmen von genau 1280 × 720 setzen (wie ein Beamer) und dort messen
async function render(l, { build, titleOf }) {
  const pages = pageList(l, build, titleOf), frame = document.createElement('iframe');
  frame.style.cssText = `position:fixed;left:-${W * 3}px;top:0;width:${W}px;height:${H}px;border:0;opacity:0;pointer-events:none`;
  frame.setAttribute('aria-hidden', 'true');
  document.body.append(frame);
  const doc = frame.contentDocument, cls = document.body.className.replace(/\bpresenting\b/g, '').trim() + ' presenting';
  doc.open(); doc.write(`<!DOCTYPE html><html lang="de"${document.documentElement.dataset.theme ? ` data-theme="${document.documentElement.dataset.theme}"` : ''}><head><meta charset="utf-8"><title>${safe(baseName(l))}</title><base href="${document.baseURI}">
    <link rel="stylesheet" href="styles.css"><style>${FIX}@page{size:${W}px ${H}px;margin:0}</style></head>
    <body class="${cls}" style="${vars()}">${pages.map(pg => `<div class="pg"><div class="screen bg-paper"><div class="stage-wrap"><div class="stage">${stageHtml(pg.ws)}</div></div></div></div>`).join('')}</body></html>`);
  doc.close();
  await new Promise(r => (doc.readyState === 'complete' ? r() : frame.addEventListener('load', r, { once: true })));
  await doc.fonts?.ready;
  const els = [...doc.querySelectorAll('.pg')];
  els.forEach(el => { images.hydrate(el); el.querySelectorAll('.hall-mini').forEach(hall.hydrateSvg); });
  await settle(doc);
  // wie beim Präsentieren: erst setzen, dann die laufende Ansicht füllen (Timer mit voller Zeit, Schrift der Karten einpassen)
  els.forEach((el, n) => { presentLayout(el.querySelector('.stage-wrap'), el.querySelector('.stage'), pages[n].ws, W, H); stageLive(el, pages[n].ws); });
  els.forEach(el => images.hydrate(el));   // Schrift der Hilfeheft-Seiten nach dem Setzen noch einmal einpassen
  await tick(); await tick();
  return { frame, doc, pages, els };
}

export async function pdf(l, opts) {
  toast('PDF wird vorbereitet …');
  const { frame } = await render(l, opts);
  frame.contentWindow.focus(); frame.contentWindow.print();
  setTimeout(() => frame.remove(), 60000);
}

// Alle Bilder als data:-Adressen einsetzen (für das SVG-Bild der JPG-Ausgabe)
async function inlineImages(el) {
  await Promise.all([...el.querySelectorAll('img')].map(async img => {
    try { const src = img.getAttribute('src'); if (!src || src.startsWith('data:')) return; img.src = await toData(await (await fetch(img.src)).blob()); }
    catch { img.removeAttribute('src'); }
  }));
}
export async function jpg(l, { build, titleOf, only = null }) {
  const { frame, doc, pages, els } = await render(l, { build, titleOf });
  const css = await fetch('./styles.css').then(r => r.text()).catch(() => '');
  const style = css.replace(/body\.presenting/g, '.presenting') + FIX, v = vars(), cls = doc.body.className, scale = 1.5;
  let n = 0;
  try {
    for (let j = 0; j < els.length; j++) {
      const { i, name } = pages[j];
      if (only !== null && i !== only) continue;
      const node = els[j]; await inlineImages(node);
      const xhtml = new XMLSerializer().serializeToString(node);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * scale}" height="${H * scale}"><foreignObject width="${W}" height="${H}" transform="scale(${scale})">
        <div xmlns="http://www.w3.org/1999/xhtml" class="${cls}" style="${v};width:${W}px;height:${H}px;background:#fff;margin:0"><style><![CDATA[${style.replace(/\]\]>/g, '')}]]></style>${xhtml}</div></foreignObject></svg>`;
      const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      try { await img.decode(); } catch { toast(`Folie ${i + 1} ließ sich nicht als Bild speichern.`, { kind: 'warn' }); continue; }
      const c = Object.assign(document.createElement('canvas'), { width: W * scale, height: H * scale }), g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0);
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9)); if (!blob) continue;
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `${baseName(l)} – ${name}.jpg` });
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      n++; await new Promise(r => setTimeout(r, 350));
    }
  } finally { frame.remove(); }
  return n;
}
