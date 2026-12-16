#!/usr/bin/env node
// Prüft den Konto-Abgleich (js/account.js) mit zwei nachgestellten Geräten (Beamer-PC und Handy) gegen einen
// nachgebauten Supabase-Speicher: Wann erscheint der Dialog „Sync-Konflikt“? Ohne Netz, ohne echte Daten.
// Aufruf: node tools/sync-test.mjs        (Node ab 20; der Ordner tools gehört nicht zur App)
// Optional: node tools/sync-test.mjs <Ordner einer anderen App-Fassung>   – z. B. zum Vergleich mit einer älteren Fassung
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const self = fileURLToPath(import.meta.url);

// =====================================================================================================================
// Gerät (läuft in einem eigenen Thread, also mit eigenem App-Zustand)
// =====================================================================================================================
if (!isMainThread) {
  const { root, ls, idb } = workerData;
  // ---- Browser-Ersatz ----
  const lsMap = new Map(Object.entries(ls || {}));
  globalThis.localStorage = { getItem: k => (lsMap.has(k) ? lsMap.get(k) : null), setItem: (k, v) => lsMap.set(k, String(v)), removeItem: k => lsMap.delete(k) };
  globalThis.addEventListener = () => {};
  globalThis.document = { visibilityState: 'hidden', addEventListener: () => {} };   // hidden: keine Abgleiche im Zeittakt
  Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });
  globalThis.WebSocket = undefined;                                                    // ohne Funkkanal
  const idbMap = new Map(idb || []);
  globalThis.indexedDB = { open() {
    const req = {};
    setTimeout(() => { req.result = { close() {}, createObjectStore() {}, transaction() {
      const tx = {}, done = () => setTimeout(() => tx.oncomplete?.(), 0);
      const os = { get: k => { done(); return { result: idbMap.get(k) }; }, put: (v, k) => { idbMap.set(k, v); done(); return {}; }, delete: k => { idbMap.delete(k); done(); return {}; } };
      tx.objectStore = () => os; return tx;
    } }; req.onsuccess?.(); }, 0);
    return req;
  } };
  // fetch → Hauptthread (dort liegt der gemeinsame Speicher)
  let n = 0; const waiting = new Map();
  globalThis.fetch = (url, opts = {}) => new Promise(res => { const id = ++n; waiting.set(id, res); parentPort.postMessage({ fetch: { id, url: String(url), method: opts.method || 'GET', body: opts.body || null } }); });
  let conflicts = 0;
  const store = await import(pathToFileURL(path.join(root, 'js/store.js')));
  const account = await import(pathToFileURL(path.join(root, 'js/account.js')));
  parentPort.on('message', async m => {
    if (m.reply) { const r = m.reply; waiting.get(r.id)?.({ ok: r.status < 300, status: r.status, statusText: '', text: async () => r.text, json: async () => JSON.parse(r.text) }); waiting.delete(r.id); return; }
    const { op, arg, id } = m; let out = null;
    try {
      if (op === 'login') await account.login('lehrer@kws-rw.de', 'geheim123', { decide: async () => 'remote' });
      else if (op === 'edit') { new Function('s', 'arg', arg.code)(store.get(), arg); store.update(() => {}); }   // Änderung wie in der App
      else if (op === 'sync') await account.syncNow();
      else if (op === 'state') out = store.get();
      else if (op === 'dump') { await new Promise(r => setTimeout(r, 1300)); store.saveNow(); out = { ls: Object.fromEntries(lsMap), idb: [...idbMap] }; }
      out = { result: out, conflicts, status: account.status().state };
    } catch (e) { out = { error: String(e?.stack || e), conflicts }; }
    parentPort.postMessage({ done: id, out });
  });
  store.load();
  await account.init({ changed: () => {}, conflict: async () => { conflicts++; return 'local'; } });
  parentPort.postMessage({ ready: true });
}

