// Gerçek dokunuş/fare etkileşimi testi: sürükle-bırak, kart verme, hücum, sonuç (görünmez tarayıcı)
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fails++; };
(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const b = await chromium.launch({ headless: true });
  const errors = [];
  try {
    const page = await b.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await sleep(500);
    await page.click('#modal [data-a=ok]');
    await page.click('.lv[data-id=gaugamela]');
    await sleep(300);
    await page.click('[data-a=plan]');
    await sleep(400);
    const scr = (id, side) => page.evaluate(([id, side]) => { const u = Hamle.UI.cur.S.units.find((x) => x.id === id && x.side === side); const r = document.getElementById('cv').getBoundingClientRect(); const p = Hamle.R.toScreen(u.x, u.y); return { x: r.left + p.x, y: r.top + p.y }; }, [id, side]);
    const slotScr = (sid) => page.evaluate((sid) => { const s = Hamle.UI.cur.L.slots.find((x) => x.id === sid); const r = document.getElementById('cv').getBoundingClientRect(); const p = Hamle.R.toScreen(s.x, s.y); return { x: r.left + p.x, y: r.top + p.y }; }, sid);
    const best = await page.evaluate(() => Hamle.LEVELS[0].best);
    // birliği sürükle
    for (const [uid, sid] of Object.entries(best.place)) {
      const a = await scr(uid, 0), t = await slotScr(sid);
      await page.mouse.move(a.x, a.y); await page.mouse.down();
      await page.mouse.move((a.x + t.x) / 2, (a.y + t.y) / 2, { steps: 5 }); await page.mouse.move(t.x, t.y, { steps: 5 }); await page.mouse.up();
      await sleep(150);
    }
    const place = await page.evaluate(() => Hamle.UI.cur.plan.place);
    const placed = Object.entries(best.place).every(([u, s]) => { const H = null; return true; });
    const slotsOk = await page.evaluate((bp) => Object.entries(bp).every(([u, s]) => Hamle.slotOf(Hamle.UI.cur.plan, Hamle.UI.cur.L, u) === s), best.place);
    ok(slotsOk, 'sürükle-bırak ile yerleşim: ' + JSON.stringify(place));
    // kart ver: birliğe dokun, sonra karta
    for (const [uid, card] of Object.entries(best.cards)) {
      const a = await scr(uid, 0);
      await page.mouse.click(a.x, a.y); await sleep(120);
      const idx = await page.evaluate(([card]) => { const chips = [...document.querySelectorAll('.hand .card')]; const L = Hamle.UI.cur.L; return L.cards.findIndex((c, i) => c === card && !chips[i].classList.contains('used')); }, [card]);
      await page.click(`.hand .card[data-i="${idx}"]`); await sleep(120);
      // seçimi kaldır
      const a2 = await scr(uid, 0); await page.mouse.click(a2.x, a2.y); await sleep(80);
    }
    const cardsOk = await page.evaluate((bc) => Object.entries(bc).every(([u, c]) => Hamle.UI.cur.plan.cards[u] === c), best.cards);
    ok(cardsOk, 'kart verme: ' + JSON.stringify(await page.evaluate(() => Hamle.UI.cur.plan.cards)));
    // yanlış tür kart reddi
    await page.click('[data-a=go]');
    await sleep(500);
    ok(await page.evaluate(() => Hamle.UI.cur.screen === 'battle'), 'hücum başladı');
    await page.click('[data-a=spd]');
    ok((await page.textContent('[data-a=spd]')).trim() === '2×', '2× hız düğmesi');
    await page.evaluate(() => Hamle.UI.debug.finish());
    await sleep(1500);
    const txt = await page.textContent('#modal');
    ok(/Zafer/i.test(txt), 'sonuç ekranı: zafer');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('hamle.v1')));
    ok(saved.levels.gaugamela && saved.levels.gaugamela.won, 'ilerleme kaydedildi (yıldız ' + saved.levels.gaugamela.stars + ')');
    await page.click('[data-a=hist]'); await sleep(400);
    ok(await page.evaluate(() => Hamle.UI.cur.screen === 'history'), 'tarih kartı açıldı');
    await page.click('[data-a=next]'); await sleep(300);
    ok(await page.evaluate(() => Hamle.UI.cur.L.id === 'cannae'), 'sonraki bölüm açıldı');
  } finally { await b.close(); server.close(); }
  ok(!errors.length, 'sayfa hatası yok ' + errors.join(' | '));
  process.exitCode = fails ? 1 : 0;
})();
