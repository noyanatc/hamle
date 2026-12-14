// Kadraj testi: hazırlık ve savaş başında kendi birlikler alttaki düğmelerin arkasında mı? İki boyutta, iki bölümde.
// node test/kadraj.js [klasör]
const { open, sleep } = require('./_serve');
const fs = require('fs'), path = require('path');
(async () => {
  const dir = process.argv[2] || 'shots/kadraj';
  fs.mkdirSync(dir, { recursive: true });
  let bad = 0;
  for (const [w, h] of [[375, 667], [430, 932]]) {
    const o = await open({ viewport: { width: w, height: h }, hash: '#notrailer' });
    const p = o.page;
    await p.waitForFunction(() => window.Hamle && Hamle.UI && Hamle.UI.state && Hamle.UI.state().mode === 'menu', null, { timeout: 90000 });
    await p.evaluate(() => localStorage.setItem('hamle.v4', JSON.stringify({ wins: { malazgirt: 1 }, tutDone: true, seenTrailer: true, seenTip: true, diff: 'kolay' })));
    await p.reload();
    await p.waitForFunction(() => window.Hamle && Hamle.UI && Hamle.UI.state && Hamle.UI.state().mode === 'menu', null, { timeout: 90000 });
    const check = async (name) => {
      const r = await p.evaluate(() => {
        const S = Hamle.UI.sim(), out = [];
        const chipTop = Math.min(...[...document.querySelectorAll('.chip, #deployBar:not([hidden]) button')].map((e) => e.getBoundingClientRect().top));
        for (const u of S.units) if (u.side === 0 && u.state === 'ok') { const s = Hamle.UI.screenOf(u.id, 0); if (s && s.vis && s.x > 0 && s.x < innerWidth && s.y > chipTop - 8 && s.y < innerHeight + 60) out.push(`${u.short} (${s ? Math.round(s.x) + ',' + Math.round(s.y) : '-'}) alt sınır ${Math.round(chipTop)}`); }
        return out;
      });
      await p.screenshot({ path: path.join(dir, `${w}_${name}.png`) });
      console.log(`${w}x${h} ${name}: ${r.length ? 'GÖRÜNMÜYOR/ARKADA: ' + r.join(' | ') : 'temiz'}`); bad += r.length;
    };
    for (const id of ['ayncalut', 'malazgirt']) {
      await p.evaluate((i) => Hamle.UI.play(i), id);
      await p.waitForFunction(() => Hamle.UI.state().mode === 'intro', null, { timeout: 60000 });
      await sleep(1000); await p.evaluate(() => Hamle.UI.skipCine());
      await sleep(2200); await check(id + '_hazirlik');
      await p.evaluate(() => Hamle.UI.startBattle(false)); await sleep(3200); await check(id + '_savas');
      await sleep(9000); await check(id + '_savas10');
      await p.evaluate(() => Hamle.UI.menu()); await sleep(800);
    }
    if (o.errors.length) console.log(o.errors.slice(0, 8).join('\n'));
    await o.close();
  }
  console.log(bad ? 'SORUN: ' + bad : 'KADRAJ TEMİZ');
})().catch((e) => { console.error(e); process.exit(1); });
