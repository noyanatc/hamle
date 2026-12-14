// Açılış videosunun son anında oyunun kendi görüntüsü (renk eşleme için): node test/sonkare.js <malazgirt|ayncalut> <kare_sayisi>
const { open, sleep, root } = require('./_serve');
const path = require('path');
const id = process.argv[2], N = +process.argv[3];
(async () => {
  const o = await open({ viewport: { width: 405, height: 720 }, dpr: 1, hash: '#notrailer#nofilm' });
  const p = o.page;
  await p.waitForFunction(() => window.Hamle && Hamle.UI && Hamle.UI.state && Hamle.UI.state().mode === 'menu', null, { timeout: 90000 });
  await p.evaluate(() => { localStorage.setItem('hamle.v4', JSON.stringify({ wins: { malazgirt: 1, ayncalut: 1 }, tutDone: true, seenTrailer: true, seenTip: true, diff: 'normal', sound: false })); });
  await p.reload();
  await p.waitForFunction(() => window.Hamle && Hamle.UI && Hamle.UI.state && Hamle.UI.state().mode === 'menu', null, { timeout: 90000 });
  await p.evaluate((i) => Hamle.UI.useLevel(i), id); await sleep(500);
  await p.evaluate((i) => Hamle.UI.play(i), id);
  await p.waitForFunction(() => Hamle.UI.state().mode === 'intro', null, { timeout: 60000 });
  await p.evaluate(() => Hamle.UI.freeze(true));
  for (let i = 0; i < N; i++) await p.evaluate(() => Hamle.UI.stepFrame(1 / 24));
  await p.evaluate(() => { document.querySelector('#cineText').style.display = 'none'; document.querySelector('#skip').hidden = true; });
  await sleep(300);
  await p.screenshot({ path: path.join(root, 'araclar', 'sinema', id, 'oyun_son.png') });
  console.log('tamam', await p.evaluate(() => Hamle.UI.state().mode));
  await o.close();
})().catch((e) => { console.error(e); process.exit(1); });
