// Service Worker: speichert die App für den Offline-Betrieb.
const VERSION = 'kk-2.80.1';
const FILES = ['./', 'index.html', 'styles.css', 'manifest.webmanifest',
  'js/app.js', 'js/more.js', 'js/stoffplan.js', 'js/stoffformat.js', 'js/arbeitsstand.js', 'js/workformat.js', 'js/hilfehefte.js', 'js/heftformat.js', 'js/driveimg.js', 'js/export.js', 'js/store.js', 'js/engine.js', 'js/ui.js', 'js/groups.js', 'js/gruppen.js', 'js/turniere.js', 'js/hallen.js', 'js/screen.js', 'js/qr.js', 'js/sound.js', 'js/backup.js', 'js/account.js', 'js/merge.js', 'js/links.js', 'js/config.js',
  'js/quiz.js', 'js/jeopardy.js', 'js/lgwidget.js', 'js/scan.js', 'js/detect.js', 'js/cards.js', 'js/images.js', 'js/cloudimages.js', 'js/theme.js', 'js/hall.js', 'js/hallgear.js', 'js/hallfloor.js', 'js/hallplan.js', 'js/animals.js', 'js/lock.js', 'js/drag.js', 'js/hatch.js', 'js/importformat.js', 'js/importer.js', 'js/widgets.js', 'js/modeart.js', 'js/micsync.js', 'js/clock.js', 'js/calmart.js', 'js/toolart.js', 'js/checkin.js', 'js/timerart.js', 'js/room.js', 'js/roomart.js', 'js/delaycam.js', 'js/timetable.js', 'js/offline.js', 'js/lessons.js', 'js/slides.js', 'js/today.js', 'js/muster.js', 'js/probe.js', 'js/tabs.js', 'js/lessonformat.js', 'js/inbox.js', 'js/errlog.js', 'js/cleanup.js',
  // Bilder der PowerPoint-Vorlage für die Musterfolien (seit 2.49.0)
  'img/potm/agenda_abschluss.webp', 'img/potm/arbeitsuebersicht.webp', 'img/potm/roboter.webp', 'img/potm/bohren.webp', 'img/potm/rundstaebe_katamaran.webp', 'img/potm/daumen.webp', 'img/potm/finger.webp', 'img/potm/agenda_arbeitsphasewerkstatt.webp', 'img/potm/agenda_aufraeumen.webp', 'img/potm/agenda_einstieg.webp', 'img/potm/agenda_wiederholung.webp', 'img/potm/akku.webp', 'img/potm/akku_gesicht.webp', 'img/potm/anschlagwinkel_holz.webp', 'img/potm/anschlagwinkel_metall.webp', 'img/potm/box.webp', 'img/potm/checkin_ballon.webp', 'img/potm/checkin_eis.webp', 'img/potm/checkin_lampe.webp', 'img/potm/checkin_rakete.webp', 'img/potm/checkin_segelboot.webp', 'img/potm/feinsaege.webp', 'img/potm/fragen_berge.webp', 'img/potm/fragen_meer.webp', 'img/potm/fragen_strand.webp', 'img/potm/fragen_superkraft.webp', 'img/potm/fragen_weltall.webp', 'img/potm/gesicht_werkzeug.webp', 'img/potm/hand.webp', 'img/potm/katamaran.webp', 'img/potm/katamaran_zeichnung.webp', 'img/potm/laubsaege_1.webp', 'img/potm/laubsaege_2.webp', 'img/potm/laubsaege_3.webp', 'img/potm/laubsaege_4.webp', 'img/potm/lineal.webp', 'img/potm/maeppchen.webp', 'img/potm/monster.webp', 'img/potm/namensschild.webp', 'img/potm/ordner.webp', 'img/potm/quizkarte.webp', 'img/potm/schleifen_foto.webp', 'img/potm/schleifen_maserung.webp', 'img/potm/schleifklotz.webp', 'img/potm/schleifpapier_foto.webp', 'img/potm/schraubendreher.webp', 'img/potm/smiley.webp', 'img/potm/tiere.webp', 'img/potm/tuer.webp', 'img/potm/wetter.webp', 'img/potm/ziel_berg.webp', 'img/potm/abschluss_halbkreis.webp', 'img/potm/werk_flaschenoeffner.webp', 'img/potm/werk_katamaran.webp', 'img/potm/werk_namensschild.webp', 'img/potm/werk_padel.webp', 'img/potm/werk_spardose.webp', 'img/potm/pause.webp', 'img/potm/agenda_vortrag.webp', 'img/potm/agenda_fragen.webp', 'img/potm/checkin_pizza.webp', 'img/potm/fragen_erfinden.webp', 'img/potm/duebel_offen_verdeckt.webp', 'img/potm/scratch_fehlerdetektiv.webp', 'img/potm/windeisen.webp', 'img/potm/bug_feilen_zeichnung.webp',
  'icons/favicon.svg', 'icons/icon-192-v2.png', 'icons/icon-512-v2.png', 'icons/maskable-512-v2.png', 'icons/apple-touch-icon-v2.png',
  // Check-in-Bilder (seit 2.40.0), damit der Check-in auch ohne Netz läuft
  'checkin/akku.webp', 'checkin/daumen.webp', 'checkin/finger.webp', 'checkin/ballon.webp', 'checkin/dino.webp', 'checkin/eis.webp', 'checkin/frage-berge.webp', 'checkin/frage-erfinden.webp', 'checkin/frage-holz-metall.webp', 'checkin/frage-meer.webp', 'checkin/frage-strand.webp', 'checkin/frage-superkraft.webp', 'checkin/frage-tier.webp', 'checkin/frage-weltall.webp', 'checkin/getraenke.webp', 'checkin/grimassen.webp', 'checkin/kartoffel.webp', 'checkin/katzen.webp', 'checkin/kino.webp', 'checkin/ladebalken.webp', 'checkin/lampe.webp', 'checkin/mochi.webp', 'checkin/monster.webp', 'checkin/pflanzen.webp', 'checkin/pizza.webp', 'checkin/rakete.webp', 'checkin/segelboot.webp', 'checkin/smiley.webp', 'checkin/tierbild.webp', 'checkin/tierkarten.webp', 'checkin/urlaubsziele.webp', 'checkin/werkstatt.webp', 'checkin/wetter.webp'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});
