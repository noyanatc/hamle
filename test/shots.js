// Görünmez (headless) tarayıcıda 390x844 ekran görüntüleri alır; sunucu betik içinde açılır ve kapanır.
// Kullanım: node test/shots.js [filtre]
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');
const outDir = path.join(root, 'shots');
fs.mkdirSync(outDir, { recursive: true });
const only = process.argv[2] || '';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0].split('#')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ headless: true });
  const errors = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'tr-TR' });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    const shot = async (name) => { if (only && !name.includes(only)) return; await page.screenshot({ path: path.join(outDir, name + '.png') }); console.log('📷', name); };
    await page.goto(base);
    await sleep(600);
    await shot('00-yardim');
    await page.evaluate(() => { document.querySelector('#modal [data-a=ok]').click(); });
    await sleep(300);
    await shot('01-menu-yeni');
    const ids = await page.evaluate(() => Hamle.LEVELS.map((L) => L.id));
    // tüm bölümleri aç (test)
    await page.evaluate((ids) => { const lv = {}; ids.forEach((id, i) => (lv[id] = { won: true, stars: i % 4 === 0 ? 3 : (i % 3) + 1, medal: i % 2 === 0, bestLoss: 10 })); lv.cannae.stars = 3; Hamle.UI.debug.progress({ levels: lv }); Hamle.UI.debug.menu(); }, ids);
    await sleep(300);
    await shot('02-menu-acik');
    for (const id of ids) {
      if (only && !id.includes(only) && !only.startsWith('0')) continue;
      await page.evaluate((id) => Hamle.UI.debug.intro(id), id);
      await sleep(350);
      await shot(`${id}-1-giris`);
      await page.evaluate((id) => Hamle.UI.debug.plan(id), id);
      await sleep(400);
      await shot(`${id}-2-plan`);
      // en iyi planı kur, bir birliği seç
      await page.evaluate((id) => { const L = Hamle.LEVELS.find((x) => x.id === id); Hamle.UI.debug.plan(id, L.best); Hamle.UI.debug.select(L.player[0].id); }, id);
      await sleep(400);
      await shot(`${id}-3-plan-dolu`);
      await page.evaluate(() => Hamle.UI.debug.battle());
      await page.evaluate(() => Hamle.UI.debug.advance(9));
      await sleep(900);
      await shot(`${id}-4-savas`);
      await page.evaluate(() => Hamle.UI.debug.finish());
      await sleep(1400);
      await shot(`${id}-5-sonuc`);
      await page.evaluate(() => Hamle.UI.debug.history());
      await sleep(6500);
      await shot(`${id}-6-tarih`);
    }
    // yenilgi + ipucu
    await page.evaluate(() => { Hamle.UI.debug.plan('malazgirt'); Hamle.UI.debug.battle(); Hamle.UI.debug.finish(); });
    await sleep(1400);
    await shot('90-yenilgi');
    // ters mod
    await page.evaluate(() => { const L = Hamle.LEVELS.find((x) => x.id === 'cannae').reverse; Hamle.UI.debug.plan('cannae_r', L.best); Hamle.UI.debug.battle(); Hamle.UI.debug.advance(8); });
    await sleep(800);
    await shot('91-ters-savas');
    await page.evaluate(() => Hamle.UI.debug.finish());
    await sleep(1400);
    await shot('92-ters-sonuc');
    await page.evaluate(() => Hamle.UI.debug.alt());
    await sleep(600);
    await shot('93-alternatif');
    // meydan okuma bağlantısı
    const hash = await page.evaluate(() => Hamle.UI.debug.encode({ l: 'malazgirt', s: 2, k: 8, n: 'Noyan' }));
    await page.goto(base + hash);
    await page.reload();
    await sleep(700);
    await shot('94-meydan-okuma');
    await page.evaluate(() => document.querySelector('#modal [data-a=ok]').click());
    await sleep(500);
    await shot('95-meydan-giris');
  } finally {
    await browser.close();
    server.close();
  }
  if (errors.length) { console.log('HATALAR:\n' + [...new Set(errors)].join('\n')); process.exitCode = 1; }
  else console.log('Hata yok.');
})();
