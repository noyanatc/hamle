// açılış sinemasını belirli anlarda çek: node test/intro_dbg.js
const { open, sleep } = require('./_serve');
(async () => {
  const o = await open({ viewport: { width: 430, height: 932 } });
  const p = o.page;
  await p.waitForFunction(() => window.Hamle && Hamle.UI && Hamle.UI.state && Hamle.UI.state().mode === 'menu', null, { timeout: 90000 });
  await p.evaluate(() => Hamle.UI.intro());
  for (const t of [1, 4, 6.5, 9, 12, 15, 18]) {
    await p.waitForFunction((tt) => Hamle.UI.st.introT >= tt, t, { timeout: 30000 });
    const info = await p.evaluate(() => { const C = Hamle.World.cam; const S = Hamle.UI.sim(); return { C: [C.tx, C.tz, C.dist, C.yaw, C.pitch].map((v) => +v.toFixed(2)), u: S.units.map((u) => u.id + ':' + Math.round(u.x) + ',' + Math.round(u.y)).join(' ') }; });
    console.log(t, JSON.stringify(info));
    await p.screenshot({ path: `shots/intro_${t}.png` });
  }
  if (o.errors.length) console.log(o.errors.join('\n'));
  await o.close();
})();
