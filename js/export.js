// Folien einer Stunde herunterladen (seit 2.50.0) – für die Unterrichtsskizze:
//   PDF  alle Folien als Seiten 16:9 über den Druckdialog des Browsers („Als PDF speichern“), scharf und mit Text
//   JPG  jede Folie als Bild 1920 × 1080 (SVG mit foreignObject → Canvas), Dateiname mit Datum, Nummer und Phase
// Die Folien entstehen wie die Vorschau im Editor (screen.previewHtml), ohne Knöpfe und Animationen.
import { previewHtml } from './screen.js';
import * as images from './images.js';
import { toast } from './ui.js';

const W = 1280, H = 720;
let cssText = null;
async function css() {
  if (cssText) return cssText;
  cssText = await fetch('./styles.css').then(r => r.text()).catch(() => '');
  return cssText;
}
const FIX = `*{animation:none!important;transition:none!important}.w-tools,.w-resize,.w-ctrl,.no-present,.sl-solbtn,.sl-vfull,.qw-ctl,.ci-modes,.ci-ctrl,.w-state{display:none!important}
.pv-wrap{border-radius:0!important;box-shadow:none!important;margin:0!important}.widget{box-shadow:none}`;
// Farben und Schriften der App (CSS-Variablen von :root) mitnehmen
function vars() {
  const cs = getComputedStyle(document.documentElement), out = [];
  for (let i = 0; i < cs.length; i++) { const k = cs[i]; if (k.startsWith('--')) out.push(`${k}:${cs.getPropertyValue(k)}`); }
  return out.join(';').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}
const toData = blob => new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => res(''); r.readAsDataURL(blob); });
// Alle Bilder als data:-Adressen einsetzen (eigene Bilder aus der Bilderablage, feste Bilder der App per fetch)
async function inlineImages(el) {
  await Promise.all([...el.querySelectorAll('img')].map(async img => {
    const id = img.dataset.img;
    try {
      if (id && images.ID_RE.test(id)) { img.src = (await images.toDataUrl(id)) || ''; return; }
      const src = img.getAttribute('src'); if (!src || src.startsWith('data:')) return;
      img.src = await toData(await (await fetch(src)).blob());
    } catch { img.removeAttribute('src'); }
  }));
}
function slideNodes(l, build) {
  return l.phases.map((p, i) => { const box = document.createElement('div'); box.innerHTML = previewHtml(build(l, i), { width: W }); return box.firstElementChild; });
}
const safe = t => String(t || '').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
const baseName = l => `${l.date || 'ohne Datum'} ${safe(l.title || 'Stunde')}`;

export async function pdf(l, { build, titleOf }) {
  const nodes = slideNodes(l, build), frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0';
  document.body.append(frame);
  const doc = frame.contentDocument;
  doc.open(); doc.write(`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>${safe(baseName(l))}</title><base href="${document.baseURI}">
    <link rel="stylesheet" href="styles.css"><style>${FIX}@page{size:${W}px ${H}px;margin:0}html,body{margin:0;padding:0;background:#fff}
    .pg{width:${W}px;height:${H}px;overflow:hidden;break-after:page;page-break-after:always;position:relative}.pg:last-child{break-after:auto}</style></head>
    <body class="${document.body.className.replace(/\bpresenting\b/, '')}" style="${vars()}">${nodes.map(n => `<div class="pg">${n.outerHTML}</div>`).join('')}</body></html>`);
  doc.close();
  await inlineImages(doc.body);
  await new Promise(r => (doc.readyState === 'complete' ? r() : frame.addEventListener('load', r, { once: true })));
  await Promise.all([...doc.images].map(i => (i.complete ? null : new Promise(r => { i.onload = i.onerror = r; }))));
  await doc.fonts?.ready;
  frame.contentWindow.focus(); frame.contentWindow.print();
  setTimeout(() => frame.remove(), 60000);
}

export async function jpg(l, { build, titleOf, only = null }) {
  const style = (await css()) + FIX, v = vars(), cls = document.body.className.replace(/\bpresenting\b/, '');
  const nodes = slideNodes(l, build), scale = 1.5;
  let n = 0;
  for (let i = 0; i < nodes.length; i++) {
    if (only !== null && i !== only) continue;
    const node = nodes[i]; await inlineImages(node);
    const xhtml = new XMLSerializer().serializeToString(node);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * scale}" height="${H * scale}"><foreignObject width="${W}" height="${H}" transform="scale(${scale})">
      <div xmlns="http://www.w3.org/1999/xhtml" class="${cls}" style="${v};width:${W}px;height:${H}px;background:#fff"><style><![CDATA[${style.replace(/\]\]>/g, '')}]]></style>${xhtml}</div></foreignObject></svg>`;
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    try { await img.decode(); } catch { toast(`Folie ${i + 1} ließ sich nicht als Bild speichern.`, { kind: 'warn' }); continue; }
    const c = Object.assign(document.createElement('canvas'), { width: W * scale, height: H * scale }), g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9)); if (!blob) continue;
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `${baseName(l)} – ${String(i + 1).padStart(2, '0')} ${safe(titleOf(l.phases[i]))}.jpg` });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    n++; await new Promise(r => setTimeout(r, 350));
  }
  return n;
}
