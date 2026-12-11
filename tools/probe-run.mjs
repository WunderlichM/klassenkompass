#!/usr/bin/env node
// Probelauf automatisch (seit 2.61.0): öffnet die App im Probelauf (?probe=1 – eigener Speicher, kein Konto, nichts wird
// gespeichert), importiert Stunden (und auf Wunsch Fragensätze usw.), zeigt jede Phase groß und macht Bildschirmfotos –
// in 16:9 (1920 × 1080), im Breitformat (2560 × 1080) und seit 2.64.0 auf dem Handy (390 × 844: Fernbedienung und Ablauf). Meldet Fehler der Seite und Folien, die über den Bildschirm ragen.
//
// Aufruf:  node tools/probe-run.mjs <Stunde.kk.json> [weitere Dateien] [--aus <Ordner>] [--url <Adresse der App>] [--nur 16:9|breit|handy]
//   Dateien mit „lessons“ werden als Stunden importiert, alle anderen über „Importieren“ (Fragensätze, Spielbretter …) – zuerst.
//   Ohne --url läuft die App aus diesem Ordner (eingebauter Webserver), also genau die Fassung im Arbeitsstand.
//   Mit --url https://wunderlichm.github.io/klassenkompass/ wird die veröffentlichte Fassung geprüft.
// Braucht Playwright mit Chromium (npm i -g playwright; npx playwright install chromium) oder ein installiertes Chrome.
// Der Ordner tools gehört nicht zur App.
import { createServer } from 'node:http';
import { readFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = fileURLToPath(new URL('..', import.meta.url));
const argv = process.argv.slice(2), opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv.splice(i, 2)[1] : null; };
const out = path.resolve(opt('--aus') || opt('--out') || 'probelauf');
let url = opt('--url'); const only = opt('--nur');
const files = argv.filter(a => !a.startsWith('--'));
if (!files.length) { console.error('Aufruf: node tools/probe-run.mjs <Stunde.kk.json> [weitere Dateien] [--aus Ordner] [--url Adresse] [--nur 16:9|breit|handy]'); process.exit(2); }

// Playwright finden (lokal oder global installiert)
async function loadPlaywright() {
  try { return await import('playwright'); } catch {}
  const req = createRequire(import.meta.url);
  for (const base of [process.env.NODE_PATH, '/usr/local/lib/node_modules', '/usr/lib/node_modules', path.join(path.dirname(process.execPath), '../lib/node_modules')].filter(Boolean)) {
    try { return req(path.join(base, 'playwright')); } catch {}
  }
  try { const { execSync } = await import('node:child_process'); const g = execSync('npm root -g').toString().trim(); return req(path.join(g, 'playwright')); } catch {}
  console.error('Playwright fehlt: npm i -g playwright && npx playwright install chromium'); process.exit(2);
}

// Kleiner Webserver für den Arbeitsstand
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg' };
function serve() {
  return new Promise(res => {
    const srv = createServer((req, rsp) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
      const f = path.join(root, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
      if (!f.startsWith(root) || !existsSync(f) || !statSync(f).isFile()) { rsp.writeHead(404); return rsp.end(); }
      rsp.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); rsp.end(readFileSync(f));
    }).listen(0, '127.0.0.1', () => res(srv));
  });
}

const isLessons = t => { try { const r = JSON.parse(t); return Array.isArray(r?.lessons) || Array.isArray(r?.phases) || (Array.isArray(r) && r.some(x => Array.isArray(x?.phases))); } catch { return /"lessons"\s*:/.test(t); } };
const texts = files.map(f => ({ f, t: readFileSync(f, 'utf8') }));
const data = texts.filter(x => !isLessons(x.t)), less = texts.filter(x => isLessons(x.t));
const VIEWS = [['16x9', 1920, 1080], ['breit', 2560, 1080], ['handy', 390, 844]].filter(v => !only || v[0] === (only === '16:9' ? '16x9' : only));
const safe = s => String(s || '').replace(/[^\p{L}\p{N}._ -]+/gu, '_').trim().slice(0, 60);

