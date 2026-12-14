/* HAMLE — çevrimdışı önbellek (ilk yüklemeden sonra internetsiz çalışır).
   Sayfa önce ağdan istenir (yeni sürüm hemen gelsin), ağ yoksa önbellekten açılır. */
const VERSION = 'hamle-v5-0-0';
const FILES = [
  './', 'index.html', 'css/style.css', 'manifest.webmanifest',
  'vendor/three.min.js',
  'js/sim.js', 'js/levels/_common.js', 'js/levels/03-malazgirt.js', 'js/levels/05-ayncalut.js',
  'js/toon.js', 'js/world.js', 'js/vat.js', 'js/army.js', 'js/fx.js', 'js/audio.js', 'js/ui.js',
  'assets/m/byz_ban.bin', 'assets/m/byz_cav.bin', 'assets/m/byz_cbn.bin', 'assets/m/byz_cmd.bin', 'assets/m/byz_inf.bin', 'assets/m/models.json', 'assets/m/rig_cav.bin', 'assets/m/rig_inf.bin', 'assets/m/sel_cav.bin', 'assets/m/sel_cbn.bin', 'assets/m/sel_cmd.bin', 'assets/m/sel_gul.bin',
  'assets/m/mam_cav.bin', 'assets/m/mam_cbn.bin', 'assets/m/mam_cmd.bin', 'assets/m/mam_lcav.bin',
  'assets/m/mon_ban.bin', 'assets/m/mon_cav.bin', 'assets/m/mon_cbn.bin', 'assets/m/mon_cmd.bin', 'assets/m/mon_hcav.bin', 'assets/m/mon_inf.bin',
  'assets/t/isik_malazgirt.jpg', 'assets/t/isik_ayncalut.jpg',
  'assets/v/malazgirt.mp4', 'assets/v/ayncalut.mp4', 'assets/v/fragman.mp4', 'assets/v/malazgirt.jpg', 'assets/v/ayncalut.jpg', 'assets/v/fragman.jpg',
  'assets/t/dry_ground_01.jpg', 'assets/t/rocky_terrain_02.jpg', 'assets/t/sparse_grass.jpg', 'assets/t/withered_grass.jpg',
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
  // video: tarayıcı parça parça (Range) ister; önbellekteki tam dosyadan 206 yanıtı üret
  const range = e.request.headers.get('range');
  if (range && url.pathname.endsWith('.mp4')) {
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => {
      if (!hit) return fetch(e.request);
      return hit.arrayBuffer().then((buf) => {
        const m = /bytes=(\d*)-(\d*)/.exec(range) || [];
        const size = buf.byteLength, a = m[1] ? +m[1] : 0, b = m[2] ? Math.min(+m[2], size - 1) : size - 1;
        return new Response(buf.slice(a, b + 1), { status: 206, statusText: 'Partial Content', headers: { 'Content-Type': 'video/mp4', 'Content-Range': 'bytes ' + a + '-' + b + '/' + size, 'Content-Length': String(b - a + 1), 'Accept-Ranges': 'bytes' } });
      });
    }));
    return;
  }
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((res) => {
      if (res.ok) { const cp = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, cp)); }
      return res;
    }))
  );
});