// =====================================================================================================================
// Hauptthread: nachgebauter Speicher und Abläufe
// =====================================================================================================================
else {
  const root = path.resolve(process.argv[2] || path.join(path.dirname(self), '..'));
  let vault = null;   // { ciphertext, iv, version }
  let full = 0;       // Abrufe des ganzen Stands (Datenverkehr, seit 2.79.0)
  function serve({ url, method, body }) {
    const u = new URL(url), b = body ? JSON.parse(body) : null, ok = v => ({ status: 200, text: JSON.stringify(v) });
    if (u.pathname === '/auth/v1/token') return ok({ access_token: 't', refresh_token: 'r', expires_in: 360000, user: { id: 'u1', email: 'lehrer@kws-rw.de' } });
    if (u.pathname === '/rest/v1/vaults') {
      if (u.searchParams.get('select') === 'version') return ok(vault ? [{ version: vault.version }] : []);   // seit 2.79.0: erst nur die Nummer
      full++; return ok(vault ? [{ ...vault, updated_at: '' }] : []);
    }
    if (u.pathname === '/rest/v1/rpc/save_vault') {
      const cur = vault?.version || 0;
      if (b.p_expected !== cur) return { status: 400, text: JSON.stringify({ message: 'version_conflict' }) };
      vault = { ciphertext: b.p_ciphertext, iv: b.p_iv, version: cur + 1 }; return ok(vault.version);
    }
    return ok(null);
  }
  function device(ls, idb) {
    const w = new Worker(self, { workerData: { root, ls, idb } });
    let k = 0; const waits = new Map(); let ready;
    const isReady = new Promise(r => (ready = r));
    w.on('message', m => {
      if (m.fetch) w.postMessage({ reply: { id: m.fetch.id, ...serve(m.fetch) } });
      else if (m.ready) ready();
      else if (m.done) { waits.get(m.done)(m.out); waits.delete(m.done); }
    });
    w.on('error', e => { console.error(e); process.exit(2); });
    const call = (op, arg) => new Promise(r => { const id = ++k; waits.set(id, r); w.postMessage({ op, arg, id }); }).then(o => { if (o.error) throw new Error(o.error); return o; });
    return { isReady, call, stop: () => w.terminate() };
  }
  const edit = (d, code, arg = {}) => d.call('edit', { code, ...arg });
  const calm = `let w = s.screen.widgets.find(x => x.type === 'calm'); if (!w) { w = { id: 'calm1', type: 'calm', x: 40, y: 40, width: 400, height: 300, scene: 'ocean' }; s.screen.widgets.push(w); }`;

  async function scenario(name, expectConflicts, steps) {
    vault = null;
    const pc = device(), phone = device();
    await Promise.all([pc.isReady, phone.isReady]);
    await pc.call('login'); await phone.call('login');
    let ctx = { pc, phone };
    const res = await steps(ctx).catch(e => ({ error: e.message }));
    const c = (await ctx.pc.call('state')).conflicts + (await ctx.phone.call('state')).conflicts;
    ctx.pc.stop(); ctx.phone.stop();
    const pass = !res?.error && c === expectConflicts && (res?.check ?? true);
    console.log(`${pass ? '✓' : '✗'} ${name}: ${c} × Konflikt-Dialog (erwartet ${expectConflicts})${res?.error ? ' – Fehler: ' + res.error.split('\n')[0] : res?.check === false ? ' – Inhalt stimmt nicht: ' + res.why : ''}`);
    return pass;
  }

  const results = [];
  // 1) Ruhe-Welt: das Handy misst und zählt; am Beamer werden Timer gestartet und die Lerngruppe gewechselt
  results.push(await scenario('Ruhe-Welt mit Handy-Mikrofon, am Beamer Timer und Lerngruppe', 0, async ({ pc, phone }) => {
    await edit(phone, calm); await phone.call('sync'); await pc.call('sync');
    for (let i = 1; i <= 6; i++) {
      await edit(pc, `s.screen.widgets.find(x => x.type === 'timer').label = 'Phase ' + arg.i;` + (i % 2 ? ` s.active = s.sport.groups[0].id;` : ` s.active = s.technik.classes[0].id;`), { i });
      await edit(phone, `const w = s.screen.widgets.find(x => x.type === 'calm'); w.cn = arg.i; w.cat = Date.now();`, { i });
      await phone.call('sync');
      await pc.call('sync');
    }
    await phone.call('sync');
    const a = (await pc.call('state')).result, b = (await phone.call('state')).result;
    const lab = a.screen.widgets.find(x => x.type === 'timer').label, cn = b.screen.widgets.find(x => x.type === 'calm').cn;
    return { check: lab === 'Phase 6' && cn === 6, why: `Timer „${lab}“, Fische ${cn}` };
  }));
  // 2) Neuladen mittendrin: der PC hat eine ungesendete Änderung, das Handy speichert, der PC lädt neu
  results.push(await scenario('Neuladen mit ungesendeter Änderung', 0, async ctx => {
    const { pc, phone } = ctx;
    await edit(phone, calm); await phone.call('sync'); await pc.call('sync');
    await edit(pc, `s.screen.background = 'night';`);
    await edit(phone, `const w = s.screen.widgets.find(x => x.type === 'calm'); w.cn = 3; w.cat = Date.now();`); await phone.call('sync');
    const d = (await pc.call('dump')).result; pc.stop();
    ctx.pc = device(d.ls, d.idb); await ctx.pc.isReady; await ctx.pc.call('sync');
    const a = (await ctx.pc.call('state')).result;
    return { check: a.screen.background === 'night' && a.screen.widgets.find(x => x.type === 'calm').cn === 3, why: `Hintergrund ${a.screen.background}` };
  }));
  // 3) Verschiedene Lerngruppen auf beiden Geräten bearbeitet
  results.push(await scenario('Verschiedene Lerngruppen gleichzeitig bearbeitet', 0, async ({ pc, phone }) => {
    await edit(pc, `s.technik.classes[0].name = '7a';`);
    await edit(phone, `s.sport.groups[0].name = 'Sport 8';`);
    await phone.call('sync'); await pc.call('sync'); await phone.call('sync');
    const a = (await pc.call('state')).result, b = (await phone.call('state')).result;
    const ok = a.technik.classes[0].name === '7a' && a.sport.groups[0].name === 'Sport 8' && b.technik.classes[0].name === '7a';
    return { check: ok, why: `${a.technik.classes[0].name} / ${a.sport.groups[0].name}` };
  }));
  // 5) „Heute nicht da“ (seit 2.61.0): am Handy gesetzt, erscheint am Beamer; gleichzeitig auf beiden Geräten → kein Dialog
  results.push(await scenario('Abwesenheit am Handy, dann auf beiden Geräten', 0, async ({ pc, phone }) => {
    const day = `new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())`;
    await edit(phone, `const g = s.technik.classes[0]; s.absent = { [g.id]: { d: ${day}, ids: [g.students[0].id] } };`);
    await phone.call('sync'); await pc.call('sync');
    const a = (await pc.call('state')).result, g = a.technik.classes[0], seen = a.absent?.[g.id]?.ids?.includes(g.students[0].id);
    await edit(pc, `const g = s.technik.classes[0]; s.absent[g.id].ids.push(g.students[1].id);`);
    await edit(phone, `const g = s.technik.classes[0]; s.absent[g.id].ids.push(g.students[2].id);`);
    await phone.call('sync'); await pc.call('sync'); await phone.call('sync');
    return { check: !!seen, why: seen ? 'am Beamer angekommen' : 'am Beamer nicht angekommen' };
  }));
  // 4) Echter Konflikt: dieselbe Lerngruppe auf beiden Geräten unterschiedlich umbenannt → Dialog muss kommen
  results.push(await scenario('Dieselbe Lerngruppe verschieden umbenannt (echter Konflikt)', 1, async ({ pc, phone }) => {
    await edit(pc, `s.technik.classes[0].name = '7a';`);
    await edit(phone, `s.technik.classes[0].name = '7b';`);
    await phone.call('sync'); await pc.call('sync');
  }));
  // 6) Datenverkehr (seit 2.79.0): Abgleiche ohne Änderung holen den Stand nicht erneut; im Konto liegt er gepackt
  results.push(await scenario('Abgleich ohne Änderung lädt den Stand nicht erneut, Stand gepackt', 0, async ({ pc, phone }) => {
    await edit(pc, `s.technik.classes[0].name = '7a';`); await pc.call('sync'); await phone.call('sync');
    const before = full;
    for (let i = 0; i < 5; i++) { await pc.call('sync'); await phone.call('sync'); }
    const idle = full - before;
    await edit(phone, `s.technik.classes[0].name = '7c';`); await phone.call('sync'); await pc.call('sync');
    const a = (await pc.call('state')).result;
    const packed = (await import('node:crypto')).webcrypto && vault.ciphertext.length < 20000;
    return { check: idle === 0 && full - before === 1 && a.technik.classes[0].name === '7c' && packed, why: `${idle} volle Abrufe im Leerlauf, ${full - before} insgesamt, Name ${a.technik.classes[0].name}, Größe ${vault.ciphertext.length}` };
  }));
  const bad = results.filter(x => !x).length;
  console.log(bad ? `${bad} von ${results.length} Abläufen nicht wie erwartet.` : `Alle ${results.length} Abläufe wie erwartet.`);
  process.exit(bad ? 1 : 0);
}