const pw = await loadPlaywright();
let srv = null;
if (!url) { srv = await serve(); url = `http://127.0.0.1:${srv.address().port}/`; }
const probeUrl = url.replace(/[?#].*$/, '').replace(/\/?$/, '/') + '?probe=1#/heute';
const browser = await pw.chromium.launch({ headless: true }).catch(() => pw.chromium.launch({ headless: true, channel: 'chrome' }));
let problems = 0;
try {
  for (const [vname, w, h] of VIEWS) {
    const phone = vname === 'handy';
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: phone ? 2 : 1, isMobile: phone, hasTouch: phone, locale: 'de-DE', timezoneId: 'Europe/Berlin' });
    const page = await ctx.newPage(), errs = [];
    page.on('pageerror', e => errs.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/favicon|service ?worker/i.test(m.text())) errs.push(m.text()); });
    await page.goto(probeUrl);
    await page.waitForFunction(() => window.__kkProbe, null, { timeout: 20000 });
    const submit = async what => {
      await page.waitForSelector('dialog[open] button[type=submit]', { timeout: 10000 });
      const warn = await page.$$eval('dialog[open] .imp-warn, dialog[open] .imp-err', els => els.map(e => e.innerText.trim()).filter(Boolean));
      warn.forEach(m => console.log(`   ${what}: ${m.replace(/\n/g, ' ')}`));
      await page.click('dialog[open] button[type=submit]');
      await page.waitForFunction(() => !document.querySelector('dialog[open]'), null, { timeout: 15000 }).catch(() => { throw new Error(`${what}: Dialog bleibt offen – Fehler im Import?`); });
    };
    // Lerngruppen der Stunden als Beispielgruppen anlegen (erfundene Vornamen), damit Gruppen, Teams und Dienste etwas zeigen
    const gnames = [...new Set(less.flatMap(l => { try { const r = JSON.parse(l.t); return (Array.isArray(r) ? r : r.lessons || [r]).map(x => x?.group || x?.gruppe).filter(Boolean); } catch { return []; } }))];
    if (gnames.length) {
      const kids = ['Amelie', 'Ben', 'Clara', 'David', 'Emma', 'Felix', 'Greta', 'Hannah', 'Ida', 'Jonas', 'Lina', 'Luis', 'Mila', 'Noah', 'Paul', 'Sofia', 'Tom', 'Uma'];
      await page.evaluate(t => window.__kkProbe.importData(t), JSON.stringify({ groups: gnames.map(n => ({ name: n, subject: /sport/i.test(n) ? 'Sport' : /informatik/i.test(n) ? 'Informatik' : 'Technik', students: kids })) }));
      await submit('Beispiel-Lerngruppen');
    }
    for (const d of data) { await page.evaluate(t => window.__kkProbe.importData(t), d.t); await submit(path.basename(d.f)); }
    for (const l of less) { await page.evaluate(t => window.__kkProbe.importLessons(t), l.t); await submit(path.basename(l.f)); }
    const list = await page.evaluate(() => window.__kkProbe.lessons().map(l => ({ id: l.id, date: l.date, title: l.title, phases: l.phases.map(p => ({ kind: p.kind, title: p.title })) })));
    if (vname === VIEWS[0][0]) console.log(`App ${await page.evaluate(() => window.__kkProbe.version)} · ${list.length} Stunde(n) im Probelauf`);
    if (phone) {   // Handy: Hauptseiten dürfen nicht seitlich überstehen (z. B. lange Titel in der Stundenliste)
      for (const r of ['heute', 'stunden', '', 'mehr', 'quiz', 'turniere', 'hallenplaene']) {
        await page.evaluate(r => { location.hash = '#/' + r; }, r); await page.waitForTimeout(600);
        const wide = await page.evaluate(() => { const W = document.documentElement.clientWidth, el = [...document.querySelectorAll('main *, .page *')].find(e => { const b = e.getBoundingClientRect(); return b.width && b.right > W + 2; });
          return document.documentElement.scrollWidth > W + 2 ? `Seite ${document.documentElement.scrollWidth - W}px zu breit${el ? ` (${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''})` : ''}` : ''; });
        if (wide) { problems++; console.log(`!  Seite #/${r} · handy: ${wide}`); }
      }
    }
    for (const l of list) {
      const dir = path.join(out, safe(`${l.date} ${l.title}`)); mkdirSync(dir, { recursive: true });
      for (let i = 0; i < l.phases.length; i++) {
        await page.evaluate(([id, k]) => window.__kkProbe.present(id, k), [l.id, i]);
        if (phone && !page.url().includes('#/bildschirm')) await page.evaluate(() => { location.hash = '#/bildschirm'; });   // Handy: Fernbedienung
        await page.waitForTimeout(900);
        const over = await page.evaluate(phone => {
          if (phone) { const de = document.documentElement, r = []; if (de.scrollWidth > innerWidth + 2) r.push(`Seite ${de.scrollWidth - innerWidth}px zu breit`);
            document.querySelectorAll('button, .btn').forEach(b => { const e = b.getBoundingClientRect(); if (e.width && (e.right > innerWidth + 2 || e.left < -2)) r.push(`Knopf „${(b.innerText || b.title || '').trim().slice(0, 20)}“ ragt aus dem Bild`); });
            return [...new Set(r)].slice(0, 5); }
          // Folie größer als das Fenster? (z. B. Quiz nach unten verschoben, abgeschnittene Karten)
          const de = document.documentElement, res = [];
          if (de.scrollHeight > innerHeight + 2) res.push(`Seite ${de.scrollHeight - innerHeight}px zu hoch`);
          if (de.scrollWidth > innerWidth + 2) res.push(`Seite ${de.scrollWidth - innerWidth}px zu breit`);
          // Objekte der Folie (seit 2.62.0): ragt eins aus der Bühne, oder ist Inhalt abgeschnitten (Text/Bild außerhalb seines Objekts)?
          const stage = document.querySelector('#stage-wrap'), sr = stage?.getBoundingClientRect();
          const name = w => (w.querySelector('.w-title, .w-head, h2, h3')?.textContent || w.className.split(' ').find(c => c !== 'widget') || 'Objekt').trim().slice(0, 30);
          document.querySelectorAll('#stage .widget').forEach(w => {
            const r = w.getBoundingClientRect(); if (!r.width || !sr) return;
            if (r.left < sr.left - 2 || r.top < sr.top - 2 || r.right > sr.right + 2 || r.bottom > sr.bottom + 2) res.push(`„${name(w)}“ ragt aus der Folie`);
            let cut = 0;
            w.querySelectorAll('*').forEach(el => {
              if (el.children.length && el.tagName !== 'BUTTON') return;
              const t = el.tagName === 'IMG' || el.tagName === 'svg' || el.tagName === 'CANVAS' || (el.textContent || '').trim();
              if (!t) return;
              const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return;
              const e = el.getBoundingClientRect(); if (!e.width || !e.height) return;
              if (e.bottom > r.bottom + 4 || e.right > r.right + 4 || e.top < r.top - 4) cut++;
            });
            if (cut) res.push(`„${name(w)}“: ${cut} Element(e) abgeschnitten`);
          });
          return res;
        }, phone);
        const name = `${vname}_${String(i + 1).padStart(2, '0')}_${l.phases[i].kind}.png`;
        await page.screenshot({ path: path.join(dir, name) });
        const label = `${l.date} ${l.title} · Phase ${i + 1} (${l.phases[i].kind}${l.phases[i].title ? ': ' + l.phases[i].title : ''}) · ${vname}`;
        if (over.length) { problems++; console.log(`!  ${label}: ${over.join(', ')}`); }
      }
      if (phone) {   // „Ablauf“: alle Folien untereinander, z. B. in der Halle
        await page.evaluate(() => { location.hash = '#/heute'; }); await page.waitForTimeout(500);
        await page.evaluate(id => window.__kkProbe.flip(id), l.id); await page.waitForTimeout(900);
        await page.screenshot({ path: path.join(dir, 'handy_ablauf.png'), fullPage: true });
        const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        if (wide > 2) { problems++; console.log(`!  ${l.date} ${l.title} · Ablauf · handy: Seite ${wide}px zu breit`); }
        await page.keyboard.press('Escape').catch(() => {});
      }
      console.log(`✓ ${l.date} ${l.title}: ${l.phases.length} Folien · ${vname} → ${path.relative(process.cwd(), dir) || '.'}`);
    }
    if (errs.length) { problems += errs.length; [...new Set(errs)].forEach(e => console.log(`✗ Fehler auf der Seite (${vname}): ${e}`)); }
    await ctx.close();
  }
} finally { await browser.close(); srv?.close(); }
console.log(problems ? `${problems} Auffälligkeit(en) – Bildschirmfotos ansehen.` : 'Keine Auffälligkeiten.');
process.exit(problems ? 1 : 0);
