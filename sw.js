// Service Worker: speichert die App für den Offline-Betrieb.
const VERSION = 'kk-2.46.2';
const FILES = ['./', 'index.html', 'styles.css', 'manifest.webmanifest',
  'js/app.js', 'js/store.js', 'js/engine.js', 'js/ui.js', 'js/groups.js', 'js/gruppen.js', 'js/turniere.js', 'js/hallen.js', 'js/screen.js', 'js/qr.js', 'js/sound.js', 'js/backup.js', 'js/account.js', 'js/merge.js', 'js/links.js', 'js/config.js',
  'js/quiz.js', 'js/jeopardy.js', 'js/scan.js', 'js/detect.js', 'js/cards.js', 'js/images.js', 'js/cloudimages.js', 'js/theme.js', 'js/hall.js', 'js/hallgear.js', 'js/hallfloor.js', 'js/hallplan.js', 'js/animals.js', 'js/lock.js', 'js/drag.js', 'js/hatch.js', 'js/importformat.js', 'js/importer.js', 'js/widgets.js', 'js/modeart.js', 'js/micsync.js', 'js/clock.js', 'js/calmart.js', 'js/toolart.js', 'js/checkin.js', 'js/timerart.js', 'js/room.js', 'js/roomart.js', 'js/delaycam.js', 'js/timetable.js', 'js/offline.js', 'js/lessons.js', 'js/slides.js', 'js/today.js', 'js/muster.js',
  'icons/favicon.svg', 'icons/icon-192-v2.png', 'icons/icon-512-v2.png', 'icons/maskable-512-v2.png', 'icons/apple-touch-icon-v2.png',
  // Check-in-Bilder (seit 2.40.0), damit der Check-in auch ohne Netz läuft
  'checkin/akku.webp', 'checkin/ballon.webp', 'checkin/dino.webp', 'checkin/eis.webp', 'checkin/frage-berge.webp', 'checkin/frage-erfinden.webp', 'checkin/frage-holz-metall.webp', 'checkin/frage-meer.webp', 'checkin/frage-strand.webp', 'checkin/frage-superkraft.webp', 'checkin/frage-tier.webp', 'checkin/frage-weltall.webp', 'checkin/getraenke.webp', 'checkin/grimassen.webp', 'checkin/kartoffel.webp', 'checkin/katzen.webp', 'checkin/kino.webp', 'checkin/ladebalken.webp', 'checkin/lampe.webp', 'checkin/mochi.webp', 'checkin/monster.webp', 'checkin/pflanzen.webp', 'checkin/pizza.webp', 'checkin/rakete.webp', 'checkin/segelboot.webp', 'checkin/smiley.webp', 'checkin/tierbild.webp', 'checkin/tierkarten.webp', 'checkin/urlaubsziele.webp', 'checkin/werkstatt.webp', 'checkin/wetter.webp'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    // Seite: erst Netz (für Updates), sonst gespeicherte Fassung
    e.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put('index.html', copy)); return res; })
      .catch(() => caches.match('index.html', { ignoreSearch: true })));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return res;
  })));
});
