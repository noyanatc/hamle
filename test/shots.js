// HAMLE 2.0 — görünmez tarayıcıda 390x844 ekran görüntüleri (her bölüm + ters modlar: plan, savaş ortası, sonuç).
// Kullanım: node test/shots.js [filtre]
const path = require('path'), fs = require('fs');
const { open, sleep, root } = require('./_serve');
const out = path.join(root, 'shots');
fs.mkdirSync(out, { recursive: true });
const only = process.argv[2] || '';
(async () => {
  const t = await open();
  const { page } = t;
  const shot = async (name) => { await page.screenshot({ path: path.join(out, name + '.png') }); console.log('📷', name); };
  const ev = (fn, a) => page.evaluate(fn, a);
  try {
    await sleep(900);
    if (!only) { await shot('00-ilk-acilis'); }
    await ev(() => { const b = document.querySelector('#modal [data-a=x]'); if (b) b.click(); });
    const ids = await ev(() => { const r = []; for (const L of Hamle.LEVELS) { r.push(L.id); if (L.reverse) r.push(L.reverse.id); } return r; });
    await ev((ids) => { const lv = {}; Hamle.LEVELS.forEach((L, i) => (lv[L.id] = { won: true, stars: 3, medal: i % 2 === 0, bestLoss: 10 })); Hamle.UI.debug.progress({ levels: lv }); Hamle.UI.debug.menu(); }, ids);
    await sleep(400);
    if (!only) await shot('01-menu');
    if (!only || only === 'tut') {
      await ev(() => Hamle.UI.debug.tutorial()); await sleep(1500); await shot('02-egitim');
      await ev(() => Hamle.UI.debug.menu()); await sleep(300);
    }
    for (const id of ids) {
      if (only && !id.startsWith(only)) continue;
      // planlama: tarihi dizilişle, bir birlik seçili
      await ev((id) => { const L = Hamle.LEVELS.find((x) => x.id === id) || Hamle.LEVELS.map((x) => x.reverse).find((x) => x && x.id === id); const s = L.script; Hamle.UI.debug.plan(id, { pos: s.pos || {}, orders: s.orders || {}, set: s.set || {} }); Hamle.UI.debug.select(L.player[0].id); }, id);
      await sleep(1600);
      await shot(`${id}-1-plan`);
      // savaş ortası (Komutanın Hamlesi ile)
      await ev(() => Hamle.UI.debug.commander());
      await ev(() => Hamle.UI.debug.advance(14));
      await sleep(1700);
      await shot(`${id}-2-savas`);
      await ev(() => Hamle.UI.debug.finish());
      await sleep(2200);
      await shot(`${id}-3-sonuc`);
    }
  } catch (e) { console.log('HATA', e.stack); }
  console.log(t.errors.length ? 'HATALAR:\n' + [...new Set(t.errors)].join('\n') : 'konsol hatası yok');
  await t.close();
})();
