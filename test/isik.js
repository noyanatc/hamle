// Pişirilmiş ışık önce/sonra: aynı anları ışıklı ve ışıksız çeker, FPS ölçer.
// node test/isik.js [soft]   (soft: yazılım grafikle, zayıf telefona yakın ölçüm)
const { open, sleep, root } = require('./_serve');
const path = require('path'), fs = require('fs');
const OUT = path.join(root, 'shots', 'karsilastirma');
fs.mkdirSync(OUT, { recursive: true });
const soft = process.argv[2] === 'soft';
(async () => {
  const sonuc = {};
  for (const tur of ['once', 'sonra']) {
    const o = await open({ viewport: { width: 430, height: 932 }, hash: '#notrailer' + (tur === 'once' ? '#isiksiz' : ''), soft });
    const p = o.page;
    await p.waitForFunction(() => window.Hamle && Hamle.UI && Hamle.UI.state && Hamle.UI.state().mode === 'menu', null, { timeout: 120000 });
    await p.evaluate(() => localStorage.setItem('hamle.v4', JSON.stringify({ wins: { malazgirt: 1 }, tutDone: true, seenTrailer: true, seenTip: true, diff: 'kolay' })));
    await p.reload();
    await p.waitForFunction(() => window.Hamle && Hamle.UI && Hamle.UI.state && Hamle.UI.state().mode === 'menu', null, { timeout: 120000 });
    for (const id of ['malazgirt', 'ayncalut']) {
      await p.evaluate((i) => Hamle.UI.play(i), id);
      await p.waitForFunction(() => Hamle.UI.state().mode === 'intro', null, { timeout: 60000 });
      await sleep(1000); await p.evaluate(() => Hamle.UI.skipCine());
      await sleep(2500);
      await p.evaluate(() => Hamle.UI.startBattle(false)); await sleep(3500);
      if (!soft) await p.screenshot({ path: path.join(OUT, `isik_${id}_${tur}.png`) });
      // 6 saniye kare say
      const fps = await p.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 6000) requestAnimationFrame(f); else res(n / ((performance.now() - t0) / 1000)); }; requestAnimationFrame(f); }));
      sonuc[id + '_' + tur] = Math.round(fps * 10) / 10;
      console.log(id, tur, 'FPS', sonuc[id + '_' + tur]);
      await p.evaluate(() => Hamle.UI.menu()); await sleep(800);
    }
    if (o.errors.length) console.log(o.errors.slice(0, 6).join('\n'));
    await o.close();
  }
  fs.writeFileSync(path.join(OUT, soft ? 'isik_fps_yazilim.json' : 'isik_fps.json'), JSON.stringify(sonuc, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
