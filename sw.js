/* HAMLE — çevrimdışı önbellek (ilk yüklemeden sonra internetsiz çalışır).
   Sayfa önce ağdan istenir (yeni sürüm hemen gelsin), ağ yoksa önbellekten açılır. */
const VERSION = 'hamle-v2-0-0';
const FILES = [
  './', 'index.html', 'css/style.css', 'manifest.webmanifest',
  'vendor/three.min.js',
  'js/sim.js', 'js/r3d.js', 'js/audio.js', 'js/ui.js',
  'js/levels/_common.js', 'js/levels/00-egitim.js', 'js/levels/01-gaugamela.js', 'js/levels/02-cannae.js', 'js/levels/03-malazgirt.js',
  'js/levels/04-hattin.js', 'js/levels/05-ayncalut.js', 'js/levels/06-azincourt.js', 'js/levels/07-mohac.js', 'js/levels/08-austerlitz.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'
];
self.addEventListener('install', (e) => {
  // tarayıcının HTTP önbelleğini atla: yeni sürümün dosyaları kesin taze gelsin
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(() => caches.match('index.html')));
    return;
  }
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((res) => {
      if (res.ok) { const cp = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, cp)); }
      return res;
    }))
  );
});