// Seit 2.75.1: zuerst die offenen Seiten übernehmen, alte Speicher danach aufräumen – das Neuladen wartet so nicht aufs Löschen
// Seit 2.76.1: Der Wechsel hält nichts mehr auf – Seiten übernehmen und alte Speicher löschen laufen nebenher. Solange „activate“
// wartet, bleiben alle Seitenaufrufe stehen; auf dem Handy blieb das Neuladen dabei hängen (Lehrkraft 13.12.2026).
let cleaned = false;
const cleanup = () => { if (cleaned) return Promise.resolve(); cleaned = true; return caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('kk-') && k !== VERSION).map(k => caches.delete(k)))).catch(() => { cleaned = false; }); };
self.addEventListener('activate', () => {
  self.clients.claim().catch(() => {});
  setTimeout(cleanup, 3000);
});
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });
// Aus dem eigenen Speicher dieser Version lesen, sonst aus einem anderen (z. B. direkt nach dem Wechsel)
const fromCache = (req, opts) => caches.open(VERSION).then(c => c.match(req, opts)).then(hit => hit || caches.match(req, opts));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const keep = p => { try { e.waitUntil(p); } catch {} };   // nie die Antwort gefährden
  if (req.mode === 'navigate') {
    // Seite: erst Netz (für Updates), sonst gespeicherte Fassung. Seit 2.75.1 (Lehrkraft 13.12.2026: App hängt beim Aktualisieren
    // auf Tablet und Handy): Antwortet das Netz nicht binnen 4 s (schwaches WLAN), kommt die gespeicherte Seite – statt minutenlang
    // weiß zu bleiben. Die Netzantwort wird trotzdem noch gespeichert, sobald sie da ist.
    const net = fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); keep(caches.open(VERSION).then(c => c.put('index.html', copy)).catch(() => {})); }
      return res;
    });
    keep(net.catch(() => {}));
    if (!cleaned) keep(new Promise(r => setTimeout(r, 3000)).then(cleanup));
    const cached = () => fromCache('index.html', { ignoreSearch: true });
    e.respondWith(new Promise(resolve => {
      let done = false;
      const give = r => { if (!done && r) { done = true; resolve(r); } };
      const timer = setTimeout(() => cached().then(give), 4000);
      net.then(res => { clearTimeout(timer); give(res); })
        .catch(() => { clearTimeout(timer); cached().then(hit => hit ? give(hit) : give(Response.error())); });
    }));
    return;
  }
  e.respondWith(fromCache(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); keep(caches.open(VERSION).then(c => c.put(req, copy)).catch(() => {})); }
    return res;
  })));
});
