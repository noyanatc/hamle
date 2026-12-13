// Hızlı sahne kontrolü: menü, açılış, hazırlık, savaş anlarından ekran görüntüsü.
// node test/sahne.js [genişlik] [yükseklik] [önek]
const { open, sleep } = require('./_serve');
(async () => {
  const w = +process.argv[2] || 430, h = +process.argv[3] || 932, pre = process.argv[4] || 'shots/s3';
  const o = await open({ viewport: { width: w, height: h } });
  const p = o.page;
  const shot = async (n) => { await p.screenshot({ path: `${pre}_${n}.png` }); console.log('📸', n, JSON.stringify(await p.evaluate(() => { const s = Hamle.UI.state(); return { mode: s.mode, t: +s.t.toFixed(1), fps: +s.fps.toFixed(1) }; }))); };
  await p.waitForFunction(() => window.Hamle && Hamle.UI && Hamle.UI.state && Hamle.UI.state().mode === 'menu', null, { timeout: 90000 });
  await sleep(2500); await shot('1menu');
  await p.click('.play'); await sleep(3000); await shot('2intro');
  await sleep(4500); await shot('3intro');
  await sleep(6000); await shot('4intro');
  await p.mouse.click(w / 2, h / 2); await sleep(2500); await shot('5deploy');
  await p.evaluate(() => Hamle.UI.select('sol')); await sleep(600); await shot('6radial');
  await p.evaluate(() => { Hamle.UI.closeRadial(); });
  await p.evaluate(() => Hamle.UI.deploy(true)); await sleep(300);
  await p.evaluate(() => Hamle.UI.startBattle(true)); await sleep(1000);
  await p.evaluate(() => Hamle.UI.setSpeed(2));
  for (let i = 0; i < 8; i++) { await sleep(8000); await shot('7b' + i); }
  if (o.errors.length) console.log(o.errors.slice(0, 20).join('\n'));
  await o.close();
})().catch((e) => { console.error(e); process.exit(1); });
